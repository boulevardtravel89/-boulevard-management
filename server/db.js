const pg = require('pg');
const bcrypt = require('bcryptjs');

pg.types.setTypeParser(20, parseInt);
pg.types.setTypeParser(1700, parseFloat);

if (!process.env.DATABASE_URL) {
  console.error('FATAL: DATABASE_URL environment variable is not set!');
}

let pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 8000,
  idleTimeoutMillis: 60000,
  max: 10,
});

pool.on('error', (err) => {
  console.error('Database pool error:', err.message);
});

const db = {
  async get(text, params = []) {
    try {
      const result = await pool.query(text, params);
      return result.rows[0] || null;
    } catch (err) {
      console.error('DB query error:', err.message, 'Query:', text.substring(0, 80));
      throw err;
    }
  },
  async all(text, params = []) {
    try {
      const result = await pool.query(text, params);
      return result.rows;
    } catch (err) {
      console.error('DB query error:', err.message, 'Query:', text.substring(0, 80));
      throw err;
    }
  },
  async run(text, params = []) {
    try {
      return await pool.query(text, params);
    } catch (err) {
      console.error('DB query error:', err.message, 'Query:', text.substring(0, 80));
      throw err;
    }
  },
  switchPool(newUrl) {
    const oldPool = pool;
    pool = new pg.Pool({
      connectionString: newUrl,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 60000,
      max: 10,
    });
    pool.on('error', (err) => {
      console.error('Database pool error:', err.message);
    });
    db.pool = pool;
    oldPool.end().catch(() => {});
  }
};

