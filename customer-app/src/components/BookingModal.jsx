import { useState } from 'react';
import { X, Plane, User, Mail, Phone, CreditCard, CheckCircle2, Download, Building, Globe, MessageCircle } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import AirlineLogo from './AirlineLogo';
import { saveBooking } from '../utils/bookings';
import { sendBookingNotification } from '../utils/notifications';

const steps = ['details', 'review', 'confirmed'];

export default function BookingModal({ item, type = 'flight', onClose }) {
  const { t, isAr } = useLang();
  const [step, setStep] = useState('details');
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', passport: '',
    firstNameEn: '', lastNameEn: '',
  });
  const [errors, setErrors] = useState({});
  const [savedBooking, setSavedBooking] = useState(null);

  function set(key, val) { setForm(f => ({ ...f, [key]: val })); setErrors(e => ({ ...e, [key]: '' })); }

  function validate() {
    const e = {};
    if (!form.firstName.trim()) e.firstName = isAr ? 'مطلوب' : 'Required';
    if (!form.lastName.trim()) e.lastName = isAr ? 'مطلوب' : 'Required';
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) e.email = isAr ? 'بريد إلكتروني غير صحيح' : 'Invalid email';
    if (!form.phone.trim()) e.phone = isAr ? 'مطلوب' : 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleNext() {
    if (step === 'details' && validate()) setStep('review');
    else if (step === 'review') {
      const booking = saveBooking({
        type,
        passenger: { ...form },
        item: {
          name: type === 'flight' ? (item.airline?.name || '') : (item.name || item.nameAr || ''),
          from: item.from, to: item.to,
          departure: item.departure, arrival: item.arrival,
          duration: item.duration,
        },
        price: item.displayPrice || item.price || 0,
      });
      setSavedBooking(booking);
      sendBookingNotification(booking);
      setStep('confirmed');
    }
  }

  const refNumber = savedBooking?.id || 'BLV-000000';

  const flightSummary = type === 'flight' && item ? (
    <div className="bg-blue-50 rounded-xl p-4">
      <div className="flex items-center gap-3 mb-3">
        <AirlineLogo code={item.airline?.code} />
        <div>
          <p className="font-bold text-slate-800">{item.airline?.name}</p>
          <p className="text-xs text-slate-500">{item.airline?.code}-{item.id}0{item.id}</p>
        </div>
      </div>
      <div className="flex items-center justify-between text-sm">
        <div className="text-center">
          <p className="text-xl font-bold">{item.departure}</p>
          <p className="text-slate-500">{item.from}</p>
        </div>
        <div className="flex-1 mx-4 flex flex-col items-center">
          <Plane className="w-5 h-5 text-blue-500 -rotate-90" />
          <p className="text-xs text-slate-400 mt-1">{isAr ? item.durationAr : item.duration}</p>
        </div>
        <div className="text-center">
          <p className="text-xl font-bold">{item.arrival}</p>
          <p className="text-slate-500">{item.to}</p>
        </div>
      </div>
    </div>
  ) : type === 'hotel' && item ? (
    <div className="bg-emerald-50 rounded-xl p-4">
      <div className="flex items-center gap-3 mb-2">
        <Building className="w-6 h-6 text-emerald-600" />
        <div>
          <p className="font-bold text-slate-800">{isAr ? item.nameAr : item.name}</p>
          <p className="text-xs text-slate-500">{isAr ? item.locationAr : item.location}</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        {Array.from({ length: item.stars }).map((_, i) => (
          <span key={i} className="text-amber-400 text-sm">★</span>
        ))}
      </div>
    </div>
  ) : null;

  if (step === 'confirmed') {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
        <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
          {/* Boulevard Logo */}
          <div className="bg-gradient-to-l from-blue-800 to-blue-600 rounded-t-2xl px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
                <Globe className="w-5 h-5 text-blue-700" />
              </div>
              <div>
                <p className="text-white font-black text-lg tracking-wide leading-none">BOULEVARD</p>
                <p className="text-blue-200 text-[10px] font-semibold tracking-[3px]">TRAVELS</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          <div className="p-6">
          <div className="text-center mb-6">
            <div className="w-20 h-20 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">{isAr ? 'تم تأكيد الحجز!' : 'Booking Confirmed!'}</h2>
            <p className="text-slate-500 mt-2">{isAr ? 'تم إرسال تفاصيل الحجز على بريدك الإلكتروني' : 'Booking details sent to your email'}</p>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 mb-4">
            <div className="text-center mb-3">
              <p className="text-xs text-slate-500">{isAr ? 'رقم الحجز' : 'Booking Reference'}</p>
              <p className="text-2xl font-black text-blue-700 tracking-wider">{refNumber}</p>
            </div>
            <div className="border-t border-dashed border-slate-200 pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">{isAr ? 'الاسم' : 'Name'}</span>
                <span className="font-semibold">{form.firstName} {form.lastName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isAr ? 'البريد' : 'Email'}</span>
                <span className="font-semibold text-xs">{form.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isAr ? 'الهاتف' : 'Phone'}</span>
                <span className="font-semibold">{form.phone}</span>
              </div>
            </div>
          </div>

          {flightSummary}

          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-3">
            <p className="text-sm text-amber-800 font-semibold">{isAr ? 'ملاحظة مهمة' : 'Important Note'}</p>
            <p className="text-xs text-amber-700 mt-1">
              {isAr
                ? 'سيتم التواصل معك خلال ساعة لتأكيد الحجز النهائي وإتمام عملية الدفع.'
                : 'We will contact you within an hour to finalize your booking and complete payment.'
              }
            </p>
          </div>

          <div className="flex gap-3 mt-5">
            <button onClick={onClose} className="flex-1 btn-primary flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {isAr ? 'تم' : 'Done'}
            </button>
          </div>

          <div className="mt-3 text-center">
            <a
              href={`https://wa.me/201021202439?text=${encodeURIComponent(
                `مرحباً، أنا ${form.firstName} ${form.lastName}\nرقم حجزي: ${refNumber}\nأرجو تأكيد الحجز`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-green-600 hover:text-green-700 font-medium"
            >
              <MessageCircle className="w-4 h-4" />
              {isAr ? 'تواصل معنا عبر واتساب' : 'Contact us on WhatsApp'}
            </a>
          </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Boulevard Logo Header */}
        <div className="bg-gradient-to-l from-blue-800 to-blue-600 rounded-t-2xl px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
              <Globe className="w-5 h-5 text-blue-700" />
            </div>
            <div>
              <p className="text-white font-black text-lg tracking-wide leading-none">BOULEVARD</p>
              <p className="text-blue-200 text-[10px] font-semibold tracking-[3px]">TRAVELS</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 py-3 z-10">
          <h2 className="text-lg font-bold text-slate-900">
            {step === 'details'
              ? (isAr ? 'بيانات المسافر' : 'Passenger Details')
              : (isAr ? 'مراجعة الحجز' : 'Review Booking')
            }
          </h2>
        </div>

        <div className="p-5 space-y-4">
          {/* Progress */}
          <div className="flex items-center gap-2 mb-2">
            {['details', 'review', 'confirmed'].map((s, i) => (
              <div key={s} className="flex items-center gap-2 flex-1">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  steps.indexOf(step) >= i ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'
                }`}>{i + 1}</div>
                {i < 2 && <div className={`flex-1 h-0.5 ${steps.indexOf(step) > i ? 'bg-blue-600' : 'bg-slate-100'}`} />}
              </div>
            ))}
          </div>

          {flightSummary}

          {step === 'details' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block flex items-center gap-1">
                    <User className="w-3 h-3" /> {isAr ? 'الاسم الأول' : 'First Name'}
                  </label>
                  <input value={form.firstName} onChange={e => set('firstName', e.target.value)}
                    className={`input-field text-sm ${errors.firstName ? 'border-red-400' : ''}`}
                    placeholder={isAr ? 'محمد' : 'Mohamed'} />
                  {errors.firstName && <p className="text-xs text-red-500 mt-1">{errors.firstName}</p>}
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">{isAr ? 'اسم العائلة' : 'Last Name'}</label>
                  <input value={form.lastName} onChange={e => set('lastName', e.target.value)}
                    className={`input-field text-sm ${errors.lastName ? 'border-red-400' : ''}`}
                    placeholder={isAr ? 'أحمد' : 'Ahmed'} />
                  {errors.lastName && <p className="text-xs text-red-500 mt-1">{errors.lastName}</p>}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block flex items-center gap-1">
                  <Mail className="w-3 h-3" /> {isAr ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                  className={`input-field text-sm ${errors.email ? 'border-red-400' : ''}`}
                  placeholder="example@email.com" />
                {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {isAr ? 'رقم الهاتف' : 'Phone Number'}
                </label>
                <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)}
                  className={`input-field text-sm ${errors.phone ? 'border-red-400' : ''}`}
                  placeholder="+20 1XX XXX XXXX" />
                {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block flex items-center gap-1">
                  <CreditCard className="w-3 h-3" /> {isAr ? 'رقم جواز السفر (اختياري)' : 'Passport Number (optional)'}
                </label>
                <input value={form.passport} onChange={e => set('passport', e.target.value)}
                  className="input-field text-sm" placeholder="A12345678" />
              </div>
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-3">
              <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
                <h3 className="font-bold text-slate-800 mb-2">{isAr ? 'بيانات المسافر' : 'Passenger Info'}</h3>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isAr ? 'الاسم' : 'Name'}</span>
                  <span className="font-semibold">{form.firstName} {form.lastName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isAr ? 'البريد' : 'Email'}</span>
                  <span className="font-semibold">{form.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isAr ? 'الهاتف' : 'Phone'}</span>
                  <span className="font-semibold">{form.phone}</span>
                </div>
                {form.passport && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{isAr ? 'جواز السفر' : 'Passport'}</span>
                    <span className="font-semibold">{form.passport}</span>
                  </div>
                )}
              </div>

              <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-700">{isAr ? 'المبلغ الإجمالي' : 'Total Amount'}</span>
                  <span className="text-2xl font-black text-green-700">
                    {item?.displayPrice?.toLocaleString() || '—'} <span className="text-sm font-normal">{isAr ? 'ج.م' : 'EGP'}</span>
                  </span>
                </div>
                <p className="text-xs text-green-600 mt-1">
                  {isAr ? 'الدفع عند التأكيد - لا يتم خصم أي مبلغ الآن' : 'Pay on confirmation - no charge now'}
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                <p className="text-xs text-blue-700">
                  {isAr
                    ? 'بالضغط على "تأكيد الحجز" أنت توافق على شروط وأحكام بوليفارد ترافلز. سيتم التواصل معك لإتمام الدفع والتأكيد النهائي.'
                    : 'By clicking "Confirm Booking" you agree to Boulevard Travels terms. We will contact you to complete payment and final confirmation.'
                  }
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-slate-100 p-4 flex gap-3 rounded-b-2xl">
          {step === 'review' && (
            <button onClick={() => setStep('details')} className="flex-1 py-3 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50">
              {isAr ? 'رجوع' : 'Back'}
            </button>
          )}
          <button onClick={handleNext} className="flex-1 btn-primary !py-3 font-bold">
            {step === 'details'
              ? (isAr ? 'متابعة' : 'Continue')
              : (isAr ? 'تأكيد الحجز ✓' : 'Confirm Booking ✓')
            }
          </button>
        </div>
      </div>
    </div>
  );
}
