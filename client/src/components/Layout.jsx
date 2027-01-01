import { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { LayoutDashboard, Users, UserCheck, CalendarClock, MessageCircle, LogOut, Menu, X, Bell, Globe, Calculator, Fingerprint, Settings, Download, Inbox, Zap, CalendarCheck, Wallet, Banknote, Eye, Database, List, Receipt, Calendar } from 'lucide-react';
import { api } from '../utils/api';
import { useYear } from '../contexts/YearContext';
import PullToRefresh from './PullToRefresh';
import ToastNotification from './ToastNotification';

export default function Layout() {
  const { user, logout } = useAuth();
  const { notifications, clearAllNotifications, triggerRefresh, toasts, dismissToast, sendReply, unreadCounts, readNotifIds, markNotifRead } = useSocket();
  const { t, lang, toggleLang, isRTL } = useLanguage();
  const { selectedYear, setSelectedYear, currentYear } = useYear();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showBioBanner, setShowBioBanner] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setShowNotifs(false);
  }, [location.pathname]);

  useEffect(() => {
    checkBiometricBanner();

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (!isStandalone && !localStorage.getItem('boulevard_install_dismissed')) {
      const handler = (e) => {
        e.preventDefault();
        setInstallPrompt(e);
        setShowInstallBanner(true);
      };
      window.addEventListener('beforeinstallprompt', handler);
      return () => window.removeEventListener('beforeinstallprompt', handler);
    }
  }, []);

  async function checkBiometricBanner() {
    if (!window.PublicKeyCredential) return;
    if (localStorage.getItem('boulevard_bio_dismissed')) return;
    try {
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (!available) return;
      const { hasCredentials } = await api.get('/webauthn/has-credentials');
      if (!hasCredentials) setShowBioBanner(true);
    } catch {}
  }

  function dismissBioBanner() {
    localStorage.setItem('boulevard_bio_dismissed', '1');
    setShowBioBanner(false);
  }

  async function handleInstall() {
    if (!installPrompt) return;
    installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === 'accepted') {
      setShowInstallBanner(false);
      setInstallPrompt(null);
    }
  }

  function dismissInstallBanner() {
    localStorage.setItem('boulevard_install_dismissed', '1');
    setShowInstallBanner(false);
  }

  const NAV_ITEMS = {
    owner: [
      { path: '/', label: t('home'), icon: LayoutDashboard },
      { path: '/clients', label: t('clients'), icon: Users },
      { path: '/inbox', label: lang === 'ar' ? 'صندوق الرسائل' : 'Inbox', icon: Inbox },
      { path: '/followups', label: t('followups'), icon: CalendarClock },
      { path: '/accounts', label: t('accounts'), icon: Calculator },
      { path: '/team', label: t('team'), icon: UserCheck },
      { path: '/chat', label: t('chat'), icon: MessageCircle },
      { path: '/client-registry', label: lang === 'ar' ? 'سجل العملاء' : 'Client Registry', icon: Database },
      { path: '/spy-chat', label: lang === 'ar' ? 'مراقبة الشات' : 'Monitor Chat', icon: Eye },
      { path: '/automations', label: t('automation'), icon: Zap },
      { path: '/payments', label: lang === 'ar' ? 'المدفوعات' : 'Payments', icon: Banknote },
      { path: '/cashier', label: lang === 'ar' ? 'الكاشير' : 'Cashier', icon: Wallet },
      { path: '/content', label: t('content_scheduler'), icon: CalendarCheck },
      { path: '/price-list', label: lang === 'ar' ? 'أسعار الخدمات' : 'Service Prices', icon: List },
      { path: '/receipts', label: lang === 'ar' ? 'الإيصالات اليومية' : 'Daily Receipts', icon: Receipt },
      { path: '/settings', label: t('settings'), icon: Settings },
    ],
    moderator: [
      { path: '/', label: t('home'), icon: LayoutDashboard },
      { path: '/inbox', label: lang === 'ar' ? 'صندوق الرسائل' : 'Inbox', icon: Inbox },
      { path: '/chat', label: t('chat'), icon: MessageCircle },
      { path: '/price-list', label: lang === 'ar' ? 'أسعار الخدمات' : 'Service Prices', icon: List },
      { path: '/settings', label: t('settings'), icon: Settings },
    ],
    sales: [
      { path: '/', label: t('home'), icon: LayoutDashboard },
      { path: '/clients', label: t('my_clients'), icon: Users },
      { path: '/inbox', label: lang === 'ar' ? 'صندوق الرسائل' : 'Inbox', icon: Inbox },
      { path: '/followups', label: t('followups'), icon: CalendarClock },
      { path: '/accounts', label: t('accounts'), icon: Calculator },
      { path: '/chat', label: t('chat'), icon: MessageCircle },
      { path: '/price-list', label: lang === 'ar' ? 'أسعار الخدمات' : 'Service Prices', icon: List },
      { path: '/settings', label: t('settings'), icon: Settings },
    ],
  };

  const PAGE_TITLES = {
    '/': t('home'),
    '/clients': t('clients'),
    '/clients/new': t('add_new_client'),
    '/followups': t('followups'),
    '/chat': t('chat'),
    '/team': t('team_title'),
    '/accounts': t('accounts'),
    '/inbox': lang === 'ar' ? 'صندوق الرسائل' : 'Inbox',
    '/automations': t('automation'),
    '/payments': lang === 'ar' ? 'المدفوعات' : 'Payments',
    '/cashier': lang === 'ar' ? 'الكاشير' : 'Cashier',
    '/content': t('content_scheduler'),
    '/price-list': lang === 'ar' ? 'أسعار الخدمات' : 'Service Prices',
    '/receipts': lang === 'ar' ? 'الإيصالات اليومية' : 'Daily Receipts',
    '/settings': t('settings'),
  };

  const navItems = NAV_ITEMS[user?.role] || NAV_ITEMS.sales;
  const pageTitle = PAGE_TITLES[location.pathname] || t('company_name');
  const unreadNotifs = notifications.filter(n => !readNotifIds.has(n.id)).length;

  const handleNav = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2) || '?';
  const roleLabel = user?.role === 'owner' ? t('owner') : user?.role === 'moderator' ? t('moderator') : t('sales');

  return (
    <div className="app-layout">
      <div className={`sidebar-overlay ${sidebarOpen ? 'show' : ''}`} onClick={() => setSidebarOpen(false)} />
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src="/logo.png" alt="Boulevard Travels" style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8 }} />
              <div>
                <div className="sidebar-logo">{lang === 'ar' ? 'بوليڤارد للرحلات' : 'Boulevard Travels'}</div>
                <div className="sidebar-logo-sub">{lang === 'ar' ? 'Boulevard Travels' : 'Management System'}</div>
              </div>
            </div>
            <button className="mobile-menu-btn" onClick={() => setSidebarOpen(false)} style={{ color: '#fff' }}>
              <X size={20} />
            </button>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path ||
              (item.path !== '/' && location.pathname.startsWith(item.path));
            return (
              <button key={item.path} className={`nav-item ${isActive ? 'active' : ''}`} onClick={() => handleNav(item.path)}>
                <Icon size={20} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="avatar" style={{ background: user?.avatar_color || '#6366f1' }}>
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
            <div style={{ fontSize: 12, opacity: 0.6 }}>{roleLabel}</div>
          </div>
          <button className="btn-ghost" onClick={toggleLang} style={{ color: '#94a3b8', padding: 6 }} title={t('language')}>
            <Globe size={18} />
          </button>
          <button className="btn-ghost" onClick={handleLogout} style={{ color: '#E25B5B', padding: 6 }} title={t('logout')}>
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="mobile-menu-btn" onClick={() => setSidebarOpen(true)}>
              <Menu size={22} />
            </button>
            <h1 className="topbar-title">{pageTitle}</h1>
          </div>

          <div className="topbar-actions">
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(Number(e.target.value))}
              style={{
                fontSize: 13, fontWeight: 700, color: '#fff', padding: '4px 8px',
                borderRadius: 8, border: 'none', cursor: 'pointer', appearance: 'none',
                WebkitAppearance: 'none', textAlign: 'center', minWidth: 62,
                background: selectedYear === currentYear
                  ? 'linear-gradient(135deg, #4F7CAC, #3B6A9A)'
                  : 'linear-gradient(135deg, #E8B931, #D4A517)',
              }}
            >
              <option value={currentYear}>{currentYear}</option>
              <option value={currentYear - 1}>{currentYear - 1}</option>
            </select>
            <button className="btn-ghost" onClick={toggleLang} style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)', padding: '4px 10px', borderRadius: 6, border: '1px solid var(--primary)', background: 'transparent', cursor: 'pointer' }}>
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            <div className="notification-bell" onClick={() => setShowNotifs(!showNotifs)}>
              <Bell size={20} />
              {unreadNotifs > 0 && <span className="bell-badge">{unreadNotifs > 99 ? '99+' : unreadNotifs}</span>}
            </div>

            {showNotifs && (
              <>
                <div onClick={() => setShowNotifs(false)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 199 }} />
                <div style={{
                  position: 'absolute', top: 56, [isRTL ? 'left' : 'right']: 8, background: '#fff',
                  borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                  width: 'min(320px, calc(100vw - 24px))', maxHeight: 400, overflow: 'auto', zIndex: 200,
                  border: '1px solid var(--border-light)'
                }}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{t('notifications')}</span>
                    {user?.role === 'owner' && notifications.length > 0 && (
                      <button className="btn btn-ghost btn-sm" onClick={() => { clearAllNotifications(); setShowNotifs(false); }}>{t('clear_all')}</button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-lighter)', fontSize: 13 }}>
                      {lang === 'ar' ? 'لا توجد إشعارات' : 'No notifications'}
                    </div>
                  ) : (
                    [...notifications].reverse().map(n => {
                      const isRead = readNotifIds.has(n.id);
                      return (
                        <div key={n.id}
                          onClick={() => {
                            markNotifRead(n.id);
                            if (n.type === 'message') navigate(`/chat/${n.data.sender_id}`);
                            else if (n.type === 'group_message') navigate('/chat/group');
                            else if (n.type === 'followup' || n.type === 'followup_all') navigate('/followups');
                            else if (n.type === 'message_notif') navigate('/chat');
                            setShowNotifs(false);
                          }}
                          style={{
                            padding: '10px 16px', borderBottom: '1px solid var(--border-light)', fontSize: 13,
                            cursor: 'pointer',
                            fontWeight: isRead ? 400 : 700,
                            opacity: isRead ? 0.5 : 1,
                            background: isRead ? 'transparent' : 'rgba(79, 124, 172, 0.04)',
                            transition: 'opacity 0.2s, background 0.2s',
                          }}
                        >
                          {n.type === 'message' && <span>{t('new_message_from')} {n.data.sender_name}</span>}
                          {n.type === 'group_message' && <span>{lang === 'ar' ? 'رسالة جروب من' : 'Group message from'} {n.data.sender_name}</span>}
                          {n.type === 'followup' && <span>{t('you_have')} {n.data.count} {t('followups_required')}</span>}
                          {n.type === 'followup_all' && <span>{t('team_followup_alert')}</span>}
                          {n.type === 'message_notif' && <span>{t('message_from')} {n.data.from}</span>}
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        <div className="page-content">
          {(location.pathname.startsWith('/chat') || location.pathname.startsWith('/cashier') || location.pathname.startsWith('/spy-chat')) ? <Outlet /> : (
          <PullToRefresh onRefresh={() => { window.location.reload(); return new Promise(r => setTimeout(r, 1000)); }}>
          {showInstallBanner && (
            <div style={{ background: 'linear-gradient(135deg, #1E2A3A 0%, #2D3F54 100%)', borderRadius: 12, padding: '14px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #3D5068' }}>
              <Download size={28} style={{ color: '#4FC3F7', flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: '#fff' }}>
                  {lang === 'ar' ? 'ثبّت التطبيق على جهازك' : 'Install the app on your device'}
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                  {lang === 'ar' ? 'افتح بسرعة من الشاشة الرئيسية' : 'Quick access from your home screen'}
                </div>
              </div>
              <button className="btn btn-sm" onClick={handleInstall}
                style={{ background: '#4FC3F7', color: '#1E2A3A', border: 'none', fontWeight: 700, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Download size={14} />
                {lang === 'ar' ? 'تثبيت' : 'Install'}
              </button>
              <button className="btn btn-ghost btn-sm" onClick={dismissInstallBanner} style={{ padding: 4, fontSize: 18, lineHeight: 1, color: '#94A3B8' }}>✕</button>
            </div>
          )}
          {showBioBanner && (
            <div style={{ background: 'linear-gradient(135deg, var(--primary-lighter) 0%, #EBF4FF 100%)', borderRadius: 12, padding: '14px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, border: '1px solid var(--primary-light)' }}>
              <Fingerprint size={28} style={{ color: 'var(--primary)', flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>
                  {lang === 'ar' ? 'فعّل البصمة للدخول السريع' : 'Enable biometrics for quick login'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
                  {lang === 'ar' ? 'ادخل بالبصمة بدل الإيميل والباسورد' : 'Login with biometrics instead of email and password'}
                </div>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => { dismissBioBanner(); navigate('/settings'); }} style={{ whiteSpace: 'nowrap' }}>
                {lang === 'ar' ? 'فعّل' : 'Enable'}
              </button>
              <button className="btn btn-ghost btn-sm" onClick={dismissBioBanner} style={{ padding: 4, fontSize: 18, lineHeight: 1 }}>✕</button>
            </div>
          )}
          <Outlet />
          </PullToRefresh>
          )}
        </div>

        {/* Toast Notifications */}
        <ToastNotification toasts={toasts} onDismiss={dismissToast} onReply={sendReply} />

        {/* Bottom Navigation - Glass */}
        <nav className="bottom-nav" dir="ltr">
          <div className="bottom-nav-items">
            {[
              { path: '/', label: lang === 'ar' ? 'الرئيسية' : 'Home', icon: LayoutDashboard, badge: 0 },
              { path: '/clients', label: lang === 'ar' ? 'العملاء' : 'Clients', icon: Users, badge: 0 },
              { path: '/inbox', label: lang === 'ar' ? 'الرسائل' : 'Messages', icon: Inbox, badge: (unreadCounts?.inbox || 0) + (unreadCounts?.chat || 0) },
              { path: '/followups', label: lang === 'ar' ? 'المتابعات' : 'Follow-ups', icon: CalendarClock, badge: unreadCounts?.followups || 0 },
              ...(user?.role === 'owner' ? [{ path: '/team', label: lang === 'ar' ? 'الفريق' : 'Team', icon: UserCheck, badge: 0 }] : []),
            ].map(item => {
              const Icon = item.icon;
              const isActive = item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  className={`bottom-nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <div style={{ position: 'relative' }}>
                    <Icon size={22} strokeWidth={isActive ? 2.5 : 1.8} />
                    {item.badge > 0 && (
                      <span style={{
                        position: 'absolute', top: -6, right: -10,
                        background: '#E25B5B', color: '#fff',
                        fontSize: 9, fontWeight: 800, lineHeight: 1,
                        minWidth: 16, height: 16, borderRadius: 10,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        padding: '0 4px', border: '2px solid rgba(255,255,255,0.9)',
                        boxShadow: '0 1px 4px rgba(226,91,91,0.4)',
                      }}>
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </div>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
