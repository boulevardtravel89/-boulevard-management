import { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { COUNTRY_SERVICES, formatMoney } from '../utils/constants';
import { ChevronDown, ChevronUp, Globe, Check, Pencil, X, Search, DollarSign } from 'lucide-react';

export default function PriceList() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(null);
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => { loadPrices(); }, []);

  async function loadPrices() {
    try {
      const data = await api.get('/accounts/selling-prices');
      const map = {};
      for (const p of data.prices) {
        map[`${p.country}|||${p.service_name}`] = parseFloat(p.price) || 0;
      }
      setPrices(map);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  async function savePrice(country, serviceName, price) {
    const key = `${country}|||${serviceName}`;
    setSaving(key);
    try {
      await api.post('/accounts/selling-prices', { country, service_name: serviceName, price: parseFloat(price) || 0 });
      setPrices(prev => ({ ...prev, [key]: parseFloat(price) || 0 }));
    } catch (err) { console.error(err); }
    setSaving(null);
    setEditing(null);
  }

  const isOwner = user?.role === 'owner';

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}</div>;

  const totalServices = COUNTRY_SERVICES.reduce((acc, cs) => acc + cs.services.length, 0);
  const totalPriced = COUNTRY_SERVICES.reduce((acc, cs) => acc + cs.services.filter(svc => (prices[`${cs.country}|||${svc}`] || 0) > 0).length, 0);

  const filteredCountries = search
    ? COUNTRY_SERVICES.filter(cs =>
        cs.country.includes(search) || cs.services.some(svc => svc.includes(search))
      )
    : COUNTRY_SERVICES;

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <DollarSign size={24} style={{ color: 'var(--primary)' }} />
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>{lang === 'ar' ? 'أسعار الخدمات' : 'Service Prices'}</h2>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 140, background: 'var(--primary-lighter)', borderRadius: 12, padding: '12px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary)' }}>{new Intl.NumberFormat('en-US').format(totalServices)}</div>
          <div style={{ fontSize: 11, color: 'var(--text-light)', fontWeight: 600 }}>{lang === 'ar' ? 'إجمالي الخدمات' : 'Total Services'}</div>
        </div>
        <div style={{ flex: 1, minWidth: 140, background: totalPriced === totalServices ? '#F0FDF4' : '#FEF3C7', borderRadius: 12, padding: '12px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: totalPriced === totalServices ? '#16a34a' : '#D97706' }}>{new Intl.NumberFormat('en-US').format(totalPriced)}/{new Intl.NumberFormat('en-US').format(totalServices)}</div>
          <div style={{ fontSize: 11, color: 'var(--text-light)', fontWeight: 600 }}>{lang === 'ar' ? 'مسعّرة' : 'Priced'}</div>
        </div>
      </div>

      <div style={{ position: 'relative', marginBottom: 16 }}>
        <Search size={16} style={{ position: 'absolute', top: 12, insetInlineStart: 12, color: 'var(--text-lighter)' }} />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={lang === 'ar' ? 'ابحث عن خدمة أو دولة...' : 'Search service or country...'}
          className="form-input"
          style={{ paddingInlineStart: 36 }}
        />
      </div>

      {isOwner && (
        <div style={{ padding: '10px 14px', background: '#FEF3C7', borderRadius: 10, marginBottom: 16, fontSize: 12, color: '#92400E', lineHeight: 1.6 }}>
          {lang === 'ar' ? 'اضغط على أي سعر لتعديله. الموظفين بيشوفوا الأسعار دي بس مش هيقدروا يعدلوا.' : 'Tap any price to edit. Employees can only view these prices.'}
        </div>
      )}

      {filteredCountries.map(cs => {
        const isOpen = search ? true : expanded === cs.country;

        const pricedCount = cs.services.filter(svc => {
          return (prices[`${cs.country}|||${svc}`] || 0) > 0;
        }).length;

        return (
          <div key={cs.country} className="card" style={{ marginBottom: 12, overflow: 'hidden' }}>
            <div
              onClick={() => setExpanded(isOpen ? null : cs.country)}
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
                {(search ? cs.services.filter(svc => svc.includes(search) || cs.country.includes(search)) : cs.services).map((svc, idx) => {
                  const key = `${cs.country}|||${svc}`;
                  const price = prices[key] || 0;
                  const hasPrice = price > 0;
                  const isEditing = editing === key;

                  return (
                    <div key={svc} style={{
                      padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      borderBottom: idx < cs.services.length - 1 ? '1px solid var(--border-light)' : 'none',
                      gap: 10,
                    }}>
                      <div style={{ flex: 1, fontSize: 14, fontWeight: 500, minWidth: 0 }}>{svc}</div>

                      {isEditing ? (
                        <EditPrice
                          defaultPrice={price}
                          onSave={(val) => savePrice(cs.country, svc, val)}
                          onCancel={() => setEditing(null)}
                          saving={saving === key}
                          lang={lang}
                        />
                      ) : (
                        <div
                          onClick={isOwner ? (e) => { e.stopPropagation(); setEditing(key); } : undefined}
                          style={{ textAlign: 'end', cursor: isOwner ? 'pointer' : 'default', minWidth: 80 }}
                        >
                          {hasPrice ? (
                            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                              {formatMoney(price)} {lang === 'ar' ? 'ج.م' : 'EGP'}
                              {isOwner && <Pencil size={11} style={{ color: 'var(--text-lighter)' }} />}
                            </div>
                          ) : (
                            <span style={{ fontSize: 12, color: 'var(--text-lighter)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                              {isOwner ? (
                                <><Pencil size={11} /> {lang === 'ar' ? 'حدد السعر' : 'Set price'}</>
                              ) : (
                                <>{lang === 'ar' ? 'اسأل المدير' : 'Ask manager'}</>
                              )}
                            </span>
                          )}
                        </div>
                      )}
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

function EditPrice({ defaultPrice, onSave, onCancel, saving, lang }) {
  const [val, setVal] = useState(defaultPrice > 0 ? String(defaultPrice) : '');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={e => e.stopPropagation()}>
      <input
        type="text"
        inputMode="decimal"
        autoFocus
        value={val}
        onChange={e => setVal(e.target.value.replace(/[^0-9.]/g, ''))}
        placeholder="0"
        dir="ltr"
        style={{
          width: 100, padding: '6px 8px', borderRadius: 8,
          border: '2px solid var(--primary)', fontSize: 14,
          textAlign: 'center', fontWeight: 700, outline: 'none',
        }}
        onKeyDown={e => { if (e.key === 'Enter') onSave(val); if (e.key === 'Escape') onCancel(); }}
      />
      <span style={{ fontSize: 11, color: 'var(--text-light)', fontWeight: 600 }}>{lang === 'ar' ? 'ج.م' : 'EGP'}</span>
      <button
        onClick={() => onSave(val)}
        disabled={saving}
        style={{
          width: 32, height: 32, borderRadius: 8, border: 'none',
          background: 'var(--primary)', color: '#fff', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: saving ? 0.5 : 1,
        }}
      >
        <Check size={16} />
      </button>
      <button
        onClick={onCancel}
        style={{
          width: 32, height: 32, borderRadius: 8, border: '1px solid var(--border-light)',
          background: 'transparent', color: 'var(--text-light)', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <X size={16} />
      </button>
    </div>
  );
}
