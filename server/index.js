const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
require('dotenv').config();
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
const { startAutomationEngine } = require('./automations/engine');

const app = express();
app.set('trust proxy', true);
const server = http.createServer(app);

const io = setupSocket(server);
app.set('io', io);

app.use(cors());
app.use(express.json());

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

let dbReady = false;
let lastDbError = null;

app.get('/api/health', async (req, res) => {
  const dbUrl = process.env.DATABASE_URL;
  const hasDbUrl = !!dbUrl;
  const dbHost = dbUrl ? dbUrl.replace(/^.*@/, '').replace(/\/.*$/, '').replace(/:.*$/, '') : 'none';
  const fbUrl = process.env.FALLBACK_DATABASE_URL;
  const fbHost = fbUrl ? fbUrl.replace(/^.*@/, '').replace(/\/.*$/, '').replace(/:.*$/, '') : 'none';
  res.json({ ok: true, db: dbReady, dbStatus: dbReady ? 'connected' : 'not_initialized', hasDbUrl, dbHost, fallbackHost: fbHost, lastDbError });
});

app.get('/api/db-diag', async (req, res) => {
  const fbUrl = process.env.FALLBACK_DATABASE_URL;
  const primaryUrl = process.env.DATABASE_URL;
  const results = [];
  if (primaryUrl) {
    const host = primaryUrl.replace(/^.*@/, '').replace(/\/.*$/, '').replace(/:.*$/, '');
    try {
      db.switchPool(primaryUrl);
      await db.pool.query('SELECT 1');
      results.push({ name: 'primary', host, status: 'OK' });
      return res.json({ connected: 'primary', host, results });
    } catch (err) {
      results.push({ name: 'primary', host, error: err.message, code: err.code });
    }
  }
  if (!fbUrl) return res.json({ error: 'no FALLBACK_DATABASE_URL', results });
  let ref = null;
  try {
    const parsed = new URL(fbUrl);
    const encodedPass = encodeURIComponent(parsed.password);
    if (parsed.username.startsWith('postgres.')) ref = parsed.username.replace('postgres.', '');
    else if (parsed.hostname.startsWith('db.') && parsed.hostname.includes('supabase')) ref = parsed.hostname.replace('db.', '').replace('.supabase.co', '');
    if (ref) {
      const regions = ['ca-central-1', 'us-east-1', 'us-east-2', 'us-west-1', 'us-west-2', 'eu-central-1'];
      for (const region of regions) {
        const url = `postgresql://postgres.${ref}:${encodedPass}@aws-0-${region}.pooler.supabase.com:6543/postgres`;
        const host = `aws-0-${region}.pooler.supabase.com:6543`;
        try {
          db.switchPool(url);
          await db.pool.query('SELECT 1');
          results.push({ name: `pooler-${region}`, host, status: 'OK' });
          return res.json({ connected: `pooler-${region}`, host, ref, results });
        } catch (err) {
          results.push({ name: `pooler-${region}`, host, error: err.message, code: err.code });
        }
      }
      const directUrl = `postgresql://postgres:${encodedPass}@db.${ref}.supabase.co:5432/postgres`;
      try {
        db.switchPool(directUrl);
        await db.pool.query('SELECT 1');
        results.push({ name: 'direct', host: `db.${ref}.supabase.co`, status: 'OK' });
        return res.json({ connected: 'direct', ref, results });
      } catch (err) {
        results.push({ name: 'direct', host: `db.${ref}.supabase.co`, error: err.message, code: err.code });
      }
    }
  } catch (e) {
    results.push({ error: e.message });
  }
  if (primaryUrl) db.switchPool(primaryUrl);
  res.json({ ref, results });
});

