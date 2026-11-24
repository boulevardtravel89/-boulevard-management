import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { getStatusLabel, formatMoney, formatDate, timeAgo } from '../utils/constants';
import { ArrowRight, Edit, Phone, CalendarPlus, Trash2, CheckCircle, Clock } from 'lucide-react';

export default function ClientDetails() {
  const { id } = useParams();
  const { user } = useAuth();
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
    if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) return;
    try {
      await api.delete(`/clients/${id}`);
      navigate('/clients');
    } catch (err) {
      console.error(err);
    }
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>جاري التحميل...</div>;
  if (!client) return <div style={{ textAlign: 'center', padding: 40 }}>العميل غير موجود</div>;

  const paymentPercent = client.total_amount > 0 ? Math.round((client.paid_amount / client.total_amount) * 100) : 0;

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-ghost" onClick={() => navigate('/clients')}><ArrowRight size={18} /></button>
        <h2 style={{ fontSize: 20, fontWeight: 600, flex: 1 }}>{client.name}</h2>
        <button className="btn btn-outline btn-sm" onClick={() => navigate(`/clients/${id}/edit`)}><Edit size={16} /> تعديل</button>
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
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>التليفون</div>
                  <a href={`tel:${client.phone}`} style={{ fontWeight: 600, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Phone size={14} /> {client.phone}
                  </a>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>المحافظة</div>
                  <div style={{ fontWeight: 500 }}>{client.governorate || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>الوجهة</div>
                  <div style={{ fontWeight: 500 }}>{client.destination || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>نوع الخدمة</div>
                  <div style={{ fontWeight: 500 }}>{client.service_type || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>الحالة</div>
                  <span className={`status-badge status-${client.status}`}>{getStatusLabel(client.status)}</span>
                </div>
                {client.assigned_to_name && (
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 2 }}>الموظف المسؤول</div>
                    <div style={{ fontWeight: 500 }}>{client.assigned_to_name}</div>
                  </div>
                )}
              </div>

              {client.notes && (
                <div style={{ marginTop: 16, padding: 12, background: 'var(--bg)', borderRadius: 8 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 4 }}>ملاحظات</div>
                  <div style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{client.notes}</div>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: 15, fontWeight: 600 }}>المتابعات</h3>
              <button className="btn btn-primary btn-sm" onClick={() => setShowFollowupModal(true)}>
                <CalendarPlus size={16} /> إضافة متابعة
              </button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {followups.length === 0 ? (
                <div className="empty-state" style={{ padding: 24 }}><p>لا توجد متابعات</p></div>
              ) : (
                followups.map(f => (
                  <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid var(--border-light)' }}>
                    {f.is_completed ? (
                      <CheckCircle size={20} color="var(--success)" />
                    ) : (
                      <Clock size={20} color="var(--warning)" />
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{f.reason || 'متابعة'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                        {formatDate(f.follow_up_date)}
                        {f.notes && <span> • {f.notes}</span>}
                      </div>
                    </div>
                    {!f.is_completed && (
                      <button className="btn btn-success btn-sm" onClick={() => completeFollowup(f.id)}>تم</button>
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
                <div style={{ fontSize: 12, color: 'var(--text-light)', marginBottom: 4 }}>المدفوعات</div>
                <div style={{ fontSize: 24, fontWeight: 700 }}>{formatMoney(client.paid_amount)}</div>
                <div style={{ fontSize: 13, color: 'var(--text-light)' }}>من {formatMoney(client.total_amount)} ج.م</div>
              </div>
              <div className="progress-bar" style={{ height: 8 }}>
                <div className="progress-bar-fill" style={{ width: `${paymentPercent}%`, background: paymentPercent >= 100 ? 'var(--success)' : 'var(--primary)' }} />
              </div>
              <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-light)', marginTop: 6 }}>
                {paymentPercent}% مدفوع
              </div>
              {client.total_amount > client.paid_amount && (
                <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--danger)', fontWeight: 600, marginTop: 8 }}>
                  المتبقي: {formatMoney(client.total_amount - client.paid_amount)} ج.م
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3 style={{ fontSize: 15, fontWeight: 600 }}>سجل النشاط</h3></div>
            <div className="card-body" style={{ padding: 0 }}>
              {activity.length === 0 ? (
                <div className="empty-state" style={{ padding: 24 }}><p>لا يوجد نشاط</p></div>
              ) : (
                activity.map(a => (
                  <div key={a.id} style={{ padding: '10px 20px', borderBottom: '1px solid var(--border-light)', fontSize: 13 }}>
                    <div>{a.details}</div>
                    <div style={{ color: 'var(--text-lighter)', fontSize: 12, marginTop: 2 }}>
                      {a.user_name} • {timeAgo(a.created_at)}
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
              <h2>إضافة متابعة</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowFollowupModal(false)}>✕</button>
            </div>
            <form onSubmit={addFollowup}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">تاريخ المتابعة *</label>
                  <input type="date" className="form-input" value={followupForm.follow_up_date} onChange={e => setFollowupForm(p => ({ ...p, follow_up_date: e.target.value }))} required dir="ltr" />
                </div>
                <div className="form-group">
                  <label className="form-label">السبب</label>
                  <input className="form-input" value={followupForm.reason} onChange={e => setFollowupForm(p => ({ ...p, reason: e.target.value }))} placeholder="مثال: متابعة جواز السفر، عرض سعر..." />
                </div>
                <div className="form-group">
                  <label className="form-label">ملاحظات</label>
                  <textarea className="form-textarea" value={followupForm.notes} onChange={e => setFollowupForm(p => ({ ...p, notes: e.target.value }))} placeholder="أي تفاصيل إضافية..." rows={2} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="submit" className="btn btn-primary">حفظ المتابعة</button>
                <button type="button" className="btn btn-outline" onClick={() => setShowFollowupModal(false)}>إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
