import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { getGreeting, getStatusLabel, formatMoney, timeAgo } from '../utils/constants';
import { Users, CalendarClock, DollarSign, TrendingUp, Plus, CheckCircle, Clock, AlertTriangle, UserCheck } from 'lucide-react';
import PhoneActions from '../components/PhoneActions';

export default function Dashboard() {
  const { user } = useAuth();
  const { onlineUsers, followupAlarms } = useSocket();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [todayFollowups, setTodayFollowups] = useState([]);
  const [teamStatus, setTeamStatus] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [statsData, followupsData] = await Promise.all([
        api.get('/clients/stats'),
        api.get('/clients/today-followups'),
      ]);
      setStats(statsData.stats);
      setTodayFollowups(followupsData.followups);

      if (user.role === 'owner') {
        const teamData = await api.get('/users');
        const employees = teamData.users.filter(u => u.role !== 'owner');
        const withStats = await Promise.all(employees.map(async emp => {
          const s = await api.get(`/users/${emp.id}/stats`);
          return { ...emp, stats: s.stats };
        }));
        setTeamStatus(withStats);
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
      setTodayFollowups(prev => prev.filter(f => f.id !== id));
    } catch (err) {
      console.error(err);
    }
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{t('loading')}</div>;

  const roleLabel = (role) => role === 'moderator' ? t('moderator') : t('sales');

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{getGreeting(lang)}{lang === 'ar' ? '، ' : ', '}{user.name}</h2>
        <p style={{ color: 'var(--text-light)', fontSize: 14 }}>
          {user.role === 'owner' ? t('company_overview') : t('your_summary')}
        </p>
      </div>

      {todayFollowups.length > 0 && (
        <div className="alarm-banner">
          <AlertTriangle size={22} color="var(--warning)" />
          <div>
            <strong>{t('today_followups_alert')}</strong>
            <span style={{ marginInlineStart: 8 }}>{t('you_have')} {todayFollowups.length} {t('followups_required')}</span>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--primary-lighter)', color: 'var(--primary)' }}><Users size={22} /></div>
          <div className="stat-value">{stats?.total || 0}</div>
          <div className="stat-label">{t('total_clients')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}><CalendarClock size={22} /></div>
          <div className="stat-value">{stats?.today_followups || todayFollowups.length}</div>
          <div className="stat-label">{t('today_followups')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}><DollarSign size={22} /></div>
          <div className="stat-value">{formatMoney(stats?.revenue?.paid || 0, lang)}</div>
          <div className="stat-label">{t('payments')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#F3E8FF', color: '#7C3AED' }}><TrendingUp size={22} /></div>
          <div className="stat-value">{stats?.this_month || 0}</div>
          <div className="stat-label">{t('this_month_clients')}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: user.role === 'owner' ? '1fr 1fr' : '1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>{t('today_followups_title')}</h3>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/followups')}>{t('view_all')}</button>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {todayFollowups.length === 0 ? (
              <div className="empty-state" style={{ padding: 32 }}>
                <CheckCircle size={36} color="var(--success)" />
                <h3>{t('no_followups_today')}</h3>
                <p>{t('well_done')}</p>
              </div>
            ) : (
              todayFollowups.slice(0, 8).map(f => (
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
