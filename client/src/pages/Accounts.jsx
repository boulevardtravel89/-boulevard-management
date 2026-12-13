import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { formatMoney, formatDate } from '../utils/constants';
import { Calculator, Plus, ChevronDown, ChevronUp, Trash2, X, Wallet, TrendingUp, Clock, Lock, DollarSign, ArrowUpDown, Users, Tag, Check } from 'lucide-react';
import { COUNTRY_SERVICES, COUNTRY_CURRENCIES } from '../utils/constants';

export default function Accounts() {
  const { user } = useAuth();
  const { dataVersion } = useSocket();
  const { t, lang, isRTL } = useLanguage();
  const [tab, setTab] = useState('employees');
  const [accounts, setAccounts] = useState([]);
  const [ownerData, setOwnerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedEmp, setExpandedEmp] = useState(null);
  const [expandedOwnerEmp, setExpandedOwnerEmp] = useState(null);
  const [monthlyProfit, setMonthlyProfit] = useState([]);
  const [paymentModal, setPaymentModal] = useState(null);
  const [costModal, setCostModal] = useState(null);
  const [paymentHistory, setPaymentHistory] = useState(null);
  const [costHistory, setCostHistory] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', payment_method: 'cash', payment_date: '', notes: '' });
  const [costForm, setCostForm] = useState({ amount: '', description: '', payment_date: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [servicePrices, setServicePrices] = useState({});
  const [countrySettings, setCountrySettings] = useState({});
  const [savingPrice, setSavingPrice] = useState(null);

  useEffect(() => { loadAccounts(); }, [dataVersion]);

  async function loadAccounts() {
    try {
      const data = await api.get('/accounts/summary');
      setAccounts(data.accounts);
      if (data.accounts.length === 1) setExpandedEmp(data.accounts[0].employee.id);
      if (user.role === 'owner') {
        const [ownerRes, monthlyRes] = await Promise.all([
          api.get('/accounts/owner-summary'),
          api.get('/accounts/monthly-profit'),
        ]);
        setOwnerData(ownerRes);
        setMonthlyProfit(monthlyRes.months || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadServicePrices() {
    try {
      const data = await api.get('/accounts/service-prices');
      const map = {};
      const settings = {};
      for (const p of data.prices) {
        map[`${p.country}|||${p.service_name}`] = p.cost_price;
        if (!settings[p.country]) {
          if (p.currency && p.currency !== 'EGP') {
            settings[p.country] = { currency: p.currency, rate: p.exchange_rate || 1 };
          } else if (p.exchange_rate > 1) {
            settings[p.country] = { currency: 'EGP', rate: p.exchange_rate };
          }
        }
      }
      setServicePrices(map);
      setCountrySettings(prev => {
        const merged = { ...prev };
        for (const [c, s] of Object.entries(settings)) merged[c] = s;
        return merged;
      });
    } catch (err) { console.error(err); }
  }

  async function saveServicePrice(country, serviceName, price) {
    const key = `${country}|||${serviceName}`;
    const cs = countrySettings[country];
    const cur = cs?.currency || 'EGP';
    const rate = cs?.rate || 1;
    setSavingPrice(key);
    try {
      await api.post('/accounts/service-prices', { country, service_name: serviceName, cost_price: parseFloat(price) || 0, currency: cur, exchange_rate: rate });
      setServicePrices(prev => ({ ...prev, [key]: parseFloat(price) || 0 }));
    } catch (err) { console.error(err); }
    finally { setSavingPrice(null); }
  }

  async function updateCountryRate(country, currency, rate) {
    const prevCurrency = countrySettings[country]?.currency;
    setCountrySettings(prev => ({ ...prev, [country]: { currency, rate } }));
    try {
      await api.post('/accounts/service-prices/bulk-rate', { country, currency, exchange_rate: rate });
      if (prevCurrency && prevCurrency !== currency) {
        const data = await api.get('/accounts/service-prices');
        const map = {};
        for (const p of data.prices) map[`${p.country}|||${p.service_name}`] = p.cost_price;
        setServicePrices(map);
      }
    } catch (err) { console.error(err); }
  }

  async function openPaymentHistory(clientId) {
    try { setPaymentHistory(await api.get(`/accounts/payments/${clientId}`)); } catch (err) { console.error(err); }
  }
  async function openCostHistory(clientId) {
    try { setCostHistory(await api.get(`/accounts/owner-costs/${clientId}`)); } catch (err) { console.error(err); }
  }

  async function handleAddPayment(e) {
    e.preventDefault();
    if (!payForm.amount || parseFloat(payForm.amount) <= 0) return;
    setSaving(true);
    try {
      await api.post('/accounts/payments', { client_id: paymentModal.id, amount: parseFloat(payForm.amount), payment_method: payForm.payment_method, payment_date: payForm.payment_date || new Date().toISOString().split('T')[0], notes: payForm.notes });
      setPaymentModal(null); setPayForm({ amount: '', payment_method: 'cash', payment_date: '', notes: '' }); setPaymentHistory(null); loadAccounts();
    } catch (err) { alert(err.message); } finally { setSaving(false); }
  }

  async function handleAddCost(e) {
    e.preventDefault();
    if (!costForm.amount || parseFloat(costForm.amount) <= 0) return;
    setSaving(true);
    try {
      await api.post('/accounts/owner-costs', { client_id: costModal.id, amount: parseFloat(costForm.amount), description: costForm.description, payment_date: costForm.payment_date || new Date().toISOString().split('T')[0], notes: costForm.notes });
      setCostModal(null); setCostForm({ amount: '', description: '', payment_date: '', notes: '' }); setCostHistory(null); loadAccounts();
    } catch (err) { alert(err.message); } finally { setSaving(false); }
  }

  async function handleDeletePayment(paymentId, clientId) {
    if (!confirm(lang === 'ar' ? 'حذف هذا الدفع؟' : 'Delete this payment?')) return;
    try { await api.delete(`/accounts/payments/${paymentId}`); openPaymentHistory(clientId); loadAccounts(); } catch (err) { alert(err.message); }
  }
  async function handleDeleteCost(costId, clientId) {
    if (!confirm(lang === 'ar' ? 'حذف هذه التكلفة؟' : 'Delete this cost?')) return;
    try { await api.delete(`/accounts/owner-costs/${costId}`); openCostHistory(clientId); loadAccounts(); } catch (err) { alert(err.message); }
  }

  const grandTotals = accounts.reduce((acc, a) => ({
    revenue: acc.revenue + a.totals.totalRevenue, paid: acc.paid + a.totals.totalPaid,
    remaining: acc.remaining + a.totals.totalRemaining, clients: acc.clients + a.totals.clientCount,
  }), { revenue: 0, paid: 0, remaining: 0, clients: 0 });

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{t('loading')}</div>;

  const EMP_COLORS = ['#4F7CAC', '#E8B931', '#4CAF7D', '#7C3AED', '#06b6d4', '#f59e0b', '#ef4444', '#ec4899'];

  return (
    <div style={{ maxWidth: 920, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <Calculator size={24} style={{ color: 'var(--primary)' }} />
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>{t('accounts')}</h2>
      </div>

      {user.role === 'owner' && (
        <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: 'var(--border-light)', borderRadius: 10, padding: 4 }}>
          <button onClick={() => setTab('employees')} style={{ flex: 1, padding: '10px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, background: tab === 'employees' ? '#fff' : 'transparent', color: tab === 'employees' ? 'var(--primary)' : 'var(--text-light)', boxShadow: tab === 'employees' ? 'var(--shadow-sm)' : 'none', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Wallet size={16} /> {t('employee_accounts')}
          </button>
          <button onClick={() => setTab('owner')} style={{ flex: 1, padding: '10px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, background: tab === 'owner' ? '#fff' : 'transparent', color: tab === 'owner' ? 'var(--primary)' : 'var(--text-light)', boxShadow: tab === 'owner' ? 'var(--shadow-sm)' : 'none', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Lock size={16} /> {t('owner_accounts')}
          </button>
          <button onClick={() => { setTab('pricing'); loadServicePrices(); }} style={{ flex: 1, padding: '10px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, background: tab === 'pricing' ? '#fff' : 'transparent', color: tab === 'pricing' ? '#D97706' : 'var(--text-light)', boxShadow: tab === 'pricing' ? 'var(--shadow-sm)' : 'none', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Tag size={16} /> {lang === 'ar' ? 'تسعير الخدمات' : 'Service Pricing'}
          </button>
        </div>
      )}

      {/* ========== EMPLOYEES TAB ========== */}
      {tab === 'employees' && (
        <>
          {user.role === 'owner' && accounts.length > 1 && (
            <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg, var(--primary) 0%, #3a6ea5 100%)', color: '#fff', border: 'none' }}>
              <div style={{ padding: 20 }}>
                <div style={{ fontSize: 14, opacity: 0.9, marginBottom: 12 }}>{t('grand_total')}</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16 }}>
                  <StatBox label={t('total_service_cost')} value={formatMoney(grandTotals.revenue, lang)} />
                  <StatBox label={t('total_collected')} value={formatMoney(grandTotals.paid, lang)} color="#6ee7b7" />
                  <StatBox label={t('total_remaining')} value={formatMoney(grandTotals.remaining, lang)} color="#fcd34d" />
                  <StatBox label={t('total_clients')} value={grandTotals.clients} />
                </div>
              </div>
            </div>
          )}

          {accounts.map((acc, idx) => {
            const isExpanded = expandedEmp === acc.employee.id;
            const empColor = acc.employee.avatar_color || EMP_COLORS[idx % EMP_COLORS.length];
            return (
              <div key={acc.employee.id} className="card" style={{ marginBottom: 16, overflow: 'hidden', borderInlineStart: `4px solid ${empColor}` }}>
                <div onClick={() => setExpandedEmp(isExpanded ? null : acc.employee.id)} style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: isExpanded ? 'var(--primary-lighter)' : 'transparent', transition: 'background 0.2s' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="avatar" style={{ background: empColor, width: 42, height: 42, fontSize: 14 }}>
                      {acc.employee.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{acc.employee.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                        {acc.totals.clientCount} {t('client')} &middot; {t('collected')}: {formatMoney(acc.totals.totalPaid, lang)} {t('egp')}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ textAlign: isRTL ? 'left' : 'right' }}>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{t('remaining_total')}</div>
                      <div style={{ fontWeight: 700, fontSize: 16, color: acc.totals.totalRemaining > 0 ? '#e25b5b' : '#22c55e' }}>
                        {formatMoney(acc.totals.totalRemaining, lang)} {t('egp')}
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </div>
                </div>

                {isExpanded && (
                  <div style={{ borderTop: '1px solid var(--border-light)' }}>
                    {acc.clients.length === 0 ? (
                      <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-light)', fontSize: 14 }}>{t('no_clients')}</div>
                    ) : (
                      <>
                        <div style={{ overflow: 'auto', maxHeight: '65vh' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                            <thead><tr style={{ background: 'var(--bg)' }}>
                              <th style={thStyle}>{t('client_name')}</th>
                              <th style={thStyle}>{t('destination')}</th>
                              <th style={thStyle}>{t('total_service_cost')}</th>
                              <th style={thStyle}>{t('paid_label')}</th>
                              <th style={thStyle}>{t('remaining')}</th>
                              <th style={thStyle}></th>
                            </tr></thead>
                            <tbody>
                              {acc.clients.map(c => (
                                <tr key={c.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                  <td style={tdStyle}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 12, color: 'var(--text-light)' }}>{c.phone}</div></td>
                                  <td style={tdStyle}>{c.destination || '-'}</td>
                                  <td style={tdStyle}>{formatMoney(c.total_amount, lang)}</td>
                                  <td style={{ ...tdStyle, color: '#22c55e', fontWeight: 600 }}>{formatMoney(c.paid_amount, lang)}</td>
                                  <td style={{ ...tdStyle, color: c.remaining > 0 ? '#e25b5b' : '#22c55e', fontWeight: 600 }}>{formatMoney(c.remaining, lang)}</td>
                                  <td style={tdStyle}>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                      <button className="btn btn-sm btn-primary" onClick={() => { setPaymentModal(c); setPayForm({ amount: '', payment_method: 'cash', payment_date: new Date().toISOString().split('T')[0], notes: '' }); }} style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}><Plus size={14} /> {t('add_payment')}</button>
                                      <button className="btn btn-sm btn-outline" onClick={() => openPaymentHistory(c.id)} style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={14} /> {t('history')}</button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <EmpFooter t={t} lang={lang} totals={acc.totals} />
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {/* ========== OWNER PRIVATE TAB (by employee) ========== */}
      {tab === 'owner' && ownerData && (
        <>
          {/* Grand Totals */}
          <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg, #1E2A3A 0%, #2A3A4E 100%)', color: '#fff', border: 'none' }}>
            <div style={{ padding: 20 }}>
              <div style={{ fontSize: 14, opacity: 0.9, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Lock size={16} /> {t('owner_grand_total')}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 16 }}>
                <StatBox label={t('total_clients')} value={ownerData.grandTotals.totalClients} />
                <StatBox label={lang === 'ar' ? 'إجمالي سعر البيع' : 'Total Sell Price'} value={formatMoney(ownerData.grandTotals.totalServiceCost, lang)} color="#93c5fd" />
                <StatBox label={lang === 'ar' ? 'إجمالي المحصّل' : 'Total Collected'} value={formatMoney(ownerData.grandTotals.totalClientPaid, lang)} color="#6ee7b7" />
                <StatBox label={lang === 'ar' ? 'متبقي على العملاء' : 'Client Remaining'} value={formatMoney(ownerData.grandTotals.totalClientRemaining, lang)} color="#fcd34d" />
                <StatBox label={t('owner_costs_total')} value={formatMoney(ownerData.grandTotals.totalOwnerCost, lang)} color="#fca5a5" />
                <StatBox label={t('profit_margin')} value={formatMoney(ownerData.grandTotals.totalProfit, lang)} color={ownerData.grandTotals.totalProfit >= 0 ? '#6ee7b7' : '#fca5a5'} />
              </div>
            </div>
          </div>

          {/* Monthly Profit Breakdown */}
          {monthlyProfit.length > 0 && (
            <div className="card" style={{ marginBottom: 20 }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)' }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TrendingUp size={18} style={{ color: 'var(--primary)' }} />
                  {lang === 'ar' ? 'الأرباح الشهرية' : 'Monthly Profits'}
                </h3>
              </div>
              <div style={{ overflow: 'auto', maxHeight: '50vh' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead><tr style={{ background: 'var(--bg)' }}>
                    <th style={thStyle}>{lang === 'ar' ? 'الشهر' : 'Month'}</th>
                    <th style={thStyle}>{lang === 'ar' ? 'عملاء' : 'Clients'}</th>
                    <th style={thStyle}>{lang === 'ar' ? 'سعر البيع' : 'Sell Price'}</th>
                    <th style={thStyle}>{lang === 'ar' ? 'تكلفتي' : 'My Costs'}</th>
                    <th style={thStyle}>{lang === 'ar' ? 'صافي الربح' : 'Net Profit'}</th>
                    <th style={thStyle}>{lang === 'ar' ? 'نسبة الربح' : 'Margin'}</th>
                  </tr></thead>
                  <tbody>
                    {monthlyProfit.map(m => {
                      const monthLabel = new Date(m.month + '-01').toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US', { month: 'long', year: 'numeric' });
                      return (
                        <tr key={m.month} style={{ borderBottom: '1px solid var(--border-light)' }}>
                          <td style={{ ...tdStyle, fontWeight: 600 }}>{monthLabel}</td>
                          <td style={tdStyle}>{m.clients}</td>
                          <td style={{ ...tdStyle, color: '#22c55e', fontWeight: 600 }}>{formatMoney(m.revenue, lang)}</td>
                          <td style={{ ...tdStyle, color: '#f59e0b', fontWeight: 600 }}>{formatMoney(m.owner_cost, lang)}</td>
                          <td style={{ ...tdStyle, fontWeight: 700, color: m.profit >= 0 ? '#22c55e' : '#e25b5b' }}>{formatMoney(m.profit, lang)}</td>
                          <td style={tdStyle}>
                            <span style={{ background: m.margin >= 0 ? '#dcfce7' : '#fef2f2', color: m.margin >= 0 ? '#166534' : '#991b1b', padding: '3px 10px', borderRadius: 12, fontWeight: 700, fontSize: 13 }}>
                              {m.margin}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Per Employee Accordion */}
          {ownerData.byEmployee.map((empGroup, idx) => {
            const isExpanded = expandedOwnerEmp === empGroup.employee.id;
            const empColor = empGroup.employee.avatar_color || EMP_COLORS[idx % EMP_COLORS.length];
            const { totals } = empGroup;
            return (
              <div key={empGroup.employee.id} className="card" style={{ marginBottom: 16, overflow: 'hidden', borderInlineStart: `4px solid ${empColor}` }}>
                <div onClick={() => setExpandedOwnerEmp(isExpanded ? null : empGroup.employee.id)} style={{ padding: '16px 20px', cursor: 'pointer', background: isExpanded ? '#fef9ee' : 'transparent', transition: 'background 0.2s' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="avatar" style={{ background: empColor, width: 42, height: 42, fontSize: 14 }}>
                        {empGroup.employee.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 15 }}>{empGroup.employee.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{totals.clientCount} {t('client')}</div>
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </div>
                  {/* Mini summary always visible */}
                  <div style={{ display: 'flex', gap: 16, marginTop: 10, flexWrap: 'wrap' }}>
                    <MiniStat label={lang === 'ar' ? 'سعر البيع' : 'Sell Price'} value={formatMoney(totals.totalServiceCost, lang)} color="#3b82f6" />
                    <MiniStat label={lang === 'ar' ? 'المحصّل' : 'Collected'} value={formatMoney(totals.totalClientPaid, lang)} color="#22c55e" />
                    <MiniStat label={lang === 'ar' ? 'متبقي' : 'Remaining'} value={formatMoney(totals.totalClientRemaining, lang)} color="#e25b5b" />
                    <MiniStat label={t('owner_costs_total')} value={formatMoney(totals.totalOwnerCost, lang)} color="#f59e0b" />
                    <MiniStat label={t('profit_margin')} value={formatMoney(totals.totalProfit, lang)} color={totals.totalProfit >= 0 ? '#22c55e' : '#e25b5b'} />
                  </div>
                </div>

                {isExpanded && (
                  <div style={{ borderTop: '1px solid var(--border-light)' }}>
                    <div style={{ overflow: 'auto', maxHeight: '65vh' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                        <thead><tr style={{ background: 'var(--bg)' }}>
                          <th style={thStyle}>{t('client_name')}</th>
                          <th style={thStyle}>{lang === 'ar' ? 'الخدمة' : 'Service'}</th>
                          <th style={thStyle}>{lang === 'ar' ? 'سعر البيع' : 'Sell Price'}</th>
                          <th style={thStyle}>{t('client_paid')}</th>
                          <th style={thStyle}>{lang === 'ar' ? 'تكلفة الخدمة' : 'Service Cost'}</th>
                          <th style={thStyle}>{lang === 'ar' ? 'مصاريف اضافية' : 'Extra Costs'}</th>
                          <th style={thStyle}>{t('profit')}</th>
                          <th style={thStyle}>%</th>
                          <th style={thStyle}></th>
                        </tr></thead>
                        <tbody>
                          {empGroup.clients.map(c => {
                            const hasPaid = c.client_paid > 0;
                            const canCalc = c.can_calc_profit;
                            const isPriced = (c.total_amount || 0) > 0;
                            const profitPct = canCalc && c.sell_price_egp > 0 ? Math.round((c.profit / c.sell_price_egp) * 100) : 0;
                            return (
                            <tr key={c.id} style={{ borderBottom: '1px solid var(--border-light)', opacity: hasPaid || (c.total_amount || 0) > 0 ? 1 : 0.6 }}>
                              <td style={tdStyle}><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 12, color: 'var(--text-light)' }}>{c.phone}</div></td>
                              <td style={tdStyle}>
                                <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{c.destination || '-'}</div>
                                <div style={{ fontSize: 12, fontWeight: 600 }}>{c.service_type || '-'}</div>
                              </td>
                              <td style={tdStyle}>
                                {isPriced ? (
                                  <div>
                                    <div>{formatMoney(c.sell_price_egp, lang)}</div>
                                    {c.exchange_rate > 1 && <div style={{ fontSize: 10, color: 'var(--text-lighter)' }}>({formatMoney(c.total_amount, lang)} × {c.exchange_rate})</div>}
                                  </div>
                                ) : <span style={{ fontSize: 11, color: 'var(--text-lighter)' }}>{lang === 'ar' ? 'غير مسعّر' : 'Not priced'}</span>}
                              </td>
                              <td style={{ ...tdStyle, color: '#22c55e', fontWeight: 600 }}>{formatMoney(c.client_paid, lang)}</td>
                              <td style={{ ...tdStyle, color: c.service_cost > 0 ? '#D97706' : 'var(--text-lighter)', fontWeight: 600 }}>
                                {c.service_cost > 0 ? formatMoney(c.service_cost, lang) : <span style={{ fontSize: 11 }}>{lang === 'ar' ? 'غير مسعّر' : 'Not priced'}</span>}
                              </td>
                              <td style={{ ...tdStyle, color: '#f59e0b', fontWeight: 600 }}>{c.extra_costs > 0 ? formatMoney(c.extra_costs, lang) : '0'}</td>
                              <td style={{ ...tdStyle, fontWeight: 700, color: !canCalc ? 'var(--text-lighter)' : c.profit >= 0 ? '#22c55e' : '#e25b5b' }}>
                                {canCalc ? formatMoney(c.profit, lang) : '-'}
                              </td>
                              <td style={tdStyle}><span style={{ background: !canCalc ? '#f3f4f6' : profitPct >= 0 ? '#dcfce7' : '#fef2f2', color: !canCalc ? '#9ca3af' : profitPct >= 0 ? '#166534' : '#991b1b', padding: '2px 8px', borderRadius: 10, fontWeight: 700, fontSize: 12 }}>{canCalc ? `${profitPct}%` : '-'}</span></td>
                              <td style={tdStyle}>
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button className="btn btn-sm" onClick={() => { setCostModal(c); setCostForm({ amount: '', description: '', payment_date: new Date().toISOString().split('T')[0], notes: '' }); }} style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4, background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', borderRadius: 6, cursor: 'pointer' }}><Plus size={14} /> {t('add_cost')}</button>
                                  <button className="btn btn-sm btn-outline" onClick={() => openCostHistory(c.id)} style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={14} /> {t('history')}</button>
                                </div>
                              </td>
                            </tr>
                          );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {/* ========== PRICING TAB ========== */}
      {tab === 'pricing' && (
        <>
          <div style={{ marginBottom: 16, padding: '12px 16px', background: '#FEF3C7', borderRadius: 10, fontSize: 13, color: '#92400E', lineHeight: 1.6 }}>
            {lang === 'ar'
              ? 'سعّر كل خدمة بالتكلفة اللي عليك انت. لما الموظف يسجل عميل بخدمة معينة، النظام هيحسب صافي الربح تلقائي = اللي العميل دفعه - تكلفة الخدمة عليك. الموظفين مش هيشوفوا الأسعار دي.'
              : 'Set your cost for each service. When an employee registers a client with a service, the system auto-calculates profit = client paid - your cost. Employees cannot see these prices.'}
          </div>
          {COUNTRY_SERVICES.map(cs => {
            const foreignCur = COUNTRY_CURRENCIES[cs.country];
            const cSettings = countrySettings[cs.country];
            const isForeign = cSettings && cSettings.currency && cSettings.currency !== 'EGP';
            const activeRate = cSettings?.rate || 1;
            const foreignLabel = foreignCur ? (lang === 'ar' ? foreignCur.nameAr : foreignCur.code) : '';

            return (
            <div key={cs.country} className="card" style={{ marginBottom: 16, overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', background: 'var(--bg)', borderBottom: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 20 }}>{cs.flag}</span>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{cs.country}</span>
                  </div>
                  {foreignCur && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        onClick={() => updateCountryRate(cs.country, 'EGP', activeRate > 1 ? activeRate : 1)}
                        style={{ padding: '4px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, border: !isForeign ? '2px solid var(--primary)' : '1px solid var(--border)', background: !isForeign ? 'var(--primary-lighter, #EEF2FF)' : '#fff', color: !isForeign ? 'var(--primary)' : 'var(--text-light)', cursor: 'pointer' }}>
                        {lang === 'ar' ? 'ج.م' : 'EGP'}
                      </button>
                      <button
                        onClick={() => updateCountryRate(cs.country, foreignCur.code, activeRate > 1 ? activeRate : 1)}
                        style={{ padding: '4px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, border: isForeign ? '2px solid #D97706' : '1px solid var(--border)', background: isForeign ? '#FEF3C7' : '#fff', color: isForeign ? '#92400E' : 'var(--text-light)', cursor: 'pointer' }}>
                        {foreignCur.symbol} {lang === 'ar' ? foreignCur.nameAr : foreignCur.code}
                      </button>
                    </div>
                  )}
                </div>
                {foreignCur && activeRate > 1 && (
                  <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, background: '#FEF3C7', padding: '8px 12px', borderRadius: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#92400E' }}>1 {foreignCur.code} =</span>
                    <input
                      type="number"
                      step="0.01"
                      key={`rate-${cs.country}-${foreignCur.code}`}
                      defaultValue={activeRate}
                      dir="ltr"
                      style={{ width: 90, padding: '4px 8px', borderRadius: 6, border: '1px solid #FCD34D', fontSize: 14, textAlign: 'center', fontWeight: 700, background: '#fff' }}
                      onBlur={e => {
                        const r = parseFloat(e.target.value) || 1;
                        if (r !== activeRate) updateCountryRate(cs.country, cSettings?.currency || 'EGP', r);
                      }}
                      onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
                    />
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#92400E' }}>{lang === 'ar' ? 'ج.م (سعر البنك)' : 'EGP (bank rate)'}</span>
                  </div>
                )}
              </div>
              <div style={{ padding: 0 }}>
                {cs.services.map(svc => {
                  const key = `${cs.country}|||${svc}`;
                  const storedPrice = servicePrices[key] || 0;
                  const egpEquiv = isForeign && storedPrice > 0 && activeRate > 1 ? Math.round(storedPrice * activeRate) : null;
                  const foreignEquiv = !isForeign && foreignCur && activeRate > 1 && storedPrice > 0 ? Math.round(storedPrice / activeRate) : null;

                  return (
                    <div key={svc} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', borderBottom: '1px solid var(--border-light)' }}>
                      <div style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{svc}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <input
                          type="text"
                          inputMode="decimal"
                          key={`${key}-${isForeign}-${activeRate}`}
                          defaultValue={storedPrice > 0 ? formatMoney(storedPrice) : ''}
                          placeholder="0"
                          dir="ltr"
                          style={{ width: 110, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14, textAlign: 'center', fontWeight: 600 }}
                          onFocus={e => { e.target.value = e.target.value.replace(/,/g, ''); }}
                          onBlur={e => {
                            const val = parseFloat(e.target.value.replace(/,/g, '')) || 0;
                            if (val > 0) e.target.value = formatMoney(val);
                            if (val !== storedPrice) saveServicePrice(cs.country, svc, val);
                          }}
                          onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
                        />
                        <span style={{ fontSize: 12, color: isForeign ? '#D97706' : 'var(--text-light)', minWidth: 30, fontWeight: isForeign ? 600 : 400 }}>
                          {isForeign ? foreignLabel : (lang === 'ar' ? 'ج.م' : 'EGP')}
                        </span>
                        {egpEquiv && (
                          <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 6px', borderRadius: 6, background: '#DCFCE7', color: '#059669' }}>
                            = {formatMoney(egpEquiv)} {lang === 'ar' ? 'ج.م' : 'EGP'}
                          </span>
                        )}
                        {foreignEquiv && (
                          <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 6px', borderRadius: 6, background: '#FEF3C7', color: '#92400E' }}>
                            = {formatMoney(foreignEquiv)} {foreignLabel}
                          </span>
                        )}
                        {savingPrice === key && <span style={{ fontSize: 11, color: 'var(--primary)' }}>...</span>}
                        {storedPrice > 0 && savingPrice !== key && !egpEquiv && !foreignEquiv && <Check size={14} color="#22c55e" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
          })}
        </>
      )}

      {/* ========== MODALS ========== */}
      {paymentModal && (
        <Modal onClose={() => setPaymentModal(null)} title={t('add_payment')}>
          <form onSubmit={handleAddPayment}>
            <ClientInfo name={paymentModal.name} details={`${t('total_service_cost')}: ${formatMoney(paymentModal.total_amount, lang)} ${t('egp')} · ${t('paid_label')}: ${formatMoney(paymentModal.paid_amount, lang)} ${t('egp')} · ${t('remaining')}: ${formatMoney(paymentModal.remaining, lang)} ${t('egp')}`} bg="var(--primary-lighter)" />
            <div className="form-group"><label className="form-label">{t('payment_amount')} ({t('egp')}) *</label><input type="number" className="form-input" value={payForm.amount} onChange={e => setPayForm(p => ({ ...p, amount: e.target.value }))} placeholder="0" dir="ltr" required min="1" step="any" /></div>
            <div className="form-group"><label className="form-label">{lang === 'ar' ? 'طريقة الدفع' : 'Payment Method'}</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[
                  { value: 'cash', ar: 'نقدي', en: 'Cash', icon: '💵' },
                  { value: 'bank_transfer', ar: 'تحويل بنكي', en: 'Bank Transfer', icon: '🏦' },
                  { value: 'instapay', ar: 'انستا باي', en: 'InstaPay', icon: '📲' },
                  { value: 'vodafone_cash', ar: 'فودافون كاش', en: 'Vodafone Cash', icon: '📱' },
                ].map(m => (
                  <button key={m.value} type="button" onClick={() => setPayForm(p => ({ ...p, payment_method: m.value }))}
                    style={{ padding: '8px 14px', borderRadius: 10, border: payForm.payment_method === m.value ? '2px solid var(--primary)' : '1px solid var(--border)', background: payForm.payment_method === m.value ? 'var(--primary-lighter, #EEF2FF)' : 'var(--card-bg, #fff)', cursor: 'pointer', fontSize: 13, fontWeight: payForm.payment_method === m.value ? 700 : 400, display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s' }}>
                    <span>{m.icon}</span> {lang === 'ar' ? m.ar : m.en}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group"><label className="form-label">{t('payment_date_label')}</label><input type="date" className="form-input" value={payForm.payment_date} onChange={e => setPayForm(p => ({ ...p, payment_date: e.target.value }))} dir="ltr" /></div>
            <div className="form-group"><label className="form-label">{t('notes')}</label><input className="form-input" value={payForm.notes} onChange={e => setPayForm(p => ({ ...p, notes: e.target.value }))} placeholder={t('payment_notes_placeholder')} /></div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={saving}>{saving ? t('saving') : t('record_payment')}</button>
          </form>
        </Modal>
      )}

      {costModal && (
        <Modal onClose={() => setCostModal(null)} title={t('add_cost')}>
          <form onSubmit={handleAddCost}>
            <ClientInfo name={costModal.name} details={`${t('client_paid')}: ${formatMoney(costModal.client_paid, lang)} ${t('egp')} · ${t('my_costs')}: ${formatMoney(costModal.owner_cost, lang)} ${t('egp')} · ${t('profit')}: ${formatMoney(costModal.profit, lang)} ${t('egp')}`} bg="#fef3c7" />
            <div className="form-group"><label className="form-label">{t('cost_amount')} ({t('egp')}) *</label><input type="number" className="form-input" value={costForm.amount} onChange={e => setCostForm(p => ({ ...p, amount: e.target.value }))} placeholder="0" dir="ltr" required min="1" step="any" /></div>
            <div className="form-group"><label className="form-label">{t('cost_description')}</label><input className="form-input" value={costForm.description} onChange={e => setCostForm(p => ({ ...p, description: e.target.value }))} placeholder={t('cost_description_placeholder')} /></div>
            <div className="form-group"><label className="form-label">{t('payment_date_label')}</label><input type="date" className="form-input" value={costForm.payment_date} onChange={e => setCostForm(p => ({ ...p, payment_date: e.target.value }))} dir="ltr" /></div>
            <div className="form-group"><label className="form-label">{t('notes')}</label><input className="form-input" value={costForm.notes} onChange={e => setCostForm(p => ({ ...p, notes: e.target.value }))} placeholder={t('cost_notes_placeholder')} /></div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={saving}>{saving ? t('saving') : t('record_cost')}</button>
          </form>
        </Modal>
      )}

      {paymentHistory && (
        <Modal onClose={() => setPaymentHistory(null)} title={`${t('payment_history')} - ${paymentHistory.client?.name}`} wide>
          {paymentHistory.payments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-light)' }}>{t('no_payments_yet')}</div>
          ) : paymentHistory.payments.map(p => (
            <HistoryRow key={p.id} amount={p.amount} date={p.payment_date} subtitle={p.recorded_by_name} notes={p.notes} paymentMethod={p.payment_method} color="#22c55e" lang={lang} onDelete={() => handleDeletePayment(p.id, p.client_id)} canDelete={user.role === 'owner' || p.recorded_by === user.id} />
          ))}
        </Modal>
      )}

      {costHistory && (
        <Modal onClose={() => setCostHistory(null)} title={`${t('cost_history')} - ${costHistory.client?.name}`} wide>
          {costHistory.costs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-light)' }}>{t('no_costs_yet')}</div>
          ) : costHistory.costs.map(c => (
            <HistoryRow key={c.id} amount={c.amount} date={c.payment_date} subtitle={c.description} notes={c.notes} color="#e25b5b" lang={lang} onDelete={() => handleDeleteCost(c.id, c.client_id)} canDelete />
          ))}
        </Modal>
      )}
    </div>
  );
}

function StatBox({ label, value, color }) {
  return (
    <div>
      <div style={{ fontSize: 12, opacity: 0.7 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: color || '#fff' }}>{value}</div>
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
      <span style={{ color: 'var(--text-light)' }}>{label}:</span>
      <span style={{ fontWeight: 700, color }}>{value}</span>
    </div>
  );
}

function EmpFooter({ t, lang, totals }) {
  return (
    <div style={{ padding: '12px 20px', background: 'var(--bg)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Wallet size={16} style={{ color: 'var(--primary)' }} /><span style={{ fontSize: 13, color: 'var(--text-light)' }}>{t('total_service_cost')}:</span><span style={{ fontWeight: 700 }}>{formatMoney(totals.totalRevenue, lang)} {t('egp')}</span></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><TrendingUp size={16} style={{ color: '#22c55e' }} /><span style={{ fontSize: 13, color: 'var(--text-light)' }}>{t('total_collected')}:</span><span style={{ fontWeight: 700, color: '#22c55e' }}>{formatMoney(totals.totalPaid, lang)} {t('egp')}</span></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Clock size={16} style={{ color: '#e25b5b' }} /><span style={{ fontSize: 13, color: 'var(--text-light)' }}>{t('total_remaining')}:</span><span style={{ fontWeight: 700, color: '#e25b5b' }}>{formatMoney(totals.totalRemaining, lang)} {t('egp')}</span></div>
    </div>
  );
}

function ClientInfo({ name, details, bg }) {
  return (
    <div style={{ marginBottom: 12, padding: 12, background: bg, borderRadius: 8 }}>
      <div style={{ fontSize: 13, color: 'var(--text-light)' }}>Client</div>
      <div style={{ fontWeight: 700, fontSize: 16 }}>{name}</div>
      <div style={{ fontSize: 13, marginTop: 4 }}>{details}</div>
    </div>
  );
}

const PAYMENT_METHODS = {
  cash: { ar: 'نقدي', en: 'Cash', icon: '💵' },
  bank_transfer: { ar: 'تحويل بنكي', en: 'Bank Transfer', icon: '🏦' },
  instapay: { ar: 'انستا باي', en: 'InstaPay', icon: '📲' },
  vodafone_cash: { ar: 'فودافون كاش', en: 'Vodafone Cash', icon: '📱' },
};

function HistoryRow({ amount, date, subtitle, notes, paymentMethod, color, lang, onDelete, canDelete }) {
  const method = paymentMethod && PAYMENT_METHODS[paymentMethod];
  return (
    <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 700, color, fontSize: 16 }}>{formatMoney(amount, lang)} EGP</span>
          {method && <span style={{ fontSize: 11, background: '#F3F4F6', padding: '2px 8px', borderRadius: 8, display: 'inline-flex', alignItems: 'center', gap: 4 }}>{method.icon} {lang === 'ar' ? method.ar : method.en}</span>}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
          {formatDate(date, lang)}{subtitle && <> &middot; {subtitle}</>}
        </div>
        {notes && <div style={{ fontSize: 13, marginTop: 4, color: 'var(--text)' }}>{notes}</div>}
      </div>
      {canDelete && <button onClick={onDelete} style={{ color: '#e25b5b', padding: 6, cursor: 'pointer', border: 'none', background: 'none' }}><Trash2 size={16} /></button>}
    </div>
  );
}

function Modal({ onClose, title, children, wide }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }} onClick={onClose}>
      <div className="card" style={{ width: '100%', maxWidth: wide ? 500 : 420, maxHeight: '90vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ padding: 4, cursor: 'pointer', border: 'none', background: 'none', color: 'var(--text-light)' }}><X size={20} /></button>
        </div>
        <div style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}

const thStyle = { padding: '10px 12px', textAlign: 'start', fontWeight: 600, fontSize: 13, color: 'var(--text-light)', whiteSpace: 'nowrap', position: 'sticky', top: 0, background: 'var(--bg)', zIndex: 2 };
const tdStyle = { padding: '10px 12px', whiteSpace: 'nowrap' };
