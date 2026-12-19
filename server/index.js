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

app.get('/api/db-retry', async (req, res) => {
  if (dbReady) return res.json({ status: 'already_connected' });
  try {
    await db.initDatabase();
    dbReady = true;
    lastDbError = null;
    startAutomationEngine(io);
    startContentNotifier(io);
    return res.json({ status: 'connected_now' });
  } catch (err) {
    lastDbError = err.message;
  }
  const fbUrl = process.env.FALLBACK_DATABASE_URL;
  if (fbUrl) {
    const urlsToTry = [];
    try {
      const parsed = new URL(fbUrl);
      let ref = null;
      const encodedPass = encodeURIComponent(parsed.password);
      if (parsed.username.startsWith('postgres.')) {
        ref = parsed.username.replace('postgres.', '');
      } else if (parsed.hostname.startsWith('db.') && parsed.hostname.includes('supabase')) {
        ref = parsed.hostname.replace('db.', '').replace('.supabase.co', '');
      }
      if (ref) {
        urlsToTry.push(
          `postgresql://postgres.${ref}:${encodedPass}@aws-0-ca-central-1.pooler.supabase.com:6543/postgres`,
          `postgresql://postgres.${ref}:${encodedPass}@aws-0-ca-central-1.pooler.supabase.com:5432/postgres`,
          `postgresql://postgres:${encodedPass}@db.${ref}.supabase.co:5432/postgres`,
          `postgresql://postgres.${ref}:${encodedPass}@${ref}.pooler.supabase.com:6543/postgres`,
          `postgresql://postgres.${ref}:${encodedPass}@${ref}.pooler.supabase.com:5432/postgres`,
        );
      } else {
        urlsToTry.push(fbUrl);
      }
    } catch (e) {
      urlsToTry.push(fbUrl);
    }
    for (const url of urlsToTry) {
      try {
        db.switchPool(url);
        await db.initDatabase();
        dbReady = true;
        lastDbError = null;
        startAutomationEngine(io);
        startContentNotifier(io);
        return res.json({ status: 'connected_via_fallback' });
      } catch (err) {
        lastDbError = err.message;
      }
    }
  }
  res.json({ status: 'failed', error: lastDbError });
});

app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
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

  (async function initWithRetry() {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await db.initDatabase();
        dbReady = true;
        console.log('Database initialized successfully');
        startAutomationEngine(io);
        startContentNotifier(io);
        return;
      } catch (err) {
        lastDbError = err.message;
        console.error(`Database init attempt ${attempt}/3 failed:`, err.message);
        if (attempt < 3) {
          const delay = attempt * 2000;
          console.log(`Retrying in ${delay / 1000}s...`);
          await new Promise(r => setTimeout(r, delay));
        }
      }
    }
    console.error('Primary DB failed after 3 attempts. Trying FALLBACK_DATABASE_URL...');
    const fbUrl = process.env.FALLBACK_DATABASE_URL;
    if (fbUrl) {
      const urlsToTry = [];
      try {
        const parsed = new URL(fbUrl);
        let ref = null;
        const encodedPass = encodeURIComponent(parsed.password);
        if (parsed.username.startsWith('postgres.')) {
          ref = parsed.username.replace('postgres.', '');
        } else if (parsed.hostname.startsWith('db.') && parsed.hostname.includes('supabase')) {
          ref = parsed.hostname.replace('db.', '').replace('.supabase.co', '');
        }
        if (ref) {
          urlsToTry.push(
            `postgresql://postgres.${ref}:${encodedPass}@aws-0-ca-central-1.pooler.supabase.com:6543/postgres`,
            `postgresql://postgres.${ref}:${encodedPass}@aws-0-ca-central-1.pooler.supabase.com:5432/postgres`,
            `postgresql://postgres:${encodedPass}@db.${ref}.supabase.co:5432/postgres`,
            `postgresql://postgres.${ref}:${encodedPass}@${ref}.pooler.supabase.com:6543/postgres`,
            `postgresql://postgres.${ref}:${encodedPass}@${ref}.pooler.supabase.com:5432/postgres`,
          );
        } else {
          urlsToTry.push(fbUrl);
        }
      } catch (e) {
        urlsToTry.push(fbUrl);
      }
      for (const url of urlsToTry) {
        const host = url.replace(/^.*@/, '').replace(/\/.*$/, '');
        console.log(`Trying fallback: ${host}...`);
        try {
          db.switchPool(url);
          await db.initDatabase();
          dbReady = true;
          lastDbError = null;
          console.log('Connected to FALLBACK database successfully via', host);
          startAutomationEngine(io);
          startContentNotifier(io);
          break;
        } catch (err) {
          lastDbError = err.message;
          console.error(`Fallback ${host} failed:`, err.message);
        }
      }
    } else {
      console.error('No FALLBACK_DATABASE_URL set. Server running without DB.');
    }
  })();
});
