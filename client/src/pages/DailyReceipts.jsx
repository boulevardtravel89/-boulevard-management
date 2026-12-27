import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { formatMoney } from '../utils/constants';
import { Receipt, Calendar, User, CreditCard, ChevronDown, ChevronUp, X, Eye } from 'lucide-react';

export default function DailyReceipts() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const [receipts, setReceipts] = useState([]);
  const [grouped, setGrouped] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [expandedDays, setExpandedDays] = useState({});
  const [viewImage, setViewImage] = useState(null);
  const [loadingImage, setLoadingImage] = useState(false);

  useEffect(() => {
    loadReceipts();
  }, [selectedDate]);

  async function loadReceipts() {
    setLoading(true);
    try {
      const params = selectedDate ? `?date=${selectedDate}` : '';
      const data = await api.get(`/receipts/daily${params}`);
      setReceipts(data.receipts);
      setGrouped(data.grouped);
      const days = {};
      for (const day of Object.keys(data.grouped)) days[day] = true;
      setExpandedDays(days);
    } catch (err) {
      console.error('Load receipts:', err);
    } finally {
      setLoading(false);
    }
  }

  async function viewReceiptImage(receiptId) {
    setLoadingImage(true);
    try {
      const data = await api.get(`/receipts/${receiptId}/image`);
      setViewImage(data.image_data);
    } catch (err) {
      console.error('Load image:', err);
    } finally {
      setLoadingImage(false);
    }
  }

  function toggleDay(day) {
    setExpandedDays(prev => ({ ...prev, [day]: !prev[day] }));
  }

  const paymentMethodLabel = (m) => {
    const map = {
      cash: lang === 'ar' ? 'نقدي' : 'Cash',
      bank_transfer: lang === 'ar' ? 'تحويل بنكي' : 'Bank Transfer',
      instapay: lang === 'ar' ? 'انستا باي' : 'InstaPay',
      vodafone_cash: lang === 'ar' ? 'فودافون كاش' : 'Vodafone Cash',
    };
    return map[m] || m || '-';
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    d.setHours(0, 0, 0, 0);
    const diff = Math.round((today - d) / (1000 * 60 * 60 * 24));

    let relative = '';
    if (diff === 0) relative = lang === 'ar' ? 'النهاردة' : 'Today';
    else if (diff === 1) relative = lang === 'ar' ? 'امبارح' : 'Yesterday';

    const full = new Date(dateStr + 'T00:00:00').toLocaleDateString(
      lang === 'ar' ? 'ar-u-nu-latn' : 'en-US',
      { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
    );

    return relative ? `${relative} - ${full}` : full;
  };

  const formatTime = (ts) => {
    return new Date(ts).toLocaleTimeString(
      lang === 'ar' ? 'ar-u-nu-latn' : 'en-US',
      { hour: '2-digit', minute: '2-digit' }
    );
  };

  const sortedDays = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  if (user?.role !== 'owner') {
    return (
      <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>
        {lang === 'ar' ? 'غير مسموح لك بالوصول لهذه الصفحة' : 'You do not have access to this page'}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20,
        padding: '16px 20px', borderRadius: 16,
        background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
        color: '#fff',
      }}>
        <Receipt size={28} />
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
            {lang === 'ar' ? 'الإيصالات اليومية' : 'Daily Receipts'}
          </h2>
          <div style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>
            {lang === 'ar' ? `${receipts.length} إيصال` : `${receipts.length} receipt(s)`}
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center' }}>
        <Calendar size={18} style={{ color: 'var(--text-light)' }} />
        <input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
          className="form-input"
          style={{ flex: 1, fontSize: 14 }}
        />
        {selectedDate && (
          <button
            onClick={() => setSelectedDate('')}
            className="btn btn-sm btn-outline"
            style={{ whiteSpace: 'nowrap', fontSize: 12 }}
          >
            {lang === 'ar' ? 'عرض الكل' : 'Show All'}
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>
          {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
        </div>
      ) : sortedDays.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: 40, color: 'var(--text-light)',
          background: 'var(--card-bg)', borderRadius: 16, border: '1px solid var(--border-light)',
        }}>
          <Receipt size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
          <div style={{ fontSize: 15 }}>
            {lang === 'ar' ? 'لا توجد إيصالات' : 'No receipts found'}
          </div>
        </div>
      ) : (
        sortedDays.map(day => {
          const dayReceipts = grouped[day];
          const dayTotal = dayReceipts.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
          const expanded = expandedDays[day];

          return (
            <div key={day} style={{
              marginBottom: 12, borderRadius: 16, overflow: 'hidden',
              border: '1px solid var(--border-light)', background: 'var(--card-bg)',
            }}>
              <button
                onClick={() => toggleDay(day)}
                style={{
                  width: '100%', padding: '14px 18px', border: 'none',
                  background: expanded ? 'var(--primary-lighter)' : 'var(--card-bg)',
                  cursor: 'pointer', display: 'flex', alignItems: 'center',
                  justifyContent: 'space-between', transition: 'background 0.2s',
                }}
              >
                <div style={{ textAlign: 'start' }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>
                    {formatDate(day)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
                    {dayReceipts.length} {lang === 'ar' ? 'إيصال' : 'receipt(s)'} &middot; {lang === 'ar' ? 'الإجمالي:' : 'Total:'} {formatMoney(dayTotal)} {lang === 'ar' ? 'ج.م' : 'EGP'}
                  </div>
                </div>
                {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>

              {expanded && (
                <div style={{ padding: '0 12px 12px' }}>
                  {dayReceipts.map(r => (
                    <div key={r.id} style={{
                      marginTop: 10, padding: '14px 16px', borderRadius: 12,
                      background: 'var(--bg)', border: '1px solid var(--border-light)',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>
                            {r.client_name || r.linked_client_name || (lang === 'ar' ? 'بدون اسم' : 'No name')}
                          </div>
                          {r.client_phone && (
                            <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }} dir="ltr">
                              {r.client_phone}
                            </div>
                          )}
                        </div>
                        <div style={{
                          background: '#DCFCE7', color: '#166534',
                          padding: '6px 12px', borderRadius: 20,
                          fontWeight: 700, fontSize: 15,
                        }} dir="ltr">
                          {formatMoney(r.amount)} {lang === 'ar' ? 'ج.م' : 'EGP'}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-light)', marginBottom: 10, flexWrap: 'wrap' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <CreditCard size={13} /> {paymentMethodLabel(r.payment_method)}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <User size={13} /> {r.uploaded_by_name || '-'}
                        </span>
                        <span>{formatTime(r.created_at)}</span>
                      </div>

                      <button
                        onClick={() => viewReceiptImage(r.id)}
                        style={{
                          width: '100%', padding: '10px', borderRadius: 10,
                          border: '1.5px solid #6366F1', background: '#EEF2FF',
                          cursor: 'pointer', display: 'flex', alignItems: 'center',
                          justifyContent: 'center', gap: 8, fontSize: 13, fontWeight: 600,
                          color: '#6366F1', transition: 'all 0.15s',
                        }}
                      >
                        <Eye size={16} />
                        {lang === 'ar' ? 'عرض الإيصال' : 'View Receipt'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}

      {viewImage && (
        <div
          onClick={() => setViewImage(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 16,
          }}
        >
          <button
            onClick={() => setViewImage(null)}
            style={{
              position: 'absolute', top: 16, right: 16,
              background: 'rgba(255,255,255,0.2)', border: 'none',
              borderRadius: '50%', width: 40, height: 40,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', zIndex: 10001,
            }}
          >
            <X size={22} color="#fff" />
          </button>
          {loadingImage ? (
            <div style={{ color: '#fff', fontSize: 16 }}>
              {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
            </div>
          ) : (
            <img
              src={viewImage}
              alt="Receipt"
              style={{
                maxWidth: '100%', maxHeight: '90vh',
                borderRadius: 12, objectFit: 'contain',
              }}
              onClick={e => e.stopPropagation()}
            />
          )}
        </div>
      )}
    </div>
  );
}
