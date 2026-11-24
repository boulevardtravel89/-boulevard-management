import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { api } from '../utils/api';
import { formatMoney, timeAgo } from '../utils/constants';
import { UserPlus, Copy, Check, MessageCircle, Users, TrendingUp, DollarSign, CalendarClock } from 'lucide-react';

export default function Team() {
  const { user } = useAuth();
  const { onlineUsers } = useSocket();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteRole, setInviteRole] = useState('sales');
  const [inviteCode, setInviteCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [empStats, setEmpStats] = useState(null);

  useEffect(() => { loadTeam(); }, []);

  async function loadTeam() {
    try {
      const data = await api.get('/users');
      const emps = data.users.filter(u => u.id !== user.id);
      const withStats = await Promise.all(emps.map(async emp => {
        const s = await api.get(`/users/${emp.id}/stats`);
        return { ...emp, stats: s.stats };
      }));
      setEmployees(withStats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function generateInvite() {
    try {
      const data = await api.post('/auth/invite', { role: inviteRole });
      setInviteCode(data.code);
    } catch (err) {
      console.error(err);
    }
  }

  function copyInviteLink() {
    const link = `${window.location.origin}/register/${inviteCode}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function selectEmployee(emp) {
    setSelectedEmp(emp);
    try {
      const data = await api.get(`/users/${emp.id}/stats`);
      setEmpStats(data.stats);
    } catch (err) {
      console.error(err);
    }
  }

  if (user.role !== 'owner') {
    return <div className="empty-state"><h3>غير مصرح لك بالوصول</h3></div>;
  }

  const initials = (name) => name?.split(' ').map(w => w[0]).join('').slice(0, 2) || '?';

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600 }}>فريق العمل ({employees.length} موظف)</h2>
        <button className="btn btn-primary" onClick={() => { setShowInvite(true); setInviteCode(''); }}>
          <UserPlus size={18} /> دعوة موظف
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedEmp ? '1fr 1fr' : '1fr', gap: 20 }}>
        <div className="card">
          <div className="card-body" style={{ padding: 0 }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>جاري التحميل...</div>
            ) : employees.length === 0 ? (
              <div className="empty-state">
                <Users size={40} />
                <h3>لا يوجد موظفين بعد</h3>
                <p>استخدم زر "دعوة موظف" لإضافة فريقك</p>
              </div>
            ) : (
              employees.map(emp => (
                <div key={emp.id} className="employee-card" style={{ cursor: 'pointer', background: selectedEmp?.id === emp.id ? 'var(--primary-lighter)' : undefined }} onClick={() => selectEmployee(emp)}>
                  <div style={{ position: 'relative' }}>
                    <div className="avatar" style={{ background: emp.avatar_color }}>{initials(emp.name)}</div>
                    <span className={`online-dot ${onlineUsers[emp.id] || emp.is_online ? 'online' : 'offline'}`} style={{ position: 'absolute', bottom: 0, right: 0, border: '2px solid #fff' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{emp.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                      {emp.role === 'moderator' ? 'مشرف' : 'مبيعات'}
                      {!emp.is_online && emp.last_seen && <span> • آخر ظهور {timeAgo(emp.last_seen)}</span>}
                    </div>
                  </div>
                  <div className="employee-stats">
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text)' }}>{emp.stats?.total_clients || 0}</div>
                      <div style={{ fontSize: 11 }}>عميل</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 700, color: 'var(--success)' }}>{formatMoney(emp.stats?.total_revenue || 0)}</div>
                      <div style={{ fontSize: 11 }}>إيرادات</div>
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); navigate(`/chat/${emp.id}`); }} title="محادثة">
                    <MessageCircle size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {selectedEmp && empStats && (
          <div>
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="avatar" style={{ background: selectedEmp.avatar_color }}>{initials(selectedEmp.name)}</div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{selectedEmp.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{selectedEmp.email}</div>
                  </div>
                </div>
              </div>
              <div className="card-body">
                <div className="stats-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--primary-lighter)', color: 'var(--primary)' }}><Users size={20} /></div>
                    <div className="stat-value" style={{ fontSize: 22 }}>{empStats.total_clients}</div>
                    <div className="stat-label">إجمالي العملاء</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}><DollarSign size={20} /></div>
                    <div className="stat-value" style={{ fontSize: 22 }}>{formatMoney(empStats.total_revenue)}</div>
                    <div className="stat-label">الإيرادات</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}><CalendarClock size={20} /></div>
                    <div className="stat-value" style={{ fontSize: 22 }}>{empStats.pending_followups}</div>
                    <div className="stat-label">متابعات معلقة</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#F3E8FF', color: '#7C3AED' }}><TrendingUp size={20} /></div>
                    <div className="stat-value" style={{ fontSize: 22 }}>{empStats.weekly_activity}</div>
                    <div className="stat-label">نشاط الأسبوع</div>
                  </div>
                </div>

                {empStats.status_breakdown && empStats.status_breakdown.length > 0 && (
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>توزيع الحالات</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {empStats.status_breakdown.map(s => (
                        <span key={s.status} className={`status-badge status-${s.status}`}>
                          {s.status}: {s.count}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {showInvite && (
        <div className="modal-overlay" onClick={() => setShowInvite(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>دعوة موظف جديد</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowInvite(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">الدور</label>
                <select className="form-select" value={inviteRole} onChange={e => setInviteRole(e.target.value)}>
                  <option value="sales">مبيعات</option>
                  <option value="moderator">مشرف</option>
                </select>
              </div>

              {!inviteCode ? (
                <button className="btn btn-primary" onClick={generateInvite} style={{ width: '100%' }}>إنشاء كود دعوة</button>
              ) : (
                <div>
                  <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 16, textAlign: 'center', marginBottom: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 6 }}>كود الدعوة</div>
                    <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: 4, color: 'var(--primary)' }} dir="ltr">{inviteCode}</div>
                  </div>
                  <div style={{ background: 'var(--primary-lighter)', borderRadius: 8, padding: 12, fontSize: 13, wordBreak: 'break-all', marginBottom: 12 }} dir="ltr">
                    {window.location.origin}/register/{inviteCode}
                  </div>
                  <button className="btn btn-primary" onClick={copyInviteLink} style={{ width: '100%' }}>
                    {copied ? <><Check size={16} /> تم النسخ!</> : <><Copy size={16} /> نسخ رابط الدعوة</>}
                  </button>
                  <p style={{ fontSize: 12, color: 'var(--text-light)', textAlign: 'center', marginTop: 8 }}>
                    أرسل هذا الرابط للموظف ليسجل حسابه
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
