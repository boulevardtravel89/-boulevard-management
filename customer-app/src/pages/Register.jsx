import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  User, Building2, Mail, Lock, Phone, Globe, Eye, EyeOff,
  MapPin, FileText, Users, ArrowRight, CheckCircle2, Briefcase
} from 'lucide-react';

export default function Register() {
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type') || null;
  const [accountType, setAccountType] = useState(initialType);
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState(initialType ? 2 : 1);
  const [form, setForm] = useState({});

  const updateForm = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  if (step === 1 || !accountType) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-24">
        <div className="max-w-2xl w-full animate-fade-in">
          <div className="text-center mb-10">
            <div className="w-16 h-16 rounded-2xl gradient-brand flex items-center justify-center mx-auto mb-4">
              <Globe className="w-9 h-9 text-white" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 mb-2">مرحباً بك في بوليفارد</h1>
            <p className="text-slate-500">اختر نوع الحساب المناسب لك</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Individual Account */}
            <button
              onClick={() => { setAccountType('individual'); setStep(2); }}
              className="group bg-white rounded-2xl p-8 border-2 border-slate-100 hover:border-brand-500 transition-all text-center card-hover"
            >
              <div className="w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-5 group-hover:bg-brand-50 transition-colors">
                <User className="w-10 h-10 text-brand-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">حساب فردي</h2>
              <p className="text-slate-500 text-sm mb-6">
                للأفراد والعائلات - احجز رحلاتك وتأشيراتك بسهولة
              </p>
              <ul className="text-sm text-slate-600 space-y-2 text-right">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  حجز طيران وفنادق
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  تقديم تأشيرات سياحية
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  متابعة حجوزاتك في مكان واحد
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  عروض وخصومات حصرية
                </li>
              </ul>
              <div className="mt-6 btn-primary w-full text-center">
                ابدأ كحساب فردي
              </div>
            </button>

            {/* Company Account */}
            <button
              onClick={() => { setAccountType('company'); setStep(2); }}
              className="group bg-white rounded-2xl p-8 border-2 border-slate-100 hover:border-amber-500 transition-all text-center card-hover"
            >
              <div className="w-20 h-20 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-5 group-hover:bg-amber-100 transition-colors">
                <Building2 className="w-10 h-10 text-amber-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">حساب شركة</h2>
              <p className="text-slate-500 text-sm mb-6">
                للشركات والمؤسسات - إدارة سفر فريقك بكفاءة
              </p>
              <ul className="text-sm text-slate-600 space-y-2 text-right">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  حجوزات جماعية للموظفين
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  أسعار خاصة للشركات
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  تقارير مالية وإدارية
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  مدير حساب مخصص
                </li>
              </ul>
              <div className="mt-6 bg-amber-500 hover:bg-amber-600 text-white font-semibold py-3 px-6 rounded-xl transition-all w-full text-center">
                ابدأ كحساب شركة
              </div>
            </button>
          </div>

          <p className="text-center text-slate-500 text-sm mt-8">
            عندك حساب بالفعل؟{' '}
            <Link to="/login" className="text-brand-600 font-semibold hover:underline">سجّل دخول</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-24">
      <div className="max-w-lg w-full animate-fade-in">
        <button onClick={() => { setStep(1); setAccountType(null); }} className="flex items-center gap-1 text-slate-500 hover:text-slate-700 text-sm mb-6">
          <ArrowRight className="w-4 h-4" />
          رجوع لاختيار نوع الحساب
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
              {accountType === 'company' ? 'تسجيل حساب شركة' : 'تسجيل حساب فردي'}
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              {accountType === 'company' ? 'أنشئ حساب لشركتك وابدأ بحجز رحلات فريقك' : 'أنشئ حسابك وابدأ بحجز رحلتك القادمة'}
            </p>
          </div>

          <div className="space-y-4">
            {accountType === 'company' && (
              <>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">اسم الشركة</label>
                  <div className="relative">
                    <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="مثال: شركة المستقبل للتجارة"
                      className="input-field pr-10"
                      onChange={e => updateForm('companyName', e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">السجل التجاري (اختياري)</label>
                  <div className="relative">
                    <FileText className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="رقم السجل التجاري"
                      className="input-field pr-10"
                      onChange={e => updateForm('taxId', e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">مجال العمل</label>
                  <div className="relative">
                    <Briefcase className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <select className="input-field pr-10 appearance-none" onChange={e => updateForm('industry', e.target.value)}>
                      <option value="">اختر مجال العمل</option>
                      <option value="trading">تجارة</option>
                      <option value="tech">تكنولوجيا</option>
                      <option value="construction">مقاولات</option>
                      <option value="medical">طبي</option>
                      <option value="education">تعليم</option>
                      <option value="government">حكومي</option>
                      <option value="other">أخرى</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">عدد الموظفين المتوقع سفرهم سنوياً</label>
                  <div className="relative">
                    <Users className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <select className="input-field pr-10 appearance-none" onChange={e => updateForm('travelersCount', e.target.value)}>
                      <option value="">اختر</option>
                      <option value="1-5">1 - 5</option>
                      <option value="6-20">6 - 20</option>
                      <option value="21-50">21 - 50</option>
                      <option value="50+">أكثر من 50</option>
                    </select>
                  </div>
                </div>
                <hr className="border-slate-100" />
                <p className="text-xs text-slate-500 font-medium">بيانات مسؤول الحساب</p>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">الاسم الأول</label>
                <input
                  type="text"
                  placeholder="محمد"
                  className="input-field"
                  onChange={e => updateForm('firstName', e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">اسم العائلة</label>
                <input
                  type="text"
                  placeholder="أحمد"
                  className="input-field"
                  onChange={e => updateForm('lastName', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">البريد الإلكتروني</label>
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
              <label className="text-sm font-medium text-slate-700 mb-1 block">رقم الهاتف</label>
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
                <label className="text-sm font-medium text-slate-700 mb-1 block">الجنسية</label>
                <div className="relative">
                  <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <select className="input-field pr-10 appearance-none" onChange={e => updateForm('nationality', e.target.value)}>
                    <option value="">اختر الجنسية</option>
                    <option value="EG">مصري</option>
                    <option value="SA">سعودي</option>
                    <option value="AE">إماراتي</option>
                    <option value="KW">كويتي</option>
                    <option value="QA">قطري</option>
                    <option value="BH">بحريني</option>
                    <option value="OM">عُماني</option>
                    <option value="JO">أردني</option>
                    <option value="LB">لبناني</option>
                    <option value="IQ">عراقي</option>
                    <option value="SY">سوري</option>
                    <option value="SD">سوداني</option>
                    <option value="LY">ليبي</option>
                    <option value="TN">تونسي</option>
                    <option value="DZ">جزائري</option>
                    <option value="MA">مغربي</option>
                    <option value="YE">يمني</option>
                    <option value="PS">فلسطيني</option>
                    <option value="other">أخرى</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">كلمة المرور</label>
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
              <p className="text-xs text-slate-400 mt-1">8 أحرف على الأقل</p>
            </div>

            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" className="mt-1 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
              <span className="text-sm text-slate-600">
                أوافق على{' '}
                <Link to="/terms" className="text-brand-600 hover:underline">الشروط والأحكام</Link>
                {' '}و{' '}
                <Link to="/privacy" className="text-brand-600 hover:underline">سياسة الخصوصية</Link>
              </span>
            </label>

            <button className={`w-full font-bold py-3.5 rounded-xl transition-all text-white text-lg ${
              accountType === 'company'
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'btn-primary'
            }`}>
              إنشاء الحساب
            </button>
          </div>
        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          عندك حساب بالفعل؟{' '}
          <Link to="/login" className="text-brand-600 font-semibold hover:underline">سجّل دخول</Link>
        </p>
      </div>
    </div>
  );
}