async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('owner', 'moderator', 'sales')),
      phone TEXT,
      avatar_color TEXT DEFAULT '#6366f1',
      is_active BOOLEAN DEFAULT TRUE,
      is_online BOOLEAN DEFAULT FALSE,
      last_seen TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      created_by INTEGER REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS invite_codes (
      id SERIAL PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('moderator', 'sales')),
      used BOOLEAN DEFAULT FALSE,
      used_by INTEGER REFERENCES users(id),
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS clients (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      governorate TEXT,
      destination TEXT,
      service_type TEXT,
      status TEXT DEFAULT 'new' CHECK(status IN ('new', 'contacted', 'interested', 'negotiating', 'booked', 'paid', 'completed', 'cancelled', 'lost')),
      total_amount NUMERIC DEFAULT 0,
      paid_amount NUMERIC DEFAULT 0,
      notes TEXT,
      assigned_to INTEGER REFERENCES users(id),
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS follow_ups (
      id SERIAL PRIMARY KEY,
      client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id),
      follow_up_date DATE NOT NULL,
      reason TEXT,
      notes TEXT,
      is_completed BOOLEAN DEFAULT FALSE,
      completed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      sender_id INTEGER REFERENCES users(id),
      receiver_id INTEGER REFERENCES users(id),
      content TEXT NOT NULL,
      is_read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      action TEXT NOT NULL,
      entity_type TEXT,
      entity_id INTEGER,
      details TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS webauthn_credentials (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      credential_id TEXT UNIQUE NOT NULL,
      public_key TEXT NOT NULL,
      counter BIGINT DEFAULT 0,
      transports TEXT,
      device_name TEXT DEFAULT 'Device',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
      amount NUMERIC NOT NULL,
      payment_method TEXT DEFAULT 'cash',
      payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
      notes TEXT,
      recorded_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS owner_costs (
      id SERIAL PRIMARY KEY,
      client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
      amount NUMERIC NOT NULL,
      description TEXT,
      payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
      notes TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS reactivation_codes (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      code TEXT UNIQUE NOT NULL,
      used BOOLEAN DEFAULT FALSE,
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '24 hours'
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS cashier_entries (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      category TEXT NOT NULL,
      amount NUMERIC NOT NULL,
      description TEXT,
      entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_cashier_user ON cashier_entries(user_id);
    CREATE INDEX IF NOT EXISTS idx_cashier_date ON cashier_entries(entry_date);
    CREATE INDEX IF NOT EXISTS idx_cashier_type ON cashier_entries(type);
    CREATE INDEX IF NOT EXISTS idx_clients_assigned ON clients(assigned_to);
    CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);
    CREATE INDEX IF NOT EXISTS idx_followups_date ON follow_ups(follow_up_date);
    CREATE INDEX IF NOT EXISTS idx_followups_user ON follow_ups(user_id);
    CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
    CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
    CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_log(user_id);
    CREATE INDEX IF NOT EXISTS idx_payments_client ON payments(client_id);
    CREATE INDEX IF NOT EXISTS idx_payments_recorded ON payments(recorded_by);
    CREATE INDEX IF NOT EXISTS idx_owner_costs_client ON owner_costs(client_id);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS automation_rules (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      name_ar TEXT NOT NULL,
      type TEXT NOT NULL,
      config JSONB DEFAULT '{}',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS automation_logs (
      id SERIAL PRIMARY KEY,
      rule_id INTEGER REFERENCES automation_rules(id) ON DELETE CASCADE,
      rule_type TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT,
      target_id INTEGER,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_auto_logs_rule ON automation_logs(rule_id);
    CREATE INDEX IF NOT EXISTS idx_auto_logs_created ON automation_logs(created_at);
  `);

  try {
    const hasRules = await db.get('SELECT id FROM automation_rules LIMIT 1');
    if (!hasRules) {
      await db.run(`INSERT INTO automation_rules (name, name_ar, type, config, is_active) VALUES
        ('Auto Follow-up for New Clients', 'متابعة تلقائية للعملاء الجدد', 'auto_followup_new', '{"days_after": 2, "reason_ar": "متابعة تلقائية", "reason_en": "Auto follow-up"}', true),
        ('Payment Overdue Alert', 'تنبيه تأخر الدفع', 'payment_overdue', '{"days_overdue": 7}', true),
        ('Submission Date Reminder', 'تذكير موعد التسليم', 'submission_reminder', '{"days_before": 5}', true),
        ('Daily Summary Report', 'تقرير يومي', 'daily_summary', '{"hour": 9}', true),
        ('Auto Client Assignment', 'توزيع تلقائي للعملاء', 'auto_assign', '{"method": "round_robin"}', false),
        ('Welcome Message to New Employees', 'رسالة ترحيب للموظفين الجدد', 'welcome_message', '{}', true),
        ('Inactive Client Alert', 'تنبيه العملاء غير النشطين', 'inactive_client', '{"days_inactive": 14}', true),
        ('Follow-up Completion Tracker', 'متابعة إتمام المهام', 'followup_completion', '{"alert_hour": 18}', false)
      `);
    }
  } catch(e) { console.error('Seed automation rules:', e.message); }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS scheduled_posts (
        id SERIAL PRIMARY KEY,
        title TEXT,
        caption TEXT,
        platforms TEXT NOT NULL DEFAULT 'instagram',
        media_type TEXT NOT NULL DEFAULT 'video' CHECK(media_type IN ('video', 'image', 'carousel')),
        media_url TEXT,
        file_name TEXT,
        thumbnail_url TEXT,
        scheduled_at TIMESTAMPTZ NOT NULL,
        status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled', 'publishing', 'published', 'failed')),
        publish_result TEXT,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        published_at TIMESTAMPTZ
      );
      CREATE INDEX IF NOT EXISTS idx_scheduled_posts_status ON scheduled_posts(status);
      CREATE INDEX IF NOT EXISTS idx_scheduled_posts_scheduled ON scheduled_posts(scheduled_at);
    `);
  } catch(e) { console.error('scheduled_posts migration:', e.message); }

  try {
    await pool.query(`
      ALTER TABLE scheduled_posts ADD COLUMN IF NOT EXISTS channel VARCHAR(20) NOT NULL DEFAULT 'personal';
      CREATE INDEX IF NOT EXISTS idx_scheduled_posts_channel ON scheduled_posts(channel);
      ALTER TABLE scheduled_posts DROP CONSTRAINT IF EXISTS scheduled_posts_status_check;
      ALTER TABLE scheduled_posts ADD CONSTRAINT scheduled_posts_status_check CHECK(status IN ('scheduled', 'ready', 'publishing', 'published', 'failed'));
    `);
  } catch(e) { console.error('scheduled_posts channel migration:', e.message); }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS social_connections (
        id SERIAL PRIMARY KEY,
        channel VARCHAR(20) NOT NULL DEFAULT 'personal',
        platform VARCHAR(20) NOT NULL,
        app_id TEXT,
        app_secret TEXT,
        access_token TEXT,
        token_expiry TIMESTAMPTZ,
        page_id TEXT,
        page_name TEXT,
        instagram_id TEXT,
        instagram_username TEXT,
        status VARCHAR(20) NOT NULL DEFAULT 'disconnected' CHECK(status IN ('disconnected', 'connected', 'expired', 'error')),
        config JSONB DEFAULT '{}',
        connected_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_social_connections_channel_platform ON social_connections(channel, platform);
    `);
  } catch(e) { console.error('social_connections migration:', e.message); }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS client_registry (
        id SERIAL PRIMARY KEY,
        client_id INTEGER,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        governorate TEXT,
        destination TEXT,
        service_type TEXT,
        registered_by INTEGER REFERENCES users(id),
        assigned_to INTEGER REFERENCES users(id),
        registered_at TIMESTAMPTZ DEFAULT NOW(),
        notes TEXT
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_client_registry_phone ON client_registry(phone);
    `);

    const registryCount = await db.get('SELECT COUNT(*) as cnt FROM client_registry');
    if (parseInt(registryCount.cnt) === 0) {
      const existingClients = await db.all(`
        SELECT c.id, c.name, c.phone, c.governorate, c.destination, c.service_type,
               c.created_by, c.assigned_to, c.created_at, c.notes
        FROM clients c WHERE c.phone IS NOT NULL AND c.phone != ''
      `);
      for (const c of existingClients) {
        try {
          await db.run(
            `INSERT INTO client_registry (client_id, name, phone, governorate, destination, service_type, registered_by, assigned_to, registered_at, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             ON CONFLICT (phone) DO NOTHING`,
            [c.id, c.name, c.phone, c.governorate, c.destination, c.service_type, c.created_by, c.assigned_to, c.created_at, c.notes]
          );
        } catch(e) {}
      }
    }
  } catch(e) { console.error('client_registry migration:', e.message); }

  const existingOwner = await db.get('SELECT id FROM users WHERE role = $1', ['owner']);
  if (!existingOwner) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    await db.run(
      'INSERT INTO users (name, email, password, role, avatar_color) VALUES ($1, $2, $3, $4, $5)',
      ['Boulevard Travels', 'admin@boulevard.com', hashedPassword, 'owner', '#6366f1']
    );
  } else {
    await db.run("UPDATE users SET name = 'Boulevard Travels' WHERE id = $1 AND name = 'Boulevard Admin'", [existingOwner.id]);
  }

  try { await pool.query("ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'cash'"); } catch(e) {}

  await pool.query(`
    CREATE TABLE IF NOT EXISTS social_conversations (
      id SERIAL PRIMARY KEY,
      platform TEXT NOT NULL CHECK(platform IN ('whatsapp', 'messenger', 'instagram')),
      platform_contact_id TEXT NOT NULL,
      contact_name TEXT,
      contact_phone TEXT,
      contact_profile_pic TEXT,
      last_message TEXT,
      last_message_at TIMESTAMPTZ,
      unread_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'open' CHECK(status IN ('open', 'assigned', 'closed')),
      assigned_to INTEGER REFERENCES users(id),
      client_id INTEGER REFERENCES clients(id),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(platform, platform_contact_id)
    );

    CREATE TABLE IF NOT EXISTS social_messages (
      id SERIAL PRIMARY KEY,
      conversation_id INTEGER REFERENCES social_conversations(id) ON DELETE CASCADE,
      platform_message_id TEXT,
      direction TEXT NOT NULL CHECK(direction IN ('incoming', 'outgoing')),
      content TEXT,
      message_type TEXT DEFAULT 'text',
      media_url TEXT,
      sent_by INTEGER REFERENCES users(id),
      is_read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS quick_replies (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_social_conv_platform ON social_conversations(platform);
    CREATE INDEX IF NOT EXISTS idx_social_conv_assigned ON social_conversations(assigned_to);
    CREATE INDEX IF NOT EXISTS idx_social_conv_status ON social_conversations(status);
    CREATE INDEX IF NOT EXISTS idx_social_msg_conv ON social_messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_social_msg_created ON social_messages(created_at);
  `);

  await db.run("UPDATE users SET name = 'Ahmed' WHERE LOWER(TRIM(name)) IN ('ahmed eid salem', 'احمد عيد سالم')");
  await db.run("UPDATE users SET is_active = TRUE WHERE name = 'Doha Hani' AND role = 'sales'");
  try { await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS photo TEXT"); } catch(e) {}

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS auto_replies (
        id SERIAL PRIMARY KEY,
        keywords TEXT NOT NULL,
        response TEXT NOT NULL,
        destination TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        platforms TEXT DEFAULT 'whatsapp,messenger,instagram',
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS whatsapp_numbers (
        id SERIAL PRIMARY KEY,
        phone_number TEXT NOT NULL UNIQUE,
        label TEXT NOT NULL,
        employee_id INTEGER REFERENCES users(id),
        phone_number_id TEXT,
        access_token TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      ALTER TABLE social_conversations ADD COLUMN IF NOT EXISTS whatsapp_number_id INTEGER REFERENCES whatsapp_numbers(id);
    `);
  } catch(e) { console.error('Auto-reply/WA numbers migration:', e.message); }

  try { await pool.query("ALTER TABLE clients ADD COLUMN IF NOT EXISTS submission_date DATE"); } catch(e) {}

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS service_prices (
        id SERIAL PRIMARY KEY,
        country TEXT NOT NULL,
        service_name TEXT NOT NULL,
        cost_price NUMERIC NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'EGP',
        exchange_rate NUMERIC NOT NULL DEFAULT 1,
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(country, service_name)
      );
      CREATE INDEX IF NOT EXISTS idx_service_prices_lookup ON service_prices(country, service_name);
    `);
  } catch(e) { console.error('service_prices migration:', e.message); }
  try { await pool.query("ALTER TABLE service_prices ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'EGP'"); } catch(e) {}
  try { await pool.query("ALTER TABLE service_prices ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC NOT NULL DEFAULT 1"); } catch(e) {}
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS selling_prices (
        id SERIAL PRIMARY KEY,
        country TEXT NOT NULL,
        service_name TEXT NOT NULL,
        price NUMERIC NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'EGP',
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(country, service_name)
      );
    `);
  } catch(e) { console.error('selling_prices migration:', e.message); }
  try { await pool.query("ALTER TABLE selling_prices ADD COLUMN IF NOT EXISTS corporate_price NUMERIC NOT NULL DEFAULT 0"); } catch(e) {}

  // Convert all foreign currency prices to EGP
  try {
    await pool.query(`
      UPDATE service_prices
      SET cost_price = ROUND(cost_price * exchange_rate),
          currency = 'EGP',
          exchange_rate = 1,
          updated_at = NOW()
      WHERE currency != 'EGP' AND exchange_rate > 1 AND cost_price > 0
    `);
    await pool.query(`
      UPDATE service_prices SET currency = 'EGP', exchange_rate = 1 WHERE currency != 'EGP'
    `);
  } catch(e) { console.error('currency conversion migration:', e.message); }
  // Convert selling_prices foreign currency to EGP using exchange rates
  try {
    const rates = { 'AED': 15.30, 'SAR': 13.30, 'BHD': 132.50, 'OMR': 129.80, 'QAR': 13.70, 'USD': 50.00, 'EUR': 55.00 };
    for (const [cur, rate] of Object.entries(rates)) {
      await pool.query(
        `UPDATE selling_prices SET price = ROUND(price * $1), currency = 'EGP' WHERE currency = $2 AND price > 0`,
        [rate, cur]
      );
    }
    await pool.query(`UPDATE selling_prices SET currency = 'EGP' WHERE currency != 'EGP'`);
  } catch(e) { console.error('selling_prices currency conversion:', e.message); }

  // Fix payment amount 60 -> 60000 (data entry issue)
  try {
    const fixed = await pool.query(`UPDATE payments SET amount = 60000 WHERE amount = 60`);
    if (fixed.rowCount > 0) console.log(`Fixed ${fixed.rowCount} payment(s): 60 -> 60000`);
  } catch(e) { console.error('Fix payment amount:', e.message); }

  try {
    await pool.query(`
      UPDATE clients SET submission_date = (SELECT MIN(p.payment_date) FROM payments p WHERE p.client_id = clients.id)
      WHERE submission_date IS NULL AND paid_amount > 0
    `);
  } catch(e) {}

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS phone_contacts (
        id SERIAL PRIMARY KEY,
        phone VARCHAR(30) NOT NULL,
        message_id INTEGER,
        chat_user_id INTEGER,
        contacted_by INTEGER REFERENCES users(id),
        status VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','done')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        contacted_at TIMESTAMPTZ
      );
      CREATE INDEX IF NOT EXISTS idx_phone_contacts_phone ON phone_contacts(phone);
      CREATE INDEX IF NOT EXISTS idx_phone_contacts_status ON phone_contacts(status);
    `);
  } catch(e) { console.error('phone_contacts migration:', e.message); }

  try {
    await pool.query(`ALTER TABLE phone_contacts DROP CONSTRAINT IF EXISTS phone_contacts_status_check`);
    await pool.query(`ALTER TABLE phone_contacts ADD CONSTRAINT phone_contacts_status_check CHECK(status IN ('pending','done','no'))`);
  } catch(e) {}

  try {
    await pool.query(`ALTER TABLE messages ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ`);
  } catch(e) {}

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS group_message_reads (
        id SERIAL PRIMARY KEY,
        message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        read_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(message_id, user_id)
      );
      CREATE INDEX IF NOT EXISTS idx_gmr_message ON group_message_reads(message_id);
      CREATE INDEX IF NOT EXISTS idx_gmr_user ON group_message_reads(user_id);
    `);
  } catch(e) {}

  try {
    await pool.query("UPDATE clients SET phone = REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), E'\\u00A0', '') WHERE phone ~ '[\\s\\-]'");
  } catch(e) {}

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS receipts (
        id SERIAL PRIMARY KEY,
        client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
        amount NUMERIC NOT NULL DEFAULT 0,
        image_data TEXT NOT NULL,
        payment_method TEXT,
        uploaded_by INTEGER REFERENCES users(id),
        client_name TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_receipts_client ON receipts(client_id);
      CREATE INDEX IF NOT EXISTS idx_receipts_created ON receipts(created_at);
      CREATE INDEX IF NOT EXISTS idx_receipts_uploaded_by ON receipts(uploaded_by);
    `);
  } catch(e) { console.error('receipts migration:', e.message); }

  try {
    const dupeUser = await db.get("SELECT id FROM users WHERE LOWER(TRIM(name)) = 'doha hani' AND role = 'sales' AND name != 'Doha Hani'");
    if (dupeUser) {
      const dupeId = dupeUser.id;
      await db.run("DELETE FROM webauthn_credentials WHERE user_id = $1", [dupeId]);
      await db.run("DELETE FROM follow_ups WHERE user_id = $1", [dupeId]);
      await db.run("DELETE FROM activity_log WHERE user_id = $1", [dupeId]);
      await db.run("DELETE FROM messages WHERE sender_id = $1 OR receiver_id = $1", [dupeId]);
      await db.run("UPDATE clients SET assigned_to = NULL WHERE assigned_to = $1", [dupeId]);
      await db.run("UPDATE clients SET created_by = NULL WHERE created_by = $1", [dupeId]);
      await db.run("UPDATE invite_codes SET used_by = NULL WHERE used_by = $1", [dupeId]);
      await db.run("UPDATE invite_codes SET created_by = NULL WHERE created_by = $1", [dupeId]);
      await db.run("DELETE FROM reactivation_codes WHERE user_id = $1", [dupeId]);
      await db.run("DELETE FROM users WHERE id = $1", [dupeId]);
    }
  } catch (e) { console.error('Cleanup doha hani error:', e.message); }
}

db.initDatabase = initDatabase;
db.pool = pool;

module.exports = db;
