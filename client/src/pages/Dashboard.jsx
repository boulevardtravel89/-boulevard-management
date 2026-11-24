import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { api } from '../utils/api';
import { getGreeting, getStatusLabel, formatMoney, timeAgo } from '../utils/constants';
import { Users, CalendarClock, DollarSign, TrendingUp, Plus, CheckCircle, Clock, AlertTriangle, UserCheck } from 'lucide-react';
import PhoneActions from '../components/PhoneActions';

export default function Dashboard() {
  const { user } = useAuth();
  const { onlineUsers, followupAlarms } = useSocket();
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

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>جاري التحميل...</div>;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{getGreeting()}، {user.name}</h2>
        <p style={{ color: 'var(--text-light)', fontSize: 14 }}>
          {user.role === 'owner' ? 'نظرة عامة على أداء الشركة' : 'ملخص يومك'}
        </p>
      </div>

      {todayFollowups.length > 0 && (
        <div className="alarm-banner">
          <AlertTriangle size={22} color="var(--warning)" />
          <div>
            <strong>تنبيه متابعات اليوم!</strong>
            <span style={{ marginRight: 8 }}>لديك {todayFollowups.length} متابعة مطلوبة اليوم</span>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--primary-lighter)', color: 'var(--primary)' }}><Users size={22} /></div>
          <div className="stat-value">{stats?.total || 0}</div>
          <div className="stat-label">إجمالي العملاء</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}><CalendarClock size={22} /></div>
          <div className="stat-value">{stats?.today_followups || todayFollowups.length}</div>
          <div className="stat-label">متابعات اليوم</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}><DollarSign size={22} /></div>
          <div className="stat-value">{formatMoney(stats?.revenue?.paid || 0)}</div>
          <div className="stat-label">المدفوعات (ج.م)</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#F3E8FF', color: '#7C3AED' }}><TrendingUp size={22} /></div>
          <div className="stat-value">{stats?.this_month || 0}</div>
          <div className="stat-label">عملاء هذا الشهر</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: user.role === 'owner' ? '1fr 1fr' : '1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>متابعات اليوم</h3>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/followups')}>عرض الكل</button>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {todayFollowups.length === 0 ? (
              <div className="empty-state" style={{ padding: 32 }}>
                <CheckCircle size={36} color="var(--success)" />
                <h3>لا توجد متابعات اليوم</h3>
                <p>أحسنت! كل المتابعات مكتملة</p>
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
                  <button className="btn btn-success btn-sm" onClick={() => completeFollowup(f.id)} title="تم">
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
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>حالة الفريق</h3>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('/team')}>إدارة</button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {teamStatus.length === 0 ? (
                <div className="empty-state" style={{ padding: 32 }}>
                  <Users size={36} />
                  <h3>لا يوجد موظفين بعد</h3>
                  <p>أضف موظفين من صفحة إدارة الفريق</p>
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
                        {emp.role === 'moderator' ? 'مشرف' : 'مبيعات'}
                        {emp.last_seen && !emp.is_online && <span> • آخر ظهور {timeAgo(emp.last_seen)}</span>}
                      </div>
                    </div>
                    <div className="employee-stats">
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text)' }}>{emp.stats?.total_clients || 0}</div>
                        <div style={{ fontSize: 11 }}>عميل</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text)' }}>{emp.stats?.pending_followups || 0}</div>
                        <div style={{ fontSize: 11 }}>متابعة</div>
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
        <button className="fab" onClick={() => navigate('/clients/new')} title="إضافة عميل">
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
