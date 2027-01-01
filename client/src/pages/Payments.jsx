import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useYear } from '../contexts/YearContext';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import {
  Banknote, Search, ChevronDown, ChevronUp, User,
  CheckCircle2, Clock, AlertCircle, Calendar, FileText
} from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

export default function Payments() {
  const { lang } = useLanguage();
  const { selectedYear } = useYear();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState({ clients: [], totals: {} });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [history, setHistory] = useState({});
  const [filter, setFilter] = useState('all');

  useEffect(() => { loadData(); }, [selectedYear]);

  async function loadData() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (selectedYear) params.set('year', selectedYear);
      const res = await api.get(`/payments?${params}`);
      setData(res);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  useEffect(() => {
    const timer = setTimeout(() => loadData(), 300);
    return () => clearTimeout(timer);
  }, [search]);

  async function loadHistory(clientId) {
    if (history[clientId]) return;
    try {
      const res = await api.get(`/payments/${clientId}/history`);
      setHistory(prev => ({ ...prev, [clientId]: res.payments }));
    } catch {}
  }

  function toggleExpand(clientId) {
    if (expandedId === clientId) {
      setExpandedId(null);
    } else {
      setExpandedId(clientId);
      loadHistory(clientId);
    }
  }

  const filtered = useMemo(() => {
    if (filter === 'all') return data.clients;
    if (filter === 'paid_full') return data.clients.filter(c => parseFloat(c.remaining) <= 0);
    if (filter === 'partial') return data.clients.filter(c => parseFloat(c.remaining) > 0);
    return data.clients;
  }, [data.clients, filter]);

  if (user?.role !== 'owner') {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{lang === 'ar' ? 'غير مصرح' : 'Not authorized'}</div>;
  }

  const totals = data.totals || {};

  return (
    <div style={{ paddingBottom: 20 }}>
      {/* Summary Cards */}
      <div style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        borderRadius: 16, padding: 16, marginBottom: 16,
        color: '#fff',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Banknote size={18} style={{ color: '#4ADE80' }} />
          <span style={{ fontWeight: 700, fontSize: 15 }}>{lang === 'ar' ? 'المدفوعات' : 'Payments'}</span>
          <span style={{
            marginInlineStart: 'auto', fontSize: 11, fontWeight: 600,
            background: 'rgba(255,255,255,0.1)', padding: '3px 10px', borderRadius: 20, color: '#94A3B8',
          }}>
            {fmt(totals.client_count || 0)} {lang === 'ar' ? 'عميل' : 'clients'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { label: lang === 'ar' ? 'الإجمالي' : 'Total', value: totals.total, color: '#E2E8F0' },
            { label: lang === 'ar' ? 'المدفوع' : 'Paid', value: totals.paid, color: '#4ADE80' },
            { label: lang === 'ar' ? 'المتبقي' : 'Remaining', value: totals.remaining, color: '#F87171' },
          ].map(item => (
            <div key={item.label} style={{
              flex: 1, textAlign: 'center', padding: '10px 4px',
              background: 'rgba(255,255,255,0.06)', borderRadius: 12,
            }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: '#64748B', letterSpacing: 0.5, marginBottom: 4 }}>{item.label}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: item.color, fontFamily: 'system-ui' }}>{fmt(item.value)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Search + Filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', left: 12, right: 'auto', color: 'var(--text-lighter)' }} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={lang === 'ar' ? 'بحث بالاسم أو الموبايل...' : 'Search name or phone...'}
            style={{
              width: '100%', padding: '10px 10px 10px 36px', borderRadius: 10,
              border: '1px solid var(--border-light)', background: 'var(--card-bg)',
              fontSize: 13, color: 'var(--text)', outline: 'none', boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {[
          { key: 'all', label: lang === 'ar' ? 'الكل' : 'All', icon: null },
          { key: 'paid_full', label: lang === 'ar' ? 'مكتمل' : 'Paid Full', icon: CheckCircle2, color: '#22C55E' },
          { key: 'partial', label: lang === 'ar' ? 'جزئي' : 'Partial', icon: Clock, color: '#F59E0B' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            style={{
              padding: '6px 14px', borderRadius: 20, border: 'none', cursor: 'pointer',
              fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4,
              background: filter === f.key ? 'var(--primary)' : 'var(--card-bg)',
              color: filter === f.key ? '#fff' : 'var(--text-light)',
              border: filter === f.key ? 'none' : '1px solid var(--border-light)',
            }}
          >
            {f.icon && <f.icon size={13} />}
            {f.label}
          </button>
        ))}
      </div>

      {/* Client list */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)', fontSize: 13 }}>
          {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)' }}>
          <Banknote size={32} style={{ opacity: 0.2, marginBottom: 8 }} />
          <div style={{ fontSize: 14, fontWeight: 600 }}>{lang === 'ar' ? 'لا توجد مدفوعات' : 'No payments found'}</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(client => {
            const total = parseFloat(client.total_amount) || 0;
            const paid = parseFloat(client.paid_amount) || 0;
            const remaining = parseFloat(client.remaining) || 0;
            const paidPercent = total > 0 ? Math.min((paid / total) * 100, 100) : 0;
            const isFullyPaid = remaining <= 0;
            const isExpanded = expandedId === client.id;

            return (
              <div key={client.id} style={{
                background: 'var(--card-bg)', borderRadius: 14,
                border: '1px solid var(--border-light)', overflow: 'hidden',
              }}>
                {/* Client row */}
                <button
                  onClick={() => toggleExpand(client.id)}
                  style={{
                    width: '100%', padding: '12px 14px', border: 'none', cursor: 'pointer',
                    background: 'transparent', textAlign: 'inherit', display: 'flex', alignItems: 'center', gap: 10,
                  }}
                >
                  <div style={{
                    width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isFullyPaid ? '#22C55E15' : '#F59E0B15',
                  }}>
                    {isFullyPaid
                      ? <CheckCircle2 size={18} style={{ color: '#22C55E' }} />
                      : <AlertCircle size={18} style={{ color: '#F59E0B' }} />
                    }
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 2 }}>
                      {client.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-lighter)', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      {(client.assigned_name || client.created_by_name) && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: 'var(--primary)', fontWeight: 600 }}>
                          <User size={10} />
                          {client.assigned_name || client.created_by_name}
                        </span>
                      )}
                      {client.destination && <span>{client.destination}</span>}
                      {client.service_type && <span>· {client.service_type}</span>}
                    </div>
                    {/* Progress bar */}
                    <div style={{ marginTop: 6, height: 4, borderRadius: 2, background: 'var(--border-light)', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', borderRadius: 2,
                        width: `${paidPercent}%`,
                        background: isFullyPaid ? '#22C55E' : '#F59E0B',
                        transition: 'width 0.3s',
                      }} />
                    </div>
                  </div>

                  <div style={{ textAlign: 'end', flexShrink: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#22C55E', fontFamily: 'system-ui' }}>
                      {fmt(paid)}
                    </div>
                    {remaining > 0 && (
                      <div style={{ fontSize: 11, color: '#F87171', fontWeight: 600, fontFamily: 'system-ui' }}>
                        {lang === 'ar' ? 'باقي' : 'Left'}: {fmt(remaining)}
                      </div>
                    )}
                    {isFullyPaid && (
                      <div style={{ fontSize: 10, color: '#22C55E', fontWeight: 600 }}>
                        {lang === 'ar' ? 'مكتمل' : 'Paid'}
                      </div>
                    )}
                  </div>

                  {isExpanded ? <ChevronUp size={16} style={{ color: 'var(--text-lighter)' }} /> : <ChevronDown size={16} style={{ color: 'var(--text-lighter)' }} />}
                </button>

                {/* Expanded: payment history */}
                {isExpanded && (
                  <div style={{ borderTop: '1px solid var(--border-light)', padding: '10px 14px', background: 'var(--bg)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-light)' }}>
                        {lang === 'ar' ? 'سجل الدفعات' : 'Payment History'}
                      </span>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate(`/invoice/${client.id}`); }}
                          style={{
                            fontSize: 11, fontWeight: 700, color: '#fff', background: 'var(--primary)',
                            border: 'none', cursor: 'pointer', padding: '4px 10px', borderRadius: 6,
                            display: 'flex', alignItems: 'center', gap: 3,
                          }}
                        >
                          <FileText size={12} />
                          {lang === 'ar' ? 'فاتورة' : 'Invoice'}
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate(`/clients/${client.id}`); }}
                          style={{
                            fontSize: 11, fontWeight: 600, color: 'var(--primary)',
                            background: 'none', border: '1px solid var(--border-light)', cursor: 'pointer',
                            padding: '4px 10px', borderRadius: 6,
                          }}
                        >
                          {lang === 'ar' ? 'فتح العميل' : 'Open Client'}
                        </button>
                      </div>
                    </div>

                    {/* Info row */}
                    <div style={{
                      display: 'flex', gap: 12, marginBottom: 10, padding: '8px 10px',
                      background: 'var(--card-bg)', borderRadius: 8, fontSize: 11, color: 'var(--text-light)',
                    }}>
                      <span>{lang === 'ar' ? 'الإجمالي' : 'Total'}: <strong style={{ color: 'var(--text)', fontFamily: 'system-ui' }}>{fmt(total)}</strong></span>
                      <span>{lang === 'ar' ? 'مدفوع' : 'Paid'}: <strong style={{ color: '#22C55E', fontFamily: 'system-ui' }}>{fmt(paid)}</strong></span>
                      <span>{lang === 'ar' ? 'باقي' : 'Left'}: <strong style={{ color: remaining > 0 ? '#F87171' : '#22C55E', fontFamily: 'system-ui' }}>{fmt(remaining)}</strong></span>
                    </div>

                    {/* Payment entries */}
                    {!history[client.id] ? (
                      <div style={{ textAlign: 'center', padding: 10, fontSize: 12, color: 'var(--text-lighter)' }}>
                        {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
                      </div>
                    ) : history[client.id].length === 0 ? (
                      <div style={{ textAlign: 'center', padding: 10, fontSize: 12, color: 'var(--text-lighter)' }}>
                        {lang === 'ar' ? 'لا توجد دفعات مسجلة' : 'No payments recorded'}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {history[client.id].map((p, idx) => {
                          const pDate = new Date(p.payment_date + 'T00:00:00');
                          const dateStr = lang === 'ar'
                            ? pDate.toLocaleDateString('ar-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' })
                            : pDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

                          return (
                            <div key={p.id} style={{
                              display: 'flex', alignItems: 'center', gap: 8,
                              padding: '8px 10px', background: 'var(--card-bg)', borderRadius: 8,
                            }}>
                              <div style={{
                                width: 28, height: 28, borderRadius: 7,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                background: '#22C55E12', flexShrink: 0,
                              }}>
                                <Banknote size={14} style={{ color: '#22C55E' }} />
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>
                                  {fmt(p.amount)} <span style={{ fontSize: 10, color: 'var(--text-lighter)', fontWeight: 400 }}>
                                    {p.payment_method === 'cash' ? (lang === 'ar' ? 'كاش' : 'Cash') : p.payment_method}
                                  </span>
                                </div>
                                <div style={{ fontSize: 10, color: 'var(--text-lighter)' }}>
                                  {dateStr}
                                  {p.recorded_by_name && <span> · {p.recorded_by_name}</span>}
                                </div>
                              </div>
                              {p.notes && (
                                <span style={{ fontSize: 10, color: 'var(--text-lighter)', maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {p.notes}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
