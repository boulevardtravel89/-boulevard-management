import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Globe } from 'lucide-react';

export default function Register() {
  const { inviteCode } = useParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const { t, lang, toggleLang } = useLanguage();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password, phone, inviteCode);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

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
          <p>{t('create_account')}</p>
        </div>

        {error && <div className="error-msg">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{t('full_name')}</label>
            <input type="text" className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder={t('enter_name')} required />
          </div>
          <div className="form-group">
            <label className="form-label">{t('email')}</label>
            <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="example@email.com" required dir="ltr" />
          </div>
          <div className="form-group">
            <label className="form-label">{t('phone')}</label>
            <input type="tel" className="form-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="01xxxxxxxxx" dir="ltr" />
          </div>
          <div className="form-group">
            <label className="form-label">{t('password')}</label>
            <input type="password" className="form-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required dir="ltr" />
          </div>
          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
            {loading ? t('registering') : t('register')}
          </button>
        </form>
      </div>
    </div>
  );
}
