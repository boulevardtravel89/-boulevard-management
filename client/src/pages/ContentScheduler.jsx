import { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { timeAgo } from '../utils/constants';
import {
  Calendar, Upload, Plus, Trash2, Edit3, Clock, Film, Image as ImageIcon,
  CheckCircle2, XCircle, RefreshCw, X, Send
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

const PLATFORMS = [
  { id: 'instagram', label: 'Instagram', icon: InstagramIcon },
  { id: 'facebook', label: 'Facebook', icon: FacebookIcon },
  { id: 'tiktok', label: 'TikTok', icon: TikTokIcon },
];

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

const STATUS_CONFIG = {
  scheduled: { colorBg: '#3b82f620', color: '#3b82f6', labelAr: 'مجدول', labelEn: 'Scheduled' },
  publishing: { colorBg: '#f59e0b20', color: '#f59e0b', labelAr: 'جاري النشر', labelEn: 'Publishing' },
  published: { colorBg: '#22c55e20', color: '#22c55e', labelAr: 'تم النشر', labelEn: 'Published' },
  failed: { colorBg: '#ef444420', color: '#ef4444', labelAr: 'فشل', labelEn: 'Failed' },
};

export default function ContentScheduler() {
  const { lang, isRTL } = useLanguage();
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

  const loadAll = useCallback(async () => {
    try {
      const [postsData, statsData] = await Promise.all([
        api.get('/content/scheduled'),
        api.get('/content/stats'),
      ]);
      setPosts(postsData.posts || []);
      setStats(statsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  async function handleFileSelect(file) {
    if (!file) return;
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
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
        url: data.url,
        filename: data.filename,
        originalName: data.originalName || file.name,
        mediaType: data.mediaType,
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
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileSelect(file);
  }

  function togglePlatform(id) {
    setSelectedPlatforms(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  }

  async function handleSchedule(e) {
    e.preventDefault();
    if (!uploadedMedia) {
      showToast(lang === 'ar' ? 'ارفع ملف أولاً' : 'Upload a file first');
      return;
    }
    if (!scheduleDate || !scheduleTime) {
      showToast(lang === 'ar' ? 'حدد التاريخ والوقت' : 'Set date and time');
      return;
    }
    if (selectedPlatforms.length === 0) {
      showToast(lang === 'ar' ? 'اختر منصة واحدة على الأقل' : 'Select at least one platform');
      return;
    }
    setSubmitting(true);
    try {
      const scheduled_at = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
      await api.post('/content/schedule', {
        caption,
        platforms: selectedPlatforms.join(','),
        media_type: uploadedMedia.mediaType,
        media_url: uploadedMedia.url,
        file_name: uploadedMedia.originalName,
        scheduled_at,
      });
      showToast(lang === 'ar' ? 'تمت الجدولة بنجاح' : 'Scheduled successfully');
      resetForm();
      loadAll();
    } catch (err) {
      console.error(err);
      showToast(lang === 'ar' ? 'خطأ في الجدولة' : 'Scheduling error');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setShowForm(false);
    setUploadedMedia(null);
    setCaption('');
    setSelectedPlatforms(['instagram']);
    setScheduleDate('');
    setScheduleTime('');
    setEditingId(null);
  }

  async function deletePost(id) {
    const msg = lang === 'ar' ? 'هل أنت متأكد من حذف هذا المنشور؟' : 'Delete this post?';
    if (!confirm(msg)) return;
    try {
      await api.delete(`/content/scheduled/${id}`);
      showToast(lang === 'ar' ? 'تم الحذف' : 'Deleted');
      loadAll();
    } catch (err) {
      console.error(err);
    }
  }

  async function updateSchedule(id) {
    if (!scheduleDate || !scheduleTime) return;
    try {
      const scheduled_at = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
      await api.put(`/content/scheduled/${id}`, { scheduled_at, caption });
      showToast(lang === 'ar' ? 'تم التحديث' : 'Updated');
      setEditingId(null);
      setScheduleDate('');
      setScheduleTime('');
      setCaption('');
      loadAll();
    } catch (err) {
      console.error(err);
    }
  }

  function startEdit(post) {
    const d = new Date(post.scheduled_at);
    setEditingId(post.id);
    setScheduleDate(d.toISOString().slice(0, 10));
    setScheduleTime(d.toTimeString().slice(0, 5));
    setCaption(post.caption || '');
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

  return (
    <div>
      {toast && (
        <div style={{
          position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)',
          background: '#1e293b', color: '#fff', padding: '10px 24px', borderRadius: 10,
          fontSize: 14, fontWeight: 600, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          animation: 'fadeInToast 0.3s ease',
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
      `}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Calendar size={22} color="#fff" />
          </div>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
              {lang === 'ar' ? 'جدولة المحتوى' : 'Content Scheduler'}
            </h2>
            <p style={{ fontSize: 12, color: 'var(--text-lighter)', margin: 0 }}>
              {lang === 'ar' ? 'جدولة ونشر المحتوى على منصات التواصل الاجتماعي' : 'Schedule and publish content on social media'}
            </p>
          </div>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '10px 20px', borderRadius: 10, border: 'none',
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer',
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
              border: '1px solid var(--border-light)',
              borderInlineStart: `3px solid ${s.color}`,
              display: 'flex', alignItems: 'center', gap: 12,
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 8,
                background: s.color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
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
              {lang === 'ar' ? 'منشور جديد' : 'New Post'}
            </h3>
            <button onClick={resetForm} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-lighter)', padding: 4 }}>
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSchedule}>
            {/* File Upload */}
            {!uploadedMedia ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                style={{
                  border: `2px dashed ${dragOver ? 'var(--primary)' : 'var(--border-light)'}`,
                  borderRadius: 14, padding: '40px 20px', textAlign: 'center',
                  cursor: 'pointer', marginBottom: 20,
                  background: dragOver ? 'rgba(99,102,241,0.05)' : 'transparent',
                  transition: 'all 0.2s',
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,.mov,.mp4,.jpg,.jpeg,.png"
                  style={{ display: 'none' }}
                  onChange={e => handleFileSelect(e.target.files?.[0])}
                />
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
                  <div style={{
                    width: 64, height: 64, borderRadius: 10,
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Film size={28} color="#fff" />
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {uploadedMedia.originalName}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-lighter)', marginTop: 2 }}>
                    {uploadedMedia.mediaType === 'video' ? (lang === 'ar' ? 'فيديو' : 'Video') : (lang === 'ar' ? 'صورة' : 'Image')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadedMedia(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-lighter)', padding: 4 }}
                >
                  <X size={18} />
                </button>
              </div>
            )}

            {/* Caption */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>
                {lang === 'ar' ? 'الوصف / الكابشن' : 'Caption'}
              </label>
              <textarea
                value={caption}
                onChange={e => setCaption(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب وصف المنشور...' : 'Write your caption...'}
                rows={3}
                style={{
                  width: '100%', padding: '12px 14px', borderRadius: 10,
                  border: '1px solid var(--border-light)', background: 'var(--bg-card)',
                  fontSize: 14, color: 'var(--text)', resize: 'vertical', outline: 'none',
                  fontFamily: 'inherit', lineHeight: 1.6,
                }}
              />
            </div>

            {/* Platform Selection */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 8 }}>
                {lang === 'ar' ? 'المنصات' : 'Platforms'}
              </label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {PLATFORMS.map(p => {
                  const Icon = p.icon;
                  const selected = selectedPlatforms.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      className="platform-chip"
                      onClick={() => togglePlatform(p.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '8px 16px', borderRadius: 10,
                        border: `2px solid ${selected ? 'var(--primary)' : 'var(--border-light)'}`,
                        background: selected ? 'rgba(99,102,241,0.08)' : 'transparent',
                        opacity: selected ? 1 : 0.6,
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

            {/* Date & Time */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>
                  {lang === 'ar' ? 'التاريخ' : 'Date'}
                </label>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={e => setScheduleDate(e.target.value)}
                  min={new Date().toISOString().slice(0, 10)}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 10,
                    border: '1px solid var(--border-light)', background: 'var(--bg-card)',
                    fontSize: 14, color: 'var(--text)', outline: 'none',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 6 }}>
                  {lang === 'ar' ? 'الوقت' : 'Time'}
                </label>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={e => setScheduleTime(e.target.value)}
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 10,
                    border: '1px solid var(--border-light)', background: 'var(--bg-card)',
                    fontSize: 14, color: 'var(--text)', outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting || !uploadedMedia}
              style={{
                width: '100%', padding: '14px 20px', borderRadius: 12, border: 'none',
                background: submitting || !uploadedMedia ? '#94a3b8' : 'linear-gradient(135deg, #3b82f6, #6366f1)',
                color: '#fff', fontSize: 15, fontWeight: 700, cursor: submitting ? 'wait' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: submitting || !uploadedMedia ? 'none' : '0 4px 16px rgba(99,102,241,0.3)',
              }}
            >
              {submitting ? (
                <RefreshCw size={18} style={{ animation: 'spin 1s linear infinite' }} />
              ) : (
                <Send size={18} />
              )}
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
            <RefreshCw size={14} />
            {lang === 'ar' ? 'تحديث' : 'Refresh'}
          </button>
        </div>

        {posts.length === 0 ? (
          <div style={{
            background: 'var(--bg-card)', borderRadius: 14, border: '1px solid var(--border-light)',
            padding: '50px 20px', textAlign: 'center',
          }}>
            <Calendar size={40} style={{ color: 'var(--text-lighter)', opacity: 0.4, marginBottom: 10 }} />
            <p style={{ fontSize: 15, color: 'var(--text-lighter)', margin: 0 }}>
              {lang === 'ar' ? 'لا توجد منشورات مجدولة' : 'No scheduled posts'}
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-lighter)', margin: '6px 0 0', opacity: 0.7 }}>
              {lang === 'ar' ? 'اضغط "منشور جديد" لبدء الجدولة' : 'Click "New Post" to start scheduling'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {posts.map(post => {
              const sc = STATUS_CONFIG[post.status] || STATUS_CONFIG.scheduled;
              const isEditing = editingId === post.id;
              const platformList = (post.platforms || '').split(',').filter(Boolean);
              return (
                <div key={post.id} className="cs-card" style={{
                  background: 'var(--bg-card)', borderRadius: 14,
                  border: '1px solid var(--border-light)', overflow: 'hidden',
                }}>
                  <div style={{ padding: 16, display: 'flex', gap: 14 }}>
                    {/* Media Preview */}
                    <div style={{
                      width: 72, height: 72, borderRadius: 12, flexShrink: 0, overflow: 'hidden',
                      background: 'linear-gradient(135deg, #1e293b, #334155)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {post.media_type === 'image' && post.media_url ? (
                        <img src={post.media_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Film size={28} color="#94a3b8" />
                      )}
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                        {/* Status badge */}
                        <span style={{
                          fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 8,
                          background: sc.colorBg, color: sc.color,
                          display: 'flex', alignItems: 'center', gap: 4,
                        }}>
                          {post.status === 'published' && <CheckCircle2 size={12} />}
                          {post.status === 'failed' && <XCircle size={12} />}
                          {post.status === 'publishing' && <RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} />}
                          {lang === 'ar' ? sc.labelAr : sc.labelEn}
                        </span>
                        {post.status === 'scheduled' && (
                          <span style={{ fontSize: 11, color: '#f59e0b', fontWeight: 600 }}>
                            {timeUntil(post.scheduled_at, lang)}
                          </span>
                        )}
                      </div>

                      {/* Caption */}
                      {post.caption && (
                        <p style={{
                          fontSize: 13, color: 'var(--text)', margin: '0 0 8px', lineHeight: 1.5,
                          overflow: 'hidden', textOverflow: 'ellipsis',
                          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                        }}>
                          {post.caption}
                        </p>
                      )}

                      {/* Platform icons + time */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {platformList.map(p => {
                            const pf = PLATFORMS.find(x => x.id === p);
                            if (!pf) return null;
                            const PIcon = pf.icon;
                            return <PIcon key={p} size={18} />;
                          })}
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--text-lighter)' }}>
                          <Clock size={11} style={{ verticalAlign: 'middle', marginInlineEnd: 3 }} />
                          {formatScheduledDate(post.scheduled_at, lang)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Edit panel */}
                  {isEditing && (
                    <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-light)', background: 'rgba(99,102,241,0.03)' }}>
                      <div style={{ marginBottom: 10 }}>
                        <textarea
                          value={caption}
                          onChange={e => setCaption(e.target.value)}
                          rows={2}
                          placeholder={lang === 'ar' ? 'الوصف...' : 'Caption...'}
                          style={{
                            width: '100%', padding: '8px 12px', borderRadius: 8,
                            border: '1px solid var(--border-light)', fontSize: 13,
                            color: 'var(--text)', background: 'var(--bg-card)', outline: 'none',
                            fontFamily: 'inherit', resize: 'none',
                          }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                        <input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)}
                          style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-light)', fontSize: 13, color: 'var(--text)', background: 'var(--bg-card)', outline: 'none' }} />
                        <input type="time" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)}
                          style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-light)', fontSize: 13, color: 'var(--text)', background: 'var(--bg-card)', outline: 'none' }} />
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => updateSchedule(post.id)} style={{
                          flex: 1, padding: '8px', borderRadius: 8, border: 'none',
                          background: 'var(--primary)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer',
                        }}>
                          {lang === 'ar' ? 'حفظ' : 'Save'}
                        </button>
                        <button onClick={() => { setEditingId(null); setCaption(''); }} style={{
                          padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border-light)',
                          background: 'transparent', color: 'var(--text-light)', fontSize: 13, cursor: 'pointer',
                        }}>
                          {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {post.status === 'scheduled' && !isEditing && (
                    <div style={{
                      padding: '8px 16px', borderTop: '1px solid var(--border-light)',
                      display: 'flex', gap: 8, justifyContent: 'flex-end',
                    }}>
                      <button onClick={() => startEdit(post)} style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 6,
                        border: '1px solid var(--border-light)', background: 'transparent',
                        color: 'var(--text-light)', cursor: 'pointer',
                      }}>
                        <Edit3 size={13} />
                        {lang === 'ar' ? 'تعديل' : 'Edit'}
                      </button>
                      <button onClick={() => deletePost(post.id)} style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 6,
                        border: '1px solid #fecaca', background: 'transparent',
                        color: '#ef4444', cursor: 'pointer',
                      }}>
                        <Trash2 size={13} />
                        {lang === 'ar' ? 'حذف' : 'Delete'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Connection Notice */}
      <div style={{
        background: 'linear-gradient(135deg, #fef3c7, #fef9c3)', borderRadius: 14,
        padding: '16px 20px', marginTop: 20,
        border: '1px solid #fcd34d', display: 'flex', alignItems: 'flex-start', gap: 12,
      }}>
        <Clock size={22} style={{ color: '#d97706', flexShrink: 0, marginTop: 2 }} />
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#92400e' }}>
            {lang === 'ar' ? 'في انتظار ربط الحسابات' : 'Waiting for account connection'}
          </div>
          <div style={{ fontSize: 12, color: '#a16207', marginTop: 4, lineHeight: 1.6 }}>
            {lang === 'ar'
              ? 'النشر التلقائي يحتاج ربط حسابات التواصل الاجتماعي (Facebook, Instagram, TikTok). الجدولة تعمل الآن — أول ما يتم الربط، المنشورات هتتنشر تلقائي في مواعيدها.'
              : 'Auto-publishing requires connecting your social media accounts. Scheduling works now — once connected, posts will be published automatically on time.'}
          </div>
        </div>
      </div>
    </div>
  );
}
