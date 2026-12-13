import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { ArrowRight, ArrowLeft, Share2, Camera, Download, FileDown, User } from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

export default function Invoice() {
  const { clientId } = useParams();
  const { lang, isRTL } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [capturing, setCapturing] = useState(false);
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

  async function captureInvoice() {
    if (!invoiceRef.current) return null;
    await document.fonts.ready;
    const canvas = await html2canvas(invoiceRef.current, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
    });
    return canvas;
  }

  function canvasToA4Pdf(canvas, clientName) {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageW = 210;
    const pageH = 297;
    const margin = 10;
    const maxW = pageW - margin * 2;
    const maxH = pageH - margin * 2;
    const imgW = canvas.width;
    const imgH = canvas.height;
    const ratio = Math.min(maxW / imgW, maxH / imgH);
    const w = imgW * ratio;
    const h = imgH * ratio;
    const x = (pageW - w) / 2;
    const y = margin;
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', x, y, w, h);
    return pdf;
  }

  async function handleSharePdf() {
    if (capturing) return;
    setCapturing(true);
    try {
      const canvas = await captureInvoice();
      if (!canvas) { setCapturing(false); return; }
      const clientName = data.client.name.replace(/[^؀-ۿa-zA-Z0-9 ]/g, '').trim();
      const fileName = `فاتورة - ${clientName}.pdf`;
      const pdf = canvasToA4Pdf(canvas, clientName);
      const pdfBlob = pdf.output('blob');
      const file = new File([pdfBlob], fileName, { type: 'application/pdf' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: fileName });
        } catch (e) { if (e.name !== 'AbortError') console.error(e); }
      } else {
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) { console.error(err); }
    setCapturing(false);
  }

  async function handleShareImage() {
    if (capturing) return;
    setCapturing(true);
    try {
      const canvas = await captureInvoice();
      if (!canvas) { setCapturing(false); return; }
      const clientName = data.client.name.replace(/[^؀-ۿa-zA-Z0-9 ]/g, '').trim();
      const fileName = `فاتورة - ${clientName}.png`;
      canvas.toBlob(async (blob) => {
        if (!blob) { setCapturing(false); return; }
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: fileName });
          } catch (e) { if (e.name !== 'AbortError') console.error(e); }
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
          URL.revokeObjectURL(url);
        }
        setCapturing(false);
      }, 'image/png');
    } catch (err) {
      console.error(err);
      setCapturing(false);
    }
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
        <button onClick={handleSharePdf} disabled={capturing} style={{
          padding: '8px 14px', borderRadius: 10, border: 'none',
          background: capturing ? '#94A3B8' : '#25D366', color: '#fff', cursor: capturing ? 'wait' : 'pointer',
          fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4,
        }}>
          <Share2 size={14} />
          {capturing ? (lang === 'ar' ? 'جاري...' : '...') : 'PDF'}
        </button>
        <button onClick={handleShareImage} disabled={capturing} style={{
          padding: '8px 14px', borderRadius: 10, border: 'none',
          background: capturing ? '#94A3B8' : 'var(--primary)', color: '#fff', cursor: capturing ? 'wait' : 'pointer',
          fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4,
        }}>
          <Camera size={14} />
          {capturing ? (lang === 'ar' ? 'جاري...' : '...') : (lang === 'ar' ? 'صورة' : 'Image')}
        </button>
      </div>

      {/* Invoice Card */}
      <div ref={invoiceRef} style={{
        background: '#ffffff', borderRadius: 16, overflow: 'hidden',
        border: '1px solid #E2E8F0', boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
        fontFamily: "'Cairo', sans-serif",
        direction: isRTL ? 'rtl' : 'ltr',
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
          padding: '20px 24px', color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src="/logo.png" alt="Boulevard" style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'contain', background: 'rgba(255,255,255,0.1)', padding: 4 }} />
            <img src="/header-logo.png" alt="بوليڤارد للرحلات - Boulevard Travels" style={{ height: 40, width: 'auto' }} />
          </div>
          <div style={{ textAlign: 'end' }}>
            <div style={{ fontSize: 10, color: '#64748B', fontWeight: 700, marginBottom: 2 }}>
              {lang === 'ar' ? 'إيصال دفع' : 'PAYMENT RECEIPT'}
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'system-ui', color: '#E2E8F0' }}>{invoiceNumber}</div>
            <div style={{ fontSize: 10, color: '#64748B', marginTop: 2 }}>{dateStr}</div>
          </div>
        </div>

        {/* Client Info */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #F1F5F9' }}>
          <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700, marginBottom: 8 }}>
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
            {(client.assigned_name || client.created_by_name) && (
              <div>
                <div style={{ fontSize: 10, color: '#94A3B8' }}>{lang === 'ar' ? 'الموظف المسؤول' : 'Agent'}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#1E293B' }}>{client.assigned_name || client.created_by_name}</div>
              </div>
            )}
          </div>
        </div>

        {/* Payment Summary */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #F1F5F9' }}>
          <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700, marginBottom: 10 }}>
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
            <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700, marginBottom: 10 }}>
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
                  let pDateStr = '-';
                  if (p.payment_date) {
                    const dateVal = typeof p.payment_date === 'string' ? p.payment_date.split('T')[0] : p.payment_date;
                    const pDate = new Date(dateVal + 'T00:00:00');
                    if (!isNaN(pDate.getTime())) {
                      pDateStr = pDate.toLocaleDateString('ar-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' });
                    }
                  }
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

            {/* Boulevard Travels Company Stamp - actual stamp image */}
            <img
              src="/stamp.png"
              alt="Boulevard Travels بوليڤارد للرحلات"
              style={{
                width: 160,
                height: 'auto',
                transform: 'rotate(-12deg)',
                opacity: 0.85,
              }}
            />

            {/* Red partial payment stamp - only shown when not fully paid */}
            {!isFullyPaid && (
              <div style={{
                display: 'inline-flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center',
                padding: '6px 16px', borderRadius: 6,
                border: '2.5px solid #DC2626',
                transform: 'rotate(5deg)',
                opacity: 0.85,
              }}>
                <div style={{ fontWeight: 900, fontSize: 10, color: '#DC2626' }}>
                  {lang === 'ar' ? 'دفع جزئي' : 'PARTIAL'}
                </div>
                <div style={{ fontWeight: 800, fontSize: 9, color: '#DC2626', fontFamily: 'system-ui', marginTop: 1 }}>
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
