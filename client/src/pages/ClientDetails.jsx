import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { getStatusLabel, formatMoney, formatDate, timeAgo } from '../utils/constants';
import { ArrowRight, ArrowLeft, Edit, CalendarPlus, Trash2, CheckCircle, Clock } from 'lucide-react';
import PhoneActions from '../components/PhoneActions';

export default function ClientDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [followups, setFollowups] = useState([]);
  const [activity, setActivity] = useState([]);
  const [showFollowupModal, setShowFollowupModal] = useState(false);
  const [followupForm, setFollowupForm] = useState({ follow_up_date: '', reason: '', notes: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadClient(); }, [id]);

  async function loadClient() {
    try {
      const data = await api.get(`/clients/${id}`);
      setClient(data.client);
      setFollowups(data.followups || []);
      setActivity(data.activity || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function addFollowup(e) {
    e.preventDefault();
    try {
      await api.post('/followups', { client_id: parseInt(id), ...followupForm });
      setShowFollowupModal(false);
      setFollowupForm({ follow_up_date: '', reason: '', notes: '' });
      loadClient();
    } catch (err) {
      console.error(err);
    }
  }

  async function completeFollowup(fid) {
    try {
      await api.patch(`/followups/${fid}`, { is_completed: true });
      loadClient();
    } catch (err) {
      console.error(err);
    }
  }

  async function deleteClient() {
    if (!confirm(t('confirm_delete'))) return;
    try {
      await api.delete(`/clients/${id}`);
      navigate('/clients');
    } catch (err) {
      console.error(err);
    }
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{t('loading')}</div>;
  if (!client) return <div style={{ textAlign: 'center', padding: 40 }}>{t('no_clients')}</div>;

  const paymentPercent = client.total_amount > 0 ? Math.round((client.paid_amount / client.total_amount) * 100) : 0;
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;
  const currency = t('egp');

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-ghost" onClick={() => navigate('/clients')}><BackArrow size={18} /></button>
        <h2 style={{ fontSize: 20, fontWeight: 600, flex: 1 }}>{client.name}</h2>
        <button className="btn btn-outline btn-sm" onClick={() => navigate(`/clients/${id}/edit`)}><Edit size={16} /> {t('edit')}</button>
        {user.role === 'owner' && (
          <button className="btn btn-danger btn-sm" onClick={deleteClient}><Trash2 size={16} /></button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>{t('phone_number')}</div>
                  <div style={{ fontWeight: 600, marginBottom: 6 }} dir="ltr">{client.phone}</div>
                  <PhoneActions phone={client.phone} />
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>{t('governorate')}</div>
                  <div style={{ fontWeight: 500 }}>{client.governorate || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>{t('destination')}</div>
                  <div style={{ fontWeight: 500 }}>{client.destination || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>{t('service_type')}</div>
                  <div style={{ fontWeight: 500 }}>{client.service_type || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>{t('status')}</div>
                  <span className={`status-badge status-${client.status}`}>{getStatusLabel(client.status, lang)}</span>
                </div>
                {client.assigned_to_name && (
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>{t('responsible_employee')}</div>
                    <div style={{ fontWeight: 500 }}>{client.assigned_to_name}</div>
                  </div>
                )}
              </div>

              {client.notes && (
                <div style={{ marginTop: 16, padding: 12, background: 'var(--bg)', borderRadius: 8 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 4 }}>{t('notes')}</div>
                  <div style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{client.notes}</div>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: 15, fontWeight: 600 }}>{t('followups_section')}</h3>
              <button className="btn btn-primary btn-sm" onClick={() => setShowFollowupModal(true)}>
                <CalendarPlus size={16} /> {t('add_followup')}
              </button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {followups.length === 0 ? (
                <div className="empty-state" style={{ padding: 24 }}><p>{t('no_followups')}</p></div>
              ) : (
                followups.map(f => (
                  <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid var(--border-light)' }}>
                    {f.is_completed ? (
                      <CheckCircle size={20} color="var(--success)" />
                    ) : (
                      <Clock size={20} color="var(--warning)" />
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{f.reason || t('followup')}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                        {formatDate(f.follow_up_date, lang)}
                        {f.notes && <span> • {f.notes}</span>}
                      </div>
                    </div>
                    {!f.is_completed && (
                      <button className="btn btn-success btn-sm" onClick={() => completeFollowup(f.id)}>{t('done')}</button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-body">
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 4 }}>{t('payment_section')}</div>
                <div style={{ fontSize: 24, fontWeight: 700 }}>{formatMoney(client.paid_amount, lang)}</div>
                <div style={{ fontSize: 13, color: 'var(--text-light)' }}>{t('from')} {formatMoney(client.total_amount, lang)} {currency}</div>
              </div>
              <div className="progress-bar" style={{ height: 8 }}>
                <div className="progress-bar-fill" style={{ width: `${paymentPercent}%`, background: paymentPercent >= 100 ? 'var(--success)' : 'var(--primary)' }} />
              </div>
              <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-light)', marginTop: 6 }}>
                {paymentPercent}% {t('paid_percent')}
              </div>
              {client.total_amount > client.paid_amount && (
                <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--danger)', fontWeight: 600, marginTop: 8 }}>
                  {t('remaining')}: {formatMoney(client.total_amount - client.paid_amount, lang)} {currency}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3 style={{ fontSize: 15, fontWeight: 600 }}>{t('activity_log')}</h3></div>
            <div className="card-body" style={{ padding: 0 }}>
              {activity.length === 0 ? (
                <div className="empty-state" style={{ padding: 24 }}><p>{t('no_activity')}</p></div>
              ) : (
                activity.map(a => (
                  <div key={a.id} style={{ padding: '10px 20px', borderBottom: '1px solid var(--border-light)', fontSize: 13 }}>
                    <div>{a.details}</div>
                    <div style={{ color: 'var(--text-lighter)', fontSize: 12, marginTop: 2 }}>
                      {a.user_name} • {timeAgo(a.created_at, lang)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {showFollowupModal && (
        <div className="modal-overlay" onClick={() => setShowFollowupModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('add_followup')}</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowFollowupModal(false)}>✕</button>
            </div>
            <form onSubmit={addFollowup}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">{t('followup_date')} *</label>
                  <input type="date" className="form-input" value={followupForm.follow_up_date} onChange={e => setFollowupForm(p => ({ ...p, follow_up_date: e.target.value }))} required dir="ltr" />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('reason')}</label>
                  <input className="form-input" value={followupForm.reason} onChange={e => setFollowupForm(p => ({ ...p, reason: e.target.value }))} placeholder={t('reason_placeholder')} />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('extra_details')}</label>
                  <textarea className="form-textarea" value={followupForm.notes} onChange={e => setFollowupForm(p => ({ ...p, notes: e.target.value }))} placeholder={t('extra_details_placeholder')} rows={2} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="submit" className="btn btn-primary">{t('save_followup')}</button>
                <button type="button" className="btn btn-outline" onClick={() => setShowFollowupModal(false)}>{t('cancel')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
