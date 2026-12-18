const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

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

app.get('/api/health', (req, res) => res.json({ ok: true }));

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

const PORT = process.env.PORT || 3001;

async function startWithRetry(maxRetries = 5) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await db.initDatabase();
      server.listen(PORT, () => {
        console.log(`Boulevard Management Server running on port ${PORT}`);
        startAutomationEngine(io);
        startContentNotifier(io);
        if (process.env.RENDER_EXTERNAL_URL) {
          const url = process.env.RENDER_EXTERNAL_URL + '/api/health';
          setInterval(() => {
            require('https').get(url, () => {}).on('error', () => {});
          }, 14 * 60 * 1000);
        }
      });
      return;
    } catch (err) {
      console.error(`Database init attempt ${attempt}/${maxRetries} failed:`, err.message);
      if (attempt < maxRetries) {
        const delay = attempt * 3000;
        console.log(`Retrying in ${delay / 1000}s...`);
        await new Promise(r => setTimeout(r, delay));
      } else {
        console.error('All database connection attempts failed, exiting.');
        process.exit(1);
      }
    }
  }
}

startWithRetry();
