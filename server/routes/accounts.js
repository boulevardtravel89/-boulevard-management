const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { broadcastDataChanged } = require('../socket');

router.get('/summary', authenticate, async (req, res) => {
  try {
    const { user } = req;
    let employees;

    if (user.role === 'owner') {
      employees = await db.all(
        `SELECT id, name, avatar_color, role FROM users WHERE role IN ('sales','moderator') AND is_active = true ORDER BY name`
      );
      employees.unshift({ id: user.id, name: user.name, avatar_color: user.avatar_color, role: 'owner' });
    } else {
      employees = [{ id: user.id, name: user.name, avatar_color: user.avatar_color, role: user.role }];
    }

    const result = [];

    for (const emp of employees) {
      const clients = await db.all(
        `SELECT c.id, c.name, c.phone, c.destination, c.service_type, c.total_amount,
                COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.client_id = c.id), 0) as paid_amount
         FROM clients c
         WHERE c.assigned_to = $1 OR c.created_by = $1
         ORDER BY c.created_at DESC`,
        [emp.id]
      );

      const seen = new Set();
      const uniqueClients = clients.filter(c => {
        if (seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
      });

      const totalRevenue = uniqueClients.reduce((s, c) => s + (c.total_amount || 0), 0);
      const totalPaid = uniqueClients.reduce((s, c) => s + c.paid_amount, 0);
      const totalRemaining = totalRevenue - totalPaid;

      result.push({
        employee: emp,
        clients: uniqueClients.map(c => ({
          ...c,
          remaining: (c.total_amount || 0) - c.paid_amount,
        })),
        totals: { totalRevenue, totalPaid, totalRemaining, clientCount: uniqueClients.length },
      });
    }

    res.json({ accounts: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/payments/:clientId', authenticate, async (req, res) => {
  try {
    const { user } = req;
    const { clientId } = req.params;

    if (user.role !== 'owner') {
      const client = await db.get(
        'SELECT id FROM clients WHERE id = $1 AND (assigned_to = $2 OR created_by = $2)',
        [clientId, user.id]
      );
      if (!client) return res.status(403).json({ error: 'Access denied' });
    }

    const payments = await db.all(
      `SELECT p.*, u.name as recorded_by_name
       FROM payments p LEFT JOIN users u ON p.recorded_by = u.id
       WHERE p.client_id = $1 ORDER BY p.payment_date DESC, p.created_at DESC`,
      [clientId]
    );

    const client = await db.get(
      'SELECT id, name, total_amount FROM clients WHERE id = $1',
      [clientId]
    );

    res.json({ payments, client });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/payments', authenticate, async (req, res) => {
  try {
    const { client_id, amount, payment_date, payment_method, notes } = req.body;
    const { user } = req;

    if (!client_id || !amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid payment data' });
    }

    if (user.role !== 'owner') {
      const client = await db.get(
        'SELECT id FROM clients WHERE id = $1 AND (assigned_to = $2 OR created_by = $2)',
        [client_id, user.id]
      );
      if (!client) return res.status(403).json({ error: 'Access denied' });
    }

    const payment = await db.get(
      `INSERT INTO payments (client_id, amount, payment_method, payment_date, notes, recorded_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [client_id, amount, payment_method || 'cash', payment_date || new Date().toISOString().split('T')[0], notes || '', user.id]
    );

    const totalPaid = await db.get(
      'SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE client_id = $1',
      [client_id]
    );
    await db.run(
      'UPDATE clients SET paid_amount = $1, updated_at = NOW(), submission_date = COALESCE(submission_date, $2) WHERE id = $3',
      [totalPaid.total, payment.payment_date, client_id]
    );

    broadcastDataChanged('accounts', 'create', req.user.id);
    res.json({ payment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/payments/:paymentId', authenticate, async (req, res) => {
  try {
    const { user } = req;
    const { paymentId } = req.params;

    const payment = await db.get('SELECT * FROM payments WHERE id = $1', [paymentId]);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    if (user.role !== 'owner' && payment.recorded_by !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await db.run('DELETE FROM payments WHERE id = $1', [paymentId]);

    const totalPaid = await db.get(
      'SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE client_id = $1',
      [payment.client_id]
    );
    await db.run(
      'UPDATE clients SET paid_amount = $1, updated_at = NOW() WHERE id = $2',
      [totalPaid.total, payment.client_id]
    );

    broadcastDataChanged('accounts', 'delete', req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === Owner Private Costs (only owner) ===

router.get('/owner-summary', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    const employees = await db.all(
      `SELECT id, name, avatar_color, role FROM users WHERE is_active = true ORDER BY CASE WHEN role='owner' THEN 0 ELSE 1 END, name`
    );

    const servicePrices = await db.all('SELECT country, service_name, cost_price, currency, exchange_rate FROM service_prices');
    const priceMap = {};
    const serviceOnlyMap = {};
    const countryRateMap = {};
    for (const sp of servicePrices) {
      const egpCost = sp.currency === 'EGP' ? sp.cost_price : sp.cost_price * (sp.exchange_rate || 1);
      priceMap[`${sp.country}|||${sp.service_name}`] = egpCost;
      if (!serviceOnlyMap[sp.service_name]) serviceOnlyMap[sp.service_name] = egpCost;
      if (sp.currency && sp.currency !== 'EGP' && sp.exchange_rate > 1) {
        countryRateMap[sp.country] = sp.exchange_rate;
      }
    }

    const byEmployee = [];
    for (const emp of employees) {
      const clients = await db.all(`
        SELECT c.id, c.name, c.phone, c.destination, c.service_type, c.total_amount,
          COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.client_id = c.id), 0) as client_paid,
          COALESCE((SELECT SUM(oc.amount) FROM owner_costs oc WHERE oc.client_id = c.id), 0) as extra_costs
        FROM clients c
        WHERE c.assigned_to = $1 OR c.created_by = $1
        ORDER BY c.created_at DESC
      `, [emp.id]);

      const seen = new Set();
      const unique = clients.filter(c => { if (seen.has(c.id)) return false; seen.add(c.id); return true; });

      const data = unique.map(c => {
        const serviceCostEgp = priceMap[`${c.destination}|||${c.service_type}`] || serviceOnlyMap[c.service_type] || 0;
        const totalCost = serviceCostEgp + c.extra_costs;
        const rawSellPrice = c.total_amount || 0;
        const rate = countryRateMap[c.destination] || 1;
        const sellPriceEgp = rawSellPrice * rate;
        const hasPaid = c.client_paid > 0;
        const hasServiceCost = serviceCostEgp > 0;
        const canCalcProfit = hasPaid && hasServiceCost && sellPriceEgp > 0;
        return {
          ...c,
          service_cost: serviceCostEgp,
          owner_cost: totalCost,
          sell_price_egp: sellPriceEgp,
          exchange_rate: rate,
          client_remaining: rawSellPrice > 0 ? sellPriceEgp - c.client_paid : 0,
          profit: canCalcProfit ? sellPriceEgp - totalCost : 0,
          can_calc_profit: canCalcProfit,
        };
      });

      if (data.length === 0) continue;

      const calculable = data.filter(c => c.can_calc_profit);
      byEmployee.push({
        employee: emp,
        clients: data,
        totals: {
          totalServiceCost: data.reduce((s, c) => s + (c.total_amount || 0), 0),
          totalClientPaid: data.reduce((s, c) => s + c.client_paid, 0),
          totalClientRemaining: data.reduce((s, c) => s + c.client_remaining, 0),
          totalOwnerCost: calculable.reduce((s, c) => s + c.owner_cost, 0),
          totalProfit: calculable.reduce((s, c) => s + c.profit, 0),
          clientCount: data.length,
        },
      });
    }

    const grandTotals = {
      totalServiceCost: byEmployee.reduce((s, e) => s + e.totals.totalServiceCost, 0),
      totalClientPaid: byEmployee.reduce((s, e) => s + e.totals.totalClientPaid, 0),
      totalClientRemaining: byEmployee.reduce((s, e) => s + e.totals.totalClientRemaining, 0),
      totalOwnerCost: byEmployee.reduce((s, e) => s + e.totals.totalOwnerCost, 0),
      totalProfit: byEmployee.reduce((s, e) => s + e.totals.totalProfit, 0),
      totalClients: byEmployee.reduce((s, e) => s + e.totals.clientCount, 0),
    };

    res.json({ byEmployee, grandTotals });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/owner-costs/:clientId', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    const costs = await db.all(
      'SELECT * FROM owner_costs WHERE client_id = $1 ORDER BY payment_date DESC, created_at DESC',
      [req.params.clientId]
    );
    const client = await db.get('SELECT id, name, total_amount FROM clients WHERE id = $1', [req.params.clientId]);
    res.json({ costs, client });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/owner-costs', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    const { client_id, amount, description, payment_date, notes } = req.body;
    if (!client_id || !amount || amount <= 0) return res.status(400).json({ error: 'Invalid data' });

    const cost = await db.get(
      `INSERT INTO owner_costs (client_id, amount, description, payment_date, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [client_id, amount, description || '', payment_date || new Date().toISOString().split('T')[0], notes || '']
    );
    res.json({ cost });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/owner-costs/:costId', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    await db.run('DELETE FROM owner_costs WHERE id = $1', [req.params.costId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === Enhanced Dashboard Stats ===

router.get('/dashboard-stats', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    const monthlyRevenue = await db.all(`
      SELECT TO_CHAR(DATE_TRUNC('month', c.created_at), 'YYYY-MM') as month,
        COUNT(*) as clients,
        COALESCE(SUM(c.total_amount), 0) as total,
        COALESCE(SUM(c.paid_amount), 0) as paid
      FROM clients c
      WHERE c.created_at >= NOW() - INTERVAL '6 months'
      GROUP BY DATE_TRUNC('month', c.created_at)
      ORDER BY month
    `);

    const topDestinations = await db.all(`
      SELECT destination, COUNT(*) as count
      FROM clients
      WHERE destination IS NOT NULL AND destination != ''
      GROUP BY destination
      ORDER BY count DESC
      LIMIT 8
    `);

    const statusBreakdown = await db.all(`
      SELECT status, COUNT(*) as count FROM clients GROUP BY status ORDER BY count DESC
    `);

    const employeePerformance = await db.all(`
      SELECT u.id, u.name, u.avatar_color,
        COUNT(c.id) as total_clients,
        COALESCE(SUM(c.paid_amount), 0) as revenue,
        SUM(CASE WHEN c.status IN ('booked','paid','completed') THEN 1 ELSE 0 END) as converted
      FROM users u
      LEFT JOIN clients c ON c.assigned_to = u.id
      WHERE u.role = 'sales' AND u.is_active = TRUE
      GROUP BY u.id, u.name, u.avatar_color
      ORDER BY revenue DESC
    `);

    res.json({ monthlyRevenue, topDestinations, statusBreakdown, employeePerformance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/monthly-profit', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    const servicePrices = await db.all('SELECT country, service_name, cost_price, currency, exchange_rate FROM service_prices');
    const priceMap = {};
    const serviceOnlyMap = {};
    const countryRateMap2 = {};
    for (const sp of servicePrices) {
      const egpCost = sp.currency === 'EGP' ? sp.cost_price : sp.cost_price * (sp.exchange_rate || 1);
      priceMap[`${sp.country}|||${sp.service_name}`] = egpCost;
      if (!serviceOnlyMap[sp.service_name]) serviceOnlyMap[sp.service_name] = egpCost;
      if (sp.currency && sp.currency !== 'EGP' && sp.exchange_rate > 1) {
        countryRateMap2[sp.country] = sp.exchange_rate;
      }
    }

    const monthClients = await db.all(`
      SELECT TO_CHAR(DATE_TRUNC('month', c.created_at), 'YYYY-MM') as month,
        c.id, c.destination, c.service_type, c.total_amount,
        COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.client_id = c.id), 0) as client_paid,
        COALESCE((SELECT SUM(oc.amount) FROM owner_costs oc WHERE oc.client_id = c.id), 0) as extra_costs
      FROM clients c
      WHERE c.created_at >= NOW() - INTERVAL '12 months'
      ORDER BY month DESC
    `);

    const monthMap = {};
    for (const c of monthClients) {
      if (!monthMap[c.month]) monthMap[c.month] = { clients: new Set(), sellTotal: 0, owner_cost: 0 };
      if (monthMap[c.month].clients.has(c.id)) continue;
      monthMap[c.month].clients.add(c.id);
      const paid = c.client_paid || 0;
      const rawSellPrice = c.total_amount || 0;
      const rate = countryRateMap2[c.destination] || 1;
      const sellPriceEgp = rawSellPrice * rate;
      const serviceCostEgp = priceMap[`${c.destination}|||${c.service_type}`] || serviceOnlyMap[c.service_type] || 0;
      if (paid > 0 && serviceCostEgp > 0 && sellPriceEgp > 0) {
        monthMap[c.month].sellTotal += sellPriceEgp;
        monthMap[c.month].owner_cost += serviceCostEgp + c.extra_costs;
      }
    }

    const result = Object.entries(monthMap)
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([month, data]) => ({
        month,
        clients: data.clients.size,
        revenue: data.sellTotal,
        owner_cost: data.owner_cost,
        profit: data.sellTotal - data.owner_cost,
        margin: data.sellTotal > 0 ? Math.round(((data.sellTotal - data.owner_cost) / data.sellTotal) * 100) : 0,
      }));

    res.json({ months: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === Service Pricing (owner only) ===

router.get('/service-prices', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    const prices = await db.all('SELECT * FROM service_prices ORDER BY country, service_name');
    res.json({ prices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/service-prices', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    const { country, service_name, cost_price, currency, exchange_rate } = req.body;
    if (!country || !service_name) return res.status(400).json({ error: 'Missing fields' });
    const cur = currency || 'EGP';
    const rate = parseFloat(exchange_rate) || 1;
    const price = await db.get(
      `INSERT INTO service_prices (country, service_name, cost_price, currency, exchange_rate, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (country, service_name) DO UPDATE SET cost_price = $3, currency = $4, exchange_rate = $5, updated_at = NOW()
       RETURNING *`,
      [country, service_name, parseFloat(cost_price) || 0, cur, rate]
    );
    res.json({ price });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/service-prices/bulk-rate', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    const { country, currency, exchange_rate } = req.body;
    if (!country || !currency) return res.status(400).json({ error: 'Missing fields' });
    const rate = parseFloat(exchange_rate) || 1;

    const current = await db.get('SELECT currency, exchange_rate FROM service_prices WHERE country = $1 LIMIT 1', [country]);
    const oldCurrency = current?.currency || 'EGP';

    if (oldCurrency !== currency && current) {
      if (oldCurrency !== 'EGP' && currency === 'EGP') {
        await db.run('UPDATE service_prices SET cost_price = ROUND(cost_price * exchange_rate) WHERE country = $1 AND cost_price > 0', [country]);
      } else if (oldCurrency === 'EGP' && currency !== 'EGP' && rate > 1) {
        await db.run('UPDATE service_prices SET cost_price = ROUND(cost_price / $1::numeric, 2) WHERE country = $2 AND cost_price > 0', [rate, country]);
      }
    }

    await db.run(
      'UPDATE service_prices SET currency = $1, exchange_rate = $2, updated_at = NOW() WHERE country = $3',
      [currency, rate, country]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === Selling Prices (public read, owner write) ===

router.get('/selling-prices', authenticate, async (req, res) => {
  try {
    const prices = await db.all('SELECT country, service_name, cost_price as price, currency, exchange_rate FROM service_prices ORDER BY country, service_name');
    res.json({ prices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/selling-prices', authenticate, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  try {
    const { country, service_name, price } = req.body;
    if (!country || !service_name) return res.status(400).json({ error: 'Missing fields' });
    const existing = await db.get('SELECT currency, exchange_rate FROM service_prices WHERE country = $1 LIMIT 1', [country]);
    const cur = existing?.currency || 'EGP';
    const rate = existing?.exchange_rate || 1;
    const result = await db.get(
      `INSERT INTO service_prices (country, service_name, cost_price, currency, exchange_rate, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (country, service_name)
       DO UPDATE SET cost_price = $3, updated_at = NOW()
       RETURNING *`,
      [country, service_name, parseFloat(price) || 0, cur, rate]
    );
    res.json({ price: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
