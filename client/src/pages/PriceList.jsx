import { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { COUNTRY_SERVICES, COUNTRY_CURRENCIES } from '../utils/constants';
import { ChevronDown, ChevronUp, Globe, ArrowLeftRight } from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US').format(n || 0);

const EXCHANGE_RATES = {
  'AED': 15.30,
  'SAR': 13.30,
  'BHD': 132.50,
  'OMR': 129.80,
  'QAR': 13.70,
  'USD': 50.00,
  'EUR': 55.00,
};

const SERVICE_PRICES = {
  'حجز طيران وفندق|||حجز طيران': { price: 0, note: 'حسب الوجهة' },
  'حجز طيران وفندق|||حجز فندق': { price: 0, note: 'حسب الفندق' },
  'حجز طيران وفندق|||حجز طيران + فندق': { price: 0, note: 'حسب الوجهة والفندق' },
  'الامارات|||سياحة 30 يوم': { price: 1200, currency: 'AED' },
  'الامارات|||سياحة 60 يوم': { price: 1800, currency: 'AED' },
  'الامارات|||سياحة 30 يوم متعددة': { price: 1500, currency: 'AED' },
  'الامارات|||سياحة 60 يوم متعددة': { price: 2200, currency: 'AED' },
  'السعودية|||تاشيرة سياحة 90 يوم': { price: 800, currency: 'SAR' },
  'السعودية|||تأشيرة 90 يوم لمقيمي دول الخليج': { price: 600, currency: 'SAR' },
  'السعودية|||تاشيرة عمرة 14 يوم': { price: 1000, currency: 'SAR' },
  'السعودية|||تاشيرة عمرة 90 يوم': { price: 1200, currency: 'SAR' },
  'السعودية|||باكج عمرة 8 ايام': { price: 3500, currency: 'SAR' },
  'السعودية|||باكج عمرة 15 يوم': { price: 5000, currency: 'SAR' },
  'البحرين|||سياحة 14 يوم سفرة واحدة': { price: 150, currency: 'BHD' },
  'البحرين|||سياحة 30 يوم متعددة': { price: 200, currency: 'BHD' },
  'البحرين|||سياحة 90 يوم متعددة': { price: 300, currency: 'BHD' },
  'البحرين|||سياحة سنة متعددة': { price: 500, currency: 'BHD' },
  'عمان|||سياحة 30 يوم': { price: 150, currency: 'OMR' },
  'عمان|||سياحة 60 يوم': { price: 200, currency: 'OMR' },
  'عمان|||اقامة 2 سنين': { price: 800, currency: 'OMR' },
  'قطر|||سياحة 30 يوم': { price: 500, currency: 'QAR' },
  'قطر|||سياحة 90 يوم': { price: 800, currency: 'QAR' },
  'ارمينيا|||سياحة 21 يوم': { price: 450, currency: 'USD' },
  'ارمينيا|||دعوة عمل 21 يوم': { price: 600, currency: 'USD' },
  'ارمينيا|||دعوة عمل 120 يوم': { price: 900, currency: 'USD' },
  'ارمينيا|||اقامة سنة من داخل الدولة': { price: 1500, currency: 'USD' },
  'ارمينيا|||اقامة سنة من خارج الدولة': { price: 2000, currency: 'USD' },
  'العراق|||سياحة سنة متعددة الدخول': { price: 300, currency: 'USD' },
  'تركيا|||سياحة (تحت سن 16 وفوق 45)': { price: 350, currency: 'USD' },
  'تركيا|||اوفلاين': { price: 500, currency: 'USD' },
  'تركيا|||عقد عمل من السفارة': { price: 1200, currency: 'USD' },
  'البانيا|||عقد عمل سنة': { price: 2000, currency: 'EUR' },
  'البانيا|||تصريح دخول 6 شهور': { price: 800, currency: 'EUR' },
  'بولندا|||عقد عمل سنة': { price: 2500, currency: 'EUR' },
};

export default function PriceList() {
  const { lang } = useLanguage();
  const [expanded, setExpanded] = useState(null);

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <Globe size={24} style={{ color: 'var(--primary)' }} />
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>{lang === 'ar' ? 'قائمة الأسعار' : 'Price List'}</h2>
      </div>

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
              <span style={{ fontWeight: 700, color: '#6ee7b7' }}>{fmt(rate)} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>
            </div>
          ))}
        </div>
      </div>

      {COUNTRY_SERVICES.map(cs => {
        const isOpen = expanded === cs.country;
        const foreignCur = COUNTRY_CURRENCIES[cs.country];
        const curCode = foreignCur?.code;
        const rate = curCode ? EXCHANGE_RATES[curCode] || 1 : 1;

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
                    {curCode && curCode !== 'EGP' && (
                      <span style={{ marginInlineStart: 8, color: 'var(--primary)', fontWeight: 600 }}>
                        {curCode} ({fmt(rate)} {lang === 'ar' ? 'ج.م' : 'EGP'})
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
                  const info = SERVICE_PRICES[key];
                  const svcCur = info?.currency;
                  const svcRate = svcCur ? EXCHANGE_RATES[svcCur] || 1 : 1;
                  const hasPrice = info && info.price > 0;
                  const egpPrice = hasPrice ? info.price * svcRate : 0;

                  return (
                    <div key={svc} style={{
                      padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      borderBottom: idx < cs.services.length - 1 ? '1px solid var(--border-light)' : 'none',
                    }}>
                      <div style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{svc}</div>
                      <div style={{ textAlign: 'end' }}>
                        {hasPrice ? (
                          <>
                            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--primary)' }}>
                              {fmt(info.price)} {svcCur || (lang === 'ar' ? 'ج.م' : 'EGP')}
                            </div>
                            {svcCur && svcRate > 1 && (
                              <div style={{ fontSize: 11, color: '#22c55e', fontWeight: 600 }}>
                                = {fmt(egpPrice)} {lang === 'ar' ? 'ج.م' : 'EGP'}
                              </div>
                            )}
                          </>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-lighter)', fontStyle: 'italic' }}>
                            {info?.note || (lang === 'ar' ? 'حسب الطلب' : 'On request')}
                          </span>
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
