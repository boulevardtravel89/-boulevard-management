import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { MessageCircle, CalendarClock, Trophy, Users, X, Reply, Bell } from 'lucide-react';

export default function ToastNotification({ toasts, onDismiss, onReply }) {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999,
      pointerEvents: 'none', padding: '8px 12px',
      paddingTop: 'max(8px, env(safe-area-inset-top))',
      display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} onReply={onReply} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss, onReply }) {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [showReply, setShowReply] = useState(false);
  const startY = useRef(0);
  const currentY = useRef(0);
  const elRef = useRef(null);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => dismiss(), 6000);
    return () => clearTimeout(timer);
  }, []);

  function dismiss() {
    setExiting(true);
    setTimeout(() => onDismiss(toast.id), 300);
  }

  function handleTap() {
    if (showReply) return;
    if (toast.path) {
      navigate(toast.path);
      onDismiss(toast.id);
    }
  }

  function handleReplySubmit(e) {
    e.preventDefault();
    if (!replyText.trim()) return;
    onReply(toast, replyText.trim());
    setReplyText('');
    setShowReply(false);
    dismiss();
  }

  function handleTouchStart(e) {
    if (showReply) return;
    startY.current = e.touches[0].clientY;
    currentY.current = 0;
  }

  function handleTouchMove(e) {
    if (showReply) return;
    const delta = e.touches[0].clientY - startY.current;
    currentY.current = Math.min(0, delta);
    if (elRef.current) {
      elRef.current.style.transform = `translateY(${currentY.current}px)`;
      elRef.current.style.opacity = Math.max(0.3, 1 + currentY.current / 100);
    }
  }

  function handleTouchEnd() {
    if (showReply) return;
    if (currentY.current < -50) {
      dismiss();
    } else if (elRef.current) {
      elRef.current.style.transform = '';
      elRef.current.style.opacity = '';
    }
  }

  const icons = {
    message: MessageCircle,
    chat: MessageCircle,
    followup: CalendarClock,
    recognition: Trophy,
    team: Users,
    default: Bell,
  };

  const iconColors = {
    message: '#25D366',
    chat: '#4F7CAC',
    followup: '#F4A940',
    recognition: '#D4A517',
    team: '#6366f1',
    default: '#4F7CAC',
  };

  const Icon = icons[toast.type] || icons.default;
  const iconColor = iconColors[toast.type] || iconColors.default;

  return (
    <div
      ref={elRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        pointerEvents: 'auto',
        background: 'rgba(30, 32, 40, 0.92)',
        backdropFilter: 'blur(30px) saturate(180%)',
        WebkitBackdropFilter: 'blur(30px) saturate(180%)',
        borderRadius: 16,
        padding: 0,
        boxShadow: '0 8px 32px rgba(0,0,0,0.25), 0 2px 8px rgba(0,0,0,0.15)',
        border: '1px solid rgba(255,255,255,0.1)',
        transform: visible && !exiting ? 'translateY(0)' : 'translateY(-120%)',
        opacity: visible && !exiting ? 1 : 0,
        transition: 'transform 0.35s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.3s ease',
        overflow: 'hidden',
      }}
    >
      <div onClick={handleTap} style={{ display: 'flex', gap: 12, padding: '12px 14px', cursor: toast.path ? 'pointer' : 'default' }}>
        {/* Icon / Avatar */}
        <div style={{
          width: 40, height: 40, borderRadius: 10, flexShrink: 0,
          background: toast.avatarColor || iconColor + '22',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: toast.avatarColor ? '#fff' : iconColor,
          fontSize: 14, fontWeight: 700,
        }}>
          {toast.avatar || <Icon size={20} />}
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{toast.title}</span>
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>
              {lang === 'ar' ? 'الآن' : 'now'}
            </span>
          </div>
          <div style={{
            fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 1.4,
            overflow: 'hidden', textOverflow: 'ellipsis',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          }}>
            {toast.body}
          </div>
        </div>

        {/* Close */}
        <button onClick={e => { e.stopPropagation(); dismiss(); }} style={{
          background: 'none', border: 'none', cursor: 'pointer', padding: 2,
          color: 'rgba(255,255,255,0.4)', flexShrink: 0, alignSelf: 'flex-start',
        }}>
          <X size={16} />
        </button>
      </div>

      {/* Action bar */}
      {toast.canReply && !showReply && (
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
        }}>
          <button onClick={e => { e.stopPropagation(); setShowReply(true); }} style={{
            flex: 1, background: 'none', border: 'none', borderInlineEnd: '1px solid rgba(255,255,255,0.08)',
            padding: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            color: '#4F7CAC', fontSize: 13, fontWeight: 600,
          }}>
            <Reply size={14} />
            {lang === 'ar' ? 'رد سريع' : 'Reply'}
          </button>
          <button onClick={e => { e.stopPropagation(); handleTap(); }} style={{
            flex: 1, background: 'none', border: 'none',
            padding: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            color: 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: 600,
          }}>
            {lang === 'ar' ? 'فتح' : 'Open'}
          </button>
        </div>
      )}

      {/* Reply input */}
      {showReply && (
        <form onSubmit={handleReplySubmit} style={{
          borderTop: '1px solid rgba(255,255,255,0.08)',
          padding: '8px 12px', display: 'flex', gap: 8,
        }}>
          <input
            type="text" autoFocus value={replyText} onChange={e => setReplyText(e.target.value)}
            placeholder={lang === 'ar' ? 'اكتب رد...' : 'Type a reply...'}
            style={{
              flex: 1, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: 20, padding: '8px 14px', color: '#fff', fontSize: 13, outline: 'none',
            }}
          />
          <button type="submit" style={{
            background: '#4F7CAC', border: 'none', borderRadius: 20,
            padding: '8px 16px', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer',
          }}>
            {lang === 'ar' ? 'إرسال' : 'Send'}
          </button>
        </form>
      )}
    </div>
  );
}
