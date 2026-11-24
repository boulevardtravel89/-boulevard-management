import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { LayoutDashboard, Users, UserCheck, CalendarClock, MessageCircle, Settings, LogOut, Menu, X, Bell } from 'lucide-react';

const NAV_ITEMS = {
  owner: [
    { path: '/', label: 'الرئيسية', icon: LayoutDashboard },
    { path: '/clients', label: 'العملاء', icon: Users },
    { path: '/followups', label: 'المتابعات', icon: CalendarClock },
    { path: '/team', label: 'الفريق', icon: UserCheck },
    { path: '/chat', label: 'المحادثات', icon: MessageCircle },
  ],
  moderator: [
    { path: '/', label: 'الرئيسية', icon: LayoutDashboard },
    { path: '/chat', label: 'المحادثات', icon: MessageCircle },
  ],
  sales: [
    { path: '/', label: 'الرئيسية', icon: LayoutDashboard },
    { path: '/clients', label: 'عملائي', icon: Users },
    { path: '/followups', label: 'المتابعات', icon: CalendarClock },
    { path: '/chat', label: 'المحادثات', icon: MessageCircle },
  ],
};

const PAGE_TITLES = {
  '/': 'الرئيسية',
  '/clients': 'العملاء',
  '/clients/new': 'إضافة عميل',
  '/followups': 'المتابعات',
  '/chat': 'المحادثات',
  '/team': 'إدارة الفريق',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { notifications, clearAllNotifications } = useSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = NAV_ITEMS[user?.role] || NAV_ITEMS.sales;
  const pageTitle = PAGE_TITLES[location.pathname] || 'بوليفارد ترافلز';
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

  return (
    <div className="app-layout">
      <div className={`sidebar-overlay ${sidebarOpen ? 'show' : ''}`} onClick={() => setSidebarOpen(false)} />
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src="/logo.png" alt="Boulevard Travels" style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8 }} />
              <div>
                <div className="sidebar-logo">بوليفارد ترافلز</div>
                <div className="sidebar-logo-sub">Boulevard Travels</div>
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
            <div style={{ fontSize: 12, opacity: 0.6 }}>
              {user?.role === 'owner' ? 'المالك' : user?.role === 'moderator' ? 'مشرف' : 'مبيعات'}
            </div>
          </div>
          <button className="btn-ghost" onClick={handleLogout} style={{ color: '#E25B5B', padding: 6 }} title="تسجيل الخروج">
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
            <div className="notification-bell" onClick={() => setShowNotifs(!showNotifs)}>
              <Bell size={20} />
              {unreadNotifs > 0 && <span className="bell-badge">{unreadNotifs}</span>}
            </div>

            {showNotifs && unreadNotifs > 0 && (
              <div style={{
                position: 'absolute', top: 56, left: 20, background: '#fff',
                borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                width: 320, maxHeight: 400, overflow: 'auto', zIndex: 200,
                border: '1px solid var(--border-light)'
              }}>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>الإشعارات</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => { clearAllNotifications(); setShowNotifs(false); }}>مسح الكل</button>
                </div>
                {notifications.map(n => (
                  <div key={n.id} style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-light)', fontSize: 13 }}>
                    {n.type === 'message' && <span>رسالة جديدة من {n.data.sender_name}</span>}
                    {n.type === 'followup' && <span>لديك {n.data.count} متابعة اليوم</span>}
                    {n.type === 'followup_all' && <span>تنبيه متابعات الفريق</span>}
                    {n.type === 'message_notif' && <span>رسالة من {n.data.from}</span>}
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
