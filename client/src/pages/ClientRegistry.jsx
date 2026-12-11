import { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { Database, Search, Phone, User, Calendar, Users, Shield } from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

export default function ClientRegistry() {
  const { lang, isRTL } = useLanguage();
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);

  useEffect(() => { loadData(); }, []);

  async function loadData(q) {
    setLoading(true);
    try {
      const params = q ? `?search=${encodeURIComponent(q)}` : '';
      const data = await api.get(`/registry${params}`);
      setEntries(data.entries || []);
      setTotal(data.total || 0);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  function handleSearch(val) {
    setSearch(val);
    if (val.length >= 2 || val === '') loadData(val);
  }

  if (user?.role !== 'owner') {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{lang === 'ar' ? 'غير مصرح' : 'Not authorized'}</div>;
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #1E293B 0%, #334155 100%)',
        borderRadius: 16, padding: '20px 20px 16px', marginBottom: 16,
        color: '#fff',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'rgba(99, 102, 241, 0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Database size={20} style={{ color: '#818CF8' }} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18 }}>
              {lang === 'ar' ? 'سجل بيانات العملاء' : 'Client Registry'}
            </div>
            <div style={{ fontSize: 12, color: '#94A3B8' }}>
              {lang === 'ar' ? `${new Intl.NumberFormat('en-US').format(total)} عميل مسجل` : `${new Intl.NumberFormat('en-US').format(total)} registered clients`}
            </div>
          </div>
          <div style={{
            marginInlineStart: 'auto',
            display: 'flex', alignItems: 'center', gap: 4,
            background: 'rgba(239, 68, 68, 0.15)',
            padding: '4px 10px', borderRadius: 20,
          }}>
            <Shield size={12} style={{ color: '#F87171' }} />
            <span style={{ fontSize: 10, fontWeight: 700, color: '#F87171' }}>
              {lang === 'ar' ? 'للمالك فقط' : 'Owner Only'}
            </span>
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
            return (
              <div key={entry.id} style={{
                background: 'var(--card-bg)', borderRadius: 14,
                border: '1px solid var(--border-light)',
                padding: '14px 16px',
                boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
              }}>
                {/* Top row: name + status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: 10,
                      background: isActive ? '#DCFCE7' : '#F1F5F9',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <User size={16} style={{ color: isActive ? '#16A34A' : '#94A3B8' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>
                        {entry.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                        <Phone size={11} style={{ color: 'var(--text-lighter)' }} />
                        <span dir="ltr" style={{ fontSize: 13, color: 'var(--text-light)', fontFamily: 'system-ui' }}>
                          {entry.phone}
                        </span>
                      </div>
                    </div>
                  </div>
                  {entry.client_status && (
                    <span style={{
                      fontSize: 10, fontWeight: 700,
                      padding: '3px 8px', borderRadius: 12,
                      background: isActive ? '#DCFCE7' : '#FEF2F2',
                      color: isActive ? '#166534' : '#991B1B',
                    }}>
                      {entry.client_status}
                    </span>
                  )}
                </div>

                {/* Info row */}
                <div style={{
                  display: 'flex', flexWrap: 'wrap', gap: 12,
                  padding: '8px 0 0',
                  borderTop: '1px solid var(--border-light)',
                  fontSize: 12,
                }}>
                  {/* Registered by */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Users size={12} style={{ color: '#6366F1' }} />
                    <span style={{ color: 'var(--text-light)' }}>
                      {lang === 'ar' ? 'سجّله:' : 'By:'}
                    </span>
                    <span style={{ fontWeight: 700, color: '#6366F1' }}>
                      {entry.registered_by_name || '—'}
                    </span>
                  </div>
                  {/* Assigned to */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <User size={12} style={{ color: '#F59E0B' }} />
                    <span style={{ color: 'var(--text-light)' }}>
                      {lang === 'ar' ? 'تبع:' : 'Assigned:'}
                    </span>
                    <span style={{ fontWeight: 700, color: '#F59E0B' }}>
                      {entry.assigned_to_name || '—'}
                    </span>
                  </div>
                  {/* Date */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginInlineStart: 'auto' }}>
                    <Calendar size={12} style={{ color: 'var(--text-lighter)' }} />
                    <span style={{ color: 'var(--text-lighter)', fontFamily: 'system-ui' }}>
                      {dateStr}
                    </span>
                  </div>
                </div>

                {/* Destination / service if present */}
                {(entry.destination || entry.service_type) && (
                  <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-lighter)' }}>
                    {[entry.destination, entry.service_type].filter(Boolean).join(' · ')}
                  </div>
                )}

                {/* Financial info if available */}
                {entry.client_total > 0 && (
                  <div style={{
                    marginTop: 6, display: 'flex', gap: 12, fontSize: 11,
                  }}>
                    <span style={{ color: 'var(--text-light)' }}>
                      {lang === 'ar' ? 'الإجمالي:' : 'Total:'} <strong style={{ fontFamily: 'system-ui' }}>{fmt(entry.client_total)}</strong>
                    </span>
                    <span style={{ color: '#22C55E' }}>
                      {lang === 'ar' ? 'مدفوع:' : 'Paid:'} <strong style={{ fontFamily: 'system-ui' }}>{fmt(entry.client_paid)}</strong>
                    </span>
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
