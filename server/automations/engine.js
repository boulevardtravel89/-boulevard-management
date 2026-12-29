const db = require('../db');

let ioRef = null;

async function logAction(ruleId, ruleType, action, details, targetId) {
  try {
    await db.run(
      'INSERT INTO automation_logs (rule_id, rule_type, action, details, target_id) VALUES ($1, $2, $3, $4, $5)',
      [ruleId, ruleType, action, details, targetId]
    );
  } catch (e) {
    console.error('Automation log error:', e.message);
  }
}

async function alreadyLoggedToday(ruleId, targetId) {
  const existing = await db.get(
    'SELECT id FROM automation_logs WHERE rule_id = $1 AND target_id = $2 AND created_at >= CURRENT_DATE',
    [ruleId, targetId]
  );
  return !!existing;
}

async function getOwnerIds() {
  const owners = await db.all("SELECT id FROM users WHERE role = 'owner' AND is_active = TRUE");
  return owners.map(o => o.id);
}

async function sendOwnerNotification(ownerId, content) {
  try {
    await db.run(
      'INSERT INTO messages (sender_id, receiver_id, content) VALUES ($1, $1, $2)',
      [ownerId, content]
    );
  } catch (e) {
    console.error('Send owner notification error:', e.message);
  }
}

async function runAutoFollowupNew(rule) {
  const config = rule.config || {};
  const daysAfter = config.days_after || 2;

  const clients = await db.all(`
    SELECT c.id, c.name, c.assigned_to
    FROM clients c
    WHERE c.status IN ('new', 'contacted')
      AND c.created_at <= NOW() - INTERVAL '1 day' * $1
      AND c.assigned_to IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM follow_ups f WHERE f.client_id = c.id AND f.is_completed = FALSE
      )
      AND NOT EXISTS (
        SELECT 1 FROM follow_ups f WHERE f.client_id = c.id AND f.created_at >= CURRENT_DATE - INTERVAL '7 days'
      )
  `, [daysAfter]);

  let count = 0;
  for (const client of clients) {
    if (await alreadyLoggedToday(rule.id, client.id)) continue;

    await db.run(
      `INSERT INTO follow_ups (client_id, user_id, follow_up_date, reason, notes)
       VALUES ($1, $2, CURRENT_DATE + 1, $3, $4)`,
      [client.id, client.assigned_to, config.reason_ar || 'متابعة تلقائية', 'تم إنشاؤها تلقائياً بواسطة نظام الأتمتة']
    );
    await logAction(rule.id, rule.type, 'created_followup', `Auto follow-up created for client: ${client.name}`, client.id);
    count++;
  }
  return { action: 'auto_followup_new', created: count };
}

async function runPaymentOverdue(rule) {
  const config = rule.config || {};
  const daysOverdue = config.days_overdue || 7;

  const clients = await db.all(`
    SELECT c.id, c.name, c.total_amount, c.paid_amount,
      COALESCE(
        (SELECT MAX(p.payment_date) FROM payments p WHERE p.client_id = c.id),
        c.created_at::date
      ) as last_date
    FROM clients c
    WHERE c.total_amount > 0
      AND c.paid_amount < c.total_amount
      AND c.status NOT IN ('completed', 'cancelled', 'lost')
      AND COALESCE(
        (SELECT MAX(p.payment_date) FROM payments p WHERE p.client_id = c.id),
        c.created_at::date
      ) <= CURRENT_DATE - $1
  `, [daysOverdue]);

  const ownerIds = await getOwnerIds();
  let count = 0;

  for (const client of clients) {
    if (await alreadyLoggedToday(rule.id, client.id)) continue;

    const remaining = client.total_amount - client.paid_amount;
    const msg = `⚠️ تنبيه تأخر دفع: العميل "${client.name}" - المتبقي: ${Math.round(remaining).toLocaleString('en-US')} ج.م`;

    for (const ownerId of ownerIds) {
      await sendOwnerNotification(ownerId, msg);
    }
    await logAction(rule.id, rule.type, 'payment_overdue_alert', `Payment overdue for ${client.name}, remaining: ${remaining}`, client.id);
    count++;
  }
  return { action: 'payment_overdue', alerts: count };
}

