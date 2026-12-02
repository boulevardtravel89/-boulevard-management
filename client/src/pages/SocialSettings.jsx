import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import {
  Link2, Unlink, Settings, RefreshCw, Shield, Eye, EyeOff,
  CheckCircle2, XCircle, AlertTriangle, ChevronDown, ChevronUp,
  User, Building2, ExternalLink, Key, Save, Trash2
} from 'lucide-react';

const InstagramIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <defs><radialGradient id="igr1ss" cx="30%" cy="107%" r="1.5" fx="30%" fy="107%"><stop offset="0%" stopColor="#FED576"/><stop offset="8%" stopColor="#F6D365"/><stop offset="26%" stopColor="#F47A37"/><stop offset="45%" stopColor="#E1326C"/><stop offset="65%" stopColor="#C13584"/><stop offset="100%" stopColor="#6228D7"/></radialGradient></defs>
    <rect width="48" height="48" rx="11" fill="url(#igr1ss)"/>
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
    <path d="M33.5 17.5c-1.5-1-2.5-2.7-2.5-4.5h-4v19c0 2.2-1.8 4-4 4s-4-1.8-4-4 1.8-4 4-4c.4 0 .8.1 1.2.2v-4.1c-.4-.1-.8-.1-1.2-.1-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8V24c1.5 1 3.2 1.5 5 1.5v-4c-1.1 0-2.1-.3-3-1z" fill="url(#tiktok_grad_ss)" opacity="0.6"/>
    <defs><linearGradient id="tiktok_grad_ss" x1="15" y1="13" x2="35" y2="40"><stop stopColor="#25F4EE"/><stop offset="1" stopColor="#FE2C55"/></linearGradient></defs>
  </svg>
);

const WhatsAppIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <rect width="48" height="48" rx="11" fill="#25D366"/>
    <path d="M24 10c-7.73 0-14 6.27-14 14 0 2.47.65 4.87 1.88 6.98L10 38l7.2-1.88A13.94 13.94 0 0024 38c7.73 0 14-6.27 14-14s-6.27-14-14-14zm0 25.6c-2.13 0-4.22-.57-6.05-1.65l-.43-.26-4.5 1.18 1.2-4.38-.28-.45A11.56 11.56 0 0112.4 24c0-6.4 5.2-11.6 11.6-11.6S35.6 17.6 35.6 24 30.4 35.6 24 35.6zm6.36-8.68c-.35-.17-2.07-1.02-2.39-1.14-.32-.11-.55-.17-.78.18-.23.35-.9 1.14-1.1 1.37-.2.23-.41.26-.76.09-.35-.18-1.48-.55-2.82-1.74-1.04-.93-1.75-2.08-1.95-2.43-.2-.35-.02-.54.15-.71.16-.16.35-.41.53-.62.17-.2.23-.35.35-.58.12-.23.06-.44-.03-.61-.09-.18-.78-1.88-1.07-2.57-.28-.67-.57-.58-.78-.59h-.67c-.23 0-.6.09-.92.44-.32.35-1.21 1.18-1.21 2.88s1.24 3.34 1.41 3.57c.18.23 2.44 3.73 5.92 5.23.83.36 1.47.57 1.98.73.83.26 1.59.23 2.19.14.67-.1 2.07-.84 2.36-1.66.29-.82.29-1.52.2-1.66-.08-.15-.32-.23-.67-.41z" fill="#fff"/>
  </svg>
);

const PLATFORMS = {
  instagram: { name: 'Instagram', icon: InstagramIcon, color: '#E1326C', gradient: 'linear-gradient(135deg, #F47A37, #E1326C, #C13584)' },
  facebook: { name: 'Facebook', icon: FacebookIcon, color: '#1877F2', gradient: 'linear-gradient(135deg, #1877F2, #0C5DC7)' },
  tiktok: { name: 'TikTok', icon: TikTokIcon, color: '#010101', gradient: 'linear-gradient(135deg, #25F4EE, #FE2C55)' },
  whatsapp: { name: 'WhatsApp', icon: WhatsAppIcon, color: '#25D366', gradient: 'linear-gradient(135deg, #25D366, #128C7E)' },
};

