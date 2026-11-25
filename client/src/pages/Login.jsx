import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Eye, EyeOff, Globe, Fingerprint } from 'lucide-react';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import { api } from '../utils/api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [savedEmail, setSavedEmail] = useState('');
  const [showSetupPrompt, setShowSetupPrompt] = useState(false);
  const [setupLoading, setSetupLoading] = useState(false);
  const { login, setUserDirect } = useAuth();
  const { t, lang, toggleLang } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    checkBiometric();
  }, []);

  async function checkBiometric() {
    if (!window.PublicKeyCredential) return;
    try {
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (available) {
        setBiometricAvailable(true);
        const saved = localStorage.getItem('boulevard_bio_email');
        if (saved) setSavedEmail(saved);
      }
    } catch {}
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      localStorage.setItem('boulevard_bio_email', email);

      if (biometricAvailable) {
        try {
          const { hasCredentials } = await api.get('/webauthn/has-credentials');
          if (!hasCredentials) {
            setShowSetupPrompt(true);
            setLoading(false);
            return;
          }
        } catch {}
      }

      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  async function handleBiometricLogin() {
    setError('');
    setLoading(true);
    try {
      const optionsRes = await fetch('/api/webauthn/login-options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: savedEmail }),
      });
      const options = await optionsRes.json();
      if (!optionsRes.ok) throw new Error(options.error);

      const { _challengeKey, ...authOptions } = options;
      const authResponse = await startAuthentication(authOptions);

      const verifyRes = await fetch('/api/webauthn/login-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...authResponse, _challengeKey }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error);

      localStorage.setItem('boulevard_token', verifyData.token);
      setUserDirect(verifyData.user);
      navigate('/');
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setError(lang === 'ar' ? 'تم إلغاء البصمة' : 'Biometric cancelled');
      } else {
        setError(err.message || (lang === 'ar' ? 'فشل الدخول بالبصمة' : 'Biometric login failed'));
      }
    } finally {
      setLoading(false);
    }
  }

  async function setupBiometric() {
    setSetupLoading(true);
    try {
      const token = localStorage.getItem('boulevard_token');
      const optionsRes = await fetch('/api/webauthn/register-options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      });
      const options = await optionsRes.json();
      if (!optionsRes.ok) throw new Error(options.error);

      const regResponse = await startRegistration(options);

      const verifyRes = await fetch('/api/webauthn/register-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(regResponse),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error);

      navigate('/');
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        navigate('/');
      } else {
        navigate('/');
      }
    } finally {
      setSetupLoading(false);
    }
  }

  if (showSetupPrompt) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-logo">
            <Fingerprint size={60} style={{ color: 'var(--primary)', margin: '0 auto 16px', display: 'block' }} />
            <h1>{lang === 'ar' ? 'تفعيل بصمة الوجه' : 'Enable Face ID'}</h1>
            <p style={{ color: 'var(--text-light)', marginTop: 8 }}>
              {lang === 'ar' ? 'سجّل بصمة وجهك عشان تدخل بسرعة المرة الجاية بدون ما تكتب إيميل وباسورد' : 'Set up Face ID to login quickly next time without typing email and password'}
            </p>
          </div>
          <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} onClick={setupBiometric} disabled={setupLoading}>
            <Fingerprint size={20} />
            {setupLoading ? (lang === 'ar' ? 'جاري التفعيل...' : 'Setting up...') : (lang === 'ar' ? 'فعّل بصمة الوجه' : 'Enable Face ID')}
          </button>
          <button className="btn btn-ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => navigate('/')}>
            {lang === 'ar' ? 'لاحقاً' : 'Later'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ position: 'absolute', top: 16, [lang === 'ar' ? 'left' : 'right']: 16 }}>
          <button onClick={toggleLang} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--primary-lighter)', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>
            <Globe size={16} />
            {lang === 'ar' ? 'EN' : 'عربي'}
          </button>
        </div>
        <div className="login-logo">
          <img src="/logo.png" alt="Boulevard Travels" style={{ width: 160, height: 'auto', objectFit: 'contain', margin: '0 auto 16px', display: 'block' }} />
          <h1>{t('company_name')}</h1>
          <p>{t('management_system')}</p>
        </div>

        {error && <div className="error-msg">{error}</div>}

        {biometricAvailable && savedEmail && (
          <div style={{ marginBottom: 20 }}>
            <button className="btn btn-primary btn-lg" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '14px 20px', fontSize: 16 }} onClick={handleBiometricLogin} disabled={loading}>
              <Fingerprint size={24} />
              {lang === 'ar' ? 'الدخول بالبصمة' : 'Login with Face ID'}
            </button>
            <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-light)', marginTop: 6 }}>{savedEmail}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0' }}>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              <span style={{ fontSize: 12, color: 'var(--text-light)' }}>{lang === 'ar' ? 'أو' : 'or'}</span>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{t('email')}</label>
            <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@boulevard.com" required dir="ltr" />
          </div>

          <div className="form-group">
            <label className="form-label">{t('password')}</label>
            <div style={{ position: 'relative' }}>
              <input type={showPass ? 'text' : 'password'} className="form-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required dir="ltr" style={{ paddingLeft: 42 }} />
              <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-light)' }}>
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
            {loading ? t('logging_in') : t('login')}
          </button>
        </form>
      </div>
    </div>
  );
}
