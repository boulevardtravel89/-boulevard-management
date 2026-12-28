import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  User, Building2, Mail, Lock, Phone, Eye, EyeOff,
  MapPin, FileText, Users, ArrowRight, ArrowLeft, CheckCircle2, Briefcase
} from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';

export default function Register() {
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type') || null;
  const [accountType, setAccountType] = useState(initialType);
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState(initialType ? 2 : 1);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { t, isAr } = useLang();
  const { register, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  const updateForm = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  useEffect(() => {
    if (isLoggedIn) navigate('/');
  }, [isLoggedIn, navigate]);

  function handleRegister() {
    setError('');
    if (!form.email || !form.password) {
      setError(isAr ? 'ادخل البريد الإلكتروني وكلمة المرور' : 'Enter email and password');
      return;
    }
    if (!form.firstName) {
      setError(isAr ? 'ادخل الاسم الأول' : 'Enter first name');
      return;
    }
    if (form.password.length < 6) {
      setError(isAr ? 'كلمة المرور لازم تكون 6 حروف على الأقل' : 'Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const result = register({ ...form, accountType });
      setLoading(false);
      if (result.success) {
        navigate('/');
      } else if (result.error === 'exists') {
        setError(isAr ? 'البريد الإلكتروني ده مسجّل قبل كده' : 'This email is already registered');
      }
    }, 500);
  }

  if (step === 1 || !accountType) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-32">
        <div className="max-w-2xl w-full animate-fade-in">
          <div className="text-center mb-10">
            <div className="w-16 h-16 rounded-2xl gradient-brand flex items-center justify-center mx-auto mb-4">
              <span className="text-white font-black text-2xl tracking-tighter">BT</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 mb-2">{t('welcomeToBoulevard')}</h1>
            <p className="text-slate-500">{t('chooseAccountType')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <button
              onClick={() => { setAccountType('individual'); setStep(2); }}
              className="group bg-white rounded-2xl p-8 border-2 border-slate-100 hover:border-brand-500 transition-all text-center card-hover"
            >
              <div className="w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-5 group-hover:bg-brand-50 transition-colors">
                <User className="w-10 h-10 text-brand-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">{t('personalAccount')}</h2>
              <p className="text-slate-500 text-sm mb-6">{t('personalAccountDesc')}</p>
              <ul className="text-sm text-slate-600 space-y-2 text-right">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  {t('flightsAndHotels')}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  {t('applyVisas')}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  {t('trackBookings')}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  {t('exclusiveOffers')}
                </li>
              </ul>
              <div className="mt-6 btn-primary w-full text-center">
                {t('startPersonal')}
              </div>
            </button>

            <button
              onClick={() => { setAccountType('company'); setStep(2); }}
              className="group bg-white rounded-2xl p-8 border-2 border-slate-100 hover:border-amber-500 transition-all text-center card-hover"
            >
              <div className="w-20 h-20 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-5 group-hover:bg-amber-100 transition-colors">
                <Building2 className="w-10 h-10 text-amber-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">{t('companyAccount')}</h2>
              <p className="text-slate-500 text-sm mb-6">{t('companyAccountDesc')}</p>
              <ul className="text-sm text-slate-600 space-y-2 text-right">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  {t('bulkBookings')}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  {t('corporatePricing')}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  {t('financialReports')}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  {t('dedicatedManager')}
                </li>
              </ul>
              <div className="mt-6 bg-amber-500 hover:bg-amber-600 text-white font-semibold py-3 px-6 rounded-xl transition-all w-full text-center">
                {t('startCorporate')}
              </div>
            </button>
          </div>

          <p className="text-center text-slate-500 text-sm mt-8">
            {t('haveAccount')}{' '}
            <Link to="/login" className="text-brand-600 font-semibold hover:underline">{t('loginTitle')}</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-32">
      <div className="max-w-lg w-full animate-fade-in">
        <button onClick={() => { setStep(1); setAccountType(null); }} className="flex items-center gap-1 text-slate-500 hover:text-slate-700 text-sm mb-6">
          <BackArrow className="w-4 h-4" />
          {t('backToChoice')}
        </button>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
          <div className="text-center mb-8">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 ${
              accountType === 'company' ? 'bg-amber-50' : 'bg-brand-50'
            }`}>
              {accountType === 'company'
                ? <Building2 className="w-7 h-7 text-amber-600" />
                : <User className="w-7 h-7 text-brand-600" />
              }
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {accountType === 'company' ? t('createCorporateAccount') : t('createPersonalAccount')}
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              {accountType === 'company' ? t('createCorporateDesc') : t('createPersonalDesc')}
            </p>
          </div>

          <div className="space-y-4">
            {accountType === 'company' && (
              <>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">{t('companyName')}</label>
                  <div className="relative">
                    <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      placeholder={isAr ? 'مثال: شركة المستقبل للتجارة' : 'e.g. Future Trading Co.'}
                      className="input-field pr-10"
                      onChange={e => updateForm('companyName', e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">{t('taxId')}</label>
                  <div className="relative">
                    <FileText className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      placeholder={isAr ? 'رقم السجل التجاري' : 'Tax registration number'}
                      className="input-field pr-10"
                      onChange={e => updateForm('taxId', e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">{t('industry')}</label>
                  <div className="relative">
                    <Briefcase className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <select className="input-field pr-10 appearance-none" onChange={e => updateForm('industry', e.target.value)}>
                      <option value="">{isAr ? 'اختر مجال العمل' : 'Select industry'}</option>
                      <option value="tourism">{isAr ? 'سياحة وسفر' : 'Tourism & Travel'}</option>
                      <option value="travel-agency">{isAr ? 'وكالة سفر وحجوزات' : 'Travel Agency & Bookings'}</option>
                      <option value="hospitality">{isAr ? 'فنادق وضيافة' : 'Hotels & Hospitality'}</option>
                      <option value="transport">{isAr ? 'نقل وتوصيل' : 'Transport & Logistics'}</option>
                      <option value="events">{isAr ? 'فعاليات ومؤتمرات' : 'Events & Conferences'}</option>
                      <option value="trading">{isAr ? 'تجارة واستيراد' : 'Trading & Import'}</option>
                      <option value="tech">{isAr ? 'تكنولوجيا' : 'Technology'}</option>
                      <option value="construction">{isAr ? 'مقاولات وعقارات' : 'Construction & Real Estate'}</option>
                      <option value="medical">{isAr ? 'سياحة علاجية وطبي' : 'Medical Tourism & Healthcare'}</option>
                      <option value="education">{isAr ? 'تعليم وبعثات' : 'Education & Study Abroad'}</option>
                      <option value="government">{isAr ? 'جهة حكومية' : 'Government'}</option>
                      <option value="other">{isAr ? 'أخرى' : 'Other'}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">{t('travelersPerYear')}</label>
                  <div className="relative">
                    <Users className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <select className="input-field pr-10 appearance-none" onChange={e => updateForm('travelersCount', e.target.value)}>
                      <option value="">{isAr ? 'اختر' : 'Select'}</option>
                      <option value="1-5">1 - 5</option>
                      <option value="6-20">6 - 20</option>
                      <option value="21-50">21 - 50</option>
                      <option value="50+">{isAr ? 'أكثر من 50' : '50+'}</option>
                    </select>
                  </div>
                </div>
                <hr className="border-slate-100" />
                <p className="text-xs text-slate-500 font-medium">{t('accountManagerInfo')}</p>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">{t('firstName')}</label>
                <input
                  type="text"
                  placeholder={isAr ? 'محمد' : 'Mohamed'}
                  className="input-field"
                  onChange={e => updateForm('firstName', e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">{t('lastName')}</label>
                <input
                  type="text"
                  placeholder={isAr ? 'أحمد' : 'Ahmed'}
                  className="input-field"
                  onChange={e => updateForm('lastName', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">{t('email')}</label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  placeholder="email@example.com"
                  className="input-field pr-10"
                  dir="ltr"
                  onChange={e => updateForm('email', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">{t('phone')}</label>
              <div className="relative">
                <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="tel"
                  placeholder="+20 1XX XXX XXXX"
                  className="input-field pr-10"
                  dir="ltr"
                  onChange={e => updateForm('phone', e.target.value)}
                />
              </div>
            </div>

            {accountType === 'individual' && (
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">{t('nationality')}</label>
                <div className="relative">
                  <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <select className="input-field pr-10 appearance-none" onChange={e => updateForm('nationality', e.target.value)}>
                    <option value="">{isAr ? 'اختر الجنسية' : 'Select nationality'}</option>
                    <option value="EG">{isAr ? 'مصري' : 'Egyptian'}</option>
                    <option value="SA">{isAr ? 'سعودي' : 'Saudi'}</option>
                    <option value="AE">{isAr ? 'إماراتي' : 'Emirati'}</option>
                    <option value="KW">{isAr ? 'كويتي' : 'Kuwaiti'}</option>
                    <option value="QA">{isAr ? 'قطري' : 'Qatari'}</option>
                    <option value="BH">{isAr ? 'بحريني' : 'Bahraini'}</option>
                    <option value="OM">{isAr ? 'عُماني' : 'Omani'}</option>
                    <option value="JO">{isAr ? 'أردني' : 'Jordanian'}</option>
                    <option value="LB">{isAr ? 'لبناني' : 'Lebanese'}</option>
                    <option value="IQ">{isAr ? 'عراقي' : 'Iraqi'}</option>
                    <option value="SY">{isAr ? 'سوري' : 'Syrian'}</option>
                    <option value="SD">{isAr ? 'سوداني' : 'Sudanese'}</option>
                    <option value="LY">{isAr ? 'ليبي' : 'Libyan'}</option>
                    <option value="TN">{isAr ? 'تونسي' : 'Tunisian'}</option>
                    <option value="DZ">{isAr ? 'جزائري' : 'Algerian'}</option>
                    <option value="MA">{isAr ? 'مغربي' : 'Moroccan'}</option>
                    <option value="YE">{isAr ? 'يمني' : 'Yemeni'}</option>
                    <option value="PS">{isAr ? 'فلسطيني' : 'Palestinian'}</option>
                    <option value="other">{isAr ? 'أخرى' : 'Other'}</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">{t('password')}</label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="input-field pr-10 pl-10"
                  dir="ltr"
                  onChange={e => updateForm('password', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-1">{t('passwordMin')}</p>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 text-sm rounded-xl p-3 text-center font-medium">
                {error}
              </div>
            )}

            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" className="mt-1 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
              <span className="text-sm text-slate-600">
                {t('agreeTerms')}{' '}
                <Link to="/terms" className="text-brand-600 hover:underline">{t('terms')}</Link>
                {' '}{t('and')}{' '}
                <Link to="/privacy" className="text-brand-600 hover:underline">{t('privacy')}</Link>
              </span>
            </label>

            <button
              type="button"
              onClick={() => handleRegister()}
              disabled={loading}
              className={`w-full font-bold py-3.5 rounded-xl transition-all text-white text-lg cursor-pointer ${
                accountType === 'company' ? 'bg-amber-500 hover:bg-amber-600' : 'btn-primary'
              } ${loading ? 'opacity-70' : ''}`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {isAr ? 'جاري التسجيل...' : 'Creating account...'}
                </span>
              ) : t('createAccount')}
            </button>
          </div>
        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          {t('haveAccount')}{' '}
          <Link to="/login" className="text-brand-600 font-semibold hover:underline">{t('loginTitle')}</Link>
        </p>
      </div>
    </div>
  );
}
