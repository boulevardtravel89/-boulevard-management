import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { getGovernoratesList, getStatusOptions, getServiceTypes, COUNTRY_SERVICES, formatMoney } from '../utils/constants';
import { getCountryList, normalizeArabic } from '../utils/countries';
import { Save, ArrowRight, ArrowLeft, Search, ChevronDown, CalendarClock, AlertTriangle, Tag, Upload, Image, X } from 'lucide-react';

export default function ClientForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState({
    name: '', phone: '', governorate: '', destination: '', service_type: '',
    status: 'new', total_amount: '', paid_amount: '', payment_method: 'cash', notes: '', assigned_to: '',
    follow_up_date: '', follow_up_reason: '',
  });
  const [showFollowup, setShowFollowup] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState('');
  const [duplicateInfo, setDuplicateInfo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [sellingPrices, setSellingPrices] = useState({});
  const [corpPrices, setCorpPrices] = useState({});
  const [receiptImage, setReceiptImage] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState(null);
  const receiptInputRef = useRef(null);

  useEffect(() => {
    api.get('/accounts/selling-prices').then(d => {
      const cMap = {}, crMap = {};
      for (const p of d.prices) {
        const k = `${p.country}|||${p.service_name}`;
        cMap[k] = parseFloat(p.price) || 0;
        crMap[k] = parseFloat(p.corporate_price) || 0;
      }
      setSellingPrices(cMap);
      setCorpPrices(crMap);
    }).catch(() => {});
    if (user.role === 'owner') {
      api.get('/users').then(d => setEmployees(d.users.filter(u => u.role === 'sales' || u.role === 'owner')));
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

  const compressImage = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX = 1200;
          let w = img.width, h = img.height;
          if (w > MAX || h > MAX) {
            if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
            else { w = Math.round(w * MAX / h); h = MAX; }
          }
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleReceiptSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const compressed = await compressImage(file);
    setReceiptImage(compressed);
    setReceiptPreview(compressed);
  };

  const removeReceipt = () => {
    setReceiptImage(null);
    setReceiptPreview(null);
    if (receiptInputRef.current) receiptInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        phone: (form.phone || '').replace(/[\s\- ]/g, ''),
        total_amount: parseFloat(form.total_amount) || 0,
        paid_amount: parseFloat(form.paid_amount) || 0,
        assigned_to: form.assigned_to ? parseInt(form.assigned_to) : undefined,
        follow_up_date: showFollowup && form.follow_up_date ? form.follow_up_date : undefined,
        follow_up_reason: showFollowup && form.follow_up_reason ? form.follow_up_reason : undefined,
      };
      if (isEdit) {
        await api.patch(`/clients/${id}`, payload);
        if (receiptImage) {
          try {
            await api.post('/receipts', {
              client_id: parseInt(id),
              amount: parseFloat(form.paid_amount) || 0,
              image_data: receiptImage,
              payment_method: form.payment_method,
              client_name: form.name,
            });
          } catch (re) { console.error('Receipt upload:', re); }
        }
        navigate(`/clients/${id}`);
      } else {
        const data = await api.post('/clients', payload);
        if (receiptImage) {
          try {
            await api.post('/receipts', {
              client_id: data.client.id,
              amount: parseFloat(form.paid_amount) || 0,
              image_data: receiptImage,
              payment_method: form.payment_method,
              client_name: form.name,
            });
          } catch (re) { console.error('Receipt upload:', re); }
        }
        navigate(`/clients/${data.client.id}`);
      }
    } catch (err) {
      if (err.code === 'duplicate_phone' && err.registry) {
        setDuplicateInfo(err.registry);
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const [destSearch, setDestSearch] = useState('');
  const [showDestList, setShowDestList] = useState(false);
  const destRef = useRef(null);
  const [showServicePicker, setShowServicePicker] = useState(false);
  const [expandedCountry, setExpandedCountry] = useState(null);
  const serviceRef = useRef(null);

  useEffect(() => {
    if (form.destination) setDestSearch(form.destination);
  }, [form.destination]);

  useEffect(() => {
    function handleClick(e) {
      if (destRef.current && !destRef.current.contains(e.target)) setShowDestList(false);
      if (serviceRef.current && !serviceRef.current.contains(e.target)) { setShowServicePicker(false); setExpandedCountry(null); }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;
  const governorates = getGovernoratesList(lang);
  const allCountries = getCountryList(lang);
  const filteredCountries = destSearch ? allCountries.filter(c => normalizeArabic(c.toLowerCase()).includes(normalizeArabic(destSearch.toLowerCase()))) : allCountries;
  const serviceTypes = getServiceTypes(lang);
  const statusOpts = getStatusOptions(lang);

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-ghost" onClick={() => navigate(-1)}><BackArrow size={18} /></button>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>{isEdit ? t('edit_client') : t('add_new_client')}</h2>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {duplicateInfo && (
        <div style={{
          background: '#FEF3C7', border: '2px solid #F59E0B', borderRadius: 14,
          padding: '16px 18px', marginBottom: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <AlertTriangle size={22} style={{ color: '#D97706', flexShrink: 0 }} />
            <div style={{ fontWeight: 800, fontSize: 15, color: '#92400E' }}>
              {lang === 'ar' ? 'الرقم ده متسجل قبل كده!' : 'This number is already registered!'}
            </div>
          </div>
          <div style={{ background: '#FFF', borderRadius: 10, padding: '12px 14px', fontSize: 14 }}>
            <div style={{ marginBottom: 6 }}>
              <span style={{ color: '#6B7280' }}>{lang === 'ar' ? 'العميل:' : 'Client:'}</span>{' '}
              <strong>{duplicateInfo.name}</strong>
            </div>
            <div style={{ marginBottom: 6 }}>
              <span style={{ color: '#6B7280' }}>{lang === 'ar' ? 'الرقم:' : 'Phone:'}</span>{' '}
              <strong dir="ltr" style={{ fontFamily: 'system-ui' }}>{duplicateInfo.phone}</strong>
            </div>
            <div style={{ marginBottom: 6 }}>
              <span style={{ color: '#6B7280' }}>{lang === 'ar' ? 'سجّله:' : 'Registered by:'}</span>{' '}
              <strong style={{ color: '#6366F1' }}>{duplicateInfo.registered_by_name || '—'}</strong>
            </div>
            <div style={{ marginBottom: 6 }}>
              <span style={{ color: '#6B7280' }}>{lang === 'ar' ? 'تبع:' : 'Assigned to:'}</span>{' '}
              <strong style={{ color: '#F59E0B' }}>{duplicateInfo.assigned_to_name || '—'}</strong>
            </div>
            {duplicateInfo.registered_at && (
              <div>
                <span style={{ color: '#6B7280' }}>{lang === 'ar' ? 'تاريخ التسجيل:' : 'Registered:'}</span>{' '}
                <strong style={{ fontFamily: 'system-ui' }}>
                  {new Date(duplicateInfo.registered_at).toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                </strong>
              </div>
            )}
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#92400E', fontWeight: 600 }}>
            {lang === 'ar' ? 'لازم ترجع للمالك الأول عشان يقدر يسجل الرقم ده.' : 'You must check with the owner before registering this number.'}
          </div>
        </div>
      )}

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
          <div className="form-group" ref={destRef} style={{ position: 'relative' }}>
            <label className="form-label">{t('destination_label')}</label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                value={destSearch}
                onChange={e => { setDestSearch(e.target.value); handleChange('destination', e.target.value); setShowDestList(true); }}
                onFocus={() => setShowDestList(true)}
                placeholder={t('choose_destination')}
                autoComplete="off"
                style={{ paddingInlineStart: 36 }}
              />
              <Search size={16} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isRTL ? 'right' : 'left']: 12, color: 'var(--text-light)', pointerEvents: 'none' }} />
            </div>
            {showDestList && filteredCountries.length > 0 && (
              <ul style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #e0e0e0)', borderRadius: 8, maxHeight: 200, overflowY: 'auto', margin: 0, padding: 0, listStyle: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.12)' }}>
                {filteredCountries.slice(0, 50).map(c => (
                  <li key={c} onClick={() => { handleChange('destination', c); setDestSearch(c); setShowDestList(false); }} style={{ padding: '10px 14px', cursor: 'pointer', fontSize: 14, borderBottom: '1px solid var(--border, #f0f0f0)' }} onMouseEnter={e => e.target.style.background = 'var(--primary-lighter, #f0f4ff)'} onMouseLeave={e => e.target.style.background = 'transparent'}>
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group" ref={serviceRef} style={{ position: 'relative' }}>
            <label className="form-label">{t('service_type')}</label>
            <div
              className="form-input"
              onClick={() => { setShowServicePicker(!showServicePicker); setExpandedCountry(null); }}
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 42, color: form.service_type ? 'var(--text)' : 'var(--text-light)' }}
            >
              <span>{form.service_type || (lang === 'ar' ? 'اختر نوع الخدمة' : 'Choose service')}</span>
              <ChevronDown size={16} style={{ color: 'var(--text-light)', transform: showServicePicker ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </div>
            {showServicePicker && (
              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: 'var(--card-bg, #fff)', border: '1px solid var(--border, #e0e0e0)', borderRadius: 12, maxHeight: 350, overflowY: 'auto', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', marginTop: 4 }}>
                {COUNTRY_SERVICES.map(cs => (
                  <div key={cs.country}>
                    <div
                      onClick={() => setExpandedCountry(expandedCountry === cs.country ? null : cs.country)}
                      style={{ padding: '12px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light, #f0f0f0)', background: expandedCountry === cs.country ? 'var(--primary-lighter, #EEF2FF)' : 'transparent' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 22 }}>{cs.flag}</span>
                        <span style={{ fontWeight: 600, fontSize: 15 }}>{cs.country}</span>
                      </div>
                      <ChevronDown size={16} style={{ color: 'var(--text-light)', transform: expandedCountry === cs.country ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                    </div>
                    {expandedCountry === cs.country && (
                      <div style={{ background: '#F9FAFB' }}>
                        {cs.services.map(svc => {
                          const isSelected = form.service_type === svc;
                          const svcPrice = sellingPrices[`${cs.country}|||${svc}`] || 0;
                          const svcCorpPrice = corpPrices[`${cs.country}|||${svc}`] || 0;
                          return (
                            <div
                              key={svc}
                              onClick={() => {
                                handleChange('service_type', svc);
                                if (cs.country !== 'حجز طيران وفندق') { handleChange('destination', cs.country); setDestSearch(cs.country); }
                                if (svcPrice > 0 && !isEdit) handleChange('total_amount', String(svcPrice));
                                setShowServicePicker(false); setExpandedCountry(null);
                              }}
                              style={{ padding: '11px 16px', paddingInlineStart: 52, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', background: isSelected ? '#F0FDF4' : 'transparent', gap: 6 }}
                            >
                              <span style={{ fontSize: 14, color: isSelected ? '#166534' : 'var(--text)', fontWeight: isSelected ? 600 : 400, flex: 1, minWidth: 0 }}>{svc}</span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                                {svcPrice > 0 && (
                                  <span style={{ fontSize: 10, fontWeight: 700, color: '#2563EB', background: '#EFF6FF', padding: '2px 6px', borderRadius: 5, whiteSpace: 'nowrap', direction: 'ltr' }}>
                                    {formatMoney(svcPrice)}
                                  </span>
                                )}
                                {svcCorpPrice > 0 && (
                                  <span style={{ fontSize: 10, fontWeight: 700, color: '#7C3AED', background: '#F5F3FF', padding: '2px 6px', borderRadius: 5, whiteSpace: 'nowrap', direction: 'ltr' }}>
                                    {formatMoney(svcCorpPrice)}
                                  </span>
                                )}
                                {isSelected && <span style={{ width: 20, height: 20, borderRadius: '50%', background: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><span style={{ color: '#fff', fontSize: 12 }}>&#10003;</span></span>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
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
            {(() => {
              const match = form.service_type ? COUNTRY_SERVICES.find(cs => cs.services.includes(form.service_type) && (form.destination ? cs.country === form.destination : true)) || COUNTRY_SERVICES.find(cs => cs.services.includes(form.service_type)) : null;
              const catalogPrice = match ? (sellingPrices[`${match.country}|||${form.service_type}`] || 0) : 0;
              const locked = user.role !== 'owner' && catalogPrice > 0 && !isEdit;
              return (
                <>
                  <div style={{ position: 'relative' }}>
                    <input type="number" className="form-input" value={form.total_amount} onChange={e => { if (!locked) handleChange('total_amount', e.target.value); }} placeholder="0" dir="ltr" readOnly={locked} style={locked ? { background: '#F3F4F6', cursor: 'not-allowed' } : {}} />
                    {locked && <div style={{ position: 'absolute', top: 10, insetInlineEnd: 10, fontSize: 10, color: '#6366F1', fontWeight: 700, background: '#EEF2FF', padding: '2px 6px', borderRadius: 4 }}>{lang === 'ar' ? 'سعر محدد' : 'Fixed'}</div>}
                  </div>
                  {catalogPrice > 0 && (
                    <div style={{ fontSize: 11, color: '#6366F1', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Tag size={10} />
                      {lang === 'ar' ? 'سعر الخدمة:' : 'Service price:'} {formatMoney(catalogPrice)} {lang === 'ar' ? 'ج.م' : 'EGP'}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
          <div className="form-group">
            <label className="form-label">{t('paid_amount')}</label>
            <input type="number" className="form-input" value={form.paid_amount} onChange={e => handleChange('paid_amount', e.target.value)} placeholder="0" dir="ltr" />
          </div>
        </div>

        {(parseFloat(form.total_amount) > 0 || parseFloat(form.paid_amount) > 0) && (() => {
          const total = parseFloat(form.total_amount) || 0;
          const paid = parseFloat(form.paid_amount) || 0;
          const remaining = total - paid;
          const pct = total > 0 ? Math.round((paid / total) * 100) : 0;
          return (
            <div style={{ background: remaining > 0 ? '#FFF8F0' : '#F0FFF4', borderRadius: 12, padding: '14px 18px', marginBottom: 8, border: `1px solid ${remaining > 0 ? '#FED7AA' : '#BBF7D0'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ display: 'flex', gap: 24, fontSize: 14 }}>
                  <span>{t('total_amount')}: <strong dir="ltr">{formatMoney(total)}</strong></span>
                  <span>{t('paid_amount')}: <strong style={{ color: 'var(--success)' }} dir="ltr">{formatMoney(paid)}</strong></span>
                </div>
                <span style={{ fontSize: 13, color: 'var(--text-light)' }}>{pct}%</span>
              </div>
              <div style={{ height: 6, background: '#E5E7EB', borderRadius: 3, marginBottom: 8 }}>
                <div style={{ height: '100%', width: `${Math.min(pct, 100)}%`, background: pct >= 100 ? 'var(--success)' : 'var(--primary)', borderRadius: 3, transition: 'width 0.3s ease' }} />
              </div>
              <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 16, color: remaining > 0 ? '#C2410C' : 'var(--success)' }}>
                {remaining > 0
                  ? `${lang === 'ar' ? 'المتبقي' : 'Remaining'}: ${formatMoney(remaining)} ${t('egp')}`
                  : (lang === 'ar' ? 'تم الدفع بالكامل' : 'Fully Paid')}
              </div>
            </div>
          );
        })()}

        {parseFloat(form.paid_amount) > 0 && (
          <div style={{ marginBottom: 12 }}>
            <label className="form-label" style={{ marginBottom: 10, fontSize: 14, fontWeight: 600 }}>{lang === 'ar' ? 'طريقة الدفع' : 'Payment Method'}</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { value: 'cash', ar: 'نقدي', en: 'Cash' },
                { value: 'bank_transfer', ar: 'تحويل بنكي', en: 'Bank Transfer' },
                { value: 'instapay', ar: 'انستا باي', en: 'InstaPay' },
                { value: 'vodafone_cash', ar: 'فودافون كاش', en: 'Vodafone Cash' },
              ].map(m => {
                const selected = form.payment_method === m.value;
                return (
                  <button key={m.value} type="button" onClick={() => handleChange('payment_method', m.value)}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 12,
                      border: selected ? '2px solid #22c55e' : '1.5px solid var(--border, #d1d5db)',
                      background: selected ? '#F0FDF4' : 'var(--card-bg, #fff)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'all 0.15s',
                    }}>
                    <span style={{ fontSize: 14, fontWeight: selected ? 700 : 500, color: selected ? '#166534' : 'var(--text)' }}>
                      {lang === 'ar' ? m.ar : m.en}
                    </span>
                    <span style={{
                      width: 22, height: 22, borderRadius: '50%',
                      border: selected ? 'none' : '2px solid #d1d5db',
                      background: selected ? '#22c55e' : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      {selected && <span style={{ color: '#fff', fontSize: 14, lineHeight: 1 }}>&#10003;</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {parseFloat(form.paid_amount) > 0 && form.payment_method && form.payment_method !== 'cash' && (
          <div style={{ marginBottom: 12 }}>
            <label className="form-label" style={{ marginBottom: 10, fontSize: 14, fontWeight: 600 }}>
              {lang === 'ar' ? 'تحميل الإيصال' : 'Upload Receipt'}
            </label>
            <input
              ref={receiptInputRef}
              type="file"
              accept="image/*"
              onChange={handleReceiptSelect}
              style={{ display: 'none' }}
            />
            {!receiptPreview ? (
              <button
                type="button"
                onClick={() => receiptInputRef.current?.click()}
                style={{
                  width: '100%', padding: '20px 16px', borderRadius: 12,
                  border: '2px dashed #6366F1',
                  background: '#EEF2FF', cursor: 'pointer',
                  display: 'flex', flexDirection: 'column',
                  alignItems: 'center', gap: 8,
                  transition: 'all 0.15s',
                }}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: '#6366F1', display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Upload size={22} color="#fff" />
                </div>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#6366F1' }}>
                  {lang === 'ar' ? 'اضغط لرفع صورة الإيصال' : 'Tap to upload receipt image'}
                </span>
                <span style={{ fontSize: 12, color: '#9CA3AF' }}>
                  {lang === 'ar' ? 'صورة من الجاليري أو الكاميرا' : 'Photo from gallery or camera'}
                </span>
              </button>
            ) : (
              <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '2px solid #22c55e' }}>
                <img
                  src={receiptPreview}
                  alt="Receipt"
                  style={{ width: '100%', maxHeight: 300, objectFit: 'cover', display: 'block' }}
                />
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0,
                  padding: '8px 12px', background: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <span style={{ color: '#fff', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Image size={14} /> {lang === 'ar' ? 'تم رفع الإيصال' : 'Receipt uploaded'}
                  </span>
                  <button
                    type="button"
                    onClick={removeReceipt}
                    style={{
                      background: 'rgba(239,68,68,0.9)', border: 'none', borderRadius: '50%',
                      width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={16} color="#fff" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {user.role === 'owner' && employees.length > 0 && (
          <div className="form-group">
            <label className="form-label">{t('assign_employee')}</label>
            <select className="form-select" value={form.assigned_to} onChange={e => handleChange('assigned_to', e.target.value)}>
              <option value="">{t('choose_employee')}</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
        )}

        {/* Follow-up Section */}
        {!isEdit && (
          <div className="form-group">
            <button type="button" onClick={() => setShowFollowup(!showFollowup)} style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%',
              padding: '12px 16px', borderRadius: 12, border: '2px solid',
              borderColor: showFollowup ? 'var(--primary)' : 'var(--border-light)',
              background: showFollowup ? 'var(--primary-lighter)' : 'var(--bg)',
              cursor: 'pointer', transition: 'all 0.2s',
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: showFollowup ? 'var(--primary)' : 'var(--border-light)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s',
              }}>
                <CalendarClock size={20} color={showFollowup ? '#fff' : 'var(--text-light)'} />
              </div>
              <div style={{ flex: 1, textAlign: 'start' }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: showFollowup ? 'var(--primary)' : 'var(--text)' }}>
                  {lang === 'ar' ? 'متابعة مع العميل' : 'Follow up with client'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                  {lang === 'ar' ? 'حدد تاريخ المتابعة' : 'Set follow-up date'}
                </div>
              </div>
              <div style={{
                width: 24, height: 24, borderRadius: '50%',
                border: '2px solid',
                borderColor: showFollowup ? 'var(--primary)' : 'var(--border)',
                background: showFollowup ? 'var(--primary)' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s',
              }}>
                {showFollowup && <span style={{ color: '#fff', fontSize: 14, lineHeight: 1 }}>&#10003;</span>}
              </div>
            </button>

            {showFollowup && (
              <div style={{
                marginTop: 12, padding: 16, borderRadius: 12,
                background: 'var(--bg)', border: '1px solid var(--border-light)',
              }}>
                <div style={{ marginBottom: 12 }}>
                  <label className="form-label" style={{ fontSize: 13, marginBottom: 6 }}>
                    {lang === 'ar' ? 'تاريخ المتابعة' : 'Follow-up Date'}
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.follow_up_date}
                    onChange={e => handleChange('follow_up_date', e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    style={{ fontSize: 15 }}
                  />
                </div>

                {form.follow_up_date && (() => {
                  const d = new Date(form.follow_up_date + 'T00:00:00');
                  const dayName = d.toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US', { weekday: 'long' });
                  const fullDate = d.toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
                  const today = new Date(); today.setHours(0,0,0,0); d.setHours(0,0,0,0);
                  const diffDays = Math.round((d - today) / (1000*60*60*24));
                  let relativeText = '';
                  if (diffDays === 0) relativeText = lang === 'ar' ? 'النهاردة' : 'Today';
                  else if (diffDays === 1) relativeText = lang === 'ar' ? 'بكرة' : 'Tomorrow';
                  else relativeText = lang === 'ar' ? `بعد ${diffDays} يوم` : `In ${diffDays} days`;
                  return (
                    <div style={{
                      padding: '10px 14px', borderRadius: 10,
                      background: 'linear-gradient(135deg, #EBF4FF, #F0F9FF)',
                      border: '1px solid var(--primary-light)',
                      display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12,
                    }}>
                      <CalendarClock size={20} color="var(--primary)" />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--primary)' }}>{dayName}</div>
                        <div style={{ fontSize: 13, color: 'var(--text-light)' }}>{fullDate}</div>
                      </div>
                      <div style={{
                        marginInlineStart: 'auto',
                        background: 'var(--primary)', color: '#fff',
                        padding: '4px 10px', borderRadius: 16,
                        fontSize: 12, fontWeight: 600,
                      }}>
                        {relativeText}
                      </div>
                    </div>
                  );
                })()}

                <div>
                  <label className="form-label" style={{ fontSize: 13, marginBottom: 6 }}>
                    {lang === 'ar' ? 'سبب المتابعة (اختياري)' : 'Follow-up reason (optional)'}
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.follow_up_reason}
                    onChange={e => handleChange('follow_up_reason', e.target.value)}
                    placeholder={lang === 'ar' ? 'مثلا: متابعة الدفع، تأكيد الحجز...' : 'e.g. Payment follow-up, booking confirmation...'}
                  />
                </div>
              </div>
            )}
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
