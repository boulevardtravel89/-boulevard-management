const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
const express = require('express');
const http = require('http');
const https = require('https');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

if (process.env.PROXY_TARGET) {
  console.log('Boulevard PROXY server starting... target:', process.env.PROXY_TARGET);
  const app = express();
  app.use(cors());
  app.use('/api', (req, res) => {
    const target = new URL(process.env.PROXY_TARGET);
    const options = {
      hostname: target.hostname,
      port: 443,
      path: req.originalUrl,
      method: req.method,
      headers: { ...req.headers, host: target.hostname },
    };
    delete options.headers['connection'];
    const proxyReq = https.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    });
    proxyReq.on('error', (e) => {
      console.error('Proxy error:', e.message);
      if (!res.headersSent) res.status(502).json({ error: 'Proxy error' });
    });
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      req.pipe(proxyReq, { end: true });
    } else {
      proxyReq.end();
    }
  });
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../client/dist'), {
      setHeaders: (r, fp) => { if (fp.endsWith('.html')) { r.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate'); } }
    }));
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(__dirname, '../client/dist/index.html'));
    });
  }
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => console.log(`Boulevard PROXY running on port ${PORT} -> ${process.env.PROXY_TARGET}`));
  return;
}

console.log('Boulevard server starting... v2');

const db = require('./db');
const { setupSocket } = require('./socket');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const clientRoutes = require('./routes/clients');
const followupRoutes = require('./routes/followups');
const messageRoutes = require('./routes/messages');
const webauthnRoutes = require('./routes/webauthn');
const accountRoutes = require('./routes/accounts');
const socialRoutes = require('./routes/social');
const automationRoutes = require('./routes/automations');
const { router: contentRoutes, startContentNotifier } = require('./routes/content');
const socialSettingsRoutes = require('./routes/social-settings');
const phoneContactRoutes = require('./routes/phone-contacts');
const cashierRoutes = require('./routes/cashier');
const paymentsRoutes = require('./routes/payments');
const invoiceRoutes = require('./routes/invoices');
const registryRoutes = require('./routes/registry');
const receiptRoutes = require('./routes/receipts');
const { startAutomationEngine } = require('./automations/engine');

const app = express();
app.set('trust proxy', true);
const server = http.createServer(app);

