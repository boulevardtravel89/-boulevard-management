import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { formatDate, timeAgo } from '../utils/constants';
import { Send, UserPlus, MessageCircle, Zap, X, ChevronRight, ChevronLeft, Users, Phone, Settings, Plus, Trash2, Bot, ToggleLeft, ToggleRight } from 'lucide-react';

const WhatsAppIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <defs><linearGradient id="wag" x1="24" y1="0" x2="24" y2="48" gradientUnits="userSpaceOnUse"><stop stopColor="#5FFC7B"/><stop offset="1" stopColor="#25D366"/></linearGradient></defs>
    <rect width="48" height="48" rx="11" fill="url(#wag)"/>
    <path d="M24 9.5c-7.73 0-14 5.95-14 13.3 0 2.56.76 5 2.18 7.1L10 38l8.68-2.46A14.3 14.3 0 0024 36.1c7.73 0 14-5.95 14-13.3S31.73 9.5 24 9.5z" fill="rgba(255,255,255,0.2)"/>
    <path d="M34.1 29.6c-.5-.25-2.95-1.46-3.4-1.63-.46-.16-.8-.25-1.13.25-.33.5-1.3 1.63-1.6 1.97-.28.33-.57.37-1.07.12-.5-.25-2.1-.77-4-2.46-1.48-1.32-2.48-2.94-2.77-3.44-.3-.5-.03-.77.22-1.02.22-.22.5-.58.75-.87.25-.3.33-.5.5-.83.16-.33.08-.62-.04-.87-.12-.25-1.13-2.74-1.55-3.75-.4-.97-.82-.84-1.13-.84l-.95-.02c-.33 0-.87.12-1.33.62-.45.5-1.74 1.7-1.74 4.14 0 2.44 1.78 4.8 2.03 5.14.25.33 3.5 5.37 8.5 7.52 1.18.52 2.1.82 2.83 1.05 1.19.38 2.27.33 3.12.2.95-.15 2.95-1.2 3.37-2.37.4-1.16.4-2.16.3-2.37-.13-.2-.46-.33-.95-.58z" fill="#fff"/>
  </svg>
);

const MessengerIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <defs><linearGradient id="msg" x1="8" y1="42" x2="42" y2="6" gradientUnits="userSpaceOnUse"><stop stopColor="#FF6968"/><stop offset=".3" stopColor="#A334FA"/><stop offset=".6" stopColor="#0695FF"/><stop offset="1" stopColor="#00E0FD"/></linearGradient></defs>
    <rect width="48" height="48" rx="11" fill="url(#msg)"/>
    <path d="M24 10c-8 0-14.5 5.8-14.5 13.2 0 4.1 1.7 7.6 4.5 10l.1 2.6c0 .8.9 1.4 1.6 1l2.7-1.2c.5-.2 1-.2 1.5 0 1.3.4 2.7.6 4.1.6 8 0 14.5-5.8 14.5-13.2S32 10 24 10z" fill="rgba(255,255,255,0.2)"/>
    <path d="M16.4 29.4l3.9-6.2c.6-1 1.9-1.2 2.8-.5l3.1 2.3c.3.2.6.2.9 0l4.2-3.1c.6-.4 1.3.2.9.8l-3.9 6.2c-.6 1-1.9 1.2-2.8.5l-3.1-2.3c-.3-.2-.6-.2-.9 0l-4.2 3.1c-.6.4-1.3-.2-.9-.8z" fill="#fff"/>
  </svg>
);

const InstagramIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <defs>
      <radialGradient id="igr1" cx="30%" cy="107%" r="1.5" fx="30%" fy="107%"><stop offset="0%" stopColor="#FED576"/><stop offset="8%" stopColor="#F6D365"/><stop offset="26%" stopColor="#F47A37"/><stop offset="45%" stopColor="#E1326C"/><stop offset="65%" stopColor="#C13584"/><stop offset="100%" stopColor="#6228D7"/></radialGradient>
      <radialGradient id="igr2" cx="107%" cy="-10%" r="1.4"><stop offset="0%" stopColor="#406ADC" stopOpacity="0.7"/><stop offset="50%" stopColor="#6A45BE" stopOpacity="0"/></radialGradient>
    </defs>
    <rect width="48" height="48" rx="11" fill="url(#igr1)"/>
    <rect width="48" height="48" rx="11" fill="url(#igr2)"/>
    <rect x="10" y="10" width="28" height="28" rx="7" stroke="#fff" strokeWidth="2.6" fill="none"/>
    <circle cx="24" cy="24" r="6.2" stroke="#fff" strokeWidth="2.4" fill="none"/>
    <circle cx="33.2" cy="14.8" r="1.9" fill="#fff"/>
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
      api.get('/users').then(d => setEmployees(d.users.filter(u => u.role === 'sales' || u.role === 'owner')));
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
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <button onClick={() => setPlatformFilter('')}
            style={{
              width: 44, height: 44, borderRadius: 12, border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
              background: !platformFilter ? 'var(--primary)' : '#F0F2F5',
              boxShadow: !platformFilter ? '0 3px 10px rgba(79,124,172,0.35)' : '0 1px 3px rgba(0,0,0,0.06)',
              transition: 'all 0.2s', padding: 0,
            }}>
            <MessageCircle size={22} color={!platformFilter ? '#fff' : '#888'} strokeWidth={2} />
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
                  width: 44, height: 44, borderRadius: 12, border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
                  background: 'transparent', padding: 0, overflow: 'hidden',
                  boxShadow: active ? `0 0 0 2.5px ${info.color}, 0 4px 12px ${info.color}35` : '0 1px 4px rgba(0,0,0,0.1)',
                  transition: 'all 0.2s',
                }}>
                <PlatformIcon platform={key} size={44} />
                {count > 0 && (
                  <span style={{ position: 'absolute', top: -5, right: -5, background: '#ff3b30', color: '#fff', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 10, minWidth: 18, textAlign: 'center', border: '2px solid #fff', zIndex: 1 }}>
                    {formatBadge(count)}
                  </span>
                )}
              </button>
            );
          })}
          {(user.role === 'owner' || user.role === 'moderator') && (
            <button onClick={() => { setShowSettings(!showSettings); if (!showSettings) { loadAutoReplies(); loadWaNumbers(); } }}
              style={{
                width: 44, height: 44, borderRadius: 12, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: showSettings ? '#1E2A3A' : '#F0F2F5',
                boxShadow: showSettings ? '0 3px 10px rgba(30,42,58,0.3)' : '0 1px 3px rgba(0,0,0,0.06)',
                transition: 'all 0.2s',
              }}
              title={lang === 'ar' ? 'إعدادات' : 'Settings'}>
              <Settings size={20} color={showSettings ? '#fff' : '#888'} />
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
