import { useState } from 'react';
import {
  User, FileText, Plane, Building, FileCheck, Package, Settings,
  Camera, Upload, CheckCircle2, Clock, AlertCircle, ChevronLeft,
  Calendar, Eye, LogOut, Bell, Shield, CreditCard
} from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

const mockBookings = [
  { id: 'BK-001', type: 'flight', title: 'القاهرة → دبي', titleEn: 'Cairo → Dubai', date: '2027-01-15', status: 'confirmed', price: 4500, details: 'مصر للطيران - MS903', detailsEn: 'EgyptAir - MS903' },
  { id: 'BK-002', type: 'hotel', title: 'هيلتون إسطنبول البوسفور', titleEn: 'Hilton Istanbul Bosphorus', date: '2027-02-10', status: 'pending', price: 3400, details: '4 ليالي - غرفة ديلوكس', detailsEn: '4 nights - Deluxe Room' },
  { id: 'BK-003', type: 'visa', title: 'تأشيرة سياحية - الإمارات', titleEn: 'Tourist Visa - UAE', date: '2027-01-05', status: 'processing', price: 1300, details: '30 يوم - قيد المعالجة', detailsEn: '30 days - Processing' },
  { id: 'BK-004', type: 'package', title: 'باقة دبي الساحرة', titleEn: 'Dubai Charm Package', date: '2027-03-20', status: 'confirmed', price: 24000, details: '5 أيام / 4 ليالي - شخصين', detailsEn: '5 days / 4 nights - 2 persons' },
];

const mockDocuments = [
  { id: 1, name: 'جواز السفر', nameEn: 'Passport', type: 'passport', uploaded: '2026-12-01', expiry: '2029-06-15', status: 'valid' },
  { id: 2, name: 'الصورة الشخصية', nameEn: 'Personal Photo', type: 'photo', uploaded: '2026-12-01', status: 'valid' },
  { id: 3, name: 'كشف حساب بنكي', nameEn: 'Bank Statement', type: 'bank', uploaded: '2026-11-20', status: 'expired' },
];

const typeIcons = { flight: Plane, hotel: Building, visa: FileCheck, package: Package };