async function runSubmissionReminder(rule) {
  const config = rule.config || {};
  const daysBefore = config.days_before || 5;

  const clients = await db.all(`
    SELECT c.id, c.name, c.submission_date, c.paid_amount, c.total_amount
    FROM clients c
    WHERE c.submission_date IS NOT NULL
      AND c.submission_date BETWEEN CURRENT_DATE AND CURRENT_DATE + $1
      AND c.paid_amount < c.total_amount
      AND c.status NOT IN ('completed', 'cancelled', 'lost')
  `, [daysBefore]);

  const ownerIds = await getOwnerIds();
  let count = 0;

  for (const client of clients) {
    if (await alreadyLoggedToday(rule.id, client.id)) continue;

    const daysLeft = Math.ceil((new Date(client.submission_date) - new Date()) / (1000 * 60 * 60 * 24));
    const msg = `📅 تذكير: موعد تسليم العميل "${client.name}" بعد ${daysLeft} يوم - المتبقي: ${Math.round(client.total_amount - client.paid_amount).toLocaleString('en-US')} ج.م`;

    for (const ownerId of ownerIds) {
      await sendOwnerNotification(ownerId, msg);
    }
    await logAction(rule.id, rule.type, 'submission_reminder', `Submission in ${daysLeft} days for ${client.name}`, client.id);
    count++;
  }
  return { action: 'submission_reminder', alerts: count };
}

async function runDailySummary(rule) {
  const config = rule.config || {};
  const targetHour = config.hour || 9;
  const now = new Date();
  const currentHour = now.getUTCHours();

  if (currentHour !== targetHour) return { action: 'daily_summary', skipped: true, reason: 'not_target_hour' };

  const alreadyRan = await db.get(
    "SELECT id FROM automation_logs WHERE rule_id = $1 AND action = 'daily_summary_sent' AND created_at >= CURRENT_DATE",
    [rule.id]
  );
  if (alreadyRan) return { action: 'daily_summary', skipped: true, reason: 'already_ran' };

  const newClients = await db.get('SELECT COUNT(*) as count FROM clients WHERE created_at >= CURRENT_DATE');
  const payments = await db.get('SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM payments WHERE payment_date = CURRENT_DATE');
  const followupsCompleted = await db.get('SELECT COUNT(*) as count FROM follow_ups WHERE follow_up_date = CURRENT_DATE AND is_completed = TRUE');
  const followupsPending = await db.get('SELECT COUNT(*) as count FROM follow_ups WHERE follow_up_date <= CURRENT_DATE AND is_completed = FALSE');
  const followupsOverdue = await db.get('SELECT COUNT(*) as count FROM follow_ups WHERE follow_up_date < CURRENT_DATE AND is_completed = FALSE');
  const activeClients = await db.get("SELECT COUNT(*) as count FROM clients WHERE status NOT IN ('completed', 'cancelled', 'lost')");

  const ownerIds = await getOwnerIds();
  const ownerId = ownerIds[0];
  if (!ownerId) return { action: 'daily_summary', skipped: true, reason: 'no_owner' };

  const summary = `📊 التقرير اليومي - ${now.toLocaleDateString('en-GB')}

🆕 عملاء جدد: ${newClients.count}
💰 مدفوعات اليوم: ${payments.count} (${Math.round(payments.total).toLocaleString('en-US')} ج.م)
✅ متابعات مكتملة: ${followupsCompleted.count}
⏳ متابعات معلقة: ${followupsPending.count}${parseInt(followupsOverdue.count) > 0 ? ` (${followupsOverdue.count} متأخرة)` : ''}
👥 عملاء نشطين: ${activeClients.count}`;

  await db.run(
    'INSERT INTO messages (sender_id, receiver_id, content) VALUES ($1, NULL, $2)',
    [ownerId, summary]
  );

  await logAction(rule.id, rule.type, 'daily_summary_sent', summary, null);
  return { action: 'daily_summary', sent: true };
}

async function runAutoAssign(rule) {
  const unassigned = await db.all(
    "SELECT id, name FROM clients WHERE assigned_to IS NULL AND status NOT IN ('completed', 'cancelled', 'lost') ORDER BY created_at ASC"
  );
  if (unassigned.length === 0) return { action: 'auto_assign', assigned: 0 };

  const salesUsers = await db.all("SELECT id, name FROM users WHERE role = 'sales' AND is_active = TRUE ORDER BY id ASC");
  if (salesUsers.length === 0) return { action: 'auto_assign', assigned: 0, reason: 'no_sales_users' };

  const lastAssigned = await db.get(
    "SELECT details FROM automation_logs WHERE rule_type = 'auto_assign' ORDER BY created_at DESC LIMIT 1"
  );
  let lastIdx = -1;
  if (lastAssigned && lastAssigned.details) {
    const match = lastAssigned.details.match(/idx:(\d+)/);
    if (match) lastIdx = parseInt(match[1]);
  }

  let count = 0;
  for (const client of unassigned) {
    if (await alreadyLoggedToday(rule.id, client.id)) continue;

    lastIdx = (lastIdx + 1) % salesUsers.length;
    const assignee = salesUsers[lastIdx];

    await db.run('UPDATE clients SET assigned_to = $1, updated_at = NOW() WHERE id = $2', [assignee.id, client.id]);
    await logAction(rule.id, rule.type, 'client_assigned', `${client.name} assigned to ${assignee.name} idx:${lastIdx}`, client.id);
    count++;
  }
  return { action: 'auto_assign', assigned: count };
}

