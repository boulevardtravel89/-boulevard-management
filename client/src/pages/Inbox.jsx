import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { formatDate, timeAgo } from '../utils/constants';
import { Send, UserPlus, MessageCircle, Zap, X, ChevronRight, ChevronLeft, Users, Phone, Settings, Plus, Trash2, Bot, ToggleLeft, ToggleRight } from 'lucide-react';

const WhatsAppIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <defs>
      <linearGradient id="wa-bg" x1="24" y1="2" x2="24" y2="46" gradientUnits="userSpaceOnUse">
        <stop stopColor="#5BD466"/>
        <stop offset="1" stopColor="#27B43E"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#wa-bg)"/>
    <path d="M24 10.5c-7.18 0-13 5.6-13 12.5a12.3 12.3 0 002.07 6.87L11.5 36.5l6.93-1.82A13.1 13.1 0 0024 35.5c7.18 0 13-5.6 13-12.5S31.18 10.5 24 10.5z" fill="rgba(255,255,255,0.15)"/>
    <path d="M33.6 29.1c-.55-.27-3.23-1.59-3.73-1.77-.5-.18-.87-.27-1.23.27-.36.54-1.4 1.77-1.72 2.13-.32.36-.63.4-1.17.13-.55-.27-2.3-.85-4.38-2.7-1.62-1.44-2.71-3.22-3.03-3.76-.32-.54-.03-.83.24-1.1.24-.24.54-.63.81-94.27-.36.36-.45.54-.72.9-.27.36-.14.67.04.94.18.27 1.59 2.56 1.59 2.56.18.36.63 1.17.5 1.76-.14.58-1.4 3.49-.5 4.07l.63.04c.36.04.86-.14 1.4-.58.54-.45 2.12-1.76 2.3-2.03.18-.27.36-.22.63-.13.27.09 1.72.81 2.03.95.27.14.49.22.54.31.09.14.09.81-.18 1.58-.27.77-1.58 1.49-2.21 1.58-.58.09-1.31.14-4.25-1.35-3.44-1.76-5.6-5.78-5.78-6.05-.18-.27-.01-.42.14-.56.13-.13.27-.31.4-.5.14-.18.18-.27.27-.49.09-.22.05-.4-.04-.58-.09-.18-1.17-2.88-1.63-3.94-.4-.99-.86-.86-1.17-.86l-1 .04c-.36 0-.94.14-1.44.67-.5.54-1.9 1.85-1.9 4.52s1.94 5.24 2.21 5.6c.27.36 3.82 5.83 9.25 8.17 1.3.56 2.3.9 3.09 1.15 1.3.41 2.48.35 3.41.22.59-.09 3.23-1.31 3.68-2.59.45-1.27.45-2.37.32-2.59-.14-.22-.5-.36-1.04-.63z" fill="#fff"/>
  </svg>
);

const MessengerIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <defs>
      <linearGradient id="msg-bg" x1="24" y1="2" x2="24" y2="46" gradientUnits="userSpaceOnUse">
        <stop stopColor="#00C6FF"/>
        <stop offset="0.5" stopColor="#0078FF"/>
        <stop offset="1" stopColor="#A033FF"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#msg-bg)"/>
    <path d="M24 11c-7.18 0-13 5.37-13 12 0 3.77 1.85 7.14 4.75 9.34v4.16l3.96-2.17c1.06.29 2.18.45 3.29.45 7.18 0 13-5.37 13-12S31.18 11 24 11z" fill="rgba(255,255,255,0.15)"/>
    <path fillRule="evenodd" d="M15.3 27.4l4.07-6.47c.65-1.03 2.03-1.3 3-.56l3.24 2.43c.3.22.7.22 1 0l4.37-3.32c.58-.44 1.34.24.95.85l-4.07 6.47c-.65 1.03-2.03 1.3-3 .56l-3.24-2.43c-.3-.22-.7-.22-1 0l-4.37 3.32c-.58.44-1.34-.24-.95-.85z" fill="#fff"/>
  </svg>
);

const InstagramIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <defs>
      <radialGradient id="ig-bg1" cx="20%" cy="100%" r="1.2" fx="20%" fy="100%">
        <stop offset="0%" stopColor="#FFDD55"/>
        <stop offset="10%" stopColor="#FFBB33"/>
        <stop offset="30%" stopColor="#FF5533"/>
        <stop offset="50%" stopColor="#E4405F"/>
        <stop offset="70%" stopColor="#C13584"/>
        <stop offset="100%" stopColor="#833AB4"/>
      </radialGradient>
      <radialGradient id="ig-bg2" cx="110%" cy="-10%" r="1.2" fx="110%" fy="-10%">
        <stop offset="0%" stopColor="#833AB4" stopOpacity="0"/>
        <stop offset="100%" stopColor="#4968D9" stopOpacity="0.7"/>
      </radialGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#ig-bg1)"/>
    <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#ig-bg2)"/>
    <rect x="10" y="10" width="28" height="28" rx="8" stroke="#fff" strokeWidth="2.8" fill="none"/>
    <circle cx="24" cy="24" r="7" stroke="#fff" strokeWidth="2.8" fill="none"/>
    <circle cx="33" cy="15" r="2.2" fill="#fff"/>
  </svg>
);

const PlatformIcon = ({ platform, size = 18 }) => {
  if (platform === 'whatsapp') return <WhatsAppIcon size={size} />;
  if (platform === 'messenger') return <MessengerIcon size={size} />;
  if (platform === 'instagram') return <InstagramIcon size={size} />;
  return null;
};

function formatBadge(count) {
  if (!count || count <= 0) return null;
  if (count > 999) return '999+';
  return String(count);
}

const PLATFORM_INFO = {
  whatsapp: { label: 'واتساب', labelEn: 'WhatsApp', color: '#25D366' },
  messenger: { label: 'ماسنجر', labelEn: 'Messenger', color: '#0084FF' },
  instagram: { label: 'إنستجرام', labelEn: 'Instagram', color: '#E4405F' },
};

