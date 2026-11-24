import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { GOVERNORATES, CLIENT_STATUSES, SERVICE_TYPES, DESTINATIONS } from '../utils/constants';
import { Save, ArrowRight } from 'lucide-react';

export default function ClientForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState({
    name: '', phone: '', governorate: '', destination: '', service_type: '',
    status: 'new', total_amount: '', paid_amount: '', notes: '', assigned_to: '',
  });
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user.role === 'owner') {
      api.get('/users').then(d => setEmployees(d.users.filter(u => u.role === 'sales')));
    }
    if (isEdit) {
      api.get(`/clients/${id}`).then(d => {
        const c = d.client;
        setForm({
          name: c.name, phone: c.phone, governorate: c.governorate || '',
          destination: c.destination || '', service_type: c.service_type || '',
          status: c.status, total_amount: c.total_amount || '',
          paid_amount: c.paid_amount || '', notes: c.notes || '',
          assigned_to: c.assigned_to || '',
        });
      });
    }
  }, [id]);

  const handleChange = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        total_amount: parseFloat(form.total_amount) || 0,
        paid_amount: parseFloat(form.paid_amount) || 0,
        assigned_to: form.assigned_to ? parseInt(form.assigned_to) : undefined,
      };
      if (isEdit) {
        await api.patch(`/clients/${id}`, payload);
        navigate(`/clients/${id}`);
      } else {
        const data = await api.post('/clients', payload);
        navigate(`/clients/${data.client.id}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-ghost" onClick={() => navigate(-1)}><ArrowRight size={18} /></button>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>{isEdit ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}</h2>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <form onSubmit={handleSubmit} className="card card-body">
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">اسم العميل *</label>
            <input className="form-input" value={form.name} onChange={e => handleChange('name', e.target.value)} placeholder="أدخل اسم العميل" required />
          </div>
          <div className="form-group">
            <label className="form-label">رقم التليفون *</label>
            <input className="form-input" value={form.phone} onChange={e => handleChange('phone', e.target.value)} placeholder="01xxxxxxxxx" dir="ltr" required />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">المحافظة</label>
            <select className="form-select" value={form.governorate} onChange={e => handleChange('governorate', e.target.value)}>
              <option value="">اختر المحافظة</option>
              {GOVERNORATES.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">الوجهة</label>
            <select className="form-select" value={form.destination} onChange={e => handleChange('destination', e.target.value)}>
              <option value="">اختر الوجهة</option>
              {DESTINATIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">نوع الخدمة</label>
            <select className="form-select" value={form.service_type} onChange={e => handleChange('service_type', e.target.value)}>
              <option value="">اختر نوع الخدمة</option>
              {SERVICE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">الحالة</label>
            <select className="form-select" value={form.status} onChange={e => handleChange('status', e.target.value)}>
              {CLIENT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">المبلغ الإجمالي (ج.م)</label>
            <input type="number" className="form-input" value={form.total_amount} onChange={e => handleChange('total_amount', e.target.value)} placeholder="0" dir="ltr" />
          </div>
          <div className="form-group">
            <label className="form-label">المبلغ المدفوع (ج.م)</label>
            <input type="number" className="form-input" value={form.paid_amount} onChange={e => handleChange('paid_amount', e.target.value)} placeholder="0" dir="ltr" />
          </div>
        </div>

        {user.role === 'owner' && employees.length > 0 && (
          <div className="form-group">
            <label className="form-label">تعيين لموظف</label>
            <select className="form-select" value={form.assigned_to} onChange={e => handleChange('assigned_to', e.target.value)}>
              <option value="">اختر الموظف</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">ملاحظات</label>
          <textarea className="form-textarea" value={form.notes} onChange={e => handleChange('notes', e.target.value)} placeholder="أي ملاحظات عن العميل..." rows={3} />
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={18} />
            {saving ? 'جاري الحفظ...' : isEdit ? 'حفظ التعديلات' : 'إضافة العميل'}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>إلغاء</button>
        </div>
      </form>
    </div>
  );
}
