import { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { COUNTRY_SERVICES, COUNTRY_CURRENCIES, formatMoney } from '../utils/constants';
import { ChevronDown, ChevronUp, Globe, ArrowLeftRight, Check, Pencil } from 'lucide-react';

const EXCHANGE_RATES = {
  'AED': 15.30,
  'SAR': 13.30,
  'BHD': 132.50,
  'OMR': 129.80,
  'QAR': 13.70,
  'USD': 50.00,
  'EUR': 55.00,
};

export default function PriceList() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(null);
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(null);

  useEffect(() => { loadPrices(); }, []);

  async function loadPrices() {
    try {
      const data = await api.get('/accounts/selling-prices');
      const map = {};
      for (const p of data.prices) {
        map[`${p.country}|||${p.service_name}`] = { price: p.price, currency: p.currency };
      }
      setPrices(map);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  async function savePrice(country, serviceName, price, currency) {
    const key = `${country}|||${serviceName}`;
    setSaving(key);
    try {
      await api.post('/accounts/selling-prices', { country, service_name: serviceName, price: parseFloat(price) || 0, currency });
      setPrices(prev => ({ ...prev, [key]: { price: parseFloat(price) || 0, currency } }));
    } catch (err) { console.error(err); }
    setSaving(null);
    setEditing(null);
  }

  const isOwner = user?.role === 'owner';

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}</div>;

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <Globe size={24} style={{ color: 'var(--primary)' }} />
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>{lang === 'ar' ? 'قائمة الأسعار' : 'Price List'}</h2>
      </div>

      {/* Exchange Rates */}
      <div style={{ padding: '12px 16px', background: 'linear-gradient(135deg, #1E2A3A 0%, #2A3A4E 100%)', borderRadius: 12, marginBottom: 20, color: '#fff' }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, opacity: 0.8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeftRight size={14} />
          {lang === 'ar' ? 'أسعار الصرف' : 'Exchange Rates'}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {Object.entries(EXCHANGE_RATES).map(([code, rate]) => (
            <div key={code} style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: '6px 12px', fontSize: 12 }}>
              <span style={{ fontWeight: 700, color: '#93c5fd' }}>1 {code}</span>
              <span style={{ color: '#94A3B8', margin: '0 4px' }}>=</span>
              <span style={{ fontWeight: 700, color: '#6ee7b7' }}>{formatMoney(rate)} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>
            </div>
          ))}
        </div>
      </div>

      {isOwner && (
        <div style={{ padding: '10px 14px', background: '#FEF3C7', borderRadius: 10, marginBottom: 16, fontSize: 12, color: '#92400E', lineHeight: 1.6 }}>
          {lang === 'ar' ? 'اضغط على أي سعر لتعديله. الأسعار دي اللي الموظفين بيشوفوها.' : 'Tap any price to edit it. These are the prices employees see.'}
        </div>
      )}

      {/* Countries */}
      {COUNTRY_SERVICES.map(cs => {
        const isOpen = expanded === cs.country;
        const foreignCur = COUNTRY_CURRENCIES[cs.country];
        const defaultCur = foreignCur?.code || 'EGP';
        const rate = EXCHANGE_RATES[defaultCur] || 1;

        const countryPriceCount = cs.services.filter(svc => {
          const info = prices[`${cs.country}|||${svc}`];
          return info && info.price > 0;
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
                    {countryPriceCount > 0 && (
                      <span style={{ marginInlineStart: 6, color: '#22c55e', fontWeight: 600 }}>
                        ({countryPriceCount} {lang === 'ar' ? 'مسعّرة' : 'priced'})
                      </span>
                    )}
                    {defaultCur !== 'EGP' && (
                      <span style={{ marginInlineStart: 8, color: 'var(--primary)', fontWeight: 600 }}>
                        {defaultCur} = {formatMoney(rate)} {lang === 'ar' ? 'ج.م' : 'EGP'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {isOpen ? <ChevronUp size={20} style={{ color: 'var(--text-light)' }} /> : <ChevronDown size={20} style={{ color: 'var(--text-light)' }} />}
            </div>

            {isOpen && (
              <div style={{ borderTop: '1px solid var(--border-light)' }}>
                {cs.services.map((svc, idx) => {
                  const key = `${cs.country}|||${svc}`;
                  const info = prices[key];
                  const hasPrice = info && info.price > 0;
                  const svcCur = info?.currency || defaultCur;
                  const svcRate = EXCHANGE_RATES[svcCur] || 1;
                  const egpPrice = hasPrice ? info.price * (svcCur !== 'EGP' ? svcRate : 1) : 0;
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
                          defaultPrice={info?.price || 0}
                          currency={svcCur}
                          onSave={(val) => savePrice(cs.country, svc, val, svcCur !== 'EGP' ? svcCur : defaultCur)}
                          onCancel={() => setEditing(null)}
                          saving={saving === key}
                          lang={lang}
                          curLabel={svcCur !== 'EGP' ? svcCur : (lang === 'ar' ? 'ج.م' : 'EGP')}
                        />
                      ) : (
                        <div
                          onClick={isOwner ? (e) => { e.stopPropagation(); setEditing(key); } : undefined}
                          style={{ textAlign: 'end', cursor: isOwner ? 'pointer' : 'default', minWidth: 80 }}
                        >
                          {hasPrice ? (
                            <>
                              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                                {formatMoney(info.price)} {svcCur !== 'EGP' ? svcCur : (lang === 'ar' ? 'ج.م' : 'EGP')}
                                {isOwner && <Pencil size={11} style={{ color: 'var(--text-lighter)' }} />}
                              </div>
                              {svcCur !== 'EGP' && svcRate > 1 && (
                                <div style={{ fontSize: 11, color: '#22c55e', fontWeight: 600 }}>
                                  = {formatMoney(egpPrice)} {lang === 'ar' ? 'ج.م' : 'EGP'}
                                </div>
                              )}
                            </>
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

function EditPrice({ defaultPrice, onSave, onCancel, saving, lang, curLabel }) {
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
          width: 90, padding: '6px 8px', borderRadius: 8,
          border: '2px solid var(--primary)', fontSize: 14,
          textAlign: 'center', fontWeight: 700, outline: 'none',
        }}
        onKeyDown={e => { if (e.key === 'Enter') onSave(val); if (e.key === 'Escape') onCancel(); }}
      />
      <span style={{ fontSize: 11, color: 'var(--text-light)', fontWeight: 600 }}>{curLabel}</span>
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
    </div>
  );
}
