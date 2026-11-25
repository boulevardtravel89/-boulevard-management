import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { formatMoney, formatDate } from '../utils/constants';
import { Calculator, Plus, ChevronDown, ChevronUp, Trash2, X, Wallet, TrendingUp, Clock, Lock, DollarSign, ArrowUpDown } from 'lucide-react';

export default function Accounts() {
  const { user } = useAuth();
  const { t, lang, isRTL } = useLanguage();
  const [tab, setTab] = useState('employees');
  const [accounts, setAccounts] = useState([]);
  const [ownerData, setOwnerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedEmp, setExpandedEmp] = useState(null);
  const [paymentModal, setPaymentModal] = useState(null);
  const [costModal, setCostModal] = useState(null);
  const [paymentHistory, setPaymentHistory] = useState(null);
  const [costHistory, setCostHistory] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', payment_date: '', notes: '' });
  const [costForm, setCostForm] = useState({ amount: '', description: '', payment_date: '', notes: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadAccounts(); }, []);

  async function loadAccounts() {
    try {
      const data = await api.get('/accounts/summary');
      setAccounts(data.accounts);
      if (data.accounts.length === 1) setExpandedEmp(data.accounts[0].employee.id);
      if (user.role === 'owner') {
        const ownerRes = await api.get('/accounts/owner-summary');
        setOwnerData(ownerRes);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function openPaymentHistory(clientId) {
    try {
      const data = await api.get(`/accounts/payments/${clientId}`);
      setPaymentHistory(data);
    } catch (err) { console.error(err); }
  }

  async function openCostHistory(clientId) {
    try {
      const data = await api.get(`/accounts/owner-costs/${clientId}`);
      setCostHistory(data);
    } catch (err) { console.error(err); }
  }

  async function handleAddPayment(e) {
    e.preventDefault();
    if (!payForm.amount || parseFloat(payForm.amount) <= 0) return;
    setSaving(true);
    try {
      await api.post('/accounts/payments', {
        client_id: paymentModal.id,
        amount: parseFloat(payForm.amount),
        payment_date: payForm.payment_date || new Date().toISOString().split('T')[0],
        notes: payForm.notes,
      });
      setPaymentModal(null);
      setPayForm({ amount: '', payment_date: '', notes: '' });
      setPaymentHistory(null);
      loadAccounts();
    } catch (err) { alert(err.message); }
    finally { setSaving(false); }
  }

  async function handleAddCost(e) {
    e.preventDefault();
    if (!costForm.amount || parseFloat(costForm.amount) <= 0) return;
    setSaving(true);
    try {
      await api.post('/accounts/owner-costs', {
        client_id: costModal.id,
        amount: parseFloat(costForm.amount),
        description: costForm.description,
        payment_date: costForm.payment_date || new Date().toISOString().split('T')[0],
        notes: costForm.notes,
      });
      setCostModal(null);
      setCostForm({ amount: '', description: '', payment_date: '', notes: '' });
      setCostHistory(null);
      loadAccounts();
    } catch (err) { alert(err.message); }
    finally { setSaving(false); }
  }

  async function handleDeletePayment(paymentId, clientId) {
    if (!confirm(lang === 'ar' ? 'حذف هذا الدفع؟' : 'Delete this payment?')) return;
    try {
      await api.delete(`/accounts/payments/${paymentId}`);
      openPaymentHistory(clientId);
      loadAccounts();
    } catch (err) { alert(err.message); }
  }

  async function handleDeleteCost(costId, clientId) {
    if (!confirm(lang === 'ar' ? 'حذف هذه التكلفة؟' : 'Delete this cost?')) return;
    try {
      await api.delete(`/accounts/owner-costs/${costId}`);
      openCostHistory(clientId);
      loadAccounts();
    } catch (err) { alert(err.message); }
  }

  const grandTotals = accounts.reduce((acc, a) => ({
    revenue: acc.revenue + a.totals.totalRevenue,
    paid: acc.paid + a.totals.totalPaid,
    remaining: acc.remaining + a.totals.totalRemaining,
    clients: acc.clients + a.totals.clientCount,
  }), { revenue: 0, paid: 0, remaining: 0, clients: 0 });

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{t('loading')}</div>;

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <Calculator size={24} style={{ color: 'var(--primary)' }} />
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>{t('accounts')}</h2>
      </div>

      {/* Tabs - owner only sees both tabs */}
      {user.role === 'owner' && (
        <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: 'var(--border-light)', borderRadius: 10, padding: 4 }}>
          <button onClick={() => setTab('employees')} style={{ flex: 1, padding: '10px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, background: tab === 'employees' ? '#fff' : 'transparent', color: tab === 'employees' ? 'var(--primary)' : 'var(--text-light)', boxShadow: tab === 'employees' ? 'var(--shadow-sm)' : 'none', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Wallet size={16} /> {t('employee_accounts')}
          </button>
          <button onClick={() => setTab('owner')} style={{ flex: 1, padding: '10px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, background: tab === 'owner' ? '#fff' : 'transparent', color: tab === 'owner' ? 'var(--primary)' : 'var(--text-light)', boxShadow: tab === 'owner' ? 'var(--shadow-sm)' : 'none', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Lock size={16} /> {t('owner_accounts')}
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
                  <div>
                    <div style={{ fontSize: 12, opacity: 0.7 }}>{t('total_service_cost')}</div>
                    <div style={{ fontSize: 22, fontWeight: 700 }}>{formatMoney(grandTotals.revenue, lang)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, opacity: 0.7 }}>{t('total_collected')}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: '#6ee7b7' }}>{formatMoney(grandTotals.paid, lang)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, opacity: 0.7 }}>{t('total_remaining')}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: '#fcd34d' }}>{formatMoney(grandTotals.remaining, lang)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, opacity: 0.7 }}>{t('total_clients')}</div>
                    <div style={{ fontSize: 22, fontWeight: 700 }}>{grandTotals.clients}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {accounts.map(acc => {
            const isExpanded = expandedEmp === acc.employee.id;
            return (
              <div key={acc.employee.id} className="card" style={{ marginBottom: 16, overflow: 'hidden' }}>
                <div onClick={() => setExpandedEmp(isExpanded ? null : acc.employee.id)} style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: isExpanded ? 'var(--primary-lighter)' : 'transparent', transition: 'background 0.2s' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="avatar" style={{ background: acc.employee.avatar_color || '#6366f1', width: 40, height: 40, fontSize: 14 }}>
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
                        <div style={{ overflowX: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                            <thead>
                              <tr style={{ background: 'var(--bg)' }}>
                                <th style={thStyle}>{t('client_name')}</th>
                                <th style={thStyle}>{t('destination')}</th>
                                <th style={thStyle}>{t('total_service_cost')}</th>
                                <th style={thStyle}>{t('paid_label')}</th>
                                <th style={thStyle}>{t('remaining')}</th>
                                <th style={thStyle}></th>
                              </tr>
                            </thead>
                            <tbody>
                              {acc.clients.map(c => (
                                <tr key={c.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                  <td style={tdStyle}>
                                    <div style={{ fontWeight: 600 }}>{c.name}</div>
                                    <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{c.phone}</div>
                                  </td>
                                  <td style={tdStyle}>{c.destination || '-'}</td>
                                  <td style={tdStyle}>{formatMoney(c.total_amount, lang)}</td>
                                  <td style={{ ...tdStyle, color: '#22c55e', fontWeight: 600 }}>{formatMoney(c.paid_amount, lang)}</td>
                                  <td style={{ ...tdStyle, color: c.remaining > 0 ? '#e25b5b' : '#22c55e', fontWeight: 600 }}>{formatMoney(c.remaining, lang)}</td>
                                  <td style={tdStyle}>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                      <button className="btn btn-sm btn-primary" onClick={() => { setPaymentModal(c); setPayForm({ amount: '', payment_date: new Date().toISOString().split('T')[0], notes: '' }); }} style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}>
                                        <Plus size={14} /> {t('add_payment')}
                                      </button>
                                      <button className="btn btn-sm btn-outline" onClick={() => openPaymentHistory(c.id)} style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}>
                                        <Clock size={14} /> {t('history')}
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div style={{ padding: '12px 20px', background: 'var(--bg)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Wallet size={16} style={{ color: 'var(--primary)' }} />
                            <span style={{ fontSize: 13, color: 'var(--text-light)' }}>{t('total_service_cost')}:</span>
                            <span style={{ fontWeight: 700 }}>{formatMoney(acc.totals.totalRevenue, lang)} {t('egp')}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <TrendingUp size={16} style={{ color: '#22c55e' }} />
                            <span style={{ fontSize: 13, color: 'var(--text-light)' }}>{t('total_collected')}:</span>
                            <span style={{ fontWeight: 700, color: '#22c55e' }}>{formatMoney(acc.totals.totalPaid, lang)} {t('egp')}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Clock size={16} style={{ color: '#e25b5b' }} />
                            <span style={{ fontSize: 13, color: 'var(--text-light)' }}>{t('total_remaining')}:</span>
                            <span style={{ fontWeight: 700, color: '#e25b5b' }}>{formatMoney(acc.totals.totalRemaining, lang)} {t('egp')}</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {/* ========== OWNER PRIVATE TAB ========== */}
      {tab === 'owner' && ownerData && (
        <>
          {/* Owner Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 20 }}>
            <div className="card" style={{ padding: 16, textAlign: 'center' }}>
              <DollarSign size={20} style={{ color: 'var(--primary)', margin: '0 auto 6px' }} />
              <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{t('client_payments_total')}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#22c55e' }}>{formatMoney(ownerData.totals.totalClientPaid, lang)}</div>
            </div>
            <div className="card" style={{ padding: 16, textAlign: 'center' }}>
              <ArrowUpDown size={20} style={{ color: '#e25b5b', margin: '0 auto 6px' }} />
              <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{t('owner_costs_total')}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#e25b5b' }}>{formatMoney(ownerData.totals.totalOwnerCost, lang)}</div>
            </div>
            <div className="card" style={{ padding: 16, textAlign: 'center', background: ownerData.totals.totalProfit >= 0 ? 'var(--success-light)' : 'var(--danger-light)' }}>
              <TrendingUp size={20} style={{ color: ownerData.totals.totalProfit >= 0 ? 'var(--success)' : 'var(--danger)', margin: '0 auto 6px' }} />
              <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{t('profit_margin')}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: ownerData.totals.totalProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>{formatMoney(ownerData.totals.totalProfit, lang)}</div>
            </div>
            <div className="card" style={{ padding: 16, textAlign: 'center' }}>
              <Clock size={20} style={{ color: 'var(--warning)', margin: '0 auto 6px' }} />
              <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{t('client_remaining_total')}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--warning)' }}>{formatMoney(ownerData.totals.totalClientRemaining, lang)}</div>
            </div>
          </div>

          {/* Owner Clients Table */}
          <div className="card" style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ background: 'var(--bg)' }}>
                    <th style={thStyle}>{t('client_name')}</th>
                    <th style={thStyle}>{t('destination')}</th>
                    <th style={thStyle}>{t('total_service_cost')}</th>
                    <th style={thStyle}>{t('client_paid')}</th>
                    <th style={thStyle}>{t('client_remaining_label')}</th>
                    <th style={thStyle}>{t('my_costs')}</th>
                    <th style={thStyle}>{t('profit')}</th>
                    <th style={thStyle}></th>
                  </tr>
                </thead>
                <tbody>
                  {ownerData.clients.map(c => (
                    <tr key={c.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 600 }}>{c.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{c.phone}</div>
                      </td>
                      <td style={tdStyle}>{c.destination || '-'}</td>
                      <td style={tdStyle}>{formatMoney(c.total_amount, lang)}</td>
                      <td style={{ ...tdStyle, color: '#22c55e', fontWeight: 600 }}>{formatMoney(c.client_paid, lang)}</td>
                      <td style={{ ...tdStyle, color: c.client_remaining > 0 ? '#e25b5b' : '#22c55e', fontWeight: 600 }}>{formatMoney(c.client_remaining, lang)}</td>
                      <td style={{ ...tdStyle, color: '#e25b5b', fontWeight: 600 }}>{formatMoney(c.owner_cost, lang)}</td>
                      <td style={{ ...tdStyle, fontWeight: 700, color: c.profit >= 0 ? '#22c55e' : '#e25b5b' }}>{formatMoney(c.profit, lang)}</td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-sm" onClick={() => { setCostModal(c); setCostForm({ amount: '', description: '', payment_date: new Date().toISOString().split('T')[0], notes: '' }); }} style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4, background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', borderRadius: 6, cursor: 'pointer' }}>
                            <Plus size={14} /> {t('add_cost')}
                          </button>
                          <button className="btn btn-sm btn-outline" onClick={() => openCostHistory(c.id)} style={{ fontSize: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={14} /> {t('history')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {ownerData.clients.length > 0 && (
              <div style={{ padding: '14px 20px', background: 'linear-gradient(135deg, #1E2A3A 0%, #2A3A4E 100%)', color: '#fff', display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: 16 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 11, opacity: 0.7 }}>{t('client_payments_total')}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#6ee7b7' }}>{formatMoney(ownerData.totals.totalClientPaid, lang)} {t('egp')}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 11, opacity: 0.7 }}>{t('owner_costs_total')}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#fca5a5' }}>{formatMoney(ownerData.totals.totalOwnerCost, lang)} {t('egp')}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 11, opacity: 0.7 }}>{t('profit_margin')}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#fcd34d' }}>{formatMoney(ownerData.totals.totalProfit, lang)} {t('egp')}</div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ========== MODALS ========== */}

      {/* Add Payment Modal */}
      {paymentModal && (
        <Modal onClose={() => setPaymentModal(null)} title={t('add_payment')}>
          <form onSubmit={handleAddPayment}>
            <div style={{ marginBottom: 12, padding: 12, background: 'var(--primary-lighter)', borderRadius: 8 }}>
              <div style={{ fontSize: 13, color: 'var(--text-light)' }}>{t('client_name')}</div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{paymentModal.name}</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>
                {t('total_service_cost')}: {formatMoney(paymentModal.total_amount, lang)} {t('egp')} &middot; {t('paid_label')}: {formatMoney(paymentModal.paid_amount, lang)} {t('egp')} &middot; {t('remaining')}: {formatMoney(paymentModal.remaining, lang)} {t('egp')}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">{t('payment_amount')} ({t('egp')}) *</label>
              <input type="number" className="form-input" value={payForm.amount} onChange={e => setPayForm(p => ({ ...p, amount: e.target.value }))} placeholder="0" dir="ltr" required min="1" step="any" />
            </div>
            <div className="form-group">
              <label className="form-label">{t('payment_date_label')}</label>
              <input type="date" className="form-input" value={payForm.payment_date} onChange={e => setPayForm(p => ({ ...p, payment_date: e.target.value }))} dir="ltr" />
            </div>
            <div className="form-group">
              <label className="form-label">{t('notes')}</label>
              <input className="form-input" value={payForm.notes} onChange={e => setPayForm(p => ({ ...p, notes: e.target.value }))} placeholder={t('payment_notes_placeholder')} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={saving}>
              {saving ? t('saving') : t('record_payment')}
            </button>
          </form>
        </Modal>
      )}

      {/* Add Cost Modal (Owner) */}
      {costModal && (
        <Modal onClose={() => setCostModal(null)} title={t('add_cost')}>
          <form onSubmit={handleAddCost}>
            <div style={{ marginBottom: 12, padding: 12, background: '#fef3c7', borderRadius: 8 }}>
              <div style={{ fontSize: 13, color: 'var(--text-light)' }}>{t('client_name')}</div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{costModal.name}</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>
                {t('client_paid')}: {formatMoney(costModal.client_paid, lang)} {t('egp')} &middot; {t('my_costs')}: {formatMoney(costModal.owner_cost, lang)} {t('egp')} &middot; {t('profit')}: {formatMoney(costModal.profit, lang)} {t('egp')}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">{t('cost_amount')} ({t('egp')}) *</label>
              <input type="number" className="form-input" value={costForm.amount} onChange={e => setCostForm(p => ({ ...p, amount: e.target.value }))} placeholder="0" dir="ltr" required min="1" step="any" />
            </div>
            <div className="form-group">
              <label className="form-label">{t('cost_description')}</label>
              <input className="form-input" value={costForm.description} onChange={e => setCostForm(p => ({ ...p, description: e.target.value }))} placeholder={t('cost_description_placeholder')} />
            </div>
            <div className="form-group">
              <label className="form-label">{t('payment_date_label')}</label>
              <input type="date" className="form-input" value={costForm.payment_date} onChange={e => setCostForm(p => ({ ...p, payment_date: e.target.value }))} dir="ltr" />
            </div>
            <div className="form-group">
              <label className="form-label">{t('notes')}</label>
              <input className="form-input" value={costForm.notes} onChange={e => setCostForm(p => ({ ...p, notes: e.target.value }))} placeholder={t('cost_notes_placeholder')} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={saving}>
              {saving ? t('saving') : t('record_cost')}
            </button>
          </form>
        </Modal>
      )}

      {/* Payment History Modal */}
      {paymentHistory && (
        <Modal onClose={() => setPaymentHistory(null)} title={`${t('payment_history')} - ${paymentHistory.client?.name}`} wide>
          {paymentHistory.payments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-light)' }}>{t('no_payments_yet')}</div>
          ) : (
            paymentHistory.payments.map(p => (
              <div key={p.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#22c55e', fontSize: 16 }}>{formatMoney(p.amount, lang)} {t('egp')}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
                    {formatDate(p.payment_date, lang)} &middot; {p.recorded_by_name}
                  </div>
                  {p.notes && <div style={{ fontSize: 13, marginTop: 4, color: 'var(--text)' }}>{p.notes}</div>}
                </div>
                {(user.role === 'owner' || p.recorded_by === user.id) && (
                  <button onClick={() => handleDeletePayment(p.id, p.client_id)} style={{ color: '#e25b5b', padding: 6, cursor: 'pointer', border: 'none', background: 'none' }}>
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))
          )}
        </Modal>
      )}

      {/* Cost History Modal (Owner) */}
      {costHistory && (
        <Modal onClose={() => setCostHistory(null)} title={`${t('cost_history')} - ${costHistory.client?.name}`} wide>
          {costHistory.costs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-light)' }}>{t('no_costs_yet')}</div>
          ) : (
            costHistory.costs.map(c => (
              <div key={c.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#e25b5b', fontSize: 16 }}>{formatMoney(c.amount, lang)} {t('egp')}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
                    {formatDate(c.payment_date, lang)}
                    {c.description && <> &middot; {c.description}</>}
                  </div>
                  {c.notes && <div style={{ fontSize: 13, marginTop: 4, color: 'var(--text)' }}>{c.notes}</div>}
                </div>
                <button onClick={() => handleDeleteCost(c.id, c.client_id)} style={{ color: '#e25b5b', padding: 6, cursor: 'pointer', border: 'none', background: 'none' }}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </Modal>
      )}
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

const thStyle = { padding: '10px 12px', textAlign: 'start', fontWeight: 600, fontSize: 13, color: 'var(--text-light)', whiteSpace: 'nowrap' };
const tdStyle = { padding: '10px 12px', whiteSpace: 'nowrap' };
