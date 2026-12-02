import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { MessageCircle, CalendarClock, Trophy, Users, X, Reply, Bell } from 'lucide-react';

let audioCtx = null;
let audioReady = false;

function initAudio() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(() => { audioReady = true; });
    } else {
      audioReady = true;
    }
  } catch (e) {}
}

if (typeof window !== 'undefined') {
  const unlock = () => {
    initAudio();
    document.removeEventListener('click', unlock, true);
    document.removeEventListener('touchstart', unlock, true);
    document.removeEventListener('keydown', unlock, true);
  };
  document.addEventListener('click', unlock, true);
  document.addEventListener('touchstart', unlock, true);
  document.addEventListener('keydown', unlock, true);
}

export function playNotificationSound() {
  try {
    initAudio();
    if (!audioCtx || audioCtx.state === 'suspended') return;
    const t = audioCtx.currentTime;
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(830, t);
    osc1.frequency.setValueAtTime(1050, t + 0.12);
    osc1.frequency.setValueAtTime(1200, t + 0.24);
    osc2.frequency.setValueAtTime(1245, t);
    osc2.frequency.setValueAtTime(1575, t + 0.12);
    osc2.frequency.setValueAtTime(1800, t + 0.24);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.setValueAtTime(0.25, t + 0.12);
    gain.gain.setValueAtTime(0.18, t + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc1.start(t);
    osc1.stop(t + 0.5);
    osc2.start(t);
    osc2.stop(t + 0.5);
  } catch (e) {}
}

export default function ToastNotification({ toasts, onDismiss, onReply }) {
  const hasToasts = toasts.length > 0;

  function dismissAll() {
    toasts.forEach(t => onDismiss(t.id));
  }

  return (
    <>
      {hasToasts && (
        <div
          onClick={dismissAll}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            zIndex: 9998, background: 'transparent',
          }}
        />
      )}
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
    </>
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
        <div style={{
          width: 40, height: 40, borderRadius: 10, flexShrink: 0,
          background: toast.avatarColor || iconColor + '22',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: toast.avatarColor ? '#fff' : iconColor,
          fontSize: 14, fontWeight: 700,
        }}>
          {toast.avatar || <Icon size={20} />}
        </div>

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

        <button onClick={e => { e.stopPropagation(); dismiss(); }} style={{
          background: 'none', border: 'none', cursor: 'pointer', padding: 2,
          color: 'rgba(255,255,255,0.4)', flexShrink: 0, alignSelf: 'flex-start',
        }}>
          <X size={16} />
        </button>
      </div>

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
