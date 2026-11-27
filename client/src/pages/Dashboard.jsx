import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { getGreeting, getStatusLabel, formatMoney, timeAgo } from '../utils/constants';
import { Users, CalendarClock, DollarSign, TrendingUp, Plus, CheckCircle, Clock, AlertTriangle, UserCheck, BarChart3, MapPin, PieChart, XCircle, ChevronDown, ChevronUp, Trophy, Star, Award, Flame } from 'lucide-react';
import PhoneActions from '../components/PhoneActions';

export default function Dashboard() {
  const { user } = useAuth();
  const { onlineUsers, followupAlarms, dataVersion } = useSocket();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [todayFollowups, setTodayFollowups] = useState([]);
  const [teamStatus, setTeamStatus] = useState([]);
  const [dashStats, setDashStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFollowupDetails, setShowFollowupDetails] = useState(false);
  const [topPerformers, setTopPerformers] = useState(null);

  useEffect(() => {
    loadData();
  }, [dataVersion]);

  async function loadData() {
    try {
      const [statsData, followupsData] = await Promise.all([
        api.get('/clients/stats'),
        api.get('/clients/today-followups'),
      ]);
      setStats(statsData.stats);
      setTodayFollowups(followupsData.followups);

      try {
        const perfData = await api.get('/users/top-performers');
        setTopPerformers(perfData);
      } catch {}

      if (user.role === 'owner') {
        const [teamData, dashData] = await Promise.all([
          api.get('/users'),
          api.get('/accounts/dashboard-stats'),
        ]);
        const employees = teamData.users.filter(u => u.role !== 'owner');
        const withStats = await Promise.all(employees.map(async emp => {
          const s = await api.get(`/users/${emp.id}/stats`);
          return { ...emp, stats: s.stats };
        }));
        setTeamStatus(withStats);
        setDashStats(dashData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function completeFollowup(id) {
    try {
      await api.patch(`/followups/${id}`, { is_completed: true });
      if (user.role === 'owner') {
        setTodayFollowups(prev => prev.map(f => f.id === id ? { ...f, is_completed: true } : f));
      } else {
        setTodayFollowups(prev => prev.filter(f => f.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{t('loading')}</div>;

  const roleLabel = (role) => role === 'moderator' ? t('moderator') : t('sales');

  const STATUS_COLORS = {
    new: '#6366f1', contacted: '#8b5cf6', interested: '#06b6d4',
    negotiating: '#f59e0b', booked: '#22c55e', paid: '#10b981',
    completed: '#4CAF7D', cancelled: '#ef4444', lost: '#94a3b8',
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{getGreeting(lang)}{lang === 'ar' ? '، ' : ', '}{user.name}</h2>
        <p style={{ color: 'var(--text-light)', fontSize: 14 }}>
          {user.role === 'owner' ? t('company_overview') : t('your_summary')}
        </p>
      </div>

      {todayFollowups.filter(f => !f.is_completed).length > 0 && (
        <div className="alarm-banner">
          <AlertTriangle size={22} color="var(--warning)" />
          <div>
            <strong>{t('today_followups_alert')}</strong>
            <span style={{ marginInlineStart: 8 }}>{t('you_have')} {todayFollowups.filter(f => !f.is_completed).length} {t('followups_required')}</span>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/clients')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: 'var(--primary-lighter)', color: 'var(--primary)' }}><Users size={22} /></div>
          <div className="stat-value">{stats?.total || 0}</div>
          <div className="stat-label">{t('total_clients')}</div>
        </div>
        <div className="stat-card" onClick={() => setShowFollowupDetails(!showFollowupDetails)} style={{ cursor: 'pointer', position: 'relative' }}>
          <div className="stat-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}><CalendarClock size={22} /></div>
          <div className="stat-value">{todayFollowups.length}</div>
          <div className="stat-label">{t('today_followups')}</div>
          {user.role === 'owner' && todayFollowups.length > 0 && (
            <div style={{ position: 'absolute', top: 8, left: 8 }}>
              {showFollowupDetails ? <ChevronUp size={16} color="var(--text-light)" /> : <ChevronDown size={16} color="var(--text-light)" />}
            </div>
          )}
        </div>
        <div className="stat-card" onClick={() => navigate('/accounts')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}><DollarSign size={22} /></div>
          <div className="stat-value">{formatMoney(stats?.revenue?.paid || 0, lang)}</div>
          <div className="stat-label">{t('payments')}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/clients?filter=this_month')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: '#F3E8FF', color: '#7C3AED' }}><TrendingUp size={22} /></div>
          <div className="stat-value">{stats?.this_month || 0}</div>
          <div className="stat-label">{t('this_month_clients')}</div>
        </div>
      </div>

      {/* Follow-up Details Panel - Owner */}
      {user.role === 'owner' && showFollowupDetails && todayFollowups.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CalendarClock size={18} style={{ color: 'var(--warning)' }} />
              {lang === 'ar' ? 'متابعات اليوم' : "Today's Follow-ups"}
              <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-light)', marginInlineStart: 4 }}>
                ({todayFollowups.filter(f => f.is_completed).length}/{todayFollowups.length} {lang === 'ar' ? 'تم' : 'done'})
              </span>
            </h3>
          </div>
          <div style={{ padding: 0 }}>
            {todayFollowups.map(f => (
              <div key={f.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px',
                borderBottom: '1px solid var(--border-light)',
                background: f.is_completed ? 'rgba(34,197,94,0.04)' : 'transparent',
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: f.is_completed ? '#DCFCE7' : '#FEE2E2',
                }}>
                  {f.is_completed
                    ? <CheckCircle size={18} color="#22c55e" />
                    : <XCircle size={18} color="#ef4444" />
                  }
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{f.client_name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                    {f.assigned_to_name && (
                      <span style={{ color: 'var(--primary)' }}>
                        <UserCheck size={12} style={{ verticalAlign: 'middle' }} /> {f.assigned_to_name}
                      </span>
                    )}
                    {f.reason && <span>• {f.reason}</span>}
                  </div>
                </div>
                <div style={{
                  fontWeight: 700, fontSize: 13, padding: '4px 12px', borderRadius: 20,
                  background: f.is_completed ? '#DCFCE7' : '#FEE2E2',
                  color: f.is_completed ? '#16a34a' : '#dc2626',
                }}>
                  {f.is_completed ? (lang === 'ar' ? 'تم' : 'Done') : (lang === 'ar' ? 'لا' : 'No')}
                </div>
                {!f.is_completed && (
                  <button className="btn btn-success btn-sm" onClick={() => completeFollowup(f.id)} style={{ padding: '4px 8px' }}>
                    <CheckCircle size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Performers - Motivational Section */}
      {topPerformers && (() => {
        const MOTIVATIONAL_AR = [
          'شغل رائع! استمر في التألق',
          'أداء مميز يستحق التقدير',
          'نجم الفريق! مبروك عليك',
          'جهدك مقدر ونتائجك تتكلم',
          'قدوة حقيقية لباقي الفريق',
          'بتبني مستقبلك بكل تميز',
          'أداؤك ملهم للجميع',
          'مجتهد ومتفاني في عملك',
        ];
        const MOTIVATIONAL_EN = [
          'Outstanding work! Keep shining',
          'Exceptional performance!',
          'Team star! Congratulations',
          'Your effort is truly appreciated',
          'A real role model for the team',
          'Building excellence every day',
          'Your performance inspires everyone',
          'Dedicated and hard-working',
        ];
        const msgs = lang === 'ar' ? MOTIVATIONAL_AR : MOTIVATIONAL_EN;
        const getMsg = (idx) => msgs[idx % msgs.length];
        const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);

        const todayBest = topPerformers.today?.[0];
        const weekBest = topPerformers.week?.[0];
        const monthBest = topPerformers.month?.[0];
        const hasAny = (todayBest && (todayBest.new_clients > 0 || todayBest.followups_done > 0 || todayBest.actions > 0)) ||
                       (weekBest && (weekBest.new_clients > 0 || weekBest.followups_done > 0)) ||
                       (monthBest && (monthBest.new_clients > 0));

        if (!hasAny) return null;

        const PerformerCard = ({ emp, period, periodLabel, icon: Icon, gradient, shadow, stat1Label, stat1Val, stat2Label, stat2Val, msgIdx }) => {
          if (!emp) return null;
          const score = (emp.new_clients || 0) + (emp.followups_done || 0) + (emp.actions || 0) + (emp.revenue || 0);
          if (score === 0) return null;
          return (
            <div style={{
              background: gradient, borderRadius: 16, padding: '20px',
              boxShadow: shadow, position: 'relative', overflow: 'hidden',
            }}>
              <div style={{ position: 'absolute', top: -20, [lang === 'ar' ? 'left' : 'right']: -10, opacity: 0.1, transform: 'rotate(15deg)' }}>
                <Icon size={100} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 14 }}>
                <Icon size={18} color="#fff" />
                <span style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.9)' }}>{periodLabel}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{
                  width: 56, height: 56, borderRadius: '50%', background: emp.avatar_color || '#6366f1',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: 20, fontWeight: 800,
                  border: '3px solid rgba(255,255,255,0.4)', flexShrink: 0,
                }}>
                  {emp.name?.split(' ').map(w => w[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{emp.name}</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>{getMsg(dayOfYear + msgIdx)}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 14 }}>
                {stat1Val > 0 && (
                  <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: 10, padding: '6px 12px', textAlign: 'center' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{stat1Val}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)' }}>{stat1Label}</div>
                  </div>
                )}
                {stat2Val > 0 && (
                  <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: 10, padding: '6px 12px', textAlign: 'center' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{stat2Val}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)' }}>{stat2Label}</div>
                  </div>
                )}
                {emp.revenue > 0 && (
                  <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: 10, padding: '6px 12px', textAlign: 'center' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{formatMoney(emp.revenue, lang)}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)' }}>{lang === 'ar' ? 'إيرادات' : 'Revenue'}</div>
                  </div>
                )}
              </div>
            </div>
          );
        };

        return (
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy size={20} style={{ color: '#f59e0b' }} />
              {lang === 'ar' ? 'نجوم الفريق' : 'Team Stars'}
              <Star size={14} style={{ color: '#f59e0b' }} />
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              <PerformerCard
                emp={todayBest} period="today"
                periodLabel={lang === 'ar' ? '⭐ نجم اليوم' : '⭐ Star of the Day'}
                icon={Flame}
                gradient="linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)"
                shadow="0 4px 20px rgba(245,158,11,0.3)"
                stat1Label={lang === 'ar' ? 'عملاء جدد' : 'New Clients'}
                stat1Val={todayBest?.new_clients || 0}
                stat2Label={lang === 'ar' ? 'متابعات' : 'Follow-ups'}
                stat2Val={todayBest?.followups_done || 0}
                msgIdx={0}
              />
              <PerformerCard
                emp={weekBest} period="week"
                periodLabel={lang === 'ar' ? '🏆 بطل الأسبوع' : '🏆 Champion of the Week'}
                icon={Trophy}
                gradient="linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)"
                shadow="0 4px 20px rgba(99,102,241,0.3)"
                stat1Label={lang === 'ar' ? 'عملاء جدد' : 'New Clients'}
                stat1Val={weekBest?.new_clients || 0}
                stat2Label={lang === 'ar' ? 'متابعات' : 'Follow-ups'}
                stat2Val={weekBest?.followups_done || 0}
                msgIdx={3}
              />
              <PerformerCard
                emp={monthBest} period="month"
                periodLabel={lang === 'ar' ? '👑 نجم الشهر' : '👑 Star of the Month'}
                icon={Award}
                gradient="linear-gradient(135deg, #059669 0%, #10b981 100%)"
                shadow="0 4px 20px rgba(5,150,105,0.3)"
                stat1Label={lang === 'ar' ? 'عملاء جدد' : 'New Clients'}
                stat1Val={monthBest?.new_clients || 0}
                stat2Label={lang === 'ar' ? 'متابعات' : 'Follow-ups'}
                stat2Val={monthBest?.followups_done || 0}
                msgIdx={5}
              />
            </div>
          </div>
        );
      })()}

      {/* Owner Charts Section */}
      {user.role === 'owner' && dashStats && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
          {/* Monthly Revenue Chart */}
          <div className="card" style={{ gridColumn: dashStats.monthlyRevenue.length > 0 ? 'span 2' : 'span 1' }}>
            <div className="card-header">
              <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <BarChart3 size={18} style={{ color: 'var(--primary)' }} />
                {t('monthly_revenue')}
              </h3>
            </div>
            <div style={{ padding: '12px 20px 20px' }}>
              {dashStats.monthlyRevenue.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-light)' }}>{t('no_data')}</div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 160, paddingTop: 8 }}>
                  {dashStats.monthlyRevenue.map(m => {
                    const maxVal = Math.max(...dashStats.monthlyRevenue.map(x => x.paid || 1));
                    const height = Math.max(((m.paid / maxVal) * 130), 4);
                    const monthLabel = new Date(m.month + '-01').toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { month: 'short' });
                    return (
                      <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--primary)' }}>{formatMoney(m.paid, lang)}</div>
                        <div style={{ width: '100%', maxWidth: 48, height, background: 'linear-gradient(180deg, var(--primary) 0%, var(--primary-light) 100%)', borderRadius: '6px 6px 2px 2px', transition: 'height 0.5s ease' }} />
                        <div style={{ fontSize: 11, color: 'var(--text-light)' }}>{monthLabel}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-lighter)' }}>{m.clients} {t('client')}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Top Destinations */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={18} style={{ color: 'var(--accent)' }} />
                {t('top_destinations')}
              </h3>
            </div>
            <div style={{ padding: '8px 20px 16px' }}>
              {dashStats.topDestinations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-light)' }}>{t('no_data')}</div>
              ) : (
                dashStats.topDestinations.map((d, i) => {
                  const maxCount = dashStats.topDestinations[0].count;
                  const pct = (d.count / maxCount) * 100;
                  const colors = ['#4F7CAC', '#E8B931', '#4CAF7D', '#7C3AED', '#06b6d4', '#f59e0b', '#ef4444', '#8b5cf6'];
                  return (
                    <div key={d.destination} style={{ marginBottom: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 3 }}>
                        <span style={{ fontWeight: 500 }}>{d.destination}</span>
                        <span style={{ color: 'var(--text-light)' }}>{d.count}</span>
                      </div>
                      <div style={{ height: 6, background: 'var(--border-light)', borderRadius: 3 }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: colors[i % colors.length], borderRadius: 3, transition: 'width 0.5s ease' }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Status Breakdown */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <PieChart size={18} style={{ color: '#7C3AED' }} />
                {t('status_breakdown')}
              </h3>
            </div>
            <div style={{ padding: '8px 20px 16px' }}>
              {dashStats.statusBreakdown.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-light)' }}>{t('no_data')}</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {dashStats.statusBreakdown.map(s => {
                    const total = dashStats.statusBreakdown.reduce((a, x) => a + x.count, 0);
                    const pct = ((s.count / total) * 100).toFixed(0);
                    return (
                      <div key={s.status} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLORS[s.status] || '#94a3b8', flexShrink: 0 }} />
                        <span style={{ flex: 1, fontWeight: 500 }}>{getStatusLabel(s.status, lang)}</span>
                        <span style={{ color: 'var(--text-light)', minWidth: 32, textAlign: 'end' }}>{s.count}</span>
                        <span style={{ color: 'var(--text-lighter)', fontSize: 11, minWidth: 32, textAlign: 'end' }}>{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Employee Performance - Owner only */}
      {user.role === 'owner' && dashStats?.employeePerformance?.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingUp size={18} style={{ color: 'var(--success)' }} />
              {t('employee_performance')}
            </h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: 'var(--bg)' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'start', fontWeight: 600, fontSize: 13, color: 'var(--text-light)' }}>{t('employee')}</th>
                  <th style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 600, fontSize: 13, color: 'var(--text-light)' }}>{t('total_clients')}</th>
                  <th style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 600, fontSize: 13, color: 'var(--text-light)' }}>{t('converted')}</th>
                  <th style={{ padding: '10px 16px', textAlign: 'end', fontWeight: 600, fontSize: 13, color: 'var(--text-light)' }}>{t('revenue')} ({t('egp')})</th>
                </tr>
              </thead>
              <tbody>
                {dashStats.employeePerformance.map(emp => (
                  <tr key={emp.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="avatar" style={{ background: emp.avatar_color, width: 32, height: 32, fontSize: 12 }}>
                          {emp.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
                        </div>
                        <span style={{ fontWeight: 600 }}>{emp.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '10px 16px', textAlign: 'center' }}>{emp.total_clients}</td>
                    <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                      <span style={{ background: 'var(--success-light)', color: 'var(--success)', padding: '2px 8px', borderRadius: 12, fontSize: 13, fontWeight: 600 }}>
                        {emp.converted}
                      </span>
                    </td>
                    <td style={{ padding: '10px 16px', textAlign: 'end', fontWeight: 700, color: 'var(--primary)' }}>{formatMoney(emp.revenue, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: user.role === 'owner' ? '1fr 1fr' : '1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>{t('today_followups_title')}</h3>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/followups')}>{t('view_all')}</button>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {todayFollowups.filter(f => !f.is_completed).length === 0 ? (
              <div className="empty-state" style={{ padding: 32 }}>
                <CheckCircle size={36} color="var(--success)" />
                <h3>{t('no_followups_today')}</h3>
                <p>{t('well_done')}</p>
              </div>
            ) : (
              todayFollowups.filter(f => !f.is_completed).slice(0, 8).map(f => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{f.client_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)', display: 'flex', gap: 12, marginTop: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span dir="ltr">{f.client_phone}</span>
                      {f.reason && <span>• {f.reason}</span>}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <PhoneActions phone={f.client_phone} size="small" />
                    </div>
                    {user.role === 'owner' && f.assigned_to_name && (
                      <div style={{ fontSize: 11, color: 'var(--primary)', marginTop: 2 }}>
                        <UserCheck size={12} style={{ verticalAlign: 'middle' }} /> {f.assigned_to_name}
                      </div>
                    )}
                  </div>
                  <button className="btn btn-success btn-sm" onClick={() => completeFollowup(f.id)} title={t('done')}>
                    <CheckCircle size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {user.role === 'owner' && (
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>{t('team_status')}</h3>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('/team')}>{t('manage')}</button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {teamStatus.length === 0 ? (
                <div className="empty-state" style={{ padding: 32 }}>
                  <Users size={36} />
                  <h3>{t('no_employees_yet')}</h3>
                  <p>{t('add_employees_hint')}</p>
                </div>
              ) : (
                teamStatus.map(emp => (
                  <div key={emp.id} className="employee-card">
                    <div style={{ position: 'relative' }}>
                      <div className="avatar" style={{ background: emp.avatar_color }}>
                        {emp.name?.split(' ').map(w => w[0]).join('').slice(0, 2)}
                      </div>
                      <span className={`online-dot ${onlineUsers[emp.id] || emp.is_online ? 'online' : 'offline'}`} style={{ position: 'absolute', bottom: 0, right: 0, border: '2px solid #fff' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{emp.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                        {roleLabel(emp.role)}
                        {emp.last_seen && !emp.is_online && <span> • {t('last_seen')} {timeAgo(emp.last_seen, lang)}</span>}
                      </div>
                    </div>
                    <div className="employee-stats">
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text)' }}>{emp.stats?.total_clients || 0}</div>
                        <div style={{ fontSize: 11 }}>{t('client')}</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text)' }}>{emp.stats?.pending_followups || 0}</div>
                        <div style={{ fontSize: 11 }}>{t('followup')}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {(user.role === 'owner' || user.role === 'sales') && (
        <button className="fab" onClick={() => navigate('/clients/new')} title={t('add_client')}>
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
