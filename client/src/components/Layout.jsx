import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { LayoutDashboard, Users, UserCheck, CalendarClock, MessageCircle, LogOut, Menu, X, Bell, Globe, Calculator } from 'lucide-react';

export default function Layout() {
  const { user, logout } = useAuth();
  const { notifications, clearAllNotifications } = useSocket();
  const { t, lang, toggleLang, isRTL } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const NAV_ITEMS = {
    owner: [
      { path: '/', label: t('home'), icon: LayoutDashboard },
      { path: '/clients', label: t('clients'), icon: Users },
      { path: '/followups', label: t('followups'), icon: CalendarClock },
      { path: '/accounts', label: t('accounts'), icon: Calculator },
      { path: '/team', label: t('team'), icon: UserCheck },
      { path: '/chat', label: t('chat'), icon: MessageCircle },
    ],
    moderator: [
      { path: '/', label: t('home'), icon: LayoutDashboard },
      { path: '/chat', label: t('chat'), icon: MessageCircle },
    ],
    sales: [
      { path: '/', label: t('home'), icon: LayoutDashboard },
      { path: '/clients', label: t('my_clients'), icon: Users },
      { path: '/followups', label: t('followups'), icon: CalendarClock },
      { path: '/accounts', label: t('accounts'), icon: Calculator },
      { path: '/chat', label: t('chat'), icon: MessageCircle },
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
  };

  const navItems = NAV_ITEMS[user?.role] || NAV_ITEMS.sales;
  const pageTitle = PAGE_TITLES[location.pathname] || t('company_name');
  const unreadNotifs = notifications.length;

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
            <button className="btn-ghost" onClick={toggleLang} style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)', padding: '4px 10px', borderRadius: 6, border: '1px solid var(--primary)', background: 'transparent', cursor: 'pointer' }}>
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            <div className="notification-bell" onClick={() => setShowNotifs(!showNotifs)}>
              <Bell size={20} />
              {unreadNotifs > 0 && <span className="bell-badge">{unreadNotifs}</span>}
            </div>

            {showNotifs && unreadNotifs > 0 && (
              <div style={{
                position: 'absolute', top: 56, [isRTL ? 'left' : 'right']: 20, background: '#fff',
                borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                width: 320, maxHeight: 400, overflow: 'auto', zIndex: 200,
                border: '1px solid var(--border-light)'
              }}>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{t('notifications')}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => { clearAllNotifications(); setShowNotifs(false); }}>{t('clear_all')}</button>
                </div>
                {notifications.map(n => (
                  <div key={n.id} style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-light)', fontSize: 13 }}>
                    {n.type === 'message' && <span>{t('new_message_from')} {n.data.sender_name}</span>}
                    {n.type === 'followup' && <span>{t('you_have')} {n.data.count} {t('followups_required')}</span>}
                    {n.type === 'followup_all' && <span>{t('team_followup_alert')}</span>}
                    {n.type === 'message_notif' && <span>{t('message_from')} {n.data.from}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
