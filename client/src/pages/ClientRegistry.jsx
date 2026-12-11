import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { Database, Search, Phone, User, Calendar, Users, Shield, Download } from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

export default function ClientRegistry() {
  const { lang, isRTL } = useLanguage();
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [employeeStats, setEmployeeStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterEmployee, setFilterEmployee] = useState(null);
  const [total, setTotal] = useState(0);

  useEffect(() => { loadData(); }, [filterEmployee]);

  async function loadData(q) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('search', q);
      if (filterEmployee) params.set('employee', filterEmployee);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const data = await api.get(`/registry${qs}`);
      setEntries(data.entries || []);
      setTotal(data.total || 0);
      if (data.employeeStats) setEmployeeStats(data.employeeStats);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  function handleSearch(val) {
    setSearch(val);
    if (val.length >= 2 || val === '') loadData(val);
  }

  const filteredStats = useMemo(() => {
    if (!filterEmployee) {
      return { count: total, revenue: employeeStats.reduce((s, e) => s + (e.total_revenue || 0), 0), paid: employeeStats.reduce((s, e) => s + (e.total_paid || 0), 0) };
    }
    const emp = employeeStats.find(e => e.id === filterEmployee);
    return emp ? { count: parseInt(emp.client_count), revenue: emp.total_revenue || 0, paid: emp.total_paid || 0 } : { count: 0, revenue: 0, paid: 0 };
  }, [filterEmployee, employeeStats, total]);

  async function handleExport() {
    try {
      const token = localStorage.getItem('boulevard_token');
      const res = await fetch(`/api/registry/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'client_registry.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) { console.error(err); }
  }

  if (user?.role !== 'owner') {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{lang === 'ar' ? 'غير مصرح' : 'Not authorized'}</div>;
  }

  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #1E293B 0%, #334155 100%)',
        borderRadius: 16, padding: '16px 16px 14px', marginBottom: 12,
        color: '#fff',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'rgba(99, 102, 241, 0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Database size={18} style={{ color: '#818CF8' }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 16 }}>
              {lang === 'ar' ? 'سجل بيانات العملاء' : 'Client Registry'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={handleExport} style={{
              display: 'flex', alignItems: 'center', gap: 4,
              background: 'rgba(34, 197, 94, 0.15)', border: 'none',
              padding: '5px 10px', borderRadius: 8, cursor: 'pointer',
            }}>
              <Download size={12} style={{ color: '#4ADE80' }} />
              <span style={{ fontSize: 10, fontWeight: 700, color: '#4ADE80' }}>
                {lang === 'ar' ? 'تصدير' : 'Export'}
              </span>
            </button>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 4,
              background: 'rgba(239, 68, 68, 0.15)',
              padding: '5px 10px', borderRadius: 8,
            }}>
              <Shield size={11} style={{ color: '#F87171' }} />
              <span style={{ fontSize: 10, fontWeight: 700, color: '#F87171' }}>
                {lang === 'ar' ? 'للمالك فقط' : 'Owner Only'}
              </span>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div style={{
          display: 'flex', gap: 8, marginBottom: 10,
        }}>
          <div style={{
            flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 10,
            padding: '8px 12px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'system-ui', color: '#fff' }}>
              {fmt(filteredStats.count)}
            </div>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#64748B', letterSpacing: 0.5 }}>
              {lang === 'ar' ? 'عميل' : 'CLIENTS'}
            </div>
          </div>
          <div style={{
            flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 10,
            padding: '8px 12px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'system-ui', color: '#4ADE80' }}>
              {fmt(filteredStats.revenue)}
            </div>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#64748B', letterSpacing: 0.5 }}>
              {lang === 'ar' ? 'إجمالي' : 'TOTAL'}
            </div>
          </div>
          <div style={{
            flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 10,
            padding: '8px 12px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'system-ui', color: '#38BDF8' }}>
              {fmt(filteredStats.paid)}
            </div>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#64748B', letterSpacing: 0.5 }}>
              {lang === 'ar' ? 'مدفوع' : 'PAID'}
            </div>
          </div>
        </div>

        {/* Search */}
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            value={search}
            onChange={e => handleSearch(e.target.value)}
            placeholder={lang === 'ar' ? 'بحث بالاسم أو رقم التليفون...' : 'Search by name or phone...'}
            dir={isRTL ? 'rtl' : 'ltr'}
            style={{
              width: '100%', padding: '10px 12px 10px 38px',
              borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)',
              background: 'rgba(255,255,255,0.08)', color: '#fff',
              fontSize: 14, outline: 'none', boxSizing: 'border-box',
            }}
          />
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
        </div>
      </div>

      {/* Employee filter chips */}
      <div style={{
        display: 'flex', gap: 8, overflowX: 'auto', padding: '0 0 10px',
        WebkitOverflowScrolling: 'touch',
      }}>
        {/* All chip */}
        <button
          onClick={() => setFilterEmployee(null)}
          style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
            padding: '8px 12px', borderRadius: 12, border: 'none', cursor: 'pointer',
            background: !filterEmployee ? '#6366F1' : 'var(--card-bg)',
            outline: !filterEmployee ? '2px solid #6366F1' : '1px solid var(--border-light)',
            minWidth: 64, flexShrink: 0,
            boxShadow: !filterEmployee ? '0 2px 10px rgba(99,102,241,0.25)' : '0 1px 3px rgba(0,0,0,0.04)',
            transition: 'all 0.15s',
          }}
        >
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: !filterEmployee ? 'rgba(255,255,255,0.2)' : '#F1F5F9',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Users size={16} style={{ color: !filterEmployee ? '#fff' : '#94A3B8' }} />
          </div>
          <span style={{
            fontSize: 10, fontWeight: 700, lineHeight: 1.1,
            color: !filterEmployee ? '#fff' : 'var(--text-light)',
          }}>
            {lang === 'ar' ? 'الكل' : 'All'}
          </span>
          <span style={{
            fontSize: 11, fontWeight: 800, fontFamily: 'system-ui',
            color: !filterEmployee ? '#fff' : 'var(--text)',
          }}>
            {fmt(total)}
          </span>
        </button>

        {employeeStats.map(emp => {
          const sel = filterEmployee === emp.id;
          const color = emp.avatar_color || '#6366F1';
          return (
            <button
              key={emp.id}
              onClick={() => setFilterEmployee(sel ? null : emp.id)}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                padding: '8px 10px', borderRadius: 12, border: 'none', cursor: 'pointer',
                background: sel ? color + '15' : 'var(--card-bg)',
                outline: sel ? `2px solid ${color}` : '1px solid var(--border-light)',
                minWidth: 64, flexShrink: 0,
                boxShadow: sel ? `0 2px 10px ${color}25` : '0 1px 3px rgba(0,0,0,0.04)',
                transition: 'all 0.15s',
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: color,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontSize: 12, fontWeight: 800,
              }}>
                {getInitials(emp.name)}
              </div>
              <span style={{
                fontSize: 10, fontWeight: 700, lineHeight: 1.1,
                color: sel ? color : 'var(--text-light)',
                maxWidth: 70, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {emp.name?.split(' ')[0] || '—'}
              </span>
              <span style={{
                fontSize: 11, fontWeight: 800, fontFamily: 'system-ui',
                color: sel ? color : 'var(--text)',
              }}>
                {fmt(parseInt(emp.client_count))}
              </span>
            </button>
          );
        })}
      </div>

      {/* Entries list */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)', fontSize: 13 }}>
          {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
        </div>
      ) : entries.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)' }}>
          <Database size={32} style={{ opacity: 0.2, marginBottom: 8 }} />
          <div style={{ fontSize: 14, fontWeight: 600 }}>
            {search ? (lang === 'ar' ? 'مفيش نتائج' : 'No results') : (lang === 'ar' ? 'السجل فاضي' : 'Registry is empty')}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {entries.map(entry => {
            const regDate = entry.registered_at ? new Date(entry.registered_at) : null;
            const dateStr = regDate
              ? regDate.toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })
              : '';
            const isActive = !!entry.client_id && entry.client_status && entry.client_status !== 'cancelled' && entry.client_status !== 'lost';
            const empColor = entry.assigned_to_color || '#6366F1';
            return (
              <div key={entry.id} style={{
                background: 'var(--card-bg)', borderRadius: 14,
                border: '1px solid var(--border-light)',
                padding: '12px 14px',
                boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
              }}>
                {/* Top row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 10,
                    background: empColor,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: 12, fontWeight: 800, flexShrink: 0,
                  }}>
                    {getInitials(entry.assigned_to_name || entry.name)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {entry.name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Phone size={11} style={{ color: 'var(--text-lighter)', flexShrink: 0 }} />
                      <span dir="ltr" style={{ fontSize: 13, color: 'var(--text-light)', fontFamily: 'system-ui' }}>
                        {entry.phone}
                      </span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'end', flexShrink: 0 }}>
                    {entry.client_status && (
                      <span style={{
                        fontSize: 9, fontWeight: 700,
                        padding: '2px 7px', borderRadius: 10,
                        background: isActive ? '#DCFCE7' : '#FEF2F2',
                        color: isActive ? '#166534' : '#991B1B',
                      }}>
                        {entry.client_status}
                      </span>
                    )}
                    <div style={{ fontSize: 10, color: 'var(--text-lighter)', marginTop: 3, fontFamily: 'system-ui' }}>
                      {dateStr}
                    </div>
                  </div>
                </div>

                {/* Info pills */}
                <div style={{
                  display: 'flex', flexWrap: 'wrap', gap: 6,
                  marginTop: 8, paddingTop: 8,
                  borderTop: '1px solid var(--border-light)',
                }}>
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 8,
                    background: '#EEF2FF', color: '#4F46E5',
                    display: 'flex', alignItems: 'center', gap: 3,
                  }}>
                    <Users size={10} />
                    {lang === 'ar' ? 'سجّله' : 'By'}: {entry.registered_by_name || '—'}
                  </span>
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 8,
                    background: '#FEF9C3', color: '#A16207',
                    display: 'flex', alignItems: 'center', gap: 3,
                  }}>
                    <User size={10} />
                    {lang === 'ar' ? 'تبع' : 'For'}: {entry.assigned_to_name || '—'}
                  </span>
                  {entry.destination && (
                    <span style={{
                      fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 8,
                      background: '#F0FDF4', color: '#166534',
                    }}>
                      {entry.destination}
                    </span>
                  )}
                  {entry.service_type && (
                    <span style={{
                      fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 8,
                      background: '#F1F5F9', color: '#475569',
                    }}>
                      {entry.service_type}
                    </span>
                  )}
                </div>

                {/* Financial */}
                {entry.client_total > 0 && (
                  <div style={{
                    marginTop: 6, display: 'flex', gap: 10, fontSize: 11,
                  }}>
                    <span style={{ color: 'var(--text-light)' }}>
                      {lang === 'ar' ? 'إجمالي:' : 'Total:'} <strong style={{ fontFamily: 'system-ui' }}>{fmt(entry.client_total)}</strong>
                    </span>
                    <span style={{ color: '#22C55E' }}>
                      {lang === 'ar' ? 'مدفوع:' : 'Paid:'} <strong style={{ fontFamily: 'system-ui' }}>{fmt(entry.client_paid)}</strong>
                    </span>
                    {entry.client_total - entry.client_paid > 0 && (
                      <span style={{ color: '#EF4444' }}>
                        {lang === 'ar' ? 'متبقي:' : 'Due:'} <strong style={{ fontFamily: 'system-ui' }}>{fmt(entry.client_total - entry.client_paid)}</strong>
                      </span>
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
