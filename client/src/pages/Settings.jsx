import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Fingerprint, Shield, CheckCircle, XCircle, Loader, Copy, Download, Smartphone } from 'lucide-react';
import { startRegistration } from '@simplewebauthn/browser';
import { api } from '../utils/api';

function isInAppBrowser() {
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|Instagram|Line\/|WhatsApp|Telegram|Snapchat|Twitter|Weibo|MicroMessenger/i.test(ua);
}

export default function Settings() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(false);
  const [bioLoading, setBioLoading] = useState(true);
  const [setupLoading, setSetupLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [copied, setCopied] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const inApp = isInAppBrowser();

  useEffect(() => {
    checkBiometric();

    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    setIsInstalled(!!standalone);

    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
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
      setBioAvailable(inApp ? false : (available || true));
      const { hasCredentials } = await api.get('/webauthn/has-credentials');
      setBioEnabled(hasCredentials);
    } catch {
      setBioAvailable(!inApp);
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
      setMessage({ type: 'success', text: lang === 'ar' ? 'تم التفعيل بنجاح! المرة الجاية هتدخل بالبصمة أو باسورد الموبايل أوتوماتيك' : 'Enabled! Next time you will login automatically with biometrics or device PIN' });
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'AbortError') {
        setMessage({ type: 'error', text: lang === 'ar' ? 'تم إلغاء تفعيل البصمة. جرب تاني' : 'Biometric setup was cancelled. Try again' });
      } else if (err.name === 'InvalidStateError') {
        localStorage.setItem('boulevard_bio_email', user?.email || '');
        setBioEnabled(true);
        setMessage({ type: 'success', text: lang === 'ar' ? 'البصمة مفعلة بالفعل!' : 'Biometrics already enabled!' });
      } else if (err.name === 'NotSupportedError') {
        setMessage({ type: 'error', text: lang === 'ar'
          ? 'الجهاز ده مش بيدعم البصمة. تأكد إن عندك Face ID أو Touch ID أو رمز قفل مفعّل في إعدادات الموبايل. ولو فاتح من الأيقونة، جرّب افتح من Safari'
          : 'This device does not support biometrics. Make sure Face ID, Touch ID, or a passcode is set up in device Settings. If using the app icon, try opening from Safari' });
      } else {
        console.error('Biometric setup error:', err);
        setMessage({ type: 'error', text: (lang === 'ar' ? 'حصل مشكلة: ' : 'Error: ') + (err.message || 'Unknown error') });
      }
    } finally {
      setSetupLoading(false);
    }
  }

  async function handleInstall() {
    if (!installPrompt) return;
    installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === 'accepted') {
      setInstallPrompt(null);
      setIsInstalled(true);
    }
  }

  function copyLink() {
    navigator.clipboard.writeText(window.location.origin).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2) || '?';
  const roleName = user?.role === 'owner' ? (lang === 'ar' ? 'المالك' : 'Owner') : user?.role === 'moderator' ? (lang === 'ar' ? 'مشرف' : 'Moderator') : (lang === 'ar' ? 'مبيعات' : 'Sales');

  const isIOS = /iPhone|iPad/i.test(navigator.userAgent || '');
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  const showInAppWarning = inApp;
  const showPWAiOSWarning = !inApp && !bioAvailable && !bioLoading && isIOS && isStandalone;
  const showDeviceNotSupported = !inApp && !bioAvailable && !bioLoading && !showPWAiOSWarning;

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
                {lang === 'ar' ? 'الدخول السريع' : 'Quick Login'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
                {bioLoading ? (lang === 'ar' ? 'جاري التحقق...' : 'Checking...') :
                  bioEnabled ? (lang === 'ar' ? 'مفعّلة - هتدخل بالبصمة أو باسورد الموبايل' : 'Enabled - login with biometrics or device PIN') :
                  inApp ? (lang === 'ar' ? 'مش متاحة - افتح من المتصفح' : 'Not available - open in browser') :
                  (lang === 'ar' ? 'اضغط فعّل عشان تدخل بالبصمة أو باسورد الموبايل' : 'Tap Enable to login with biometrics or device PIN')}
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
                  {setupLoading ? '...' : (lang === 'ar' ? 'فعّل' : 'Enable')}
                </button>
              ) : null}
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

          {showInAppWarning && !bioEnabled && !bioLoading && (
            <div style={{ marginTop: 12, padding: 16, borderRadius: 12, background: '#FEF3C7', border: '1px solid #FDE68A' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#92400E', marginBottom: 8 }}>
                {lang === 'ar' ? '⚠️ لازم تفتح الموقع من المتصفح' : '⚠️ Open the site from your browser'}
              </div>
              <div style={{ fontSize: 13, color: '#92400E', lineHeight: 1.6 }}>
                {lang === 'ar'
                  ? 'أنت فاتح الموقع من جوا تطبيق (واتساب / فيسبوك / إنستجرام...) وده مش بيدعم البصمة. عشان تفعّل البصمة:'
                  : 'You opened the site from inside an app (WhatsApp / Facebook / Instagram...) which does not support biometrics. To enable biometrics:'}
              </div>
              <div style={{ fontSize: 13, color: '#78350F', marginTop: 10, lineHeight: 1.8 }}>
                {lang === 'ar' ? (
                  <>
                    <div><strong>1.</strong> انسخ اللينك ده 👇</div>
                    <div><strong>2.</strong> افتح <strong>{isIOS ? 'Safari' : 'Chrome'}</strong> والصق اللينك <strong>في شريط العنوان (فوق)</strong> مش في البحث</div>
                    <div><strong>3.</strong> سجّل دخول وروح الإعدادات وفعّل البصمة</div>
                  </>
                ) : (
                  <>
                    <div><strong>1.</strong> Copy the link below 👇</div>
                    <div><strong>2.</strong> Open <strong>{isIOS ? 'Safari' : 'Chrome'}</strong> and paste in the <strong>address bar (top)</strong>, not in search</div>
                    <div><strong>3.</strong> Login, go to Settings, and enable biometrics</div>
                  </>
                )}
              </div>
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, background: '#fff', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#78350F', border: '1px solid #FDE68A', wordBreak: 'break-all', fontFamily: 'monospace' }} dir="ltr">
                  {window.location.origin}
                </div>
                <button className="btn btn-sm" onClick={copyLink}
                  style={{ background: '#F59E0B', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', fontWeight: 600 }}>
                  {copied ? <><CheckCircle size={14} /> {lang === 'ar' ? 'تم' : 'Copied'}</> : <><Copy size={14} /> {lang === 'ar' ? 'انسخ' : 'Copy'}</>}
                </button>
              </div>
            </div>
          )}

          {showPWAiOSWarning && !bioEnabled && (
            <div style={{ marginTop: 12, padding: 16, borderRadius: 12, background: '#DBEAFE', border: '1px solid #93C5FD' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#1E40AF', marginBottom: 8 }}>
                {lang === 'ar' ? '📱 فعّل البصمة من Safari' : '📱 Set up biometrics from Safari'}
              </div>
              <div style={{ fontSize: 13, color: '#1E40AF', lineHeight: 1.8 }}>
                {lang === 'ar' ? (
                  <>
                    <div>البصمة مش بتشتغل من أيقونة التطبيق على بعض إصدارات iOS. عشان تفعّلها:</div>
                    <div style={{ marginTop: 8 }}><strong>1.</strong> افتح <strong>Safari</strong> (المتصفح الأزرق)</div>
                    <div><strong>2.</strong> الصق اللينك ده في <strong>شريط العنوان (فوق)</strong> 👇</div>
                    <div><strong>3.</strong> سجّل دخول وروح <strong>الإعدادات</strong> وفعّل البصمة من هناك</div>
                    <div style={{ marginTop: 8, padding: '8px 12px', background: '#EFF6FF', borderRadius: 8, fontSize: 12 }}>
                      <strong>نصيحة:</strong> لو عايز البصمة تشتغل من الأيقونة، حدّث الآيفون لأحدث إصدار iOS من إعدادات الموبايل → عام → تحديث البرنامج
                    </div>
                  </>
                ) : (
                  <>
                    <div>Biometrics don't work from the app icon on some iOS versions. To enable:</div>
                    <div style={{ marginTop: 8 }}><strong>1.</strong> Open <strong>Safari</strong> (the blue browser)</div>
                    <div><strong>2.</strong> Paste this link in the <strong>address bar (top)</strong> 👇</div>
                    <div><strong>3.</strong> Login, go to <strong>Settings</strong>, and enable biometrics there</div>
                    <div style={{ marginTop: 8, padding: '8px 12px', background: '#EFF6FF', borderRadius: 8, fontSize: 12 }}>
                      <strong>Tip:</strong> To use biometrics from the app icon, update your iPhone to the latest iOS from Settings → General → Software Update
                    </div>
                  </>
                )}
              </div>
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, background: '#fff', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#1E40AF', border: '1px solid #93C5FD', wordBreak: 'break-all', fontFamily: 'monospace' }} dir="ltr">
                  {window.location.origin}
                </div>
                <button className="btn btn-sm" onClick={copyLink}
                  style={{ background: '#3B82F6', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', fontWeight: 600 }}>
                  {copied ? <><CheckCircle size={14} /> {lang === 'ar' ? 'تم' : 'Copied'}</> : <><Copy size={14} /> {lang === 'ar' ? 'انسخ' : 'Copy'}</>}
                </button>
              </div>
            </div>
          )}

          {showDeviceNotSupported && !bioEnabled && (
            <div style={{ marginTop: 12, padding: 16, borderRadius: 12, background: '#FEF3C7', border: '1px solid #FDE68A' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#92400E', marginBottom: 8 }}>
                {lang === 'ar' ? '⚠️ البصمة مش متاحة على الجهاز ده' : '⚠️ Biometrics not available on this device'}
              </div>
              <div style={{ fontSize: 13, color: '#92400E', lineHeight: 1.8 }}>
                {lang === 'ar' ? (
                  isIOS ? (
                    <>
                      <div>ممكن تكون البصمة مش مفعّلة على جهازك. جرّب الخطوات دي:</div>
                      <div style={{ marginTop: 8 }}><strong>1.</strong> روح <strong>إعدادات الموبايل</strong> (Settings)</div>
                      <div><strong>2.</strong> افتح <strong>Face ID & Passcode</strong> أو <strong>Touch ID & Passcode</strong></div>
                      <div><strong>3.</strong> تأكد إن البصمة أو Face ID مفعّلة وعندك <strong>رمز قفل (Passcode)</strong></div>
                      <div><strong>4.</strong> ارجع هنا وحدّث الصفحة</div>
                    </>
                  ) : (
                    <>
                      <div>ممكن تكون البصمة مش مفعّلة على جهازك. جرّب الخطوات دي:</div>
                      <div style={{ marginTop: 8 }}><strong>1.</strong> روح <strong>إعدادات الموبايل</strong> (Settings)</div>
                      <div><strong>2.</strong> افتح <strong>Security</strong> أو <strong>Biometrics</strong></div>
                      <div><strong>3.</strong> تأكد إن عندك <strong>بصمة / Face ID / رمز قفل</strong> مفعّل</div>
                      <div><strong>4.</strong> تأكد إنك فاتح الموقع من <strong>Chrome</strong> (مش متصفح تاني)</div>
                      <div><strong>5.</strong> ارجع هنا وحدّث الصفحة</div>
                    </>
                  )
                ) : (
                  isIOS ? (
                    <>
                      <div>Biometrics may not be enabled on your device. Try these steps:</div>
                      <div style={{ marginTop: 8 }}><strong>1.</strong> Go to your phone <strong>Settings</strong></div>
                      <div><strong>2.</strong> Open <strong>Face ID & Passcode</strong> or <strong>Touch ID & Passcode</strong></div>
                      <div><strong>3.</strong> Make sure biometrics are enabled and you have a <strong>Passcode</strong> set</div>
                      <div><strong>4.</strong> Come back here and refresh the page</div>
                    </>
                  ) : (
                    <>
                      <div>Biometrics may not be enabled on your device. Try these steps:</div>
                      <div style={{ marginTop: 8 }}><strong>1.</strong> Go to your phone <strong>Settings</strong></div>
                      <div><strong>2.</strong> Open <strong>Security</strong> or <strong>Biometrics</strong></div>
                      <div><strong>3.</strong> Make sure you have <strong>Fingerprint / Face ID / PIN</strong> set up</div>
                      <div><strong>4.</strong> Make sure you open the site from <strong>Chrome</strong> (not another browser)</div>
                      <div><strong>5.</strong> Come back here and refresh the page</div>
                    </>
                  )
                )}
              </div>
            </div>
          )}

          {bioAvailable && !bioEnabled && !bioLoading && !inApp && (
            <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 12, color: '#92400e' }}>
              {lang === 'ar'
                ? 'ملاحظة: البصمة بتشتغل على Safari في الآيفون، أو Chrome/Edge على الأندرويد والكمبيوتر.'
                : 'Note: Biometrics work on Safari (iPhone), or Chrome/Edge (Android/PC).'}
            </div>
          )}
        </div>
      </div>

      {user?.role === 'owner' && (
      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Copy size={20} style={{ color: 'var(--primary)' }} />
            <span style={{ fontWeight: 600 }}>{lang === 'ar' ? 'رابط التطبيق' : 'App Link'}</span>
          </div>
        </div>
        <div className="card-body">
          <div style={{ fontSize: 13, color: 'var(--text-light)', marginBottom: 10 }}>
            {lang === 'ar'
              ? 'انسخ الرابط ده وابعته للموظفين. مهم: يلصقوه في شريط العنوان (فوق) مش في خانة البحث بتاعة جوجل!'
              : 'Copy this link and share with employees. Important: paste it in the address bar (top), not in Google search!'}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1, background: 'var(--bg)', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: 'var(--text)', border: '1px solid var(--border-light)', wordBreak: 'break-all', fontFamily: 'monospace' }} dir="ltr">
              {window.location.origin}
            </div>
            <button className="btn btn-primary btn-sm" onClick={copyLink}
              style={{ display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', fontWeight: 600 }}>
              {copied ? <><CheckCircle size={14} /> {lang === 'ar' ? 'تم' : 'Copied'}</> : <><Copy size={14} /> {lang === 'ar' ? 'انسخ' : 'Copy'}</>}
            </button>
          </div>
          <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, background: '#FEF3C7', border: '1px solid #FDE68A', fontSize: 12, color: '#92400E', lineHeight: 1.6 }}>
            {lang === 'ar'
              ? '⚠️ تنبيه: لازم يلصقوا اللينك في شريط العنوان اللي فوق خالص في المتصفح، مش يكتبوه في جوجل. لو كتبوه في جوجل هيروح لنتائج بحث مش للموقع!'
              : '⚠️ Warning: Must paste the link in the browser address bar at the very top, not type it in Google. If typed in Google it will show search results, not the site!'}
          </div>
        </div>
      </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Smartphone size={20} style={{ color: 'var(--primary)' }} />
            <span style={{ fontWeight: 600 }}>{lang === 'ar' ? 'تثبيت التطبيق' : 'Install App'}</span>
          </div>
        </div>
        <div className="card-body">
          {isInstalled ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0' }}>
              <CheckCircle size={22} style={{ color: '#059669' }} />
              <span style={{ fontWeight: 600, color: '#059669' }}>
                {lang === 'ar' ? 'التطبيق مثبت بالفعل!' : 'App is already installed!'}
              </span>
            </div>
          ) : installPrompt ? (
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-light)', marginBottom: 12 }}>
                {lang === 'ar' ? 'ثبّت التطبيق على شاشتك الرئيسية عشان تفتحه بسرعة' : 'Install the app on your home screen for quick access'}
              </div>
              <button className="btn btn-primary" onClick={handleInstall}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <Download size={18} />
                {lang === 'ar' ? 'تثبيت التطبيق' : 'Install App'}
              </button>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-light)', marginBottom: 12 }}>
                {lang === 'ar' ? 'ضيف التطبيق على شاشتك الرئيسية عشان تفتحه بسرعة زي أي تطبيق:' : 'Add the app to your home screen for quick access like any app:'}
              </div>
              {/iPhone|iPad/i.test(navigator.userAgent || '') ? (
                <div style={{ background: 'var(--bg)', borderRadius: 10, padding: 14, fontSize: 13, lineHeight: 1.8 }}>
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>{lang === 'ar' ? 'آيفون (Safari):' : 'iPhone (Safari):'}</div>
                  {lang === 'ar' ? (
                    <>
                      <div>1. افتح الموقع في <strong>Safari</strong></div>
                      <div>2. اضغط على أيقونة المشاركة ⬆️ (تحت الشاشة)</div>
                      <div>3. اختر <strong>"Add to Home Screen"</strong></div>
                      <div>4. اضغط <strong>"Add"</strong></div>
                    </>
                  ) : (
                    <>
                      <div>1. Open the site in <strong>Safari</strong></div>
                      <div>2. Tap the share icon ⬆️ (bottom of screen)</div>
                      <div>3. Select <strong>"Add to Home Screen"</strong></div>
                      <div>4. Tap <strong>"Add"</strong></div>
                    </>
                  )}
                </div>
              ) : (
                <div style={{ background: 'var(--bg)', borderRadius: 10, padding: 14, fontSize: 13, lineHeight: 1.8 }}>
                  <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--primary)' }}>{lang === 'ar' ? 'الطريقة الأولى:' : 'Method 1:'}</div>
                  {lang === 'ar' ? (
                    <>
                      <div>1. اضغط على النقط التلاتة <strong>⋮</strong> (فوق يمين)</div>
                      <div>2. اختر <strong>"Add to Home screen"</strong></div>
                      <div>3. اضغط <strong>"Add"</strong></div>
                    </>
                  ) : (
                    <>
                      <div>1. Tap the three dots <strong>⋮</strong> (top right)</div>
                      <div>2. Select <strong>"Add to Home screen"</strong></div>
                      <div>3. Tap <strong>"Add"</strong></div>
                    </>
                  )}
                  <div style={{ fontWeight: 700, marginTop: 12, marginBottom: 6, color: 'var(--primary)' }}>{lang === 'ar' ? 'الطريقة التانية (لو مش لاقي):' : 'Method 2 (if not found):'}</div>
                  {lang === 'ar' ? (
                    <>
                      <div>1. اضغط على النقط التلاتة <strong>⋮</strong> (فوق يمين)</div>
                      <div>2. اضغط <strong>"Share..."</strong> (مشاركة)</div>
                      <div>3. اختر <strong>"Add to Home screen"</strong></div>
                    </>
                  ) : (
                    <>
                      <div>1. Tap the three dots <strong>⋮</strong> (top right)</div>
                      <div>2. Tap <strong>"Share..."</strong></div>
                      <div>3. Select <strong>"Add to Home screen"</strong></div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