const io = setupSocket(server);
app.set('io', io);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/followups', followupRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/webauthn', webauthnRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/automations', automationRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/social-settings', socialSettingsRoutes);
app.use('/api/phone-contacts', phoneContactRoutes);
app.use('/api/cashier', cashierRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/registry', registryRoutes);
app.use('/api/receipts', express.json({ limit: '10mb' }), receiptRoutes);

let dbReady = false;
let lastDbError = null;

app.get('/api/test', (req, res) => {
  res.send('<html><body style="font-size:40px;text-align:center;padding:100px;font-family:sans-serif;background:#0f172a;color:#4ade80"><h1>السيستم شغال ✅</h1><p style="font-size:24px;color:#94a3b8">لو شايف الكلام ده يبقى الاتصال تمام</p><p style="font-size:20px;color:#38bdf8"><a href="/" style="color:#38bdf8">اضغط هنا لفتح السيستم</a></p></body></html>');
});

app.post('/api/admin/sync-to-fallback', async (req, res) => {
  const jwt = require('jsonwebtoken');
  const pg = require('pg');
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await db.get('SELECT role FROM users WHERE id = $1', [decoded.id]);
    if (!user || user.role !== 'owner') return res.status(403).json({ error: 'Owner only' });
  } catch (e) { return res.status(401).json({ error: 'Invalid token' }); }

  const fbUrl = process.env.FALLBACK_DATABASE_URL;
  if (!fbUrl) return res.status(400).json({ error: 'No FALLBACK_DATABASE_URL configured' });

  let targetUrl = fbUrl;
  try {
    const parsed = new URL(fbUrl);
    if (parsed.username.startsWith('postgres.')) {
      const ref = parsed.username.replace('postgres.', '');
      const rawPass = fbUrl.match(/:([^@]+)@/)?.[1]?.split(':').pop() || encodeURIComponent(parsed.password);
      for (let c = 0; c <= 9; c++) {
        const testUrl = `postgresql://postgres.${ref}:${rawPass}@aws-${c}-ca-central-1.pooler.supabase.com:6543/postgres`;
        const tmp = new pg.Pool({ connectionString: testUrl, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 6000, max: 1 });
        try { await tmp.query('SELECT 1'); targetUrl = testUrl; tmp.end().catch(()=>{}); break; } catch(e) { tmp.end().catch(()=>{}); }
      }
    }
  } catch(e) {}

  const targetPool = new pg.Pool({ connectionString: targetUrl, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 10000, max: 3 });
  try {
    await targetPool.query('SELECT 1');
  } catch(e) { return res.status(500).json({ error: 'Cannot connect to fallback DB', details: e.message }); }

  const tables = [
    'users', 'invite_codes', 'automation_rules', 'service_prices', 'selling_prices',
    'clients', 'follow_ups', 'messages', 'activity_log', 'webauthn_credentials',
    'payments', 'owner_costs', 'reactivation_codes', 'cashier_entries',
    'automation_logs', 'scheduled_posts', 'social_connections', 'client_registry',
    'whatsapp_numbers', 'auto_replies', 'quick_replies',
    'social_conversations', 'social_messages', 'phone_contacts',
    'group_message_reads', 'receipts'
  ];

  const results = [];
  try {
    await targetPool.query("SET session_replication_role = 'replica'");
    for (const table of tables) {
      try {
        const { rows } = await db.pool.query(`SELECT * FROM ${table}`);
        if (rows.length === 0) { results.push({ table, rows: 0, status: 'empty' }); continue; }
        await targetPool.query(`DELETE FROM ${table}`);
        const cols = Object.keys(rows[0]);
        const colList = cols.map(c => `"${c}"`).join(', ');
        for (const row of rows) {
          const vals = cols.map((_, i) => `$${i + 1}`).join(', ');
          await targetPool.query(`INSERT INTO ${table} (${colList}) VALUES (${vals})`, cols.map(c => row[c]));
        }
        const seqRes = await db.pool.query(`SELECT pg_get_serial_sequence('${table}', 'id') as seq`);
        if (seqRes.rows[0]?.seq) {
          const maxId = await targetPool.query(`SELECT COALESCE(MAX(id), 0) as m FROM ${table}`);
          await targetPool.query(`SELECT setval('${seqRes.rows[0].seq}', GREATEST(${maxId.rows[0].m}, 1))`);
        }
        results.push({ table, rows: rows.length, status: 'synced' });
      } catch(e) { results.push({ table, status: 'error', error: e.message }); }
    }
    await targetPool.query("SET session_replication_role = 'origin'");
  } catch(e) { results.push({ status: 'global_error', error: e.message }); }
  targetPool.end().catch(()=>{});
  res.json({ success: true, results });
});

let activeDbHost = 'none';
app.get('/api/health', async (req, res) => {
  const dbUrl = process.env.DATABASE_URL;
  const hasDbUrl = !!dbUrl;
  const dbHost = dbUrl ? dbUrl.replace(/^.*@/, '').replace(/\/.*$/, '').replace(/:.*$/, '') : 'none';
  const fbUrl = process.env.FALLBACK_DATABASE_URL;
  const fbHost = fbUrl ? fbUrl.replace(/^.*@/, '').replace(/\/.*$/, '').replace(/:.*$/, '') : 'none';
  res.json({ ok: true, db: dbReady, dbStatus: dbReady ? 'connected' : 'not_initialized', activeDbHost, hasDbUrl, dbHost, fallbackHost: fbHost, lastDbError });
});

