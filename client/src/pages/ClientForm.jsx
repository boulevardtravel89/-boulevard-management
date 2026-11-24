import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { getGovernoratesList, getStatusOptions, getServiceTypes, getDestinations } from '../utils/constants';
import { Save, ArrowRight, ArrowLeft } from 'lucide-react';

export default function ClientForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, lang, isRTL } = useLanguage();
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

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;
  const governorates = getGovernoratesList(lang);
  const destinations = getDestinations(lang);
  const serviceTypes = getServiceTypes(lang);
  const statusOpts = getStatusOptions(lang);

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-ghost" onClick={() => navigate(-1)}><BackArrow size={18} /></button>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>{isEdit ? t('edit_client') : t('add_new_client')}</h2>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <form onSubmit={handleSubmit} className="card card-body">
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">{t('client_name_label')} *</label>
            <input className="form-input" value={form.name} onChange={e => handleChange('name', e.target.value)} placeholder={t('enter_client_name')} required />
          </div>
          <div className="form-group">
            <label className="form-label">{t('phone_label')} *</label>
            <input className="form-input" value={form.phone} onChange={e => handleChange('phone', e.target.value)} placeholder="01xxxxxxxxx" dir="ltr" required />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">{t('governorate')}</label>
            <select className="form-select" value={form.governorate} onChange={e => handleChange('governorate', e.target.value)}>
              <option value="">{t('choose_governorate')}</option>
              {governorates.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">{t('destination_label')}</label>
            <select className="form-select" value={form.destination} onChange={e => handleChange('destination', e.target.value)}>
              <option value="">{t('choose_destination')}</option>
              {destinations.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">{t('service_type')}</label>
            <select className="form-select" value={form.service_type} onChange={e => handleChange('service_type', e.target.value)}>
              <option value="">{t('choose_service')}</option>
              {serviceTypes.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">{t('status_label')}</label>
            <select className="form-select" value={form.status} onChange={e => handleChange('status', e.target.value)}>
              {statusOpts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">{t('total_amount')}</label>
            <input type="number" className="form-input" value={form.total_amount} onChange={e => handleChange('total_amount', e.target.value)} placeholder="0" dir="ltr" />
          </div>
          <div className="form-group">
            <label className="form-label">{t('paid_amount')}</label>
            <input type="number" className="form-input" value={form.paid_amount} onChange={e => handleChange('paid_amount', e.target.value)} placeholder="0" dir="ltr" />
          </div>
        </div>

        {user.role === 'owner' && employees.length > 0 && (
          <div className="form-group">
            <label className="form-label">{t('assign_employee')}</label>
            <select className="form-select" value={form.assigned_to} onChange={e => handleChange('assigned_to', e.target.value)}>
              <option value="">{t('choose_employee')}</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">{t('notes')}</label>
          <textarea className="form-textarea" value={form.notes} onChange={e => handleChange('notes', e.target.value)} placeholder={t('notes_placeholder')} rows={3} />
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={18} />
            {saving ? t('saving') : isEdit ? t('save_changes') : t('save')}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>{t('cancel')}</button>
        </div>
      </form>
    </div>
  );
}
