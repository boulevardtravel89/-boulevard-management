import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { ArrowRight, ArrowLeft, Share2, Camera, CheckCircle2 } from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

export default function Invoice() {
  const { clientId } = useParams();
  const { lang, isRTL } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const invoiceRef = useRef(null);

  useEffect(() => {
    loadInvoice();
  }, [clientId]);

  async function loadInvoice() {
    setLoading(true);
    try {
      const res = await api.get(`/invoices/${clientId}`);
      setData(res);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  function handleScreenshot() {
    if (!invoiceRef.current) return;
    invoiceRef.current.scrollIntoView({ behavior: 'smooth' });
    alert(lang === 'ar' ? 'خد سكرينشوت للفاتورة وابعتها للعميل' : 'Take a screenshot of the invoice to share');
  }

  async function handleWhatsApp() {
    if (!data?.client?.phone) return;
    const phone = data.client.phone.replace(/[^0-9]/g, '');
    const fullPhone = phone.startsWith('0') ? '2' + phone : phone;
    const remaining = parseFloat(data.client.total_amount) - parseFloat(data.client.paid_amount);
    const msg = lang === 'ar'
      ? `مرحباً ${data.client.name}،\nإيصال الدفع من بوليڤارد للرحلات\nرقم الفاتورة: ${data.invoiceNumber}\nالمبلغ الإجمالي: ${fmt(data.client.total_amount)} ج.م\nالمدفوع: ${fmt(data.client.paid_amount)} ج.م${remaining > 0 ? `\nالمتبقي: ${fmt(remaining)} ج.م` : '\nتم السداد بالكامل ✅'}\nشكراً لثقتكم بنا 🌍`
      : `Hello ${data.client.name},\nPayment receipt from Boulevard Travels\nInvoice: ${data.invoiceNumber}\nTotal: ${fmt(data.client.total_amount)} EGP\nPaid: ${fmt(data.client.paid_amount)} EGP${remaining > 0 ? `\nRemaining: ${fmt(remaining)} EGP` : '\nFully Paid ✅'}\nThank you for your trust 🌍`;
    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  }


  if (loading) {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)', fontSize: 13 }}>{lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}</div>;
  }

  if (!data) {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)' }}>{lang === 'ar' ? 'لم يتم العثور على البيانات' : 'Not found'}</div>;
  }

  const { client, payments, invoiceNumber } = data;
  const total = parseFloat(client.total_amount) || 0;
  const paid = parseFloat(client.paid_amount) || 0;
  const remaining = total - paid;
  const isFullyPaid = remaining <= 0;
  const today = new Date();
  const dateStr = today.toLocaleDateString('ar-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div style={{ paddingBottom: 20 }}>
      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button onClick={() => navigate(-1)} style={{
          padding: '8px 14px', borderRadius: 10, border: '1px solid var(--border-light)',
          background: 'var(--card-bg)', color: 'var(--text)', cursor: 'pointer',
          fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4,
        }}>
          {isRTL ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
          {lang === 'ar' ? 'رجوع' : 'Back'}
        </button>
        <div style={{ flex: 1 }} />
        <button onClick={handleWhatsApp} style={{
          padding: '8px 14px', borderRadius: 10, border: 'none',
          background: '#25D366', color: '#fff', cursor: 'pointer',
          fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4,
        }}>
          <Share2 size={14} />
          WhatsApp
        </button>
        <button onClick={handleScreenshot} style={{
          padding: '8px 14px', borderRadius: 10, border: 'none',
          background: 'var(--primary)', color: '#fff', cursor: 'pointer',
          fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4,
        }}>
          <Camera size={14} />
          {lang === 'ar' ? 'سكرينشوت' : 'Screenshot'}
        </button>
      </div>

      {/* Invoice Card */}
      <div ref={invoiceRef} style={{
        background: '#ffffff', borderRadius: 16, overflow: 'hidden',
        border: '1px solid #E2E8F0', boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
          padding: '20px 24px', color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src="/logo.png" alt="Boulevard" style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'contain', background: 'rgba(255,255,255,0.1)', padding: 4 }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, letterSpacing: 0.5 }}>بوليڤارد للرحلات</div>
              <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 500 }}>Boulevard Travels</div>
            </div>
          </div>
          <div style={{ textAlign: 'end' }}>
            <div style={{ fontSize: 10, color: '#64748B', fontWeight: 700, letterSpacing: 1, marginBottom: 2 }}>
              {lang === 'ar' ? 'إيصال دفع' : 'PAYMENT RECEIPT'}
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'system-ui', color: '#E2E8F0' }}>{invoiceNumber}</div>
            <div style={{ fontSize: 10, color: '#64748B', marginTop: 2 }}>{dateStr}</div>
          </div>
        </div>

        {/* Client Info */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #F1F5F9' }}>
          <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>
            {lang === 'ar' ? 'بيانات العميل' : 'CLIENT DETAILS'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px' }}>
            <div>
              <div style={{ fontSize: 10, color: '#94A3B8' }}>{lang === 'ar' ? 'الاسم' : 'Name'}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#1E293B' }}>{client.name}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: '#94A3B8' }}>{lang === 'ar' ? 'الموبايل' : 'Phone'}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#1E293B', fontFamily: 'system-ui', direction: 'ltr', textAlign: isRTL ? 'right' : 'left' }}>{client.phone}</div>
            </div>
            {client.destination && (
              <div>
                <div style={{ fontSize: 10, color: '#94A3B8' }}>{lang === 'ar' ? 'الوجهة' : 'Destination'}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#1E293B' }}>{client.destination}</div>
              </div>
            )}
            {client.service_type && (
              <div>
                <div style={{ fontSize: 10, color: '#94A3B8' }}>{lang === 'ar' ? 'الخدمة' : 'Service'}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#1E293B' }}>{client.service_type}</div>
              </div>
            )}
          </div>
        </div>

        {/* Payment Summary */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #F1F5F9' }}>
          <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>
            {lang === 'ar' ? 'ملخص الدفع' : 'PAYMENT SUMMARY'}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed #E2E8F0' }}>
            <span style={{ fontSize: 13, color: '#475569' }}>{lang === 'ar' ? 'المبلغ الإجمالي' : 'Total Amount'}</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#1E293B', fontFamily: 'system-ui' }}>{fmt(total)} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed #E2E8F0' }}>
            <span style={{ fontSize: 13, color: '#475569' }}>{lang === 'ar' ? 'المبلغ المدفوع' : 'Paid Amount'}</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#16A34A', fontFamily: 'system-ui' }}>{fmt(paid)} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#1E293B' }}>{lang === 'ar' ? 'المتبقي' : 'Remaining'}</span>
            <span style={{ fontSize: 16, fontWeight: 800, color: isFullyPaid ? '#16A34A' : '#DC2626', fontFamily: 'system-ui' }}>
              {isFullyPaid ? (lang === 'ar' ? 'تم السداد ✅' : 'Fully Paid ✅') : `${fmt(remaining)} ${lang === 'ar' ? 'ج.م' : 'EGP'}`}
            </span>
          </div>
        </div>

        {/* Payment History */}
        {payments.length > 0 && (
          <div style={{ padding: '16px 24px', borderBottom: '1px solid #F1F5F9' }}>
            <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>
              {lang === 'ar' ? 'سجل الدفعات' : 'PAYMENT HISTORY'}
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #E2E8F0' }}>
                  <th style={{ textAlign: 'start', padding: '6px 0', color: '#94A3B8', fontWeight: 600, fontSize: 10 }}>#</th>
                  <th style={{ textAlign: 'start', padding: '6px 0', color: '#94A3B8', fontWeight: 600, fontSize: 10 }}>{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                  <th style={{ textAlign: 'start', padding: '6px 0', color: '#94A3B8', fontWeight: 600, fontSize: 10 }}>{lang === 'ar' ? 'المبلغ' : 'Amount'}</th>
                  <th style={{ textAlign: 'start', padding: '6px 0', color: '#94A3B8', fontWeight: 600, fontSize: 10 }}>{lang === 'ar' ? 'الطريقة' : 'Method'}</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p, idx) => {
                  const pDate = new Date(p.payment_date + 'T00:00:00');
                  const pDateStr = pDate.toLocaleDateString('ar-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' });
                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '8px 0', color: '#64748B', fontFamily: 'system-ui' }}>{idx + 1}</td>
                      <td style={{ padding: '8px 0', color: '#1E293B', fontFamily: 'system-ui' }}>{pDateStr}</td>
                      <td style={{ padding: '8px 0', color: '#16A34A', fontWeight: 700, fontFamily: 'system-ui' }}>{fmt(p.amount)}</td>
                      <td style={{ padding: '8px 0', color: '#64748B' }}>
                        {p.payment_method === 'cash' ? (lang === 'ar' ? 'كاش' : 'Cash') : p.payment_method}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Stamps Section */}
        <div style={{ padding: '28px 24px 22px', textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, flexWrap: 'wrap' }}>

            {/* Boulevard Travels Company Stamp - replica of real rubber stamp */}
            <div style={{
              display: 'inline-block', padding: '12px 20px', borderRadius: 16,
              border: '4px solid #1a3a8f',
              outline: '2px solid #1a3a8f',
              outlineOffset: 3,
              background: 'transparent',
              transform: 'rotate(-15deg)',
              opacity: 0.8,
            }}>
              <div style={{
                fontWeight: 900, fontSize: 26, color: '#1a3a8f',
                letterSpacing: 1, lineHeight: 1.15,
                fontFamily: '"Arial Black", "Impact", sans-serif',
              }}>Boulevard Travels</div>
              <div style={{
                fontWeight: 900, fontSize: 24, color: '#1a3a8f',
                lineHeight: 1.2, marginTop: 0,
                fontFamily: '"Arial Black", sans-serif',
              }}>بوليڤارد للرحلات</div>
            </div>

            {/* Payment Status Stamp */}
            {isFullyPaid ? (
              <div style={{
                display: 'inline-flex', flexDirection: 'column', alignItems: 'center',
                width: 80, height: 80, borderRadius: '50%',
                border: '3px solid #16A34A',
                justifyContent: 'center',
                transform: 'rotate(5deg)',
                opacity: 0.85,
              }}>
                <div style={{ fontWeight: 900, fontSize: 10, color: '#16A34A', letterSpacing: 0.3, lineHeight: 1.2, textAlign: 'center' }}>
                  {lang === 'ar' ? 'الدفع' : 'FULLY'}
                </div>
                <div style={{ fontWeight: 900, fontSize: 10, color: '#16A34A', letterSpacing: 0.3, lineHeight: 1.2, textAlign: 'center' }}>
                  {lang === 'ar' ? 'مكتمل' : 'PAID'}
                </div>
                <svg width="22" height="18" viewBox="0 0 22 18" style={{ marginTop: 2 }}>
                  <path d="M2 9 L8 15 L20 3" stroke="#16A34A" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            ) : (
              <div style={{
                display: 'inline-flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center',
                padding: '8px 22px', borderRadius: 8,
                border: '3px solid #DC2626',
                transform: 'rotate(5deg)',
                opacity: 0.85,
              }}>
                <div style={{ fontWeight: 900, fontSize: 12, color: '#DC2626', letterSpacing: 0.5 }}>
                  {lang === 'ar' ? 'دفع جزئي' : 'PARTIAL'}
                </div>
                <div style={{ fontWeight: 800, fontSize: 11, color: '#DC2626', fontFamily: 'system-ui', marginTop: 1 }}>
                  {lang === 'ar' ? 'متبقي' : 'Left'}: {fmt(remaining)}
                </div>
              </div>
            )}
          </div>

          <div style={{ marginTop: 16, fontSize: 10, color: '#94A3B8', lineHeight: 1.6 }}>
            <div>{lang === 'ar' ? 'شكراً لثقتكم بنا' : 'Thank you for your trust'} 🌍</div>
          </div>
        </div>
      </div>
    </div>
  );
}
