import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { formatMoney, timeAgo } from '../utils/constants';
import { UserPlus, Copy, Check, MessageCircle, Users, TrendingUp, DollarSign, CalendarClock, Pencil, Camera, Trash2 } from 'lucide-react';

export default function Team() {
  const { user } = useAuth();
  const { onlineUsers } = useSocket();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteRole, setInviteRole] = useState('sales');
  const [inviteCode, setInviteCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [empStats, setEmpStats] = useState(null);
  const [reactivationCode, setReactivationCode] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => { loadTeam(); }, []);

  async function loadTeam() {
    try {
      const data = await api.get('/users');
      const emps = data.users;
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

  async function handleDeactivate(empId) {
    if (!confirm(lang === 'ar' ? 'هل أنت متأكد من تعطيل هذا الحساب؟ الموظف مش هيقدر يدخل تاني.' : 'Are you sure? The employee will not be able to login.')) return;
    try {
      await api.patch(`/users/${empId}`, { is_active: false });
      setSelectedEmp(prev => ({ ...prev, is_active: false }));
      loadTeam();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleReactivate(empId) {
    try {
      const data = await api.post(`/users/${empId}/reactivation-code`, {});
      await api.patch(`/users/${empId}`, { is_active: true });
      setSelectedEmp(prev => ({ ...prev, is_active: true }));
      setReactivationCode(data.code);
      loadTeam();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSaveName(empId) {
    if (!newName.trim()) return;
    try {
      const data = await api.patch(`/users/${empId}`, { name: newName.trim() });
      setSelectedEmp(prev => ({ ...prev, name: data.user.name }));
      setEditingName(false);
      loadTeam();
    } catch (err) {
      console.error(err);
    }
  }

  async function handlePhotoUpload(empId, file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert(lang === 'ar' ? 'الصورة كبيرة جداً (الحد الأقصى 5 ميجا)' : 'Image too large (max 5MB)');
      return;
    }
    const canvas = document.createElement('canvas');
    const img = new Image();
    img.onload = async () => {
      const size = 200;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const scale = Math.max(size / img.width, size / img.height);
      const x = (size - img.width * scale) / 2;
      const y = (size - img.height * scale) / 2;
      ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
      const base64 = canvas.toDataURL('image/jpeg', 0.7);
      try {
        await api.post(`/users/${empId}/photo`, { photo: base64 });
        setSelectedEmp(prev => ({ ...prev, photo: base64 }));
        loadTeam();
      } catch (err) {
        console.error(err);
      }
    };
    img.src = URL.createObjectURL(file);
  }

  async function handleRemovePhoto(empId) {
    try {
      await api.delete(`/users/${empId}/photo`);
      setSelectedEmp(prev => ({ ...prev, photo: null }));
      loadTeam();
    } catch (err) {
      console.error(err);
    }
  }

  if (user.role !== 'owner') {
    return <div className="empty-state"><h3>{t('not_authorized')}</h3></div>;
  }

  const initials = (name) => name?.split(' ').map(w => w[0]).join('').slice(0, 2) || '?';
  const roleLabel = (role) => role === 'owner' ? (lang === 'ar' ? 'المدير' : 'Owner') : role === 'moderator' ? t('moderator') : t('sales');

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600 }}>{t('team_title')} ({employees.length} {t('employee_count')})</h2>
        <button className="btn btn-primary" onClick={() => { setShowInvite(true); setInviteCode(''); }}>
          <UserPlus size={18} /> {t('invite_employee')}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedEmp ? '1fr 1fr' : '1fr', gap: 20 }}>
        <div className="card">
          <div className="card-body" style={{ padding: 0 }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{t('loading')}</div>
            ) : employees.length === 0 ? (
              <div className="empty-state">
                <Users size={40} />
                <h3>{t('no_employees')}</h3>
                <p>{t('use_invite')}</p>
              </div>
            ) : (
              employees.map(emp => (
                <div key={emp.id} className="employee-card" style={{ cursor: 'pointer', background: selectedEmp?.id === emp.id ? 'var(--primary-lighter)' : undefined }} onClick={() => selectEmployee(emp)}>
                  <div style={{ position: 'relative' }}>
                    {emp.photo ? (
                      <img src={emp.photo} alt={emp.name} style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-light)' }} />
                    ) : (
                      <div className="avatar" style={{ background: emp.avatar_color }}>{initials(emp.name)}</div>
                    )}
                    <span className={`online-dot ${onlineUsers[emp.id] || emp.is_online ? 'online' : 'offline'}`} style={{ position: 'absolute', bottom: 0, right: 0, border: '2px solid #fff' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {emp.name}
                      {(onlineUsers[emp.id] || emp.is_online) && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: '#22c55e', background: '#f0fdf4', padding: '1px 8px', borderRadius: 10 }}>
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'pulse 2s infinite' }} />
                          {t('active')}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                      {roleLabel(emp.role)}
                      {!(onlineUsers[emp.id] || emp.is_online) && emp.last_seen && <span> • {t('last_seen')} {timeAgo(emp.last_seen, lang)}</span>}
                    </div>
                  </div>
                  <div className="employee-stats">
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text)' }}>{emp.stats?.total_clients || 0}</div>
                      <div style={{ fontSize: 11 }}>{t('client')}</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 700, color: 'var(--success)' }}>{formatMoney(emp.stats?.total_revenue || 0, lang)}</div>
                      <div style={{ fontSize: 11 }}>{t('revenue')}</div>
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); navigate(`/chat/${emp.id}`); }} title={t('chat')}>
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                  <div style={{ position: 'relative' }}>
                    {selectedEmp.photo ? (
                      <img src={selectedEmp.photo} alt={selectedEmp.name} style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-light)' }} />
                    ) : (
                      <div className="avatar" style={{ background: selectedEmp.avatar_color }}>{initials(selectedEmp.name)}</div>
                    )}
                    <label style={{
                      position: 'absolute', bottom: -4, right: -4,
                      width: 22, height: 22, borderRadius: '50%',
                      background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', border: '2px solid #fff', boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                    }}>
                      <Camera size={11} color="#fff" />
                      <input type="file" accept="image/*" style={{ display: 'none' }}
                        onChange={e => handlePhotoUpload(selectedEmp.id, e.target.files[0])} />
                    </label>
                  </div>
                  <div style={{ flex: 1 }}>
                    {editingName ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input type="text" className="form-input" value={newName} onChange={e => setNewName(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') handleSaveName(selectedEmp.id); if (e.key === 'Escape') setEditingName(false); }}
                          style={{ padding: '4px 8px', fontSize: 14, fontWeight: 600, width: 160 }} autoFocus />
                        <button className="btn btn-primary btn-sm" onClick={() => handleSaveName(selectedEmp.id)} style={{ padding: '4px 10px' }}>
                          <Check size={14} />
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditingName(false)} style={{ padding: '4px 6px', fontSize: 16 }}>✕</button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 600 }}>{selectedEmp.name}</span>
                        <button className="btn btn-ghost btn-sm" onClick={() => { setNewName(selectedEmp.name); setEditingName(true); }} style={{ padding: 2 }} title={lang === 'ar' ? 'تعديل الاسم' : 'Edit name'}>
                          <Pencil size={14} style={{ color: 'var(--text-light)' }} />
                        </button>
                      </div>
                    )}
                    <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{selectedEmp.email}</div>
                  </div>
                </div>
              </div>
              <div className="card-body">
                <div className="stats-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--primary-lighter)', color: 'var(--primary)' }}><Users size={20} /></div>
                    <div className="stat-value" style={{ fontSize: 22 }}>{empStats.total_clients}</div>
                    <div className="stat-label">{t('total_clients')}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}><DollarSign size={20} /></div>
                    <div className="stat-value" style={{ fontSize: 22 }}>{formatMoney(empStats.total_revenue, lang)}</div>
                    <div className="stat-label">{t('revenue')}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}><CalendarClock size={20} /></div>
                    <div className="stat-value" style={{ fontSize: 22 }}>{empStats.pending_followups}</div>
                    <div className="stat-label">{t('pending_followups')}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#F3E8FF', color: '#7C3AED' }}><TrendingUp size={20} /></div>
                    <div className="stat-value" style={{ fontSize: 22 }}>{empStats.weekly_activity}</div>
                    <div className="stat-label">{t('weekly_activity')}</div>
                  </div>
                </div>

                {empStats.status_breakdown && empStats.status_breakdown.length > 0 && (
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>{t('status_breakdown')}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {empStats.status_breakdown.map(s => (
                        <span key={s.status} className={`status-badge status-${s.status}`}>
                          {s.status}: {s.count}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedEmp.photo && (
                  <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleRemovePhoto(selectedEmp.id)}
                      style={{ color: '#dc2626', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Trash2 size={13} /> {lang === 'ar' ? 'حذف الصورة' : 'Remove Photo'}
                    </button>
                  </div>
                )}

                <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                  {selectedEmp.is_active !== false ? (
                    <button className="btn" style={{ width: '100%', background: '#fee2e2', color: '#dc2626', border: 'none', fontWeight: 600 }}
                      onClick={() => handleDeactivate(selectedEmp.id)}>
                      {lang === 'ar' ? 'تعطيل الحساب' : 'Deactivate Account'}
                    </button>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ background: '#fef3cd', padding: '8px 12px', borderRadius: 8, fontSize: 13, color: '#856404', textAlign: 'center' }}>
                        {lang === 'ar' ? 'الحساب معطّل' : 'Account Deactivated'}
                      </div>
                      <button className="btn" style={{ width: '100%', background: '#d1fae5', color: '#059669', border: 'none', fontWeight: 600 }}
                        onClick={() => handleReactivate(selectedEmp.id)}>
                        {lang === 'ar' ? 'إعادة تفعيل + إنشاء كود' : 'Reactivate + Generate Code'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {showInvite && (
        <div className="modal-overlay" onClick={() => setShowInvite(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('invite_new')}</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowInvite(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">{t('role')}</label>
                <select className="form-select" value={inviteRole} onChange={e => setInviteRole(e.target.value)}>
                  <option value="sales">{t('sales')}</option>
                  <option value="moderator">{t('moderator')}</option>
                </select>
              </div>

              {!inviteCode ? (
                <button className="btn btn-primary" onClick={generateInvite} style={{ width: '100%' }}>{t('generate_invite')}</button>
              ) : (
                <div>
                  <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 16, textAlign: 'center', marginBottom: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 6 }}>{t('invite_code')}</div>
                    <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: 4, color: 'var(--primary)' }} dir="ltr">{inviteCode}</div>
                  </div>
                  <div style={{ background: 'var(--primary-lighter)', borderRadius: 8, padding: 12, fontSize: 13, wordBreak: 'break-all', marginBottom: 12 }} dir="ltr">
                    {window.location.origin}/register/{inviteCode}
                  </div>
                  <button className="btn btn-primary" onClick={copyInviteLink} style={{ width: '100%' }}>
                    {copied ? <><Check size={16} /> {t('copied')}</> : <><Copy size={16} /> {t('copy_invite_link')}</>}
                  </button>
                  <p style={{ fontSize: 12, color: 'var(--text-light)', textAlign: 'center', marginTop: 8 }}>
                    {t('send_link_hint')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {reactivationCode && (
        <div className="modal-overlay" onClick={() => setReactivationCode('')}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{lang === 'ar' ? 'كود التفعيل' : 'Reactivation Code'}</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setReactivationCode('')}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 16, textAlign: 'center', marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 6 }}>{lang === 'ar' ? 'ابعت الكود ده للموظف' : 'Send this code to the employee'}</div>
                <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 4, color: 'var(--primary)' }} dir="ltr">{reactivationCode}</div>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-light)', textAlign: 'center' }}>
                {lang === 'ar' ? 'الموظف يقدر يدخل دلوقتي بالإيميل والباسورد أو البصمة' : 'The employee can now login with email/password or biometrics'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
