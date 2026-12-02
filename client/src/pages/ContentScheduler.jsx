import { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useSocket } from '../contexts/SocketContext';
import { api } from '../utils/api';
import {
  Calendar, Upload, Plus, Trash2, Edit3, Clock, Film, Image as ImageIcon,
  CheckCircle2, XCircle, RefreshCw, X, Send, User, Building2, Bell,
  Link2, Unlink, Shield, Eye, EyeOff, AlertTriangle, ChevronDown, ChevronUp,
  Key, Save
} from 'lucide-react';

const fmt = new Intl.NumberFormat('en-US');

const InstagramIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <defs>
      <radialGradient id="igr1cs" cx="30%" cy="107%" r="1.5" fx="30%" fy="107%"><stop offset="0%" stopColor="#FED576"/><stop offset="8%" stopColor="#F6D365"/><stop offset="26%" stopColor="#F47A37"/><stop offset="45%" stopColor="#E1326C"/><stop offset="65%" stopColor="#C13584"/><stop offset="100%" stopColor="#6228D7"/></radialGradient>
    </defs>
    <rect width="48" height="48" rx="11" fill="url(#igr1cs)"/>
    <rect x="10" y="10" width="28" height="28" rx="7" stroke="#fff" strokeWidth="2.6" fill="none"/>
    <circle cx="24" cy="24" r="6.2" stroke="#fff" strokeWidth="2.4" fill="none"/>
    <circle cx="33.2" cy="14.8" r="1.9" fill="#fff"/>
  </svg>
);

const FacebookIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <rect width="48" height="48" rx="11" fill="#1877F2"/>
    <path d="M29.5 25.5l.75-5H25.5V17.5c0-1.4.68-2.75 2.87-2.75H30.5v-4.25s-1.9-.33-3.72-.33c-3.8 0-6.28 2.3-6.28 6.48V20.5H16v5h4.5V38h5.5V25.5h3.5z" fill="#fff"/>
  </svg>
);

const TikTokIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <rect width="48" height="48" rx="11" fill="#010101"/>
    <path d="M33.5 17.5c-1.5-1-2.5-2.7-2.5-4.5h-4v19c0 2.2-1.8 4-4 4s-4-1.8-4-4 1.8-4 4-4c.4 0 .8.1 1.2.2v-4.1c-.4-.1-.8-.1-1.2-.1-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8V24c1.5 1 3.2 1.5 5 1.5v-4c-1.1 0-2.1-.3-3-1z" fill="#fff"/>
    <path d="M33.5 17.5c-1.5-1-2.5-2.7-2.5-4.5h-4v19c0 2.2-1.8 4-4 4s-4-1.8-4-4 1.8-4 4-4c.4 0 .8.1 1.2.2v-4.1c-.4-.1-.8-.1-1.2-.1-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8V24c1.5 1 3.2 1.5 5 1.5v-4c-1.1 0-2.1-.3-3-1z" fill="url(#tiktok_grad_cs)" opacity="0.6"/>
    <defs><linearGradient id="tiktok_grad_cs" x1="15" y1="13" x2="35" y2="40"><stop stopColor="#25F4EE"/><stop offset="1" stopColor="#FE2C55"/></linearGradient></defs>
  </svg>
);

const WhatsAppIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <rect width="48" height="48" rx="11" fill="#25D366"/>
    <path d="M24 12c-6.6 0-12 5.4-12 12 0 2.1.6 4.1 1.6 5.9L12 36l6.3-1.6C20 35.4 22 36 24 36c6.6 0 12-5.4 12-12s-5.4-12-12-12zm0 22c-1.8 0-3.5-.5-5-1.3l-.4-.2-3.7 1 1-3.6-.2-.4C14.8 28 14 26.1 14 24c0-5.5 4.5-10 10-10s10 4.5 10 10-4.5 10-10 10zm5.5-7.5c-.3-.2-1.8-.9-2-1-.3-.1-.5-.2-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6 0-.3-.2-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6.1-.1.3-.3.4-.5.1-.2.2-.3.3-.5.1-.2 0-.3 0-.5s-.7-1.6-.9-2.2c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3z" fill="#fff"/>
  </svg>
);

const PLATFORMS = [
  { id: 'instagram', label: 'Instagram', icon: InstagramIcon, color: '#E1326C', gradient: 'linear-gradient(135deg, #F47A37, #E1326C, #C13584)' },
  { id: 'facebook', label: 'Facebook', icon: FacebookIcon, color: '#1877F2', gradient: 'linear-gradient(135deg, #1877F2, #0C5DC7)' },
  { id: 'tiktok', label: 'TikTok', icon: TikTokIcon, color: '#010101', gradient: 'linear-gradient(135deg, #25F4EE, #FE2C55)' },
  { id: 'whatsapp', label: 'WhatsApp', icon: WhatsAppIcon, color: '#25D366', gradient: 'linear-gradient(135deg, #25D366, #128C7E)' },
];

const CHANNELS = {
  personal: {
    id: 'personal',
    name: 'Mohamed Salah',
    nameAr: 'محمد صلاح',
    subtitle: 'Personal Account',
    subtitleAr: 'الحساب الشخصي',
    gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    icon: User,
    platforms: ['instagram', 'facebook', 'tiktok'],
  },
  business: {
    id: 'business',
    name: 'Boulevard Travels',
    nameAr: 'بوليڤارد للرحلات',
    subtitle: 'Business Account',
    subtitleAr: 'حساب الشركة',
    gradient: 'linear-gradient(135deg, #3b82f6, #0ea5e9)',
    icon: Building2,
    platforms: ['instagram', 'facebook', 'tiktok', 'whatsapp'],
  },
};

