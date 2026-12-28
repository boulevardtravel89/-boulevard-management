import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, LogIn, LogOut, Languages, UserCircle, Plane, Settings } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';
  const { t, toggleLang, lang } = useLang();
  const { isLoggedIn, user, logout, isAdmin } = useAuth();

  const links = [
    { to: '/', label: t('home') },
    { to: '/flights', label: t('flights') },
    { to: '/hotels', label: t('hotels') },
    { to: '/visas', label: t('visas') },
    { to: '/destinations', label: t('destinations') },
    { to: '/packages', label: t('packages') },
    { to: '/transfers', label: t('transfers') },
  ];

  return (
    <nav className={`fixed top-8 left-0 right-0 z-50 transition-all duration-300 ${
      isHome ? 'bg-transparent' : 'bg-white/95 backdrop-blur-md shadow-sm'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl gradient-brand flex items-center justify-center relative overflow-hidden">
              <span className="text-white font-black text-lg leading-none tracking-tighter">BT</span>
              <Plane className="w-3 h-3 text-blue-200 absolute top-1 right-1 rotate-[-30deg]" />
            </div>
            <div>
              <h1 className={`text-lg font-bold leading-tight ${isHome ? 'text-white' : 'text-slate-900'}`}>
                Boulevard
              </h1>
              <p className={`text-[10px] font-medium -mt-1 ${isHome ? 'text-blue-200' : 'text-brand-600'}`}>
                TRAVELS
              </p>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {links.map(l => (
              <Link
                key={l.to}
                to={l.to}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  location.pathname === l.to
                    ? isHome ? 'bg-white/20 text-white' : 'bg-brand-50 text-brand-700'
                    : isHome ? 'text-white/80 hover:text-white hover:bg-white/10' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-3">
            <button
              onClick={toggleLang}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                isHome ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Languages className="w-4 h-4" />
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            {isLoggedIn ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                      isHome ? 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/30' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                    }`}
                  >
                    <Settings className="w-4 h-4" />
                    {lang === 'ar' ? 'لوحة التحكم' : 'Dashboard'}
                  </Link>
                )}
                <Link
                  to="/profile"
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    isHome ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <UserCircle className="w-5 h-5" />
                  {user?.firstName || (lang === 'ar' ? 'حسابي' : 'My Account')}
                </Link>
                <button
                  onClick={logout}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    isHome ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <LogOut className="w-4 h-4" />
                  {lang === 'ar' ? 'خروج' : 'Logout'}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    isHome ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  className="btn-primary text-sm !py-2.5 !px-5"
                >
                  {t('registerNow')}
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={toggleLang}
              className={`p-2 rounded-lg text-sm font-bold ${isHome ? 'text-white' : 'text-slate-700'}`}
            >
              {lang === 'ar' ? 'EN' : 'ع'}
            </button>
            <button
              onClick={() => setOpen(!open)}
              className={`p-2 rounded-lg ${isHome ? 'text-white' : 'text-slate-700'}`}
            >
              {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="lg:hidden bg-white border-t shadow-xl animate-fade-in">
          <div className="px-4 py-3 space-y-1">
            {links.map(l => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={`block px-4 py-3 rounded-xl text-sm font-medium ${
                  location.pathname === l.to
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {l.label}
              </Link>
            ))}
            <hr className="my-2 border-slate-100" />
            {isLoggedIn ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-amber-700 bg-amber-50"
                  >
                    <Settings className="w-5 h-5" />
                    {lang === 'ar' ? 'لوحة التحكم' : 'Dashboard'}
                  </Link>
                )}
                <Link
                  to="/profile"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-brand-700 bg-brand-50"
                >
                  <UserCircle className="w-5 h-5" />
                  {user?.firstName || (lang === 'ar' ? 'حسابي' : 'My Account')}
                </Link>
                <button
                  onClick={() => { logout(); setOpen(false); }}
                  className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 w-full"
                >
                  <LogOut className="w-4 h-4" />
                  {lang === 'ar' ? 'تسجيل خروج' : 'Logout'}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogIn className="w-4 h-4" />
                  {t('loginTitle')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="block text-center btn-primary text-sm mt-2"
                >
                  {t('createAccount')}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