export default function Inbox() {
  const { user } = useAuth();
  const { dataVersion, markInboxRead } = useSocket();
  const { t, lang, isRTL } = useLanguage();
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [platformFilter, setPlatformFilter] = useState('');
  const [employees, setEmployees] = useState([]);
  const [quickReplies, setQuickReplies] = useState([]);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [showConvertForm, setShowConvertForm] = useState(false);
  const [convertForm, setConvertForm] = useState({ name: '', phone: '', governorate: '', destination: '', notes: '' });
  const [loading, setLoading] = useState(true);
  const [showMobileList, setShowMobileList] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState('auto');
  const [autoReplies, setAutoReplies] = useState([]);
  const [waNumbers, setWaNumbers] = useState([]);
  const [newAutoReply, setNewAutoReply] = useState({ keywords: '', response: '', destination: '' });
  const [newWaNumber, setNewWaNumber] = useState({ phone_number: '', label: '', employee_id: '' });
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    loadConversations();
    loadQuickReplies();
    markInboxRead();
    if (user.role === 'owner' || user.role === 'moderator') {
      api.get('/users').then(d => setEmployees(d.users.filter(u => u.role === 'sales')));
    }
  }, [dataVersion]);

  async function loadAutoReplies() {
    try { const d = await api.get('/social/auto-replies'); setAutoReplies(d.replies); } catch {}
  }
  async function loadWaNumbers() {
    try { const d = await api.get('/social/whatsapp-numbers'); setWaNumbers(d.numbers); } catch {}
  }
  async function addAutoReply() {
    if (!newAutoReply.keywords || !newAutoReply.response) return;
    try {
      await api.post('/social/auto-replies', newAutoReply);
      setNewAutoReply({ keywords: '', response: '', destination: '' });
      loadAutoReplies();
    } catch {}
  }
  async function toggleAutoReply(id, is_active) {
    try { await api.patch(`/social/auto-replies/${id}`, { is_active: !is_active }); loadAutoReplies(); } catch {}
  }
  async function deleteAutoReply(id) {
    try { await api.delete(`/social/auto-replies/${id}`); loadAutoReplies(); } catch {}
  }
  async function addWaNumber() {
    if (!newWaNumber.phone_number || !newWaNumber.label) return;
    try {
      await api.post('/social/whatsapp-numbers', newWaNumber);
      setNewWaNumber({ phone_number: '', label: '', employee_id: '' });
      loadWaNumbers();
    } catch {}
  }
  async function deleteWaNumber(id) {
    try { await api.delete(`/social/whatsapp-numbers/${id}`); loadWaNumbers(); } catch {}
  }

  async function loadConversations() {
    try {
      const params = new URLSearchParams();
      if (platformFilter) params.set('platform', platformFilter);
      const data = await api.get(`/social/conversations?${params}`);
      setConversations(data.conversations);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadQuickReplies() {
    try {
      const data = await api.get('/social/quick-replies');
      setQuickReplies(data.replies);
    } catch {}
  }

  async function selectConversation(conv) {
    setSelectedConv(conv);
    setShowMobileList(false);
    setShowConvertForm(false);
    try {
      const data = await api.get(`/social/conversations/${conv.id}/messages`);
      setMessages(data.messages);
      setConversations(prev => prev.map(c => c.id === conv.id ? { ...c, unread_count: 0 } : c));
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (err) {
      console.error(err);
    }
  }

  async function sendReply() {
    if (!replyText.trim() || !selectedConv || sending) return;
    setSending(true);
    try {
      const data = await api.post(`/social/conversations/${selectedConv.id}/reply`, { content: replyText });
      setMessages(prev => [...prev, data.message]);
      setReplyText('');
      setConversations(prev => prev.map(c =>
        c.id === selectedConv.id ? { ...c, last_message: replyText, last_message_at: new Date().toISOString(), unread_count: 0 } : c
      ));
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  }

  async function assignConversation(convId, userId) {
    try {
      await api.patch(`/social/conversations/${convId}/assign`, { assigned_to: userId || null });
      loadConversations();
    } catch (err) {
      console.error(err);
    }
  }

  async function convertToClient() {
    if (!selectedConv) return;
    try {
      const data = await api.post(`/social/conversations/${selectedConv.id}/convert`, convertForm);
      setShowConvertForm(false);
      setSelectedConv(prev => ({ ...prev, client_id: data.client_id }));
      loadConversations();
    } catch (err) {
      console.error(err);
    }
  }

  function useQuickReply(reply) {
    setReplyText(reply.content);
    setShowQuickReplies(false);
    inputRef.current?.focus();
  }

  const totalUnread = conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0);
  const Arrow = isRTL ? ChevronLeft : ChevronRight;

  const platformUnread = {};
  Object.keys(PLATFORM_INFO).forEach(p => {
    platformUnread[p] = conversations
      .filter(c => c.platform === p)
      .reduce((sum, c) => sum + (c.unread_count || 0), 0);
  });

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 120px)', margin: '-20px', background: 'var(--bg)' }}>
      {/* Conversations List */}
      <div style={{
        width: 360, flexShrink: 0, borderInlineEnd: '1px solid var(--border-light)',
        display: 'flex', flexDirection: 'column', background: '#fff',
        ...(window.innerWidth <= 768 ? {
          position: 'absolute', inset: 0, width: '100%', zIndex: 10,
          display: showMobileList ? 'flex' : 'none',
        } : {}),
      }}>
        {/* Filter Header - App Style Icons */}
        <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <button onClick={() => setPlatformFilter('')}
            style={{
              width: 46, height: 46, borderRadius: 14, border: '2px solid', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
              borderColor: !platformFilter ? 'var(--primary)' : 'transparent',
              background: !platformFilter ? 'var(--primary)' : '#F0F2F5',
              boxShadow: !platformFilter ? '0 2px 8px rgba(99,102,241,0.3)' : 'none',
              transition: 'all 0.2s',
            }}>
            <MessageCircle size={22} color={!platformFilter ? '#fff' : '#666'} />
            {totalUnread > 0 && (
              <span style={{ position: 'absolute', top: -5, right: -5, background: '#ff3b30', color: '#fff', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 10, minWidth: 18, textAlign: 'center', border: '2px solid #fff' }}>
                {formatBadge(totalUnread)}
              </span>
            )}
          </button>
          {Object.entries(PLATFORM_INFO).map(([key, info]) => {
            const count = platformUnread[key] || 0;
            const active = platformFilter === key;
            return (
              <button key={key} onClick={() => setPlatformFilter(key === platformFilter ? '' : key)}
                style={{
                  width: 46, height: 46, borderRadius: 14, border: '2px solid', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
                  borderColor: active ? info.color : 'transparent',
                  background: active ? `${info.color}15` : '#F0F2F5',
                  boxShadow: active ? `0 2px 8px ${info.color}40` : 'none',
                  transition: 'all 0.2s', padding: 0,
                }}>
                <PlatformIcon platform={key} size={28} />
                {count > 0 && (
                  <span style={{ position: 'absolute', top: -5, right: -5, background: '#ff3b30', color: '#fff', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 10, minWidth: 18, textAlign: 'center', border: '2px solid #fff' }}>
                    {formatBadge(count)}
                  </span>
                )}
              </button>
            );
          })}
          {(user.role === 'owner' || user.role === 'moderator') && (
            <button onClick={() => { setShowSettings(!showSettings); if (!showSettings) { loadAutoReplies(); loadWaNumbers(); } }}
              style={{
                width: 46, height: 46, borderRadius: 14, border: '2px solid', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderColor: showSettings ? 'var(--primary)' : 'transparent',
                background: showSettings ? 'var(--primary)' : '#F0F2F5',
                transition: 'all 0.2s',
              }}
              title={lang === 'ar' ? 'إعدادات' : 'Settings'}>
              <Settings size={20} color={showSettings ? '#fff' : '#666'} />
            </button>
          )}
        </div>

        {/* Settings Panel */}
        {showSettings && (user.role === 'owner' || user.role === 'moderator') && (
          <div style={{ borderBottom: '1px solid var(--border-light)', background: '#FAFBFC', maxHeight: 400, overflow: 'auto' }}>
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-light)' }}>
              <button onClick={() => setSettingsTab('auto')} style={{ flex: 1, padding: '8px 12px', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, background: settingsTab === 'auto' ? '#fff' : 'transparent', color: settingsTab === 'auto' ? 'var(--primary)' : 'var(--text-light)', borderBottom: settingsTab === 'auto' ? '2px solid var(--primary)' : '2px solid transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <Bot size={14} /> {lang === 'ar' ? 'الرد التلقائي' : 'Auto-Reply'}
              </button>
              <button onClick={() => setSettingsTab('wa')} style={{ flex: 1, padding: '8px 12px', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, background: settingsTab === 'wa' ? '#fff' : 'transparent', color: settingsTab === 'wa' ? '#25D366' : 'var(--text-light)', borderBottom: settingsTab === 'wa' ? '2px solid #25D366' : '2px solid transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <WhatsAppIcon size={14} /> {lang === 'ar' ? 'أرقام واتساب' : 'WhatsApp Numbers'}
              </button>
            </div>

            {settingsTab === 'auto' && (
              <div style={{ padding: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
                  <input className="form-input" value={newAutoReply.keywords} onChange={e => setNewAutoReply(p => ({ ...p, keywords: e.target.value }))}
                    placeholder={lang === 'ar' ? 'كلمات مفتاحية (مفصولة بفاصلة): ارمينيا, أرمينيا' : 'Keywords (comma-separated): armenia'}
                    style={{ fontSize: 12, padding: '6px 10px' }} />
                  <input className="form-input" value={newAutoReply.destination} onChange={e => setNewAutoReply(p => ({ ...p, destination: e.target.value }))}
                    placeholder={lang === 'ar' ? 'اسم الوجهة (اختياري)' : 'Destination name (optional)'}
                    style={{ fontSize: 12, padding: '6px 10px' }} />
                  <textarea className="form-input" value={newAutoReply.response} onChange={e => setNewAutoReply(p => ({ ...p, response: e.target.value }))}
                    placeholder={lang === 'ar' ? 'الرد التلقائي: مرحباً! تفاصيل رحلة ارمينيا...' : 'Auto-reply message...'}
                    style={{ fontSize: 12, padding: '6px 10px', minHeight: 50, resize: 'vertical' }} />
                  <button onClick={addAutoReply} className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start', fontSize: 12 }}>
                    <Plus size={14} /> {lang === 'ar' ? 'إضافة رد تلقائي' : 'Add Auto-Reply'}
                  </button>
                </div>
                {autoReplies.map(ar => (
                  <div key={ar.id} style={{ padding: '8px 10px', border: '1px solid var(--border-light)', borderRadius: 8, marginBottom: 6, background: '#fff', fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {ar.keywords.split(',').map((kw, i) => (
                          <span key={i} style={{ background: 'var(--primary-lighter)', color: 'var(--primary)', padding: '1px 6px', borderRadius: 8, fontSize: 11, fontWeight: 600 }}>{kw.trim()}</span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        <button onClick={() => toggleAutoReply(ar.id, ar.is_active)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: ar.is_active ? '#22c55e' : '#94a3b8' }}>
                          {ar.is_active ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                        </button>
                        <button onClick={() => deleteAutoReply(ar.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#ef4444' }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div style={{ color: 'var(--text-light)', whiteSpace: 'pre-wrap', lineHeight: 1.4 }}>{ar.response.slice(0, 100)}{ar.response.length > 100 ? '...' : ''}</div>
                  </div>
                ))}
                {autoReplies.length === 0 && <div style={{ textAlign: 'center', padding: 12, color: 'var(--text-lighter)', fontSize: 12 }}>{lang === 'ar' ? 'لا توجد ردود تلقائية' : 'No auto-replies yet'}</div>}
              </div>
            )}

            {settingsTab === 'wa' && (
              <div style={{ padding: 12 }}>
                <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
                  <input className="form-input" value={newWaNumber.phone_number} onChange={e => setNewWaNumber(p => ({ ...p, phone_number: e.target.value }))}
                    placeholder={lang === 'ar' ? 'رقم الواتساب' : 'WhatsApp number'} dir="ltr"
                    style={{ fontSize: 12, padding: '6px 10px', flex: 1, minWidth: 120 }} />
                  <input className="form-input" value={newWaNumber.label} onChange={e => setNewWaNumber(p => ({ ...p, label: e.target.value }))}
                    placeholder={lang === 'ar' ? 'اسم الموظف/الرقم' : 'Label'}
                    style={{ fontSize: 12, padding: '6px 10px', flex: 1, minWidth: 100 }} />
                  <select className="form-input" value={newWaNumber.employee_id} onChange={e => setNewWaNumber(p => ({ ...p, employee_id: e.target.value }))}
                    style={{ fontSize: 12, padding: '6px 10px', minWidth: 100 }}>
                    <option value="">{lang === 'ar' ? 'الموظف' : 'Employee'}</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                  <button onClick={addWaNumber} className="btn btn-sm" style={{ background: '#25D366', color: '#fff', border: 'none', fontSize: 12 }}>
                    <Plus size={14} />
                  </button>
                </div>
                {waNumbers.map(wn => (
                  <div key={wn.id} style={{ padding: '8px 10px', border: '1px solid var(--border-light)', borderRadius: 8, marginBottom: 6, background: '#fff', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                    <WhatsAppIcon size={20} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{wn.label}</div>
                      <div style={{ color: 'var(--text-light)' }} dir="ltr">{wn.phone_number}</div>
                    </div>
                    {wn.employee_name && <span style={{ fontSize: 11, background: 'var(--primary-lighter)', color: 'var(--primary)', padding: '1px 8px', borderRadius: 10, fontWeight: 600 }}>{wn.employee_name}</span>}
                    <span style={{ fontSize: 10, color: wn.phone_number_id ? '#22c55e' : '#f59e0b', fontWeight: 600 }}>{wn.phone_number_id ? (lang === 'ar' ? 'متصل' : 'Connected') : (lang === 'ar' ? 'غير متصل' : 'Not connected')}</span>
                    <button onClick={() => deleteWaNumber(wn.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#ef4444' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {waNumbers.length === 0 && <div style={{ textAlign: 'center', padding: 12, color: 'var(--text-lighter)', fontSize: 12 }}>{lang === 'ar' ? 'لا توجد أرقام واتساب' : 'No WhatsApp numbers'}</div>}
                <div style={{ marginTop: 8, padding: 8, background: '#FFF8E1', borderRadius: 8, fontSize: 11, color: '#8B6914', lineHeight: 1.5 }}>
                  {lang === 'ar'
                    ? '💡 لربط الأرقام فعلياً، محتاج تسجل في Meta Business Suite وتربط كل رقم بـ WhatsApp Business API. تواصل معنا للمساعدة.'
                    : '💡 To actually connect numbers, register at Meta Business Suite and link each number via WhatsApp Business API.'}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Conversations */}
        <div style={{ flex: 1, overflow: 'auto' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{t('loading')}</div>
          ) : conversations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <MessageCircle size={48} color="var(--text-lighter)" />
              <p style={{ color: 'var(--text-light)', marginTop: 12, fontSize: 14 }}>
                {lang === 'ar' ? 'لا توجد محادثات بعد' : 'No conversations yet'}
              </p>
              <p style={{ color: 'var(--text-lighter)', fontSize: 12, marginTop: 4, maxWidth: 250, margin: '4px auto 0' }}>
                {lang === 'ar' ? 'اربط حسابات التواصل الاجتماعي لبدء استقبال الرسائل' : 'Connect your social accounts to start receiving messages'}
              </p>
            </div>
          ) : (
            conversations.filter(c => !platformFilter || c.platform === platformFilter).map(conv => {
              const pInfo = PLATFORM_INFO[conv.platform] || {};
              const isSelected = selectedConv?.id === conv.id;
              const badge = formatBadge(conv.unread_count);
              return (
                <div key={conv.id} onClick={() => selectConversation(conv)}
                  style={{
                    padding: '12px 16px', borderBottom: '1px solid var(--border-light)',
                    cursor: 'pointer', display: 'flex', gap: 12, alignItems: 'center',
                    background: isSelected ? 'var(--primary-lighter)' : conv.unread_count > 0 ? 'rgba(99,102,241,0.04)' : 'transparent',
                  }}>
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: '50%', background: pInfo.color || '#ccc',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', fontSize: 18, fontWeight: 700,
                    }}>
                      {conv.contact_name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div style={{
                      position: 'absolute', bottom: -3, right: -3,
                      width: 20, height: 20, borderRadius: '50%',
                      background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: '2px solid #fff',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                    }}>
                      <PlatformIcon platform={conv.platform} size={16} />
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: conv.unread_count > 0 ? 700 : 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {conv.contact_name || conv.platform_contact_id}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-lighter)', flexShrink: 0 }}>
                        {conv.last_message_at ? timeAgo(conv.last_message_at, lang) : ''}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: conv.unread_count > 0 ? 'var(--text)' : 'var(--text-light)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2, fontWeight: conv.unread_count > 0 ? 600 : 400 }}>
                      {conv.last_message || '...'}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center' }}>
                      {conv.assigned_to_name && (
                        <span style={{ fontSize: 11, background: 'var(--primary-lighter)', color: 'var(--primary)', padding: '1px 8px', borderRadius: 10, fontWeight: 600 }}>
                          {conv.assigned_to_name}
                        </span>
                      )}
                      {conv.client_id && (
                        <span style={{ fontSize: 11, background: '#DCFCE7', color: '#16a34a', padding: '1px 8px', borderRadius: 10, fontWeight: 600 }}>
                          {lang === 'ar' ? 'عميل' : 'Client'}
                        </span>
                      )}
                    </div>
                  </div>
                  {badge && (
                    <div style={{
                      background: '#ff3b30', color: '#fff',
                      borderRadius: badge.length > 2 ? 12 : '50%',
                      minWidth: 22, height: 22, padding: badge.length > 2 ? '0 7px' : 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: badge.length > 2 ? 10 : 12, fontWeight: 700, flexShrink: 0,
                    }}>
                      {badge}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, ...(window.innerWidth <= 768 && showMobileList ? { display: 'none' } : {}) }}>
        {!selectedConv ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
            <MessageCircle size={64} color="var(--text-lighter)" />
            <p style={{ color: 'var(--text-light)', fontSize: 16 }}>
              {lang === 'ar' ? 'اختر محادثة للبدء' : 'Select a conversation'}
            </p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-light)', background: '#fff', display: 'flex', alignItems: 'center', gap: 12 }}>
              <button onClick={() => setShowMobileList(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: window.innerWidth <= 768 ? 'block' : 'none' }}>
                {isRTL ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
              </button>
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: '50%',
                  background: PLATFORM_INFO[selectedConv.platform]?.color || '#ccc',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: 16, fontWeight: 700,
                }}>
                  {selectedConv.contact_name?.[0]?.toUpperCase() || '?'}
                </div>
                <div style={{
                  position: 'absolute', bottom: -2, right: -2,
                  width: 18, height: 18, borderRadius: '50%',
                  background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '1.5px solid #fff', boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                }}>
                  <PlatformIcon platform={selectedConv.platform} size={14} />
                </div>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{selectedConv.contact_name}</div>
                <div style={{ fontSize: 12, color: PLATFORM_INFO[selectedConv.platform]?.color, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <PlatformIcon platform={selectedConv.platform} size={12} />
                  {lang === 'ar' ? PLATFORM_INFO[selectedConv.platform]?.label : PLATFORM_INFO[selectedConv.platform]?.labelEn}
                  {selectedConv.contact_phone && <span style={{ color: 'var(--text-light)', marginInlineStart: 8 }} dir="ltr">{selectedConv.contact_phone}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {!selectedConv.client_id && (
                  <button onClick={() => { setShowConvertForm(true); setConvertForm({ name: selectedConv.contact_name || '', phone: selectedConv.contact_phone || '', governorate: '', destination: '', notes: '' }); }}
                    style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: '#22c55e', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <UserPlus size={14} />
                    {lang === 'ar' ? 'حوّل لعميل' : 'Convert'}
                  </button>
                )}
                {(user.role === 'owner' || user.role === 'moderator') && (
                  <select value={selectedConv.assigned_to || ''} onChange={e => { assignConversation(selectedConv.id, e.target.value); setSelectedConv(prev => ({ ...prev, assigned_to: e.target.value ? parseInt(e.target.value) : null })); }}
                    style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 13, background: '#fff', cursor: 'pointer' }}>
                    <option value="">{lang === 'ar' ? 'وزّع على...' : 'Assign to...'}</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                )}
              </div>
            </div>

            {/* Convert Form */}
            {showConvertForm && (
              <div style={{ padding: 16, background: '#F0FDF4', borderBottom: '1px solid #BBF7D0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <h4 style={{ fontSize: 14, fontWeight: 700, color: '#16a34a', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <UserPlus size={16} /> {lang === 'ar' ? 'تحويل لعميل جديد' : 'Convert to new client'}
                  </h4>
                  <button onClick={() => setShowConvertForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <input className="form-input" placeholder={lang === 'ar' ? 'الاسم' : 'Name'} value={convertForm.name} onChange={e => setConvertForm(p => ({ ...p, name: e.target.value }))} style={{ fontSize: 14 }} />
                  <input className="form-input" placeholder={lang === 'ar' ? 'رقم التليفون' : 'Phone'} value={convertForm.phone} onChange={e => setConvertForm(p => ({ ...p, phone: e.target.value }))} style={{ fontSize: 14 }} dir="ltr" />
                  <input className="form-input" placeholder={lang === 'ar' ? 'المحافظة' : 'Governorate'} value={convertForm.governorate} onChange={e => setConvertForm(p => ({ ...p, governorate: e.target.value }))} style={{ fontSize: 14 }} />
                  <input className="form-input" placeholder={lang === 'ar' ? 'الوجهة' : 'Destination'} value={convertForm.destination} onChange={e => setConvertForm(p => ({ ...p, destination: e.target.value }))} style={{ fontSize: 14 }} />
                </div>
                <input className="form-input" placeholder={lang === 'ar' ? 'ملاحظات' : 'Notes'} value={convertForm.notes} onChange={e => setConvertForm(p => ({ ...p, notes: e.target.value }))} style={{ fontSize: 14, marginTop: 10 }} />
                <button onClick={convertToClient} style={{ marginTop: 10, padding: '8px 24px', borderRadius: 8, border: 'none', background: '#22c55e', color: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 700 }}>
                  {lang === 'ar' ? 'حفظ كعميل' : 'Save as client'}
                </button>
              </div>
            )}

            {/* Messages */}
            <div style={{ flex: 1, overflow: 'auto', padding: 16, background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {messages.map(msg => (
                <div key={msg.id} style={{
                  alignSelf: msg.direction === 'outgoing' ? 'flex-start' : 'flex-end',
                  maxWidth: '75%',
                }}>
                  <div style={{
                    padding: '10px 14px', borderRadius: 16,
                    background: msg.direction === 'outgoing' ? 'var(--primary)' : '#fff',
                    color: msg.direction === 'outgoing' ? '#fff' : 'var(--text)',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                    borderBottomLeftRadius: msg.direction === 'outgoing' ? 4 : 16,
                    borderBottomRightRadius: msg.direction === 'outgoing' ? 16 : 4,
                  }}>
                    <div style={{ fontSize: 14, lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{msg.content}</div>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-lighter)', marginTop: 3, textAlign: msg.direction === 'outgoing' ? 'start' : 'end', paddingInline: 4 }}>
                    {msg.direction === 'outgoing' && msg.sent_by_name && <span style={{ fontWeight: 600 }}>{msg.sent_by_name} • </span>}
                    {timeAgo(msg.created_at, lang)}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Reply Input */}
            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border-light)', background: '#fff' }}>
              {showQuickReplies && quickReplies.length > 0 && (
                <div style={{ marginBottom: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {quickReplies.map(qr => (
                    <button key={qr.id} onClick={() => useQuickReply(qr)}
                      style={{ padding: '5px 12px', borderRadius: 16, border: '1px solid var(--border)', background: '#fff', fontSize: 12, cursor: 'pointer', color: 'var(--text)' }}>
                      ⚡ {qr.title}
                    </button>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button onClick={() => setShowQuickReplies(!showQuickReplies)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: showQuickReplies ? 'var(--primary)' : 'var(--text-light)' }}
                  title={lang === 'ar' ? 'ردود سريعة' : 'Quick replies'}>
                  <Zap size={20} />
                </button>
                <input
                  ref={inputRef}
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                  placeholder={lang === 'ar' ? 'اكتب رسالتك...' : 'Type your message...'}
                  style={{ flex: 1, padding: '10px 14px', borderRadius: 24, border: '1px solid var(--border)', fontSize: 14, outline: 'none' }}
                />
                <button onClick={sendReply} disabled={!replyText.trim() || sending}
                  style={{
                    width: 40, height: 40, borderRadius: '50%', border: 'none',
                    background: replyText.trim() ? 'var(--primary)' : 'var(--border-light)',
                    color: '#fff', cursor: replyText.trim() ? 'pointer' : 'default',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transform: isRTL ? 'scaleX(-1)' : 'none',
                  }}>
                  <Send size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