const PLATFORM_ICONS = {
  instagram: InstagramIcon,
  facebook: FacebookIcon,
  tiktok: TikTokIcon,
  whatsapp: WhatsAppIcon,
};

const STATUS_CONFIG = {
  scheduled: { colorBg: '#3b82f620', color: '#3b82f6', labelAr: 'مجدول', labelEn: 'Scheduled' },
  ready: { colorBg: '#f59e0b20', color: '#f59e0b', labelAr: 'جاهز للنشر', labelEn: 'Ready to Post' },
  publishing: { colorBg: '#f59e0b20', color: '#f59e0b', labelAr: 'جاري النشر', labelEn: 'Publishing' },
  published: { colorBg: '#22c55e20', color: '#22c55e', labelAr: 'تم النشر', labelEn: 'Published' },
  failed: { colorBg: '#ef444420', color: '#ef4444', labelAr: 'فشل', labelEn: 'Failed' },
};

const CONNECTION_STATUS = {
  connected: { color: '#22c55e', bg: '#22c55e15', labelAr: 'متصل', labelEn: 'Connected', icon: CheckCircle2 },
  disconnected: { color: '#94a3b8', bg: '#94a3b815', labelAr: 'غير متصل', labelEn: 'Disconnected', icon: XCircle },
  expired: { color: '#f59e0b', bg: '#f59e0b15', labelAr: 'منتهي الصلاحية', labelEn: 'Expired', icon: AlertTriangle },
  error: { color: '#ef4444', bg: '#ef444415', labelAr: 'خطأ', labelEn: 'Error', icon: XCircle },
};

function timeUntil(dateStr, lang) {
  if (!dateStr) return '';
  const diff = Math.floor((new Date(dateStr) - new Date()) / 1000);
  if (diff < 0) return lang === 'ar' ? 'فات الموعد' : 'Overdue';
  if (diff < 3600) return lang === 'ar' ? `بعد ${Math.ceil(diff / 60)} دقيقة` : `in ${Math.ceil(diff / 60)}m`;
  if (diff < 86400) return lang === 'ar' ? `بعد ${Math.floor(diff / 3600)} ساعة` : `in ${Math.floor(diff / 3600)}h`;
  return lang === 'ar' ? `بعد ${Math.floor(diff / 86400)} يوم` : `in ${Math.floor(diff / 86400)}d`;
}

