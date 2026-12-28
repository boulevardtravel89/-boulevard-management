import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, User, Building2, CheckCircle } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [loginType, setLoginType] = useState('individual');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { t, isAr } = useLang();
  const { login, isLoggedIn, user, logout } = useAuth();
  const navigate = useNavigate();

  if (isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-32">
        <div className="max-w-md w-full animate-fade-in text-center">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
            <div className="w-20 h-20 mx-auto rounded-full bg-green-50 flex items-center justify-center mb-4">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              {isAr ? `مرحباً ${user.firstName || ''}` : `Welcome ${user.firstName || ''}`}
            </h2>
            <p className="text-slate-500 mb-2">{user.email}</p>
            <p className="text-sm text-green-600 font-medium mb-6">
              {isAr ? 'أنت مسجّل دخول بنجاح' : 'You are logged in successfully'}
            </p>
            <div className="flex gap-3">
              <Link to="/" className="flex-1 btn-primary text-center">
                {isAr ? 'الرئيسية' : 'Home'}
              </Link>
              <button onClick={logout} className="flex-1 py-3 px-4 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium">
                {isAr ? 'تسجيل خروج' : 'Logout'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function handleLogin(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError(isAr ? 'ادخل البريد الإلكتروني وكلمة المرور' : 'Enter email and password');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const result = login(email, password);
      setLoading(false);
      if (result.success) {
        navigate('/');
      } else {
        setError(isAr ? 'البريد الإلكتروني أو كلمة المرور غلط' : 'Invalid email or password');
      }
    }, 500);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-32">
      <div className="max-w-md w-full animate-fade-in">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl gradient-brand flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-black text-2xl tracking-tighter">BT</span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 mb-2">{t('welcomeBack')}</h1>
          <p className="text-slate-500">{t('loginToContinue')}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
          <div className="bg-slate-50 rounded-xl p-1 flex gap-1 mb-6">
            <button
              onClick={() => setLoginType('individual')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                loginType === 'individual' ? 'bg-white shadow-sm text-brand-700' : 'text-slate-500'
              }`}
            >
              <User className="w-4 h-4" />
              {t('personal')}
            </button>
            <button
              onClick={() => setLoginType('company')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                loginType === 'company' ? 'bg-white shadow-sm text-amber-600' : 'text-slate-500'
              }`}
            >
              <Building2 className="w-4 h-4" />
              {t('corporate')}
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="bg-red-50 text-red-600 text-sm rounded-xl p-3 text-center font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">
                {loginType === 'company' ? t('companyEmail') : t('email')}
              </label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  placeholder="email@example.com"
                  className="input-field pr-10"
                  dir="ltr"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-medium text-slate-700">{t('password')}</label>
                <button type="button" className="text-xs text-brand-600 hover:underline">{t('forgotPassword')}</button>
              </div>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="input-field pr-10 pl-10"
                  dir="ltr"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span className="text-sm text-slate-600">{t('rememberMe')}</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className={`w-full font-bold py-3.5 rounded-xl transition-all text-white text-lg ${
                loginType === 'company' ? 'bg-amber-500 hover:bg-amber-600' : 'btn-primary'
              } ${loading ? 'opacity-70' : ''}`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {isAr ? 'جاري الدخول...' : 'Logging in...'}
                </span>
              ) : t('loginTitle')}
            </button>
          </form>
        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          {t('noAccount')}{' '}
          <Link to="/register" className="text-brand-600 font-semibold hover:underline">{t('registerNow')}</Link>
        </p>
      </div>
    </div>
  );
}