app.get('/api/db-retry', async (req, res) => {
  if (dbReady) return res.json({ status: 'already_connected' });
  try {
    db.switchPool(process.env.DATABASE_URL);
    await db.initDatabase();
    dbReady = true;
    lastDbError = null;
    startAutomationEngine(io);
    startContentNotifier(io);
    return res.json({ status: 'connected_primary' });
  } catch (err) {
    lastDbError = err.message;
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
      const regions = ['ca-central-1', 'us-east-1', 'us-east-2', 'us-west-1', 'us-west-2', 'eu-central-1'];
      for (const region of regions) {
        const url = `postgresql://postgres.${ref}:${encodedPass}@aws-0-${region}.pooler.supabase.com:6543/postgres`;
        try {
          db.switchPool(url);
          await db.initDatabase();
          dbReady = true;
          lastDbError = null;
          startAutomationEngine(io);
          startContentNotifier(io);
          return res.json({ status: `connected_pooler_${region}` });
        } catch (err) {
          lastDbError = err.message;
        }
      }
      try {
        const directUrl = `postgresql://postgres:${encodedPass}@db.${ref}.supabase.co:5432/postgres`;
        db.switchPool(directUrl);
        await db.initDatabase();
        dbReady = true;
        lastDbError = null;
        startAutomationEngine(io);
        startContentNotifier(io);
        return res.json({ status: 'connected_direct' });
      } catch (err) {
        lastDbError = err.message;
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

app.use('/api', (req, res, next) => {
  if (req.path === '/health' || req.path === '/db-diag' || req.path === '/db-retry') return next();
  if (!dbReady) {
    return res.status(503).json({ error: 'جاري تشغيل قاعدة البيانات، حاول مرة أخرى بعد ثواني' });
  }
  next();
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('*', (req, res) => {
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
    const regions = [
      'ca-central-1', 'us-east-1', 'us-east-2', 'us-west-1', 'us-west-2',
      'eu-west-1', 'eu-west-2', 'eu-central-1',
      'ap-southeast-1', 'ap-northeast-1', 'ap-south-1', 'ap-southeast-2',
      'sa-east-1'
    ];
    const urls = [];
    for (const region of regions) {
      urls.push({ name: `pooler-tx-${region}`, url: `postgresql://postgres.${ref}:${encodedPass}@aws-0-${region}.pooler.supabase.com:6543/postgres` });
      urls.push({ name: `pooler-sess-${region}`, url: `postgresql://postgres.${ref}:${encodedPass}@aws-0-${region}.pooler.supabase.com:5432/postgres` });
    }
    urls.push({ name: 'direct', url: `postgresql://postgres:${encodedPass}@db.${ref}.supabase.co:5432/postgres` });
    urls.push({ name: 'project-pooler-tx', url: `postgresql://postgres.${ref}:${encodedPass}@${ref}.pooler.supabase.com:6543/postgres` });
    urls.push({ name: 'project-pooler-sess', url: `postgresql://postgres.${ref}:${encodedPass}@${ref}.pooler.supabase.com:5432/postgres` });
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
      return { ref, encodedPass };
    } catch (e) {
      return { ref: null, encodedPass: null };
    }
  }

  async function tryConnect(url, label) {
    const host = url.replace(/^.*@/, '').replace(/\/.*$/, '');
    try {
      db.switchPool(url);
      await db.initDatabase();
      dbReady = true;
      lastDbError = null;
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
        console.log('Database initialized successfully');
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
      const { ref, encodedPass } = getSupabaseRef(fbUrl);
      if (ref) {
        const priorityUrls = [
          { name: 'pooler-tx-ca', url: `postgresql://postgres.${ref}:${encodedPass}@aws-0-ca-central-1.pooler.supabase.com:6543/postgres` },
          { name: 'pooler-sess-ca', url: `postgresql://postgres.${ref}:${encodedPass}@aws-0-ca-central-1.pooler.supabase.com:5432/postgres` },
          { name: 'pooler-tx-us-east-1', url: `postgresql://postgres.${ref}:${encodedPass}@aws-0-us-east-1.pooler.supabase.com:6543/postgres` },
          { name: 'direct', url: `postgresql://postgres:${encodedPass}@db.${ref}.supabase.co:5432/postgres` },
        ];
        for (const { name, url } of priorityUrls) {
          if (await tryConnect(url, name)) return;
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
