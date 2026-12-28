import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Globe, User, Building2 } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [loginType, setLoginType] = useState('individual');
  const { t } = useLang();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-32">
      <div className="max-w-md w-full animate-fade-in">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl gradient-brand flex items-center justify-center mx-auto mb-4">
            <Globe className="w-9 h-9 text-white" />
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

          <div className="space-y-4">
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
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-medium text-slate-700">{t('password')}</label>
                <Link to="/forgot-password" className="text-xs text-brand-600 hover:underline">{t('forgotPassword')}</Link>
              </div>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="input-field pr-10 pl-10"
                  dir="ltr"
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
              <input type="checkbox" className="rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
              <span className="text-sm text-slate-600">{t('rememberMe')}</span>
            </label>

            <button className={`w-full font-bold py-3.5 rounded-xl transition-all text-white text-lg ${
              loginType === 'company' ? 'bg-amber-500 hover:bg-amber-600' : 'btn-primary'
            }`}>
              {t('loginTitle')}
            </button>
          </div>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100" /></div>
            <div className="relative flex justify-center"><span className="bg-white px-3 text-sm text-slate-400">{t('orContinueWith')}</span></div>
          </div>

          <button className="w-full flex items-center justify-center gap-3 py-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition-all text-sm font-medium text-slate-700">
            <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            {t('googleLogin')}
          </button>
        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          {t('noAccount')}{' '}
          <Link to="/register" className="text-brand-600 font-semibold hover:underline">{t('registerNow')}</Link>
        </p>
      </div>
    </div>
  );
}