app.get('/api/db-diag', async (req, res) => {
  const pg = require('pg');
  const fbUrl = process.env.FALLBACK_DATABASE_URL;
  const primaryUrl = process.env.DATABASE_URL;
  const results = [];

  async function testUrl(name, url) {
    const host = url.replace(/^.*@/, '').replace(/\/.*$/, '');
    const tmpPool = new pg.Pool({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 6000, max: 1 });
    try {
      await tmpPool.query('SELECT 1');
      results.push({ name, host, status: 'OK' });
      tmpPool.end().catch(() => {});
      return true;
    } catch (err) {
      results.push({ name, host, error: err.message, code: err.code });
      tmpPool.end().catch(() => {});
      return false;
    }
  }

  if (primaryUrl) await testUrl('primary', primaryUrl);
  if (!fbUrl) return res.json({ error: 'no FALLBACK_DATABASE_URL', results });
  let ref = null;
  try {
    const parsed = new URL(fbUrl);
    const encodedPass = encodeURIComponent(parsed.password);
    if (parsed.username.startsWith('postgres.')) ref = parsed.username.replace('postgres.', '');
    else if (parsed.hostname.startsWith('db.') && parsed.hostname.includes('supabase')) ref = parsed.hostname.replace('db.', '').replace('.supabase.co', '');
    if (ref) {
      const rawPass = fbUrl.match(/:([^@]+)@/)?.[1]?.split(':').pop() || encodedPass;
      for (let cluster = 0; cluster <= 9; cluster++) {
        const host = `aws-${cluster}-ca-central-1.pooler.supabase.com:6543`;
        if (await testUrl(`pooler-ca-c${cluster}`, `postgresql://postgres.${ref}:${rawPass}@${host}/postgres`))
          return res.json({ connected: `pooler-ca-c${cluster}`, host, ref, results });
        if (results[results.length-1].code === 'ENOTFOUND') break;
      }
    }
  } catch (e) {
    results.push({ error: e.message });
  }
  res.json({ ref, dbReady, results });
});

app.get('/api/db-retry', async (req, res) => {
  const forcePrimary = req.query.force === 'primary';
  if (dbReady && !forcePrimary) {
    try {
      await db.pool.query('SELECT 1');
      return res.json({ status: 'already_connected' });
    } catch (err) {
      dbReady = false;
      lastDbError = err.message;
      console.error('[db-retry] Pool broken, reconnecting...', err.message);
    }
  }
  if (forcePrimary) console.log('[db-retry] Force switching to primary DATABASE_URL...');
  try {
    db.switchPool(process.env.DATABASE_URL);
    await db.initDatabase();
    dbReady = true;
    lastDbError = null;
    startAutomationEngine(io);
    startContentNotifier(io);
    activeDbHost = (process.env.DATABASE_URL || '').replace(/^.*@/, '').replace(/\/.*$/, '').replace(/:.*$/, '');
    return res.json({ status: 'connected_primary', host: activeDbHost });
  } catch (err) {
    lastDbError = err.message;
    if (forcePrimary) return res.json({ status: 'primary_failed', error: err.message });
  }
  const fbUrl = process.env.FALLBACK_DATABASE_URL;
  if (!fbUrl) return res.json({ status: 'failed', error: lastDbError });
  let ref = null;
  try {
    const parsed = new URL(fbUrl);
    const encodedPass = encodeURIComponent(parsed.password);
    if (parsed.username.startsWith('postgres.')) ref = parsed.username.replace('postgres.', '');
    else if (parsed.hostname.startsWith('db.') && parsed.hostname.includes('supabase')) ref = parsed.hostname.replace('db.', '').replace('.supabase.co', '');
    if (ref) {
      for (let cluster = 0; cluster <= 9; cluster++) {
        const url = `postgresql://postgres.${ref}:${encodedPass}@aws-${cluster}-ca-central-1.pooler.supabase.com:6543/postgres`;
        try {
          db.switchPool(url);
          await db.initDatabase();
          dbReady = true;
          lastDbError = null;
          startAutomationEngine(io);
          startContentNotifier(io);
          return res.json({ status: `connected_pooler_ca_c${cluster}` });
        } catch (err) {
          lastDbError = err.message;
        }
      }
    } else {
      try {
        db.switchPool(fbUrl);
        await db.initDatabase();
        dbReady = true;
        lastDbError = null;
        startAutomationEngine(io);
        startContentNotifier(io);
        return res.json({ status: 'connected_fallback_raw' });
      } catch (err) {
        lastDbError = err.message;
      }
    }
  } catch (e) {
    lastDbError = e.message;
  }
  res.json({ status: 'failed', error: lastDbError });
});