const CHANNELS = {
  personal: {
    nameAr: 'محمد صلاح', nameEn: 'Mohamed Salah',
    subtitleAr: 'الحساب الشخصي', subtitleEn: 'Personal Account',
    icon: User, gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    platforms: ['instagram', 'facebook', 'tiktok'],
  },
  business: {
    nameAr: 'بوليڤارد للرحلات', nameEn: 'Boulevard Travels',
    subtitleAr: 'حساب الشركة', subtitleEn: 'Business Account',
    icon: Building2, gradient: 'linear-gradient(135deg, #3b82f6, #0ea5e9)',
    platforms: ['instagram', 'facebook', 'tiktok', 'whatsapp'],
  },
};

const STATUS_MAP = {
  connected: { color: '#22c55e', bg: '#22c55e15', labelAr: 'متصل', labelEn: 'Connected', icon: CheckCircle2 },
  disconnected: { color: '#94a3b8', bg: '#94a3b815', labelAr: 'غير متصل', labelEn: 'Disconnected', icon: XCircle },
  expired: { color: '#f59e0b', bg: '#f59e0b15', labelAr: 'منتهي الصلاحية', labelEn: 'Expired', icon: AlertTriangle },
  error: { color: '#ef4444', bg: '#ef444415', labelAr: 'خطأ', labelEn: 'Error', icon: XCircle },
};

