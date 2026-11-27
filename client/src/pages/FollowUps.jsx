import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { formatDate, getStatusLabel } from '../utils/constants';
import { CheckCircle, Clock, AlertTriangle, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import PhoneActions from '../components/PhoneActions';

export default function FollowUps() {
  const { user } = useAuth();
  const { dataVersion, markFollowupsRead } = useSocket();
  const { t, lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [tab, setTab] = useState('today');
  const [followups, setFollowups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadFollowups(); markFollowupsRead(); }, [tab, dataVersion]);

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

  const todayStr = new Date().toISOString().split('T')[0];
  const Arrow = isRTL ? ChevronLeft : ChevronRight;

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

      {tab === 'today' && followups.length > 0 && (
        <div className="alarm-banner">
          <AlertTriangle size={22} color="var(--warning)" />
          <div>
            <strong>{t('you_have')} {followups.length} {t('followups_today_alert')}</strong>
            <span style={{ marginInlineStart: 8 }}>{t('contact_all')}</span>
          </div>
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
          ) : (
            followups.map(f => (
              <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderBottom: '1px solid var(--border-light)', cursor: 'pointer' }}>
                {f.is_completed ? (
                  <CheckCircle size={22} color="var(--success)" />
                ) : f.follow_up_date === todayStr ? (
                  <AlertTriangle size={22} color="var(--warning)" />
                ) : (
                  <Clock size={22} color="var(--primary)" />
                )}
                <div style={{ flex: 1 }} onClick={() => navigate(`/clients/${f.client_id}`)}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {f.client_name}
                    {f.client_status && <span className={`status-badge status-${f.client_status}`} style={{ marginInlineStart: 8, fontSize: 11 }}>{getStatusLabel(f.client_status, lang)}</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', display: 'flex', gap: 12, marginTop: 2, flexWrap: 'wrap' }}>
                    <span dir="ltr">{f.client_phone}</span>
                    {f.destination && <span>• {f.destination}</span>}
                    {f.reason && <span>• {f.reason}</span>}
                    <span>• {formatDate(f.follow_up_date, lang)}</span>
                  </div>
                  <div style={{ marginTop: 6 }} onClick={e => e.stopPropagation()}>
                    <PhoneActions phone={f.client_phone} size="small" />
                  </div>
                  {user.role === 'owner' && f.user_name && (
                    <div style={{ fontSize: 12, color: 'var(--primary)', marginTop: 2 }}>{t('employee_label')}: {f.user_name}</div>
                  )}
                </div>
                {!f.is_completed && (
                  <button className="btn btn-success btn-sm" onClick={e => { e.stopPropagation(); completeFollowup(f.id); }}>
                    <CheckCircle size={16} /> {t('done')}
                  </button>
                )}
                <Arrow size={16} color="var(--text-lighter)" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