function formatScheduledDate(dateStr, lang) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const day = d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${day} — ${time}`;
}

export default function ContentScheduler() {
  const { lang, isRTL } = useLanguage();
  const { socket } = useSocket();
  const [activeTab, setActiveTab] = useState('scheduler');
  const [activeChannel, setActiveChannel] = useState('personal');
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({ scheduled: 0, published: 0, failed: 0, upcoming: 0 });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadedMedia, setUploadedMedia] = useState(null);
  const [caption, setCaption] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState(['instagram']);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  // Social settings state
  const [connections, setConnections] = useState([]);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [expandedPlatform, setExpandedPlatform] = useState(null);
  const [formData, setFormData] = useState({});
  const [showSecrets, setShowSecrets] = useState({});
  const [saving, setSaving] = useState(null);

  const ch = CHANNELS[activeChannel];

  const loadAll = useCallback(async () => {
    try {
      const [postsData, statsData] = await Promise.all([
        api.get(`/content/scheduled?channel=${activeChannel}`),
        api.get(`/content/stats?channel=${activeChannel}`),
      ]);
      setPosts(postsData.posts || []);
      setStats(statsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [activeChannel]);

  const loadConnections = useCallback(async () => {
    setSettingsLoading(true);
    try {
      const data = await api.get('/social-settings');
      setConnections(data.connections || []);
    } catch (err) {
      console.error(err);
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  useEffect(() => { setLoading(true); loadAll(); }, [loadAll]);
  useEffect(() => { loadConnections(); }, [loadConnections]);

  useEffect(() => {
    const interval = setInterval(() => { loadAll(); }, 30000);
    return () => clearInterval(interval);
  }, [loadAll]);

  useEffect(() => {
    if (!socket) return;
    const handler = (data) => {
      if (data.channel === activeChannel) {
        showToast(lang === 'ar' ? `حان وقت نشر: ${data.caption || data.title || 'منشور'}` : `Time to post: ${data.caption || data.title || 'post'}`);
        loadAll();
      }
    };
    socket.on('content_due', handler);
    return () => socket.off('content_due', handler);
  }, [socket, activeChannel, lang, loadAll]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  function switchChannel(ch) {
    setActiveChannel(ch);
    resetForm();
    setExpandedPlatform(null);
  }

  function getConnection(channel, platform) {
    return connections.find(c => c.channel === channel && c.platform === platform);
  }

  // ---- Scheduler functions ----
  async function handleFileSelect(file) {
    if (!file) return;
    if (file.size > 100 * 1024 * 1024) {
      showToast(lang === 'ar' ? 'الملف كبير جداً (الحد الأقصى 100MB)' : 'File too large (max 100MB)');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('media', file);
      const token = localStorage.getItem('boulevard_token');
      const res = await fetch('/api/content/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setUploadedMedia({
        url: data.url, filename: data.filename,
        originalName: data.originalName || file.name, mediaType: data.mediaType,
        localPreview: data.mediaType === 'image' ? URL.createObjectURL(file) : null,
      });
    } catch (err) {
      console.error(err);
      showToast(lang === 'ar' ? 'خطأ في رفع الملف' : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileSelect(file);
  }

  function togglePlatform(id) {
    setSelectedPlatforms(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  }

  async function handleSchedule(e) {
    e.preventDefault();
    if (!uploadedMedia) { showToast(lang === 'ar' ? 'ارفع ملف أولاً' : 'Upload a file first'); return; }
    if (!scheduleDate || !scheduleTime) { showToast(lang === 'ar' ? 'حدد التاريخ والوقت' : 'Set date and time'); return; }
    if (selectedPlatforms.length === 0) { showToast(lang === 'ar' ? 'اختر منصة واحدة على الأقل' : 'Select at least one platform'); return; }
    setSubmitting(true);
    try {
      const scheduled_at = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
      await api.post('/content/schedule', {
        caption, platforms: selectedPlatforms.join(','),
        media_type: uploadedMedia.mediaType, media_url: uploadedMedia.url,
        file_name: uploadedMedia.originalName, scheduled_at, channel: activeChannel,
      });
      showToast(lang === 'ar' ? 'تمت الجدولة بنجاح' : 'Scheduled successfully');
      resetForm(); loadAll();
    } catch (err) {
      console.error(err);
      showToast(lang === 'ar' ? 'خطأ في الجدولة' : 'Scheduling error');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setShowForm(false); setUploadedMedia(null); setCaption('');
    setSelectedPlatforms(['instagram']); setScheduleDate(''); setScheduleTime(''); setEditingId(null);
  }

  async function deletePost(id) {
    if (!confirm(lang === 'ar' ? 'هل أنت متأكد من حذف هذا المنشور؟' : 'Delete this post?')) return;
    try { await api.delete(`/content/scheduled/${id}`); showToast(lang === 'ar' ? 'تم الحذف' : 'Deleted'); loadAll(); } catch (err) { console.error(err); }
  }

  async function markPublished(id) {
    try { await api.post(`/content/scheduled/${id}/status`, { status: 'published' }); showToast(lang === 'ar' ? 'تم تسجيل النشر بنجاح' : 'Marked as published'); loadAll(); } catch (err) { console.error(err); }
  }

  async function updateSchedule(id) {
    if (!scheduleDate || !scheduleTime) return;
    try {
      const scheduled_at = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
      await api.put(`/content/scheduled/${id}`, { scheduled_at, caption });
      showToast(lang === 'ar' ? 'تم التحديث' : 'Updated');
      setEditingId(null); setScheduleDate(''); setScheduleTime(''); setCaption(''); loadAll();
    } catch (err) { console.error(err); }
  }

  function startEdit(post) {
    const d = new Date(post.scheduled_at);
    setEditingId(post.id); setScheduleDate(d.toISOString().slice(0, 10));
    setScheduleTime(d.toTimeString().slice(0, 5)); setCaption(post.caption || '');
  }

  // ---- Settings functions ----
  function toggleExpand(platform) {
    if (expandedPlatform === platform) {
      setExpandedPlatform(null); setFormData({});
    } else {
      setExpandedPlatform(platform);
      const conn = getConnection(activeChannel, platform);
      setFormData({
        app_id: conn?.app_id || '', app_secret: '', access_token: '',
        page_id: conn?.page_id || '', page_name: conn?.page_name || '',
        instagram_id: conn?.instagram_id || '', instagram_username: conn?.instagram_username || '',
      });
    }
  }

  async function handleSaveConnection(platform) {
    setSaving(platform);
    try {
      await api.post('/social-settings', {
        channel: activeChannel, platform, ...formData,
        app_secret: formData.app_secret || undefined,
        access_token: formData.access_token || undefined,
      });
      showToast(lang === 'ar' ? 'تم الحفظ بنجاح' : 'Saved successfully');
      setExpandedPlatform(null); setFormData({}); loadConnections();
    } catch (err) {
      showToast(lang === 'ar' ? 'خطأ في الحفظ' : 'Save error');
    } finally { setSaving(null); }
  }

  async function handleDisconnect(id) {
    if (!confirm(lang === 'ar' ? 'هل تريد فصل هذا الربط؟' : 'Disconnect this connection?')) return;
    try { await api.post(`/social-settings/${id}/disconnect`); showToast(lang === 'ar' ? 'تم فصل الربط' : 'Disconnected'); loadConnections(); }
    catch (err) { showToast(lang === 'ar' ? 'خطأ في فصل الربط' : 'Disconnect error'); }
  }

  function getFieldsForPlatform(platform) {
    const common = [
      { key: 'app_id', labelAr: 'App ID', labelEn: 'App ID', type: 'text' },
      { key: 'app_secret', labelAr: 'App Secret', labelEn: 'App Secret', type: 'secret' },
      { key: 'access_token', labelAr: 'Access Token', labelEn: 'Access Token', type: 'secret' },
    ];
    if (platform === 'instagram') return [...common,
      { key: 'instagram_username', labelAr: 'اسم حساب Instagram', labelEn: 'Instagram Username', type: 'text' },
      { key: 'instagram_id', labelAr: 'Instagram Business ID', labelEn: 'Instagram Business ID', type: 'text' },
      { key: 'page_id', labelAr: 'Facebook Page ID', labelEn: 'Facebook Page ID', type: 'text' },
      { key: 'page_name', labelAr: 'اسم الصفحة', labelEn: 'Page Name', type: 'text' },
    ];
    if (platform === 'facebook') return [...common,
      { key: 'page_id', labelAr: 'Page ID', labelEn: 'Page ID', type: 'text' },
      { key: 'page_name', labelAr: 'اسم الصفحة', labelEn: 'Page Name', type: 'text' },
    ];
    if (platform === 'whatsapp') return [...common,
      { key: 'page_id', labelAr: 'Phone Number ID', labelEn: 'Phone Number ID', type: 'text' },
    ];
    return common;
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
        <RefreshCw size={28} style={{ animation: 'spin 1s linear infinite', color: 'var(--primary)' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const statCards = [
    { icon: Clock, color: '#3b82f6', value: fmt.format(stats.scheduled || 0), labelAr: 'مجدول', labelEn: 'Scheduled' },
    { icon: CheckCircle2, color: '#22c55e', value: fmt.format(stats.published || 0), labelAr: 'تم النشر', labelEn: 'Published' },
    { icon: XCircle, color: '#ef4444', value: fmt.format(stats.failed || 0), labelAr: 'فشل', labelEn: 'Failed' },
    { icon: Calendar, color: '#f59e0b', value: fmt.format(stats.upcoming || 0), labelAr: 'قادم', labelEn: 'Upcoming' },
  ];

  const channelPlatforms = CHANNELS[activeChannel].platforms;
  const connectedCount = channelPlatforms.filter(p => getConnection(activeChannel, p)?.status === 'connected').length;

  const TABS = [
    { id: 'scheduler', labelAr: 'جدولة المحتوى', labelEn: 'Content Scheduler', icon: Calendar },
    { id: 'settings', labelAr: 'إعدادات الربط', labelEn: 'API Settings', icon: Link2 },
  ];

  return (
    <div>
      {toast && (
        <div style={{
          position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)',
          background: '#1e293b', color: '#fff', padding: '10px 24px', borderRadius: 10,
          fontSize: 14, fontWeight: 600, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          animation: 'fadeInToast 0.3s ease', maxWidth: '90vw', textAlign: 'center',
        }}>
          {toast}
        </div>
      )}
      <style>{`
        @keyframes fadeInToast { from { opacity:0; transform: translateX(-50%) translateY(-10px); } to { opacity:1; transform: translateX(-50%) translateY(0); } }
        @keyframes spin { to { transform: rotate(360deg); } }
        .cs-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,0.08) !important; transform: translateY(-1px); }
        .cs-card { transition: box-shadow 0.2s, transform 0.2s; }
        .platform-chip { transition: all 0.15s; cursor: pointer; user-select: none; }
        .platform-chip:hover { transform: scale(1.05); }
        .channel-card { transition: all 0.2s ease; cursor: pointer; user-select: none; }
        .channel-card:hover { transform: translateY(-2px); }
        .channel-card:active { transform: scale(0.98); }
        .ss-platform-card { transition: all 0.2s; }
        .ss-platform-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.08) !important; }
        .tab-btn { transition: all 0.2s; cursor: pointer; user-select: none; }
        .tab-btn:hover { background: var(--bg-hover) !important; }
      `}</style>

      {/* Channel Selector */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: 12, marginBottom: 20,
      }}>
        {Object.values(CHANNELS).map(channel => {
          const isActive = activeChannel === channel.id;
          const Icon = channel.icon;
          return (
            <div key={channel.id} className="channel-card" onClick={() => switchChannel(channel.id)}
              style={{
                borderRadius: 16, padding: '18px 16px', position: 'relative', overflow: 'hidden',
                background: isActive ? channel.gradient : 'var(--bg-card)',
                border: isActive ? '2px solid transparent' : '2px solid var(--border-light)',
                boxShadow: isActive ? '0 8px 30px rgba(99,102,241,0.25)' : '0 1px 4px rgba(0,0,0,0.04)',
                transform: isActive ? 'scale(1.02)' : 'scale(1)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--bg-hover)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={20} style={{ color: isActive ? '#fff' : 'var(--text-light)' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 14, fontWeight: 700,
                    color: isActive ? '#fff' : 'var(--text)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {lang === 'ar' ? channel.nameAr : channel.name}
                  </div>
                  <div style={{ fontSize: 11, color: isActive ? 'rgba(255,255,255,0.7)' : 'var(--text-lighter)', marginTop: 1 }}>
                    {lang === 'ar' ? channel.subtitleAr : channel.subtitle}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 5 }}>
                {channel.platforms.map(p => {
                  const PIcon = PLATFORM_ICONS[p];
                  return PIcon ? <div key={p} style={{ opacity: isActive ? 0.9 : 0.5 }}><PIcon size={16} /></div> : null;
                })}
              </div>
              {isActive && (
                <div style={{
                  position: 'absolute', top: 10, [isRTL ? 'left' : 'right']: 10,
                  width: 10, height: 10, borderRadius: '50%', background: '#4ade80',
                  boxShadow: '0 0 6px rgba(74,222,128,0.6)',
                }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex', gap: 4, marginBottom: 24, padding: 4, borderRadius: 12,
        background: 'var(--bg-card)', border: '1px solid var(--border-light)',
      }}>
        {TABS.map(tab => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button key={tab.id} className="tab-btn" onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '10px 16px', borderRadius: 10, border: 'none',
                background: isActive ? ch.gradient : 'transparent',
                color: isActive ? '#fff' : 'var(--text-light)',
                fontSize: 13, fontWeight: 600, cursor: 'pointer',
                boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
              }}
            >
              <Icon size={16} />
              {lang === 'ar' ? tab.labelAr : tab.labelEn}
            </button>
          );
        })}
      </div>

      {/* ===== SCHEDULER TAB ===== */}
      {activeTab === 'scheduler' && (
        <>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10, background: ch.gradient,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Calendar size={22} color="#fff" />
              </div>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                  {lang === 'ar' ? ch.nameAr : ch.name}
                </h2>
                <p style={{ fontSize: 12, color: 'var(--text-lighter)', margin: 0 }}>
                  {lang === 'ar' ? 'جدولة ونشر المحتوى' : 'Schedule and publish content'}
                </p>
              </div>
            </div>
            <button onClick={() => { resetForm(); setShowForm(true); }}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '10px 20px', borderRadius: 10, border: 'none',
                background: ch.gradient, color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer',
                boxShadow: '0 2px 10px rgba(99,102,241,0.3)',
              }}
            >
              <Plus size={18} />
              {lang === 'ar' ? 'منشور جديد' : 'New Post'}
            </button>
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 24 }}>
            {statCards.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={i} style={{
                  background: 'var(--bg-card)', borderRadius: 12, padding: 16,
                  border: '1px solid var(--border-light)', borderInlineStart: `3px solid ${s.color}`,
                  display: 'flex', alignItems: 'center', gap: 12,
                }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: s.color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} style={{ color: s.color }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', lineHeight: 1.2 }}>{s.value}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-lighter)', marginTop: 2 }}>{lang === 'ar' ? s.labelAr : s.labelEn}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Upload + Schedule Form */}
          {showForm && (
            <div style={{
              background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-light)',
              padding: 24, marginBottom: 24, boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', margin: 0 }}>
                  {lang === 'ar' ? `منشور جديد — ${ch.nameAr}` : `New Post — ${ch.name}`}
                </h3>
                <button onClick={resetForm} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-lighter)', padding: 4 }}>
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSchedule}>
                {!uploadedMedia ? (
                  <div onClick={() => fileInputRef.current?.click()}
                    onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)} onDrop={handleDrop}
                    style={{
                      border: `2px dashed ${dragOver ? 'var(--primary)' : 'var(--border-light)'}`,
                      borderRadius: 14, padding: '40px 20px', textAlign: 'center',
                      cursor: 'pointer', marginBottom: 20,
                      background: dragOver ? 'rgba(99,102,241,0.05)' : 'transparent',
                    }}
                  >
                    <input ref={fileInputRef} type="file" accept="video/mp4,video/quicktime,.mov,.mp4,.jpg,.jpeg,.png"
                      style={{ display: 'none' }} onChange={e => handleFileSelect(e.target.files?.[0])} />
                    {uploading ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        <RefreshCw size={32} style={{ color: 'var(--primary)', animation: 'spin 1s linear infinite' }} />
                        <span style={{ fontSize: 14, color: 'var(--text-light)' }}>{lang === 'ar' ? 'جاري الرفع...' : 'Uploading...'}</span>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        <Upload size={36} style={{ color: 'var(--text-lighter)' }} />
                        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
                          {lang === 'ar' ? 'اسحب الملف هنا أو اضغط للاختيار' : 'Drag file here or click to select'}
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--text-lighter)' }}>
                          MP4, MOV, JPG, PNG — {lang === 'ar' ? 'الحد الأقصى' : 'Max'} 100MB
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{
                    border: '1px solid var(--border-light)', borderRadius: 14,
                    padding: 16, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14,
                    background: 'rgba(99,102,241,0.03)',
                  }}>
                    {uploadedMedia.mediaType === 'image' && uploadedMedia.localPreview ? (
                      <img src={uploadedMedia.localPreview} alt="" style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: 64, height: 64, borderRadius: 10, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Film size={28} color="#fff" />
                      </div>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{uploadedMedia.originalName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-lighter)', marginTop: 2 }}>
                        {uploadedMedia.mediaType === 'video' ? (lang === 'ar' ? 'فيديو' : 'Video') : (lang === 'ar' ? 'صورة' : 'Image')}
                      </div>
                    </div>
                    <button type="button" onClick={() => setUploadedMedia(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-lighter)', padding: 4 }}>
                      <X size={18} />
                    </button>
                  </div>
                )}

                <div style={{ marginBottom: 20 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>
                    {lang === 'ar' ? 'الوصف / الكابشن' : 'Caption'}
                  </label>
                  <textarea value={caption} onChange={e => setCaption(e.target.value)}
                    placeholder={lang === 'ar' ? 'اكتب وصف المنشور...' : 'Write your caption...'} rows={3}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--bg-card)', fontSize: 14, color: 'var(--text)', resize: 'vertical', outline: 'none', fontFamily: 'inherit', lineHeight: 1.6 }}
                  />
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 8 }}>
                    {lang === 'ar' ? 'المنصات' : 'Platforms'}
                  </label>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {PLATFORMS.filter(p => channelPlatforms.includes(p.id)).map(p => {
                      const Icon = p.icon;
                      const selected = selectedPlatforms.includes(p.id);
                      return (
                        <div key={p.id} className="platform-chip" onClick={() => togglePlatform(p.id)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 10,
                            border: `2px solid ${selected ? 'var(--primary)' : 'var(--border-light)'}`,
                            background: selected ? 'rgba(99,102,241,0.08)' : 'transparent', opacity: selected ? 1 : 0.6,
                          }}
                        >
                          <Icon size={22} />
                          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{p.label}</span>
                          {selected && <CheckCircle2 size={16} style={{ color: 'var(--primary)' }} />}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>{lang === 'ar' ? 'التاريخ' : 'Date'}</label>
                    <input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} min={new Date().toISOString().slice(0, 10)}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--bg-card)', fontSize: 14, color: 'var(--text)', outline: 'none' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>{lang === 'ar' ? 'الوقت' : 'Time'}</label>
                    <input type="time" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--bg-card)', fontSize: 14, color: 'var(--text)', outline: 'none' }} />
                  </div>
                </div>

                <button type="submit" disabled={submitting || !uploadedMedia}
                  style={{
                    width: '100%', padding: '14px 20px', borderRadius: 12, border: 'none',
                    background: submitting || !uploadedMedia ? '#94a3b8' : ch.gradient,
                    color: '#fff', fontSize: 15, fontWeight: 700, cursor: submitting ? 'wait' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    boxShadow: submitting || !uploadedMedia ? 'none' : '0 4px 16px rgba(99,102,241,0.3)',
                  }}
                >
                  {submitting ? <RefreshCw size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={18} />}
                  {lang === 'ar' ? 'جدولة المنشور' : 'Schedule Post'}
                </button>
              </form>
            </div>
          )}

          {/* Posts List */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', margin: 0 }}>
                {lang === 'ar' ? 'المنشورات المجدولة' : 'Scheduled Posts'}
              </h3>
              <button onClick={loadAll} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 600 }}>
                <RefreshCw size={14} /> {lang === 'ar' ? 'تحديث' : 'Refresh'}
              </button>
            </div>

            {posts.length === 0 ? (
              <div style={{ background: 'var(--bg-card)', borderRadius: 14, border: '1px solid var(--border-light)', padding: '50px 20px', textAlign: 'center' }}>
                <Calendar size={40} style={{ color: 'var(--text-lighter)', opacity: 0.4, marginBottom: 10 }} />
                <p style={{ fontSize: 15, color: 'var(--text-lighter)', margin: 0 }}>{lang === 'ar' ? 'لا توجد منشورات مجدولة' : 'No scheduled posts'}</p>
                <p style={{ fontSize: 13, color: 'var(--text-lighter)', margin: '6px 0 0', opacity: 0.7 }}>{lang === 'ar' ? 'اضغط "منشور جديد" لبدء الجدولة' : 'Click "New Post" to start scheduling'}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {posts.map(post => {
                  const sc = STATUS_CONFIG[post.status] || STATUS_CONFIG.scheduled;
                  const isEditing = editingId === post.id;
                  const platformList = (post.platforms || '').split(',').filter(Boolean);
                  const isReady = post.status === 'ready';
                  return (
                    <div key={post.id} className="cs-card" style={{
                      background: 'var(--bg-card)', borderRadius: 14,
                      border: isReady ? '2px solid #f59e0b' : '1px solid var(--border-light)',
                      overflow: 'hidden',
                      boxShadow: isReady ? '0 2px 12px rgba(245,158,11,0.15)' : undefined,
                    }}>
                      <div style={{ padding: 16, display: 'flex', gap: 14 }}>
                        <div style={{ width: 72, height: 72, borderRadius: 12, flexShrink: 0, overflow: 'hidden', background: 'linear-gradient(135deg, #1e293b, #334155)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {post.media_type === 'image' && post.media_url ? (
                            <img src={post.media_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : <Film size={28} color="#94a3b8" />}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 8, background: sc.colorBg, color: sc.color, display: 'flex', alignItems: 'center', gap: 4 }}>
                              {post.status === 'published' && <CheckCircle2 size={12} />}
                              {post.status === 'failed' && <XCircle size={12} />}
                              {post.status === 'publishing' && <RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} />}
                              {post.status === 'ready' && <Bell size={12} />}
                              {lang === 'ar' ? sc.labelAr : sc.labelEn}
                            </span>
                            {(post.status === 'scheduled' || post.status === 'ready') && (
                              <span style={{ fontSize: 11, color: '#f59e0b', fontWeight: 600 }}>{timeUntil(post.scheduled_at, lang)}</span>
                            )}
                          </div>
                          {post.caption && (
                            <p style={{ fontSize: 13, color: 'var(--text)', margin: '0 0 8px', lineHeight: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{post.caption}</p>
                          )}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {platformList.map(p => { const pf = PLATFORMS.find(x => x.id === p); if (!pf) return null; const PIcon = pf.icon; return <PIcon key={p} size={18} />; })}
                            </div>
                            <span style={{ fontSize: 11, color: 'var(--text-lighter)' }}>
                              <Clock size={11} style={{ verticalAlign: 'middle', marginInlineEnd: 3 }} />
                              {formatScheduledDate(post.scheduled_at, lang)}
                            </span>
                          </div>
                        </div>
                      </div>
                      {isReady && (
                        <div style={{ padding: '10px 16px', borderTop: '1px solid #fcd34d', background: 'linear-gradient(135deg, #fef3c7, #fffbeb)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                          <button onClick={() => markPublished(post.id)} style={{
                            display: 'flex', alignItems: 'center', gap: 6, padding: '10px 28px', borderRadius: 10, border: 'none',
                            background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 10px rgba(245,158,11,0.3)',
                          }}>
                            <Send size={16} /> {lang === 'ar' ? 'انشر الآن' : 'Post Now'}
                          </button>
                        </div>
                      )}
                      {isEditing && (
                        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-light)', background: 'rgba(99,102,241,0.03)' }}>
                          <div style={{ marginBottom: 10 }}>
                            <textarea value={caption} onChange={e => setCaption(e.target.value)} rows={2}
                              placeholder={lang === 'ar' ? 'الوصف...' : 'Caption...'}
                              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border-light)', fontSize: 13, color: 'var(--text)', background: 'var(--bg-card)', outline: 'none', fontFamily: 'inherit', resize: 'none' }} />
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                            <input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-light)', fontSize: 13, color: 'var(--text)', background: 'var(--bg-card)', outline: 'none' }} />
                            <input type="time" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-light)', fontSize: 13, color: 'var(--text)', background: 'var(--bg-card)', outline: 'none' }} />
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button onClick={() => updateSchedule(post.id)} style={{ flex: 1, padding: '8px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>{lang === 'ar' ? 'حفظ' : 'Save'}</button>
                            <button onClick={() => { setEditingId(null); setCaption(''); }} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border-light)', background: 'transparent', color: 'var(--text-light)', fontSize: 13, cursor: 'pointer' }}>{lang === 'ar' ? 'إلغاء' : 'Cancel'}</button>
                          </div>
                        </div>
                      )}
                      {post.status === 'scheduled' && !isEditing && (
                        <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          <button onClick={() => startEdit(post)} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 6, border: '1px solid var(--border-light)', background: 'transparent', color: 'var(--text-light)', cursor: 'pointer' }}>
                            <Edit3 size={13} /> {lang === 'ar' ? 'تعديل' : 'Edit'}
                          </button>
                          <button onClick={() => deletePost(post.id)} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 6, border: '1px solid #fecaca', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}>
                            <Trash2 size={13} /> {lang === 'ar' ? 'حذف' : 'Delete'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Channel-specific Notice */}
          {activeChannel === 'personal' ? (
            <div style={{ background: 'linear-gradient(135deg, #ede9fe, #f5f3ff)', borderRadius: 14, padding: '16px 20px', marginTop: 20, border: '1px solid #c4b5fd', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <Bell size={22} style={{ color: '#7c3aed', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#5b21b6' }}>{lang === 'ar' ? 'نظام التنبيهات الذكي' : 'Smart Notification System'}</div>
                <div style={{ fontSize: 12, color: '#6d28d9', marginTop: 4, lineHeight: 1.6 }}>
                  {lang === 'ar' ? 'سيتم تنبيهك عند موعد النشر — انشر يدوياً والكروس-بوستينج هينزل على الفيسبوك تلقائي.' : "You'll be notified when it's time to post — publish manually and cross-posting handles Facebook automatically."}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ background: 'linear-gradient(135deg, #dbeafe, #eff6ff)', borderRadius: 14, padding: '16px 20px', marginTop: 20, border: '1px solid #93c5fd', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <Clock size={22} style={{ color: '#2563eb', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#1e40af' }}>{lang === 'ar' ? 'في انتظار ربط حسابات الشركة' : 'Waiting for business account connection'}</div>
                <div style={{ fontSize: 12, color: '#1d4ed8', marginTop: 4, lineHeight: 1.6 }}>
                  {lang === 'ar' ? 'النشر التلقائي يحتاج ربط حسابات الشركة (Facebook, Instagram, TikTok). الجدولة تعمل الآن — أول ما يتم الربط، المنشورات هتتنشر تلقائي في مواعيدها.' : 'Auto-publishing requires connecting business accounts. Scheduling works now — once connected, posts will auto-publish on time.'}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ===== SETTINGS TAB ===== */}
      {activeTab === 'settings' && (
        <>
          {/* Stats bar */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 16, padding: '12px 18px',
            background: 'var(--bg-card)', borderRadius: 12, marginBottom: 20,
            border: '1px solid var(--border-light)',
          }}>
            <Shield size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>
              {lang === 'ar'
                ? `${connectedCount} من ${channelPlatforms.length} منصات متصلة لـ ${ch.nameAr}`
                : `${connectedCount} of ${channelPlatforms.length} platforms connected for ${ch.name}`}
            </div>
          </div>

          {/* Platform Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {channelPlatforms.map(platformKey => {
              const platform = PLATFORMS.find(p => p.id === platformKey);
              if (!platform) return null;
              const conn = getConnection(activeChannel, platformKey);
              const status = CONNECTION_STATUS[conn?.status || 'disconnected'];
              const StatusIcon = status.icon;
              const isExpanded = expandedPlatform === platformKey;
              const fields = getFieldsForPlatform(platformKey);

              return (
                <div key={platformKey} className="ss-platform-card" style={{
                  background: 'var(--bg-card)', borderRadius: 14,
                  border: `1px solid ${conn?.status === 'connected' ? '#22c55e40' : 'var(--border-light)'}`,
                  overflow: 'hidden',
                }}>
                  <div onClick={() => toggleExpand(platformKey)}
                    style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer' }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                      background: platform.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      boxShadow: `0 2px 10px ${platform.color}30`,
                    }}>
                      <platform.icon size={24} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{platform.label}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: status.bg, color: status.color }}>
                          <StatusIcon size={11} /> {lang === 'ar' ? status.labelAr : status.labelEn}
                        </span>
                        {conn?.instagram_username && <span style={{ fontSize: 11, color: 'var(--text-lighter)' }}>@{conn.instagram_username}</span>}
                        {conn?.page_name && !conn?.instagram_username && <span style={{ fontSize: 11, color: 'var(--text-lighter)' }}>{conn.page_name}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {conn?.status === 'connected' && (
                        <button onClick={e => { e.stopPropagation(); handleDisconnect(conn.id); }}
                          style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, border: '1px solid #fecaca', background: 'transparent', color: '#ef4444', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                          <Unlink size={12} /> {lang === 'ar' ? 'فصل' : 'Disconnect'}
                        </button>
                      )}
                      {isExpanded ? <ChevronUp size={18} style={{ color: 'var(--text-lighter)' }} /> : <ChevronDown size={18} style={{ color: 'var(--text-lighter)' }} />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ padding: '0 18px 18px', borderTop: '1px solid var(--border-light)', paddingTop: 16 }}>
                      <div style={{ background: 'rgba(99,102,241,0.05)', borderRadius: 10, padding: '12px 14px', marginBottom: 16, fontSize: 12, color: 'var(--text-light)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                        {platformKey === 'instagram' && (lang === 'ar'
                          ? '1. ادخل على developers.facebook.com وسجّل كـ Developer\n2. اعمل App جديد → Business type\n3. فعّل Instagram Graph API\n4. اعمل Access Token من Graph API Explorer\n5. انسخ الـ App ID و App Secret و Access Token هنا'
                          : '1. Go to developers.facebook.com and register as Developer\n2. Create new App → Business type\n3. Enable Instagram Graph API\n4. Generate Access Token from Graph API Explorer\n5. Copy App ID, App Secret and Access Token here'
                        )}
                        {platformKey === 'facebook' && (lang === 'ar'
                          ? '1. ادخل على developers.facebook.com\n2. من الـ App اللي عملته → فعّل Pages API\n3. اعمل Page Access Token\n4. انسخ الـ Page ID و Token هنا'
                          : '1. Go to developers.facebook.com\n2. From your App → enable Pages API\n3. Generate Page Access Token\n4. Copy Page ID and Token here'
                        )}
                        {platformKey === 'tiktok' && (lang === 'ar'
                          ? '1. ادخل على developers.tiktok.com\n2. اعمل App جديد وقدّم على Content Posting API\n3. بعد الموافقة، انسخ الـ Client Key و Client Secret هنا'
                          : '1. Go to developers.tiktok.com\n2. Create new App and apply for Content Posting API\n3. After approval, copy Client Key and Client Secret here'
                        )}
                        {platformKey === 'whatsapp' && (lang === 'ar'
                          ? '1. من Meta Business Suite → WhatsApp\n2. فعّل WhatsApp Business API\n3. انسخ Phone Number ID و Access Token هنا'
                          : '1. From Meta Business Suite → WhatsApp\n2. Enable WhatsApp Business API\n3. Copy Phone Number ID and Access Token here'
                        )}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {fields.map(field => (
                          <div key={field.key}>
                            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 4 }}>
                              {lang === 'ar' ? field.labelAr : field.labelEn}
                            </label>
                            <div style={{ position: 'relative' }}>
                              <input
                                type={field.type === 'secret' && !showSecrets[field.key] ? 'password' : 'text'}
                                value={formData[field.key] || ''}
                                onChange={e => setFormData(prev => ({ ...prev, [field.key]: e.target.value }))}
                                placeholder={field.type === 'secret' && conn?.[field.key] ? '••••••••' : ''}
                                dir="ltr"
                                style={{
                                  width: '100%', padding: '10px 14px', paddingInlineEnd: field.type === 'secret' ? 40 : 14,
                                  borderRadius: 8, border: '1px solid var(--border-light)', background: 'var(--bg-card)',
                                  fontSize: 13, color: 'var(--text)', outline: 'none', fontFamily: 'monospace',
                                }}
                              />
                              {field.type === 'secret' && (
                                <button type="button" onClick={() => setShowSecrets(prev => ({ ...prev, [field.key]: !prev[field.key] }))}
                                  style={{ position: 'absolute', top: '50%', insetInlineEnd: 10, transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-lighter)', padding: 2 }}>
                                  {showSecrets[field.key] ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                        <button onClick={() => handleSaveConnection(platformKey)} disabled={saving === platformKey}
                          style={{
                            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                            padding: '10px 16px', borderRadius: 8, border: 'none',
                            background: saving === platformKey ? '#94a3b8' : 'var(--primary)',
                            color: '#fff', fontSize: 13, fontWeight: 600, cursor: saving ? 'wait' : 'pointer',
                          }}>
                          {saving === platformKey ? <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={14} />}
                          {lang === 'ar' ? 'حفظ' : 'Save'}
                        </button>
                        <button onClick={() => { setExpandedPlatform(null); setFormData({}); }}
                          style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid var(--border-light)', background: 'transparent', color: 'var(--text-light)', fontSize: 13, cursor: 'pointer' }}>
                          {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Help Section */}
          <div style={{ background: 'linear-gradient(135deg, #eff6ff, #eef2ff)', borderRadius: 14, padding: '16px 20px', marginTop: 24, border: '1px solid #c7d2fe' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <Key size={20} style={{ color: '#6366f1', flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#312e81', marginBottom: 6 }}>
                  {lang === 'ar' ? 'كيف تحصل على الـ API Keys؟' : 'How to get API Keys?'}
                </div>
                <div style={{ fontSize: 12, color: '#4338ca', lineHeight: 1.8 }}>
                  {lang === 'ar' ? (
                    <>
                      <div>1. ادخل على <strong>developers.facebook.com</strong> وسجّل كـ Developer (مجاني)</div>
                      <div>2. اعمل <strong>App</strong> جديد واختار Business type</div>
                      <div>3. فعّل <strong>Instagram Graph API</strong> و <strong>Pages API</strong></div>
                      <div>4. من <strong>Graph API Explorer</strong> اعمل Access Token</div>
                      <div>5. انسخ الـ <strong>App ID</strong> و <strong>App Secret</strong> و <strong>Access Token</strong> وحطهم هنا</div>
                    </>
                  ) : (
                    <>
                      <div>1. Go to <strong>developers.facebook.com</strong> and register (free)</div>
                      <div>2. Create a new <strong>App</strong> with Business type</div>
                      <div>3. Enable <strong>Instagram Graph API</strong> and <strong>Pages API</strong></div>
                      <div>4. Generate <strong>Access Token</strong> from Graph API Explorer</div>
                      <div>5. Copy <strong>App ID</strong>, <strong>App Secret</strong> and <strong>Token</strong> here</div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