export default function SocialSettings() {
  const { lang } = useLanguage();
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeChannel, setActiveChannel] = useState('personal');
  const [expandedPlatform, setExpandedPlatform] = useState(null);
  const [formData, setFormData] = useState({});
  const [showSecrets, setShowSecrets] = useState({});
  const [saving, setSaving] = useState(null);
  const [toast, setToast] = useState(null);

  const loadConnections = useCallback(async () => {
    try {
      const data = await api.get('/social-settings');
      setConnections(data.connections || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadConnections(); }, [loadConnections]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function getConnection(channel, platform) {
    return connections.find(c => c.channel === channel && c.platform === platform);
  }

  function toggleExpand(platform) {
    if (expandedPlatform === platform) {
      setExpandedPlatform(null);
      setFormData({});
    } else {
      setExpandedPlatform(platform);
      const conn = getConnection(activeChannel, platform);
      setFormData({
        app_id: conn?.app_id || '',
        app_secret: '',
        access_token: '',
        page_id: conn?.page_id || '',
        page_name: conn?.page_name || '',
        instagram_id: conn?.instagram_id || '',
        instagram_username: conn?.instagram_username || '',
      });
    }
  }

  async function handleSave(platform) {
    setSaving(platform);
    try {
      await api.post('/social-settings', {
        channel: activeChannel,
        platform,
        ...formData,
        app_secret: formData.app_secret || undefined,
        access_token: formData.access_token || undefined,
      });
      showToast(lang === 'ar' ? 'تم الحفظ بنجاح' : 'Saved successfully');
      setExpandedPlatform(null);
      setFormData({});
      loadConnections();
    } catch (err) {
      showToast(lang === 'ar' ? 'خطأ في الحفظ' : 'Save error');
    } finally {
      setSaving(null);
    }
  }

  async function handleDisconnect(id) {
    const msg = lang === 'ar' ? 'هل تريد فصل هذا الربط؟' : 'Disconnect this connection?';
    if (!confirm(msg)) return;
    try {
      await api.post(`/social-settings/${id}/disconnect`);
      showToast(lang === 'ar' ? 'تم فصل الربط' : 'Disconnected');
      loadConnections();
    } catch (err) {
      showToast(lang === 'ar' ? 'خطأ في فصل الربط' : 'Disconnect error');
    }
  }

  function getFieldsForPlatform(platform) {
    const common = [
      { key: 'app_id', labelAr: 'App ID', labelEn: 'App ID', type: 'text' },
      { key: 'app_secret', labelAr: 'App Secret', labelEn: 'App Secret', type: 'secret' },
      { key: 'access_token', labelAr: 'Access Token', labelEn: 'Access Token', type: 'secret' },
    ];
    if (platform === 'instagram') {
      return [...common,
        { key: 'instagram_username', labelAr: 'اسم حساب Instagram', labelEn: 'Instagram Username', type: 'text' },
        { key: 'instagram_id', labelAr: 'Instagram Business ID', labelEn: 'Instagram Business ID', type: 'text' },
        { key: 'page_id', labelAr: 'Facebook Page ID', labelEn: 'Facebook Page ID', type: 'text' },
        { key: 'page_name', labelAr: 'اسم الصفحة', labelEn: 'Page Name', type: 'text' },
      ];
    }
    if (platform === 'facebook') {
      return [...common,
        { key: 'page_id', labelAr: 'Page ID', labelEn: 'Page ID', type: 'text' },
        { key: 'page_name', labelAr: 'اسم الصفحة', labelEn: 'Page Name', type: 'text' },
      ];
    }
    if (platform === 'whatsapp') {
      return [...common,
        { key: 'page_id', labelAr: 'Phone Number ID', labelEn: 'Phone Number ID', type: 'text' },
      ];
    }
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

  const channelConfig = CHANNELS[activeChannel];
  const channelPlatforms = channelConfig.platforms;
  const connectedCount = channelPlatforms.filter(p => getConnection(activeChannel, p)?.status === 'connected').length;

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
        .ss-platform-card { transition: all 0.2s; }
        .ss-platform-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.08) !important; }
        .ss-channel-btn { transition: all 0.2s; cursor: pointer; }
        .ss-channel-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 24px rgba(0,0,0,0.12) !important; }
      `}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10,
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Link2 size={22} color="#fff" />
        </div>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
            {lang === 'ar' ? 'ربط السوشيال ميديا' : 'Social Media Connections'}
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text-lighter)', margin: 0 }}>
            {lang === 'ar' ? 'إعدادات ربط حسابات التواصل الاجتماعي بالـ API' : 'Configure social media API connections'}
          </p>
        </div>
      </div>

      {/* Channel Selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
        {Object.entries(CHANNELS).map(([key, ch]) => {
          const isActive = activeChannel === key;
          const Icon = ch.icon;
          const chConnected = ch.platforms.filter(p => getConnection(key, p)?.status === 'connected').length;
          return (
            <div
              key={key}
              className="ss-channel-btn"
              onClick={() => { setActiveChannel(key); setExpandedPlatform(null); }}
              style={{
                background: isActive ? ch.gradient : 'var(--bg-card)',
                borderRadius: 14, padding: '16px 18px',
                border: isActive ? '2px solid transparent' : '2px solid var(--border-light)',
                boxShadow: isActive ? '0 4px 20px rgba(99,102,241,0.25)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--bg-hover)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={20} style={{ color: isActive ? '#fff' : 'var(--text)' }} />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: isActive ? '#fff' : 'var(--text)' }}>
                    {lang === 'ar' ? ch.nameAr : ch.nameEn}
                  </div>
                  <div style={{ fontSize: 11, color: isActive ? 'rgba(255,255,255,0.7)' : 'var(--text-lighter)' }}>
                    {lang === 'ar' ? ch.subtitleAr : ch.subtitleEn}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {ch.platforms.map(p => {
                  const PIcon = PLATFORMS[p].icon;
                  return <PIcon key={p} size={16} />;
                })}
                <span style={{
                  fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
                  background: isActive ? 'rgba(255,255,255,0.2)' : '#94a3b815',
                  color: isActive ? '#fff' : 'var(--text-lighter)',
                  marginInlineStart: 'auto',
                }}>
                  {chConnected}/{ch.platforms.length} {lang === 'ar' ? 'متصل' : 'connected'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stats bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16, padding: '12px 18px',
        background: 'var(--bg-card)', borderRadius: 12, marginBottom: 20,
        border: '1px solid var(--border-light)',
      }}>
        <Shield size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
        <div style={{ fontSize: 13, color: 'var(--text-light)' }}>
          {lang === 'ar'
            ? `${connectedCount} من ${channelPlatforms.length} منصات متصلة لـ ${channelConfig.nameAr}`
            : `${connectedCount} of ${channelPlatforms.length} platforms connected for ${channelConfig.nameEn}`}
        </div>
      </div>

      {/* Platform Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {channelPlatforms.map(platformKey => {
          const platform = PLATFORMS[platformKey];
          const conn = getConnection(activeChannel, platformKey);
          const status = STATUS_MAP[conn?.status || 'disconnected'];
          const StatusIcon = status.icon;
          const isExpanded = expandedPlatform === platformKey;
          const fields = getFieldsForPlatform(platformKey);

          return (
            <div key={platformKey} className="ss-platform-card" style={{
              background: 'var(--bg-card)', borderRadius: 14,
              border: `1px solid ${conn?.status === 'connected' ? '#22c55e40' : 'var(--border-light)'}`,
              overflow: 'hidden',
            }}>
              {/* Platform header */}
              <div
                onClick={() => toggleExpand(platformKey)}
                style={{
                  padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14,
                  cursor: 'pointer',
                }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                  background: platform.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: `0 2px 10px ${platform.color}30`,
                }}>
                  <platform.icon size={24} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{platform.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6,
                      background: status.bg, color: status.color,
                    }}>
                      <StatusIcon size={11} />
                      {lang === 'ar' ? status.labelAr : status.labelEn}
                    </span>
                    {conn?.instagram_username && (
                      <span style={{ fontSize: 11, color: 'var(--text-lighter)' }}>@{conn.instagram_username}</span>
                    )}
                    {conn?.page_name && !conn?.instagram_username && (
                      <span style={{ fontSize: 11, color: 'var(--text-lighter)' }}>{conn.page_name}</span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {conn?.status === 'connected' && (
                    <button
                      onClick={e => { e.stopPropagation(); handleDisconnect(conn.id); }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px',
                        borderRadius: 6, border: '1px solid #fecaca', background: 'transparent',
                        color: '#ef4444', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                      }}
                    >
                      <Unlink size={12} />
                      {lang === 'ar' ? 'فصل' : 'Disconnect'}
                    </button>
                  )}
                  {isExpanded ? <ChevronUp size={18} style={{ color: 'var(--text-lighter)' }} /> : <ChevronDown size={18} style={{ color: 'var(--text-lighter)' }} />}
                </div>
              </div>

              {/* Expanded settings */}
              {isExpanded && (
                <div style={{
                  padding: '0 18px 18px', borderTop: '1px solid var(--border-light)',
                  paddingTop: 16,
                }}>
                  {/* Guide */}
                  <div style={{
                    background: 'rgba(99,102,241,0.05)', borderRadius: 10, padding: '12px 14px',
                    marginBottom: 16, fontSize: 12, color: 'var(--text-light)', lineHeight: 1.7,
                  }}>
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

                  {/* Fields */}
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
                              width: '100%', padding: '10px 14px',
                              paddingInlineEnd: field.type === 'secret' ? 40 : 14,
                              borderRadius: 8, border: '1px solid var(--border-light)',
                              background: 'var(--bg-card)', fontSize: 13, color: 'var(--text)',
                              outline: 'none', fontFamily: 'monospace',
                            }}
                          />
                          {field.type === 'secret' && (
                            <button
                              type="button"
                              onClick={() => setShowSecrets(prev => ({ ...prev, [field.key]: !prev[field.key] }))}
                              style={{
                                position: 'absolute', top: '50%', insetInlineEnd: 10,
                                transform: 'translateY(-50%)', background: 'none', border: 'none',
                                cursor: 'pointer', color: 'var(--text-lighter)', padding: 2,
                              }}
                            >
                              {showSecrets[field.key] ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                    <button
                      onClick={() => handleSave(platformKey)}
                      disabled={saving === platformKey}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        padding: '10px 16px', borderRadius: 8, border: 'none',
                        background: saving === platformKey ? '#94a3b8' : 'var(--primary)',
                        color: '#fff', fontSize: 13, fontWeight: 600, cursor: saving ? 'wait' : 'pointer',
                      }}
                    >
                      {saving === platformKey ? (
                        <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} />
                      ) : (
                        <Save size={14} />
                      )}
                      {lang === 'ar' ? 'حفظ' : 'Save'}
                    </button>
                    <button
                      onClick={() => { setExpandedPlatform(null); setFormData({}); }}
                      style={{
                        padding: '10px 16px', borderRadius: 8,
                        border: '1px solid var(--border-light)', background: 'transparent',
                        color: 'var(--text-light)', fontSize: 13, cursor: 'pointer',
                      }}
                    >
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
      <div style={{
        background: 'linear-gradient(135deg, #eff6ff, #eef2ff)', borderRadius: 14,
        padding: '16px 20px', marginTop: 24,
        border: '1px solid #c7d2fe',
      }}>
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
    </div>
  );
}
