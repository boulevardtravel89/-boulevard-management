import { useState, useEffect } from 'react';
import { Phone, Check, X as XIcon } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';

function normalizePhone(phone) {
  if (!phone) return '';
  let clean = phone.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[^0-9+]/g, '');
  if (clean.startsWith('01') && clean.length === 11) clean = '2' + clean;
  if (!clean.startsWith('+')) clean = '+' + clean;
  return clean;
}

function toEnglishNumerals(str) {
  if (!str) return '';
  return str
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[\s\- ]/g, '');
}

export default function PhoneActions({ phone, messageId, chatUserId, size = 'default' }) {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const [status, setStatus] = useState(null);
  const [contactedBy, setContactedBy] = useState(null);
  const [saving, setSaving] = useState(false);

  const displayPhone = toEnglishNumerals((phone || '').trim());
  const normalized = normalizePhone(phone);
  const isSmall = size === 'small';

  useEffect(() => {
    if (!normalized) return;
    api.get(`/phone-contacts/status?phones=${encodeURIComponent(normalized)}`)
      .then(data => {
        const info = data.statuses?.[normalized];
        if (info && typeof info === 'object') {
          setStatus(info.status);
          if (info.contacted_by_name) setContactedBy(info.contacted_by_name);
        } else if (info) {
          setStatus(info);
        }
      })
      .catch(() => {});
  }, [normalized]);

  if (!phone) return null;

  async function markStatus(newStatus) {
    if (saving) return;
    setSaving(true);
    try {
      await api.post('/phone-contacts/mark', {
        phone: normalized,
        message_id: messageId || null,
        chat_user_id: chatUserId || null,
        status: newStatus,
      });
      setStatus(newStatus);
      if (newStatus === 'done') {
        setContactedBy(user?.name || '');
      } else {
        setContactedBy(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  const isDone = status === 'done';
  const isNo = status === 'no';

  return (
    <div dir="ltr" style={{ display: 'inline-flex', alignItems: 'flex-start', gap: 6, marginTop: 2, direction: 'ltr' }}>
      {/* Phone card - number + WhatsApp + Call only */}
      <div style={{
        display: 'inline-flex',
        flexDirection: 'column',
        gap: 3,
        background: 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderRadius: 10,
        padding: '5px 8px',
        border: '1px solid rgba(0, 0, 0, 0.06)',
        minWidth: 0,
      }}>
        <span dir="ltr" style={{
          fontSize: 13,
          fontWeight: 800,
          color: '#1a1a2e',
          letterSpacing: 0.2,
        }}>
          {displayPhone}
        </span>

        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <a href={`https://wa.me/${normalized.replace('+', '')}`}
            target="_blank" rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 3,
              padding: '2px 7px', borderRadius: 5,
              background: 'rgba(37, 211, 102, 0.1)',
              color: '#128C7E',
              fontSize: 10, fontWeight: 600, textDecoration: 'none',
              border: '1px solid rgba(37, 211, 102, 0.2)',
            }}
          >
            <svg width={9} height={9} viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            WhatsApp
          </a>

          <a href={`tel:${normalized}`}
            onClick={e => e.stopPropagation()}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 3,
              padding: '2px 7px', borderRadius: 5,
              background: 'rgba(59, 130, 246, 0.08)',
              color: '#2563eb',
              fontSize: 10, fontWeight: 600, textDecoration: 'none',
              border: '1px solid rgba(59, 130, 246, 0.15)',
            }}
          >
            <Phone size={9} />
            {lang === 'ar' ? 'اتصال' : 'Call'}
          </a>
        </div>
      </div>

      {/* Status buttons - in matching white glass card */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
        background: 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderRadius: 10,
        padding: '5px 6px',
        border: '1px solid rgba(0, 0, 0, 0.06)',
      }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={e => { e.stopPropagation(); markStatus('done'); }}
            disabled={saving}
            title={lang === 'ar' ? 'تم التواصل' : 'Contacted'}
            style={{
              width: 26, height: 26, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
              background: isDone ? '#16a34a' : 'rgba(34, 197, 94, 0.08)',
              color: isDone ? '#fff' : 'rgba(34, 197, 94, 0.4)',
              transition: 'all 0.3s ease',
              boxShadow: isDone ? '0 0 10px rgba(22, 163, 74, 0.5)' : 'none',
              border: isDone ? '1.5px solid #15803d' : '1.5px solid rgba(34, 197, 94, 0.15)',
              padding: 0,
            }}
          >
            <Check size={13} strokeWidth={isDone ? 3 : 2.5} />
          </button>

          <button
            onClick={e => { e.stopPropagation(); markStatus('no'); }}
            disabled={saving}
            title={lang === 'ar' ? 'لم يتم التواصل' : 'Not contacted'}
            style={{
              width: 26, height: 26, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
              background: isNo ? '#dc2626' : 'rgba(239, 68, 68, 0.08)',
              color: isNo ? '#fff' : 'rgba(239, 68, 68, 0.4)',
              transition: 'all 0.3s ease',
              boxShadow: isNo ? '0 0 10px rgba(220, 38, 38, 0.5)' : 'none',
              border: isNo ? '1.5px solid #b91c1c' : '1.5px solid rgba(239, 68, 68, 0.15)',
              padding: 0,
            }}
          >
            <XIcon size={13} strokeWidth={isNo ? 3 : 2.5} />
          </button>
        </div>

        {isDone && contactedBy && (
          <span style={{ fontSize: 8, color: '#666', whiteSpace: 'nowrap' }}>
            {contactedBy}
          </span>
        )}
      </div>
    </div>
  );
}

export { toEnglishNumerals };