async function runInactiveClient(rule) {
  const config = rule.config || {};
  const daysInactive = config.days_inactive || 14;

  const clients = await db.all(`
    SELECT c.id, c.name, c.status, c.updated_at
    FROM clients c
    WHERE c.status NOT IN ('completed', 'cancelled', 'lost')
      AND c.updated_at < NOW() - INTERVAL '1 day' * $1
  `, [daysInactive]);

  const ownerIds = await getOwnerIds();
  let count = 0;

  for (const client of clients) {
    if (await alreadyLoggedToday(rule.id, client.id)) continue;

    const days = Math.floor((Date.now() - new Date(client.updated_at).getTime()) / (1000 * 60 * 60 * 24));
    const msg = `💤 عميل غير نشط: "${client.name}" - آخر تحديث من ${days} يوم`;

    for (const ownerId of ownerIds) {
      await sendOwnerNotification(ownerId, msg);
    }
    await logAction(rule.id, rule.type, 'inactive_alert', `${client.name} inactive for ${days} days`, client.id);
    count++;
  }
  return { action: 'inactive_client', alerts: count };
}

async function runFollowupCompletion(rule) {
  const config = rule.config || {};
  const alertHour = config.alert_hour || 18;
  const now = new Date();
  if (now.getUTCHours() !== alertHour) return { action: 'followup_completion', skipped: true };

  const alreadyRan = await db.get(
    "SELECT id FROM automation_logs WHERE rule_id = $1 AND action = 'followup_reminder_sent' AND created_at >= CURRENT_DATE",
    [rule.id]
  );
  if (alreadyRan) return { action: 'followup_completion', skipped: true, reason: 'already_ran' };

  const pending = await db.all(`
    SELECT f.user_id, u.name as user_name, COUNT(*) as total,
      SUM(CASE WHEN f.follow_up_date < CURRENT_DATE THEN 1 ELSE 0 END) as overdue
    FROM follow_ups f
    JOIN users u ON f.user_id = u.id
    WHERE f.follow_up_date <= CURRENT_DATE AND f.is_completed = FALSE
    GROUP BY f.user_id, u.name
  `);

  const ownerIds = await getOwnerIds();
  let count = 0;

  for (const item of pending) {
    const overdueText = parseInt(item.overdue) > 0 ? ` (${item.overdue} متأخرة)` : '';
    const msg = `⚠️ تذكير: ${item.user_name} لديه ${item.total} متابعات معلقة${overdueText}`;
    for (const ownerId of ownerIds) {
      await sendOwnerNotification(ownerId, msg);
    }
    count++;
  }

  if (count > 0) {
    await logAction(rule.id, rule.type, 'followup_reminder_sent', `Sent reminders to ${count} users with pending followups`, null);
  }
  return { action: 'followup_completion', users_notified: count };
}

const RUNNERS = {
  auto_followup_new: runAutoFollowupNew,
  payment_overdue: runPaymentOverdue,
  submission_reminder: runSubmissionReminder,
  daily_summary: runDailySummary,
  auto_assign: runAutoAssign,
  inactive_client: runInactiveClient,
  followup_completion: runFollowupCompletion,
};

async function runSingleRule(rule, io) {
  const runner = RUNNERS[rule.type];
  if (!runner) return { skipped: true, reason: 'unknown_type' };
  try {
    return await runner(rule, io);
  } catch (err) {
    console.error(`Automation rule ${rule.type} error:`, err.message);
    return { error: err.message };
  }
}

async function runAllRules() {
  try {
    const rules = await db.all('SELECT * FROM automation_rules WHERE is_active = TRUE');
    for (const rule of rules) {
      if (rule.type === 'welcome_message') continue;
      await runSingleRule(rule, ioRef);
    }
  } catch (err) {
    console.error('Automation engine error:', err.message);
  }
}

function startAutomationEngine(io) {
  ioRef = io;
  console.log('Automation engine started (30-min interval)');
  setTimeout(() => runAllRules(), 30000);
  setInterval(() => runAllRules(), 30 * 60 * 1000);
}

module.exports = { startAutomationEngine, runSingleRule };
