import { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { COUNTRY_SERVICES, formatMoney } from '../utils/constants';
import { ChevronDown, ChevronUp, Check, Pencil, X, Search, DollarSign, TrendingUp } from 'lucide-react';

export default function PriceList() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(null);
  const [clientPrices, setClientPrices] = useState({});
  const [corpPrices, setCorpPrices] = useState({});
  const [costPrices, setCostPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const isOwner = user?.role === 'owner';

  useEffect(() => { loadPrices(); }, []);

  async function loadPrices() {
    try {
      const data = await api.get('/accounts/selling-prices');
      const cMap = {}, crMap = {}, coMap = {};
      for (const p of data.prices) {
        const k = `${p.country}|||${p.service_name}`;
        cMap[k] = parseFloat(p.price) || 0;
        crMap[k] = parseFloat(p.corporate_price) || 0;
      }
      if (data.costs) {
        for (const p of data.costs) {
          coMap[`${p.country}|||${p.service_name}`] = parseFloat(p.cost_price) || 0;
        }
      }
      setClientPrices(cMap);
      setCorpPrices(crMap);
      setCostPrices(coMap);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  async function saveAllPrices(country, serviceName, cost, client, corp) {
    setSaving(true);
    const key = `${country}|||${serviceName}`;
    try {
      await api.post('/accounts/selling-prices', {
        country, service_name: serviceName,
        price: parseFloat(client) || 0,
        corporate_price: parseFloat(corp) || 0,
        cost_price: parseFloat(cost) || 0,
      });
      setClientPrices(prev => ({ ...prev, [key]: parseFloat(client) || 0 }));
      setCorpPrices(prev => ({ ...prev, [key]: parseFloat(corp) || 0 }));
      setCostPrices(prev => ({ ...prev, [key]: parseFloat(cost) || 0 }));
    } catch (err) { console.error(err); }
    setSaving(false);
    setEditing(null);
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}</div>;

  const totalServices = COUNTRY_SERVICES.reduce((acc, cs) => acc + cs.services.length, 0);
  const totalPriced = COUNTRY_SERVICES.reduce((acc, cs) => acc + cs.services.filter(svc => (clientPrices[`${cs.country}|||${svc}`] || 0) > 0).length, 0);

  const filteredCountries = search
    ? COUNTRY_SERVICES.filter(cs => cs.country.includes(search) || cs.services.some(svc => svc.includes(search)))
    : COUNTRY_SERVICES;

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <DollarSign size={24} style={{ color: 'var(--primary)' }} />
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>{lang === 'ar' ? 'أسعار الخدمات' : 'Service Prices'}</h2>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 120, background: 'var(--primary-lighter)', borderRadius: 12, padding: '12px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>{formatMoney(totalServices)}</div>
          <div style={{ fontSize: 11, color: 'var(--text-light)', fontWeight: 600 }}>{lang === 'ar' ? 'خدمة' : 'Services'}</div>
        </div>
        <div style={{ flex: 1, minWidth: 120, background: totalPriced === totalServices ? '#F0FDF4' : '#FEF3C7', borderRadius: 12, padding: '12px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: totalPriced === totalServices ? '#16a34a' : '#D97706' }}>{formatMoney(totalPriced)}/{formatMoney(totalServices)}</div>
          <div style={{ fontSize: 11, color: 'var(--text-light)', fontWeight: 600 }}>{lang === 'ar' ? 'مسعّرة' : 'Priced'}</div>
        </div>
      </div>

      <div style={{ position: 'relative', marginBottom: 16 }}>
        <Search size={16} style={{ position: 'absolute', top: 12, insetInlineStart: 12, color: 'var(--text-lighter)' }} />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder={lang === 'ar' ? 'ابحث عن خدمة أو دولة...' : 'Search service or country...'}
          className="form-input" style={{ paddingInlineStart: 36 }} />
      </div>

      {isOwner && (
        <div style={{ padding: '10px 14px', background: '#EEF2FF', borderRadius: 10, marginBottom: 16, fontSize: 12, color: '#4338CA', lineHeight: 1.6 }}>
          {lang === 'ar'
            ? 'اضغط على أي خدمة لتعديل الأسعار الثلاثة (التكلفة + سعر العميل + سعر الشركات). الموظفين بيشوفوا سعر العميل وسعر الشركات بس.'
            : 'Tap any service to edit all 3 prices (Cost + Client + Corporate). Employees see Client & Corporate prices only.'}
        </div>
      )}

      {filteredCountries.map(cs => {
        const isOpen = search ? true : expanded === cs.country;
        const pricedCount = cs.services.filter(svc => (clientPrices[`${cs.country}|||${svc}`] || 0) > 0).length;
        const filteredSvcs = search ? cs.services.filter(svc => svc.includes(search) || cs.country.includes(search)) : cs.services;

        return (
          <div key={cs.country} className="card" style={{ marginBottom: 12, overflow: 'hidden' }}>
            <div
              onClick={() => setExpanded(isOpen && !search ? null : cs.country)}
              style={{
                padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                cursor: 'pointer', background: isOpen ? 'var(--primary-lighter)' : 'transparent', transition: 'background 0.2s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 24 }}>{cs.flag}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{cs.country}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                    {cs.services.length} {lang === 'ar' ? 'خدمة' : 'services'}
                    {pricedCount > 0 && (
                      <span style={{ marginInlineStart: 6, color: '#22c55e', fontWeight: 600 }}>
                        ({pricedCount} {lang === 'ar' ? 'مسعّرة' : 'priced'})
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {isOpen ? <ChevronUp size={20} style={{ color: 'var(--text-light)' }} /> : <ChevronDown size={20} style={{ color: 'var(--text-light)' }} />}
            </div>

            {isOpen && (
              <div style={{ borderTop: '1px solid var(--border-light)' }}>
                {filteredSvcs.map((svc, idx) => {
                  const key = `${cs.country}|||${svc}`;
                  const cp = clientPrices[key] || 0;
                  const crp = corpPrices[key] || 0;
                  const cost = costPrices[key] || 0;
                  const isEditing = editing === key;

                  return (
                    <div key={svc} style={{ borderBottom: idx < filteredSvcs.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
                      <div
                        onClick={isOwner && !isEditing ? () => setEditing(key) : undefined}
                        style={{ padding: '12px 16px', cursor: isOwner ? 'pointer' : 'default' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: (cp > 0 || crp > 0) ? 8 : 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{svc}</div>
                          {isOwner && !isEditing && <Pencil size={12} style={{ color: 'var(--text-lighter)', flexShrink: 0 }} />}
                        </div>

                        {isEditing ? (
                          <EditPriceRow
                            cost={cost} clientPrice={cp} corpPrice={crp}
                            onSave={(co, cl, cr) => saveAllPrices(cs.country, svc, co, cl, cr)}
                            onCancel={() => setEditing(null)}
                            saving={saving} lang={lang}
                          />
                        ) : (
                          <>
                            {(cp > 0 || crp > 0) ? (
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                                {isOwner && cost > 0 && (
                                  <PriceBadge label={lang === 'ar' ? 'التكلفة' : 'Cost'} value={cost} color="#DC2626" bg="#FEF2F2" />
                                )}
                                {cp > 0 && (
                                  <PriceBadge label={lang === 'ar' ? 'العميل' : 'Client'} value={cp} color="#2563EB" bg="#EFF6FF" />
                                )}
                                {crp > 0 && (
                                  <PriceBadge label={lang === 'ar' ? 'الشركات' : 'Corporate'} value={crp} color="#7C3AED" bg="#F5F3FF" />
                                )}
                                {isOwner && cost > 0 && cp > 0 && (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, color: '#16a34a', fontWeight: 700, background: '#F0FDF4', padding: '3px 8px', borderRadius: 6 }}>
                                    <TrendingUp size={10} />
                                    {lang === 'ar' ? 'ربح' : 'Profit'}: {formatMoney(cp - cost)}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span style={{ fontSize: 12, color: 'var(--text-lighter)' }}>
                                {isOwner ? (lang === 'ar' ? 'اضغط لتحديد الأسعار' : 'Tap to set prices') : (lang === 'ar' ? 'لم يتم التسعير بعد' : 'Not priced yet')}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PriceBadge({ label, value, color, bg }) {
  return (
    <div style={{ fontSize: 12, fontWeight: 700, color, background: bg, padding: '4px 10px', borderRadius: 8, whiteSpace: 'nowrap' }}>
      <span style={{ fontWeight: 500, fontSize: 10, opacity: 0.8 }}>{label}: </span>
      <span dir="ltr">{formatMoney(value)}</span>
    </div>
  );
}

function EditPriceRow({ cost, clientPrice, corpPrice, onSave, onCancel, saving, lang }) {
  const [co, setCo] = useState(cost > 0 ? String(cost) : '');
  const [cl, setCl] = useState(clientPrice > 0 ? String(clientPrice) : '');
  const [cr, setCr] = useState(corpPrice > 0 ? String(corpPrice) : '');
  const clean = v => v.replace(/[^0-9.]/g, '');

  return (
    <div onClick={e => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        <div>
          <label style={{ fontSize: 10, fontWeight: 600, color: '#DC2626', marginBottom: 2, display: 'block' }}>{lang === 'ar' ? 'التكلفة' : 'Cost'}</label>
          <input type="text" inputMode="decimal" value={co} onChange={e => setCo(clean(e.target.value))} placeholder="0" dir="ltr"
            style={{ width: '100%', padding: '6px 8px', borderRadius: 8, border: '2px solid #FCA5A5', fontSize: 14, textAlign: 'center', fontWeight: 700, outline: 'none', boxSizing: 'border-box' }}
            onKeyDown={e => { if (e.key === 'Enter') onSave(co, cl, cr); if (e.key === 'Escape') onCancel(); }} />
        </div>
        <div>
          <label style={{ fontSize: 10, fontWeight: 600, color: '#2563EB', marginBottom: 2, display: 'block' }}>{lang === 'ar' ? 'سعر العميل' : 'Client'}</label>
          <input type="text" inputMode="decimal" autoFocus value={cl} onChange={e => setCl(clean(e.target.value))} placeholder="0" dir="ltr"
            style={{ width: '100%', padding: '6px 8px', borderRadius: 8, border: '2px solid #93C5FD', fontSize: 14, textAlign: 'center', fontWeight: 700, outline: 'none', boxSizing: 'border-box' }}
            onKeyDown={e => { if (e.key === 'Enter') onSave(co, cl, cr); if (e.key === 'Escape') onCancel(); }} />
        </div>
        <div>
          <label style={{ fontSize: 10, fontWeight: 600, color: '#7C3AED', marginBottom: 2, display: 'block' }}>{lang === 'ar' ? 'سعر الشركات' : 'Corporate'}</label>
          <input type="text" inputMode="decimal" value={cr} onChange={e => setCr(clean(e.target.value))} placeholder="0" dir="ltr"
            style={{ width: '100%', padding: '6px 8px', borderRadius: 8, border: '2px solid #C4B5FD', fontSize: 14, textAlign: 'center', fontWeight: 700, outline: 'none', boxSizing: 'border-box' }}
            onKeyDown={e => { if (e.key === 'Enter') onSave(co, cl, cr); if (e.key === 'Escape') onCancel(); }} />
        </div>
      </div>
      {(parseFloat(cl) > 0 && parseFloat(co) > 0) && (
        <div style={{ fontSize: 11, color: '#16a34a', fontWeight: 600, textAlign: 'center' }}>
          {lang === 'ar' ? 'صافي ربح العميل:' : 'Client profit:'} {formatMoney((parseFloat(cl) || 0) - (parseFloat(co) || 0))} {lang === 'ar' ? 'ج.م' : 'EGP'}
          {parseFloat(cr) > 0 && ` | ${lang === 'ar' ? 'ربح الشركات:' : 'Corp profit:'} ${formatMoney((parseFloat(cr) || 0) - (parseFloat(co) || 0))} ${lang === 'ar' ? 'ج.م' : 'EGP'}`}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button onClick={onCancel}
          style={{ padding: '6px 16px', borderRadius: 8, border: '1px solid var(--border-light)', background: 'transparent', cursor: 'pointer', fontSize: 13, color: 'var(--text-light)' }}>
          <X size={14} style={{ verticalAlign: 'middle' }} /> {lang === 'ar' ? 'إلغاء' : 'Cancel'}
        </button>
        <button onClick={() => onSave(co, cl, cr)} disabled={saving}
          style={{ padding: '6px 16px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, opacity: saving ? 0.5 : 1 }}>
          <Check size={14} style={{ verticalAlign: 'middle' }} /> {lang === 'ar' ? 'حفظ' : 'Save'}
        </button>
      </div>
    </div>
  );
}
