import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { formatDate, getStatusLabel } from '../utils/constants';
import { CheckCircle, Clock, AlertTriangle, CalendarDays, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import PhoneActions, { toEnglishNumerals } from '../components/PhoneActions';

export default function FollowUps() {
  const { user } = useAuth();
  const { dataVersion, markFollowupsRead } = useSocket();
  const { t, lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [tab, setTab] = useState('today');
  const [followups, setFollowups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  useEffect(() => { loadFollowups(); markFollowupsRead(); }, [tab, dataVersion]);

  useEffect(() => { setSelectedEmployee(null); }, [tab]);

  async function loadFollowups() {
    setLoading(true);
    try {
      let data;
      if (tab === 'today') {
        data = await api.get('/followups/today');
      } else if (tab === 'upcoming') {
        data = await api.get('/followups/upcoming?days=14');
      } else {
        data = await api.get('/followups?completed=true');
      }
      setFollowups(data.followups);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function completeFollowup(id) {
    try {
      await api.patch(`/followups/${id}`, { is_completed: true });
      setFollowups(prev => prev.filter(f => f.id !== id));
    } catch (err) {
      console.error(err);
    }
  }

  const employeeGroups = useMemo(() => {
    if (user.role !== 'owner' || tab !== 'today') return [];
    const map = {};
    followups.forEach(f => {
      const key = f.user_id || 'unknown';
      if (!map[key]) {
        map[key] = {
          userId: f.user_id,
          name: f.user_name || '—',
          avatarColor: f.avatar_color || '#4F7CAC',
          count: 0,
          pending: 0,
        };
      }
      map[key].count++;
      if (!f.is_completed) map[key].pending++;
    });
    return Object.values(map).sort((a, b) => b.pending - a.pending);
  }, [followups, user.role, tab]);

  const filteredFollowups = useMemo(() => {
    if (!selectedEmployee) return followups;
    return followups.filter(f => f.user_id === selectedEmployee);
  }, [followups, selectedEmployee]);

  const todayStr = new Date().toISOString().split('T')[0];
  const Arrow = isRTL ? ChevronLeft : ChevronRight;
  const totalPending = followups.filter(f => !f.is_completed).length;
  const overdueCount = followups.filter(f => !f.is_completed && f.follow_up_date && f.follow_up_date.split('T')[0] < todayStr).length;
  const todayCount = totalPending - overdueCount;

  return (
    <div>
      <div className="tab-bar">
        <button className={`tab-item ${tab === 'today' ? 'active' : ''}`} onClick={() => setTab('today')}>
          <AlertTriangle size={16} style={{ verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {t('today')}
        </button>
        <button className={`tab-item ${tab === 'upcoming' ? 'active' : ''}`} onClick={() => setTab('upcoming')}>
          <CalendarDays size={16} style={{ verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {t('upcoming')}
        </button>
        <button className={`tab-item ${tab === 'completed' ? 'active' : ''}`} onClick={() => setTab('completed')}>
          <CheckCircle size={16} style={{ verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {t('completed')}
        </button>
      </div>

      {tab === 'today' && !loading && followups.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
          borderRadius: 16,
          padding: '18px 20px',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          boxShadow: '0 4px 20px rgba(15, 52, 96, 0.25)',
        }}>
          <div style={{
            width: 46,
            height: 46,
            borderRadius: 13,
            background: 'rgba(255, 255, 255, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <CalendarDays size={22} color="#e0e0e0" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>
              {new Intl.NumberFormat('en-US').format(totalPending)}
              <span style={{ fontSize: 14, fontWeight: 500, opacity: 0.8, marginInlineStart: 6 }}>
                {lang === 'ar' ? 'متابعة معلقة' : 'pending follow-ups'}
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', marginTop: 2, display: 'flex', gap: 12 }}>
              {overdueCount > 0 && (
                <span style={{ color: '#ff6b6b' }}>
                  {lang === 'ar'
                    ? `${new Intl.NumberFormat('en-US').format(overdueCount)} متأخرة`
                    : `${new Intl.NumberFormat('en-US').format(overdueCount)} overdue`}
                </span>
              )}
              {todayCount > 0 && (
                <span>
                  {lang === 'ar'
                    ? `${new Intl.NumberFormat('en-US').format(todayCount)} اليوم`
                    : `${new Intl.NumberFormat('en-US').format(todayCount)} today`}
                </span>
              )}
              {totalPending !== followups.length && (
                <span>
                  {lang === 'ar'
                    ? `${new Intl.NumberFormat('en-US').format(followups.length - totalPending)} مكتملة`
                    : `${new Intl.NumberFormat('en-US').format(followups.length - totalPending)} completed`}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'today' && !loading && user.role === 'owner' && employeeGroups.length > 1 && (
        <div style={{
          display: 'flex',
          gap: 8,
          overflowX: 'auto',
          paddingBottom: 12,
          marginBottom: 4,
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}>
          <button
            onClick={() => setSelectedEmployee(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 14px',
              borderRadius: 12,
              border: !selectedEmployee ? '2px solid var(--primary)' : '1px solid var(--border-light)',
              background: !selectedEmployee ? 'rgba(79, 124, 172, 0.1)' : 'var(--bg-card)',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'all 0.2s ease',
              boxShadow: !selectedEmployee ? '0 2px 8px rgba(79, 124, 172, 0.15)' : '0 1px 3px rgba(0,0,0,0.05)',
            }}
          >
            <div style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #4F7CAC, #6b9fd4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Users size={15} color="#fff" />
            </div>
            <div style={{ textAlign: isRTL ? 'right' : 'left' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>
                {lang === 'ar' ? 'الكل' : 'All'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-light)' }}>
                {new Intl.NumberFormat('en-US').format(totalPending)}
              </div>
            </div>
          </button>

          {employeeGroups.map(emp => {
            const isSelected = selectedEmployee === emp.userId;
            const initials = (emp.name || '').split(' ').map(w => w[0]).join('').slice(0, 2);
            return (
              <button
                key={emp.userId}
                onClick={() => setSelectedEmployee(isSelected ? null : emp.userId)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 14px',
                  borderRadius: 12,
                  border: isSelected ? `2px solid ${emp.avatarColor}` : '1px solid var(--border-light)',
                  background: isSelected ? `${emp.avatarColor}11` : 'var(--bg-card)',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'all 0.2s ease',
                  boxShadow: isSelected ? `0 2px 8px ${emp.avatarColor}25` : '0 1px 3px rgba(0,0,0,0.05)',
                }}
              >
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: emp.avatarColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 700,
                }}>
                  {initials}
                </div>
                <div style={{ textAlign: isRTL ? 'right' : 'left' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap' }}>
                    {emp.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-light)' }}>
                    {new Intl.NumberFormat('en-US').format(emp.pending)}
                    <span style={{ opacity: 0.6, marginInlineStart: 2 }}>
                      {lang === 'ar' ? 'متابعة' : 'pending'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{t('loading')}</div>
          ) : followups.length === 0 ? (
            <div className="empty-state">
              {tab === 'today' ? (
                <>
                  <CheckCircle size={40} color="var(--success)" />
                  <h3>{t('no_followups_today')}</h3>
                  <p>{t('all_good')}</p>
                </>
              ) : tab === 'upcoming' ? (
                <>
                  <CalendarDays size={40} />
                  <h3>{t('no_upcoming')}</h3>
                </>
              ) : (
                <>
                  <Clock size={40} />
                  <h3>{t('no_completed')}</h3>
                </>
              )}
            </div>
          ) : filteredFollowups.length === 0 ? (
            <div className="empty-state">
              <CheckCircle size={40} color="var(--success)" />
              <h3>{lang === 'ar' ? 'لا توجد متابعات' : 'No follow-ups'}</h3>
            </div>
          ) : (
            filteredFollowups.map(f => {
              const fDateStr = f.follow_up_date ? f.follow_up_date.split('T')[0] : '';
              const isOverdue = !f.is_completed && fDateStr < todayStr;
              return (
              <div key={f.id} style={{
                display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px',
                borderBottom: '1px solid var(--border-light)', cursor: 'pointer',
                borderInlineStart: isOverdue ? '3px solid #ff4444' : 'none',
                background: isOverdue ? 'rgba(255, 68, 68, 0.04)' : 'transparent',
              }}>
                {f.is_completed ? (
                  <CheckCircle size={22} color="var(--success)" />
                ) : isOverdue ? (
                  <AlertTriangle size={22} color="#ff4444" />
                ) : (
                  <AlertTriangle size={22} color="var(--warning)" />
                )}
                <div style={{ flex: 1 }} onClick={() => navigate(`/clients/${f.client_id}`)}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {f.client_name}
                    {f.client_status && <span className={`status-badge status-${f.client_status}`} style={{ marginInlineStart: 8, fontSize: 11 }}>{getStatusLabel(f.client_status, lang)}</span>}
                    {isOverdue && (
                      <span style={{
                        marginInlineStart: 8, fontSize: 10, fontWeight: 700,
                        background: '#ff4444', color: '#fff', padding: '2px 6px',
                        borderRadius: 6, verticalAlign: 'middle',
                      }}>
                        {lang === 'ar' ? 'متأخرة' : 'Overdue'}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', display: 'flex', gap: 12, marginTop: 2, flexWrap: 'wrap' }}>
                    <span dir="ltr">{toEnglishNumerals(f.client_phone)}</span>
                    {f.destination && <span>• {f.destination}</span>}
                    {f.reason && <span>• {f.reason}</span>}
                    <span>• {formatDate(f.follow_up_date, lang)}</span>
                  </div>
                  <div style={{ marginTop: 6 }} onClick={e => e.stopPropagation()}>
                    <PhoneActions phone={f.client_phone} size="small" />
                  </div>
                  {user.role === 'owner' && f.user_name && !selectedEmployee && (
                    <div style={{
                      fontSize: 11,
                      color: f.avatar_color || 'var(--primary)',
                      marginTop: 4,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}>
                      <span style={{
                        width: 16,
                        height: 16,
                        borderRadius: 5,
                        background: f.avatar_color || '#4F7CAC',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontSize: 8,
                        fontWeight: 700,
                      }}>
                        {(f.user_name || '').split(' ').map(w => w[0]).join('').slice(0, 2)}
                      </span>
                      {f.user_name}
                    </div>
                  )}
                </div>
                {!f.is_completed && (
                  <button className="btn btn-success btn-sm" onClick={e => { e.stopPropagation(); completeFollowup(f.id); }}>
                    <CheckCircle size={16} /> {t('done')}
                  </button>
                )}
                <Arrow size={16} color="var(--text-lighter)" />
              </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
