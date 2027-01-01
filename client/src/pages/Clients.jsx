import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useYear } from '../contexts/YearContext';
import { api } from '../utils/api';
import { getStatusOptions, getStatusLabel, formatMoney } from '../utils/constants';
import { Search, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import PhoneActions, { toEnglishNumerals } from '../components/PhoneActions';

export default function Clients() {
  const { user } = useAuth();
  const { dataVersion } = useSocket();
  const { t, lang, isRTL } = useLanguage();
  const { selectedYear } = useYear();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [employees, setEmployees] = useState([]);
  const [employeeFilter, setEmployeeFilter] = useState('');
  const periodFilter = searchParams.get('filter') || '';

  useEffect(() => {
    loadClients();
    if (user.role === 'owner') {
      api.get('/users').then(d => setEmployees(d.users.filter(u => u.role === 'sales' || u.role === 'owner')));
    }
  }, [search, statusFilter, employeeFilter, periodFilter, dataVersion, selectedYear]);

  async function loadClients() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (employeeFilter) params.set('assigned_to', employeeFilter);
      if (periodFilter) params.set('period', periodFilter);
      if (selectedYear) params.set('year', selectedYear);
      const data = await api.get(`/clients?${params.toString()}`);
      setClients(data.clients);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const paymentPercent = (c) => c.total_amount > 0 ? Math.round((c.paid_amount / c.total_amount) * 100) : 0;
  const statusOpts = getStatusOptions(lang);
  const Arrow = isRTL ? ChevronLeft : ChevronRight;

  function daysAgoText(dateStr) {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    const now = new Date();
    now.setHours(0,0,0,0);
    date.setHours(0,0,0,0);
    const diff = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    if (diff === 0) return lang === 'ar' ? 'النهاردة' : 'Today';
    if (diff === 1) return lang === 'ar' ? 'امبارح' : 'Yesterday';
    return lang === 'ar' ? `من ${diff} يوم` : `${diff} days ago`;
  }

  function submissionDaysBadge(dateStr) {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    const now = new Date();
    now.setHours(0,0,0,0);
    date.setHours(0,0,0,0);
    const days = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    let bg, color;
    if (days <= 1) { bg = '#DCFCE7'; color = '#16a34a'; }
    else if (days <= 3) { bg = '#D1FAE5'; color = '#059669'; }
    else if (days <= 7) { bg = '#DBEAFE'; color = '#2563EB'; }
    else if (days <= 14) { bg = '#FEF3C7'; color = '#D97706'; }
    else if (days <= 30) { bg = '#FFEDD5'; color = '#EA580C'; }
    else { bg = '#FEE2E2'; color = '#DC2626'; }
    const label = days === 0
      ? (lang === 'ar' ? 'النهاردة' : 'Today')
      : (lang === 'ar' ? `${days} يوم` : `${days}d`);
    return { days, bg, color, label };
  }

  return (
    <div>
      <div className="filters-row">
        <div className="search-bar" style={{ flex: 1, maxWidth: 400 }}>
          <Search size={18} color="var(--text-light)" />
          <input placeholder={t('search_placeholder')} value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-select" style={{ width: 'auto', minWidth: 140 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">{t('all_statuses')}</option>
          {statusOpts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        {user.role === 'owner' && (
          <select className="form-select" style={{ width: 'auto', minWidth: 140 }} value={employeeFilter} onChange={e => setEmployeeFilter(e.target.value)}>
            <option value="">{t('all_employees')}</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        )}
        {periodFilter && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#F3E8FF', color: '#7C3AED', padding: '6px 12px', borderRadius: 20, fontSize: 13, fontWeight: 600 }}>
            {lang === 'ar' ? 'عملاء هذا الشهر' : 'This Month'}
            <button onClick={() => setSearchParams({})} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#7C3AED', fontWeight: 700, fontSize: 16, padding: 0, lineHeight: 1 }}>✕</button>
          </div>
        )}
      </div>

      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('client_name')}</th>
                <th>{t('phone_number')}</th>
                <th>{t('destination')}</th>
                <th>{t('status')}</th>
                <th>{t('amount')}</th>
                <th>{lang === 'ar' ? 'يوم التقديم' : 'Submitted'}</th>
                {user.role === 'owner' && <th>{t('employee')}</th>}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={user.role === 'owner' ? 8 : 7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-light)' }}>{t('loading')}</td></tr>
              ) : clients.length === 0 ? (
                <tr><td colSpan={user.role === 'owner' ? 8 : 7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-light)' }}>{t('no_clients')}</td></tr>
              ) : (
                clients.map(c => (
                  <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/clients/${c.id}`)}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      {c.governorate && <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{c.governorate}</div>}
                    </td>
                    <td>
                      <div dir="ltr" style={{ textAlign: isRTL ? 'right' : 'left', marginBottom: 4 }}>{toEnglishNumerals(c.phone)}</div>
                      <PhoneActions phone={c.phone} size="small" />
                    </td>
                    <td>{c.destination || '-'}</td>
                    <td><span className={`status-badge status-${c.status}`}>{getStatusLabel(c.status, lang)}</span></td>
                    <td>
                      <div style={{ fontSize: 13 }}>{formatMoney(c.paid_amount, lang)} / {formatMoney(c.total_amount, lang)}</div>
                      {c.total_amount > 0 && (
                        <>
                          <div className="progress-bar" style={{ width: 80, marginTop: 4 }}>
                            <div className="progress-bar-fill" style={{ width: `${paymentPercent(c)}%`, background: paymentPercent(c) >= 100 ? 'var(--success)' : 'var(--primary)' }} />
                          </div>
                          {c.total_amount > c.paid_amount && (
                            <div style={{ fontSize: 11, color: '#C2410C', fontWeight: 600, marginTop: 2 }}>
                              {lang === 'ar' ? 'متبقي' : 'Left'}: {formatMoney(c.total_amount - c.paid_amount, lang)}
                            </div>
                          )}
                        </>
                      )}
                      {c.last_payment_date && (
                        <div style={{ fontSize: 11, color: '#6366f1', marginTop: 3, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: '#6366f1', flexShrink: 0 }} />
                          {lang === 'ar' ? 'اخر دفع' : 'Last paid'}: {daysAgoText(c.last_payment_date)}
                          {c.payment_count > 1 && <span style={{ color: 'var(--text-light)' }}>({c.payment_count} {lang === 'ar' ? 'دفعات' : 'payments'})</span>}
                        </div>
                      )}
                    </td>
                    <td>
                      {(() => {
                        const hasPartialPayment = c.paid_amount > 0 && c.paid_amount < c.total_amount;
                        if (!hasPartialPayment || !c.submission_date) return <span style={{ color: 'var(--text-lighter)', fontSize: 12 }}>-</span>;
                        const badge = submissionDaysBadge(c.submission_date);
                        if (!badge) return <span style={{ color: 'var(--text-lighter)', fontSize: 12 }}>-</span>;
                        const dateStr = new Date(c.submission_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
                            <span style={{ background: badge.bg, color: badge.color, padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                              {badge.label}
                            </span>
                            <span style={{ fontSize: 11, color: 'var(--text-light)' }}>{dateStr}</span>
                          </div>
                        );
                      })()}
                    </td>
                    {user.role === 'owner' && (
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {c.assigned_to_color && <div className="avatar avatar-sm" style={{ background: c.assigned_to_color }}>{c.assigned_to_name?.[0]}</div>}
                          <span style={{ fontSize: 13 }}>{c.assigned_to_name || '-'}</span>
                        </div>
                      </td>
                    )}
                    <td><Arrow size={16} color="var(--text-lighter)" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <button className="fab" onClick={() => navigate('/clients/new')} title={t('add_client')}>
        <Plus size={24} />
      </button>
    </div>
  );
}
