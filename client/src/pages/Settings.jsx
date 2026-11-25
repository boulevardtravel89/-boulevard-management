import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Fingerprint, Shield, User, CheckCircle, XCircle, Loader } from 'lucide-react';
import { startRegistration } from '@simplewebauthn/browser';
import { api } from '../utils/api';

export default function Settings() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(false);
  const [bioLoading, setBioLoading] = useState(true);
  const [setupLoading, setSetupLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    checkBiometric();
  }, []);

  async function checkBiometric() {
    setBioLoading(true);
    try {
      if (!window.PublicKeyCredential) {
        setBioAvailable(false);
        setBioLoading(false);
        return;
      }
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      setBioAvailable(available);
      if (available) {
        const { hasCredentials } = await api.get('/webauthn/has-credentials');
        setBioEnabled(hasCredentials);
      }
    } catch {
      setBioAvailable(false);
    } finally {
      setBioLoading(false);
    }
  }

  async function handleEnableBiometric() {
    setSetupLoading(true);
    setMessage(null);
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

      localStorage.setItem('boulevard_bio_email', user?.email || '');
      localStorage.setItem('boulevard_bio_dismissed', '1');
      setBioEnabled(true);
      setMessage({ type: 'success', text: lang === 'ar' ? 'تم تفعيل البصمة بنجاح! المرة الجاية هتدخل بالبصمة أوتوماتيك' : 'Biometrics enabled! Next time you will login automatically with biometrics' });
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'AbortError') {
        setMessage({ type: 'error', text: lang === 'ar' ? 'تم إلغاء تفعيل البصمة. جرب تاني' : 'Biometric setup was cancelled. Try again' });
      } else if (err.name === 'InvalidStateError') {
        localStorage.setItem('boulevard_bio_email', user?.email || '');
        setBioEnabled(true);
        setMessage({ type: 'success', text: lang === 'ar' ? 'البصمة مفعلة بالفعل!' : 'Biometrics already enabled!' });
      } else {
        console.error('Biometric setup error:', err);
        setMessage({ type: 'error', text: (lang === 'ar' ? 'حصل مشكلة: ' : 'Error: ') + (err.message || 'Unknown error') });
      }
    } finally {
      setSetupLoading(false);
    }
  }

  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2) || '?';
  const roleName = user?.role === 'owner' ? (lang === 'ar' ? 'المالك' : 'Owner') : user?.role === 'moderator' ? (lang === 'ar' ? 'مشرف' : 'Moderator') : (lang === 'ar' ? 'مبيعات' : 'Sales');

  return (
    <div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="avatar" style={{ background: user?.avatar_color || '#6366f1', width: 56, height: 56, fontSize: 20 }}>
            {initials}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{user?.name}</div>
            <div style={{ fontSize: 13, color: 'var(--text-light)' }}>{user?.email}</div>
            <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600, marginTop: 2 }}>{roleName}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={20} style={{ color: 'var(--primary)' }} />
            <span style={{ fontWeight: 600 }}>{lang === 'ar' ? 'الأمان' : 'Security'}</span>
          </div>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0' }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: bioEnabled ? 'linear-gradient(135deg, #d1fae5, #a7f3d0)' : 'linear-gradient(135deg, var(--primary-lighter), #EBF4FF)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
            }}>
              <Fingerprint size={26} style={{ color: bioEnabled ? '#059669' : 'var(--primary)' }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>
                {lang === 'ar' ? 'الدخول بالبصمة' : 'Biometric Login'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
                {bioLoading ? (lang === 'ar' ? 'جاري التحقق...' : 'Checking...') :
                  !bioAvailable ? (lang === 'ar' ? 'جهازك لا يدعم البصمة. استخدم Safari على الآيفون' : 'Your device does not support biometrics. Use Safari on iPhone') :
                  bioEnabled ? (lang === 'ar' ? 'مفعّلة - هتدخل بالبصمة أوتوماتيك' : 'Enabled - you will login automatically with biometrics') :
                  (lang === 'ar' ? 'فعّل البصمة عشان تدخل بسرعة بدون إيميل وباسورد' : 'Enable biometrics to login quickly without email and password')}
              </div>
            </div>
            <div>
              {bioLoading ? (
                <Loader size={20} style={{ color: 'var(--text-light)', animation: 'spin 1s linear infinite' }} />
              ) : bioEnabled ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#059669', fontWeight: 600, fontSize: 13 }}>
                  <CheckCircle size={18} />
                  {lang === 'ar' ? 'مفعّلة' : 'Enabled'}
                </div>
              ) : bioAvailable ? (
                <button className="btn btn-primary btn-sm" onClick={handleEnableBiometric} disabled={setupLoading}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                  <Fingerprint size={16} />
                  {setupLoading ? '...' : (lang === 'ar' ? 'فعّل البصمة' : 'Enable')}
                </button>
              ) : (
                <XCircle size={18} style={{ color: 'var(--text-light)' }} />
              )}
            </div>
          </div>

          {message && (
            <div style={{
              marginTop: 8, padding: '10px 14px', borderRadius: 10, fontSize: 13, fontWeight: 500,
              background: message.type === 'success' ? '#d1fae5' : '#fee2e2',
              color: message.type === 'success' ? '#065f46' : '#991b1b',
              display: 'flex', alignItems: 'center', gap: 8
            }}>
              {message.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
              {message.text}
            </div>
          )}

          {bioAvailable && !bioEnabled && !bioLoading && (
            <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 12, color: '#92400e' }}>
              {lang === 'ar'
                ? 'ملاحظة: البصمة بتشتغل على Safari في الآيفون، أو Chrome/Edge على الأندرويد والكمبيوتر. لو مش شغالة، جرب تفتح الموقع من Safari.'
                : 'Note: Biometrics work on Safari (iPhone), or Chrome/Edge (Android/PC). If not working, try opening the site from Safari.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