app.get('/api/reset', (req, res) => {
  res.setHeader('Clear-Site-Data', '"cache", "storage"');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>إصلاح السيستم</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px}
.card{background:#1e293b;border-radius:16px;padding:40px;max-width:400px;width:100%;text-align:center;box-shadow:0 25px 50px rgba(0,0,0,.3)}
h1{font-size:24px;margin-bottom:16px;color:#38bdf8}
p{font-size:16px;line-height:1.6;margin-bottom:12px;color:#94a3b8}
.spinner{width:40px;height:40px;border:4px solid #334155;border-top-color:#38bdf8;border-radius:50%;animation:spin 1s linear infinite;margin:20px auto}
@keyframes spin{to{transform:rotate(360deg)}}
.ok{color:#4ade80;font-size:20px;font-weight:bold}
.err{color:#f87171}
</style></head>
<body><div class="card">
<h1>إصلاح السيستم</h1>
<div class="spinner" id="sp"></div>
<p id="msg">جاري مسح الكاش وإصلاح المشاكل...</p>
<script>
(async()=>{
  const m=document.getElementById('msg'), sp=document.getElementById('sp');
  let steps=0;
  try{
    if('serviceWorker' in navigator){
      const regs=await navigator.serviceWorker.getRegistrations();
      for(const r of regs){await r.unregister();}
      steps++;
      m.textContent='تم مسح Service Worker ('+regs.length+')...';
    }
  }catch(e){}
  try{
    const keys=await caches.keys();
    for(const k of keys){await caches.delete(k);}
    steps++;
    m.textContent='تم مسح الكاش ('+keys.length+')...';
  }catch(e){}
  sp.style.display='none';
  m.innerHTML='<span class="ok">تم الإصلاح بنجاح! ✅</span><br><br>جاري إعادة التحميل...';
  setTimeout(()=>{window.location.href='/';},2000);
})();
</script>
</div></body></html>`);
});

app.use('/api', (req, res, next) => {
  if (req.path === '/health' || req.path === '/db-diag' || req.path === '/db-retry' || req.path === '/reset' || req.path === '/admin/sync-to-fallback') return next();
  if (!dbReady) {
    return res.status(503).json({ error: 'جاري تشغيل قاعدة البيانات، حاول مرة أخرى بعد ثواني' });
  }
  next();
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist'), {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
    }
  }));
  app.get('*', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Boulevard Management Server running on port ${PORT}`);

  if (process.env.RENDER_EXTERNAL_URL) {
    const url = process.env.RENDER_EXTERNAL_URL + '/api/health';
    setInterval(() => {
      require('https').get(url, () => {}).on('error', () => {});
    }, 14 * 60 * 1000);
  }

  function buildSupabaseUrls(ref, encodedPass) {
    const urls = [];
    for (let cluster = 0; cluster <= 9; cluster++) {
      urls.push({ name: `pooler-tx-ca-c${cluster}`, url: `postgresql://postgres.${ref}:${encodedPass}@aws-${cluster}-ca-central-1.pooler.supabase.com:6543/postgres` });
    }
    const otherRegions = ['us-east-1', 'us-east-2', 'us-west-1', 'us-west-2', 'eu-central-1'];
    for (const region of otherRegions) {
      for (let cluster = 0; cluster <= 2; cluster++) {
        urls.push({ name: `pooler-tx-${region}-c${cluster}`, url: `postgresql://postgres.${ref}:${encodedPass}@aws-${cluster}-${region}.pooler.supabase.com:6543/postgres` });
      }
    }
    urls.push({ name: 'direct', url: `postgresql://postgres:${encodedPass}@db.${ref}.supabase.co:5432/postgres` });
    return urls;
  }

  function getSupabaseRef(fbUrl) {
    try {
      const parsed = new URL(fbUrl);
      const encodedPass = encodeURIComponent(parsed.password);
      let ref = null;
      if (parsed.username.startsWith('postgres.')) {
        ref = parsed.username.replace('postgres.', '');
      } else if (parsed.hostname.startsWith('db.') && parsed.hostname.includes('supabase')) {
        ref = parsed.hostname.replace('db.', '').replace('.supabase.co', '');
      }
      const rawPass = fbUrl.match(/:([^@]+)@/)?.[1]?.split(':').pop() || encodedPass;
      return { ref, encodedPass, rawPass };
    } catch (e) {
      return { ref: null, encodedPass: null, rawPass: null };
    }
  }

  async function tryConnect(url, label) {
    const host = url.replace(/^.*@/, '').replace(/\/.*$/, '');
    try {
      db.switchPool(url);
      await db.initDatabase();
      dbReady = true;
      lastDbError = null;
      activeDbHost = host;
      console.log(`DB CONNECTED via ${label} (${host})`);
      startAutomationEngine(io);
      startContentNotifier(io);
      return true;
    } catch (err) {
      lastDbError = err.message;
      console.error(`${label} (${host}) failed:`, err.message);
      return false;
    }
  }

  (async function initWithRetry() {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await db.initDatabase();
        dbReady = true;
        activeDbHost = (process.env.DATABASE_URL || '').replace(/^.*@/, '').replace(/\/.*$/, '').replace(/:.*$/, '');
        console.log('Database initialized successfully via primary');
        startAutomationEngine(io);
        startContentNotifier(io);
        return;
      } catch (err) {
        lastDbError = err.message;
        console.error(`Database init attempt ${attempt}/2 failed:`, err.message);
        if (attempt < 2) await new Promise(r => setTimeout(r, 2000));
      }
    }
    console.error('Primary DB failed. Trying FALLBACK_DATABASE_URL...');
    const fbUrl = process.env.FALLBACK_DATABASE_URL;
    if (fbUrl) {
      const { ref, encodedPass, rawPass } = getSupabaseRef(fbUrl);
      if (ref) {
        for (let cluster = 0; cluster <= 9; cluster++) {
          const urlRaw = `postgresql://postgres.${ref}:${rawPass}@aws-${cluster}-ca-central-1.pooler.supabase.com:6543/postgres`;
          if (await tryConnect(urlRaw, `pooler-ca-c${cluster}-raw`)) return;
          if (rawPass !== encodedPass) {
            const urlEnc = `postgresql://postgres.${ref}:${encodedPass}@aws-${cluster}-ca-central-1.pooler.supabase.com:6543/postgres`;
            if (await tryConnect(urlEnc, `pooler-ca-c${cluster}-enc`)) return;
          }
        }
      } else {
        if (await tryConnect(fbUrl, 'fallback-raw')) return;
      }
    }
    console.error('All DB connections failed. Starting background retry every 3 minutes...');
    startBackgroundRetry();
  })();

  function startBackgroundRetry() {
    const retryInterval = setInterval(async () => {
      if (dbReady) { clearInterval(retryInterval); return; }
      console.log('[bg-retry] Attempting DB reconnection...');
      try {
        db.switchPool(process.env.DATABASE_URL);
        await db.initDatabase();
        dbReady = true;
        lastDbError = null;
        console.log('[bg-retry] PRIMARY DB reconnected!');
        startAutomationEngine(io);
        startContentNotifier(io);
        clearInterval(retryInterval);
        return;
      } catch (err) {
        console.error('[bg-retry] Primary still down:', err.message);
      }
      const fbUrl = process.env.FALLBACK_DATABASE_URL;
      if (!fbUrl) return;
      const { ref, encodedPass } = getSupabaseRef(fbUrl);
      if (!ref) {
        if (await tryConnect(fbUrl, 'bg-fallback-raw')) { clearInterval(retryInterval); return; }
        return;
      }
      const allUrls = buildSupabaseUrls(ref, encodedPass);
      for (const { name, url } of allUrls) {
        if (await tryConnect(url, `bg-${name}`)) { clearInterval(retryInterval); return; }
      }
      console.error('[bg-retry] All connections failed. Will retry in 3 minutes.');
    }, 3 * 60 * 1000);
  }
});