export default function Profile() {
  const [tab, setTab] = useState('bookings');
  const { t, isAr } = useLang();

  const statusConfig = {
    confirmed: { label: t('confirmed'), color: 'bg-green-50 text-green-700', icon: CheckCircle2 },
    pending: { label: t('pending'), color: 'bg-amber-50 text-amber-700', icon: Clock },
    processing: { label: t('processing'), color: 'bg-blue-50 text-blue-700', icon: Clock },
    cancelled: { label: t('cancelled'), color: 'bg-red-50 text-red-700', icon: AlertCircle },
  };

  const tabs = [
    { id: 'bookings', label: t('myBookings'), icon: Plane },
    { id: 'documents', label: t('myDocuments'), icon: FileText },
    { id: 'profile', label: t('myInfo'), icon: User },
    { id: 'settings', label: t('settings'), icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      <div className="gradient-brand py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-white/10 flex items-center justify-center">
                <User className="w-10 h-10 text-white" />
              </div>
              <button className="absolute -bottom-1 -left-1 w-7 h-7 rounded-full bg-white shadow-lg flex items-center justify-center">
                <Camera className="w-3.5 h-3.5 text-slate-600" />
              </button>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{isAr ? 'محمد أحمد' : 'Mohamed Ahmed'}</h1>
              <p className="text-blue-200 text-sm">
                {t('personalAccount')} • {isAr ? 'عضو منذ ديسمبر 2026' : 'Member since Dec 2026'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="bg-gold-400/20 text-gold-400 text-xs font-bold px-2 py-0.5 rounded-full">{t('goldMember')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-4">
        <div className="bg-white rounded-2xl shadow-lg p-1.5 flex gap-1 mb-6 overflow-x-auto">
          {tabs.map(tb => (
            <button
              key={tb.id}
              onClick={() => setTab(tb.id)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all whitespace-nowrap px-3 ${
                tab === tb.id ? 'bg-brand-50 text-brand-700 shadow-sm' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <tb.icon className="w-4 h-4" />
              {tb.label}
            </button>
          ))}
        </div>

        {tab === 'bookings' && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-lg font-bold text-slate-900">{t('myBookings')} ({mockBookings.length})</h2>
            {mockBookings.map(booking => {
              const TypeIcon = typeIcons[booking.type];
              const status = statusConfig[booking.status];
              return (
                <div key={booking.id} className="bg-white rounded-2xl border border-slate-100 p-5 card-hover">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center shrink-0">
                      <TypeIcon className="w-6 h-6 text-brand-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-bold text-slate-900">{isAr ? booking.title : booking.titleEn}</h3>
                          <p className="text-sm text-slate-500">{isAr ? booking.details : booking.detailsEn}</p>
                        </div>
                        <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                          <status.icon className="w-3 h-3" />
                          {status.label}
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50">
                        <div className="flex items-center gap-4 text-sm text-slate-400">
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {booking.date}</span>
                          <span>#{booking.id}</span>
                        </div>
                        <span className="font-bold text-brand-700">{booking.price.toLocaleString()} {t('egp')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'documents' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{t('myDocuments')}</h2>
              <button className="flex items-center gap-2 btn-primary text-sm !py-2.5">
                <Upload className="w-4 h-4" />
                {t('uploadNew')}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {mockDocuments.map(doc => (
                <div key={doc.id} className={`bg-white rounded-2xl border-2 p-5 ${
                  doc.status === 'valid' ? 'border-green-100' : 'border-red-100'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        doc.status === 'valid' ? 'bg-green-50' : 'bg-red-50'
                      }`}>
                        <FileText className={`w-5 h-5 ${doc.status === 'valid' ? 'text-green-600' : 'text-red-600'}`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{isAr ? doc.name : doc.nameEn}</h3>
                        <p className="text-xs text-slate-400">{isAr ? 'رُفع في' : 'Uploaded'} {doc.uploaded}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                      doc.status === 'valid' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {doc.status === 'valid' ? t('valid') : t('expired')}
                    </span>
                  </div>
                  {doc.expiry && (
                    <p className="text-sm text-slate-500">{isAr ? 'ينتهي في' : 'Expires'}: {doc.expiry}</p>
                  )}
                  <div className="flex gap-2 mt-3">
                    <button className="flex-1 flex items-center justify-center gap-1 text-sm text-brand-600 bg-brand-50 hover:bg-brand-100 py-2 rounded-lg transition-all">
                      <Eye className="w-4 h-4" /> {t('view')}
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-1 text-sm text-slate-600 bg-slate-50 hover:bg-slate-100 py-2 rounded-lg transition-all">
                      <Upload className="w-4 h-4" /> {t('update')}
                    </button>
                  </div>
                </div>
              ))}

              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-5 flex flex-col items-center justify-center text-center min-h-[180px] hover:border-brand-300 transition-colors cursor-pointer">
                <Upload className="w-8 h-8 text-slate-300 mb-2" />
                <p className="font-medium text-slate-500">{t('uploadNew')}</p>
                <p className="text-xs text-slate-400 mt-1">{isAr ? 'صور، PDF، أو مستندات' : 'Photos, PDFs, or documents'}</p>
              </div>
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="bg-white rounded-2xl shadow-sm p-6 animate-fade-in">
            <h2 className="text-lg font-bold text-slate-900 mb-6">{t('myInfo')}</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">{t('firstName')}</label>
                  <input type="text" defaultValue={isAr ? 'محمد' : 'Mohamed'} className="input-field" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">{t('lastName')}</label>
                  <input type="text" defaultValue={isAr ? 'أحمد' : 'Ahmed'} className="input-field" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">{t('email')}</label>
                <input type="email" defaultValue="mohamed@example.com" className="input-field" dir="ltr" />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">{t('phone')}</label>
                <input type="tel" defaultValue="+20 100 000 0000" className="input-field" dir="ltr" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">{t('nationality')}</label>
                  <input type="text" defaultValue={isAr ? 'مصري' : 'Egyptian'} className="input-field" readOnly />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">{isAr ? 'رقم الباسبور' : 'Passport No.'}</label>
                  <input type="text" defaultValue="A12345678" className="input-field" dir="ltr" />
                </div>
              </div>
              <button className="btn-primary mt-4">{t('saveChanges')}</button>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-sm p-5">
              <h3 className="font-bold text-slate-900 mb-4">{t('notifications')}</h3>
              <div className="space-y-3">
                {[
                  { label: isAr ? 'إشعارات الحجوزات' : 'Booking Notifications', desc: isAr ? 'تحديثات عن حالة حجوزاتك' : 'Updates about your bookings' },
                  { label: isAr ? 'العروض والخصومات' : 'Offers & Discounts', desc: isAr ? 'أحدث العروض والباقات' : 'Latest offers and packages' },
                  { label: isAr ? 'تذكيرات السفر' : 'Travel Reminders', desc: isAr ? 'تذكير قبل موعد السفر' : 'Reminder before travel date' },
                ].map((n, i) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-slate-900 text-sm">{n.label}</p>
                      <p className="text-xs text-slate-400">{n.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600" />
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-5">
              <h3 className="font-bold text-slate-900 mb-4">{t('security')}</h3>
              <div className="space-y-3">
                <button className="w-full flex items-center justify-between py-3 px-4 rounded-xl hover:bg-slate-50 transition-all">
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-slate-400" />
                    <span className="font-medium text-slate-700">{t('changePassword')}</span>
                  </div>
                  <ChevronLeft className={`w-4 h-4 text-slate-400 ${!isAr ? 'rotate-180' : ''}`} />
                </button>
                <button className="w-full flex items-center justify-between py-3 px-4 rounded-xl hover:bg-slate-50 transition-all">
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-5 h-5 text-slate-400" />
                    <span className="font-medium text-slate-700">{t('paymentMethods')}</span>
                  </div>
                  <ChevronLeft className={`w-4 h-4 text-slate-400 ${!isAr ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>

            <button className="w-full flex items-center justify-center gap-2 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-all font-medium">
              <LogOut className="w-5 h-5" />
              {t('logout')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
