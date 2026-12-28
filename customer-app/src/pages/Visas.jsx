import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileCheck, Upload, CheckCircle2, Clock, AlertCircle, ChevronLeft,
  Camera, FileText, CreditCard, Building2, Shield, ArrowRight, ArrowLeft,
  X, ChevronDown, Download
} from 'lucide-react';
import { visaCountries } from '../data/destinations';
import { useLang } from '../contexts/LanguageContext';

export default function Visas() {
  const [selected, setSelected] = useState(null);
  const [applying, setApplying] = useState(false);
  const [step, setStep] = useState(1);
  const [uploadedDocs, setUploadedDocs] = useState({});
  const { t, isAr } = useLang();

  const selectedVisa = visaCountries.find(v => v.id === selected);

  const docLabels = {
    passport: { label: isAr ? 'جواز السفر' : 'Passport', icon: FileText, desc: isAr ? 'صورة واضحة لصفحة البيانات' : 'Clear photo of data page' },
    photo: { label: isAr ? 'الصورة الشخصية' : 'Personal Photo', icon: Camera, desc: isAr ? 'بخلفية بيضاء 4x6 سم' : 'White background 4x6 cm' },
    bank_statement: { label: isAr ? 'كشف حساب بنكي' : 'Bank Statement', icon: CreditCard, desc: isAr ? 'آخر 3-6 شهور' : 'Last 3-6 months' },
    hotel_booking: { label: isAr ? 'حجز الفندق' : 'Hotel Booking', icon: Building2, desc: isAr ? 'تأكيد الحجز' : 'Booking confirmation' },
    flight_ticket: { label: isAr ? 'تذكرة الطيران' : 'Flight Ticket', icon: FileCheck, desc: isAr ? 'ذهاب وعودة' : 'Round trip' },
    insurance: { label: isAr ? 'تأمين صحي للسفر' : 'Travel Insurance', icon: Shield, desc: isAr ? 'تغطية كاملة' : 'Full coverage' },
    employment_letter: { label: isAr ? 'خطاب جهة العمل' : 'Employment Letter', icon: FileText, desc: isAr ? 'مختوم ومعتمد' : 'Stamped & certified' },
    vaccination: { label: isAr ? 'شهادة التطعيم' : 'Vaccination Certificate', icon: FileCheck, desc: isAr ? 'الحمى الشوكية' : 'Meningitis' },
    itinerary: { label: isAr ? 'برنامج الرحلة' : 'Travel Itinerary', icon: FileText, desc: isAr ? 'تفاصيل الرحلة كاملة' : 'Complete trip details' },
    residence_proof: { label: isAr ? 'إثبات الإقامة' : 'Proof of Residence', icon: Building2, desc: isAr ? 'فاتورة مرافق أو عقد' : 'Utility bill or contract' },
  };

  const handleUpload = (docType) => {
    setUploadedDocs(prev => ({ ...prev, [docType]: { name: `${docType}_document.pdf`, uploaded: true } }));
  };

  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const steps = [t('personalInfo'), t('uploadDocs'), t('reviewAndPay')];

  if (applying && selectedVisa) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28">
        <div className="bg-gradient-to-br from-purple-600 to-purple-800 py-8">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <button onClick={() => { setApplying(false); setStep(1); }} className="flex items-center gap-1 text-white/70 hover:text-white text-sm mb-4">
              <BackArrow className="w-4 h-4" />
              {t('back')}
            </button>
            <h1 className="text-2xl font-bold text-white mb-1">{t('applyFor')} {isAr ? selectedVisa.visaType : selectedVisa.visaTypeEn}</h1>
            <p className="text-purple-200">{selectedVisa.flag} {isAr ? selectedVisa.country : selectedVisa.countryEn}</p>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-6">
          <div className="bg-white rounded-2xl shadow-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              {steps.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    step > i + 1 ? 'bg-green-500 text-white' :
                    step === i + 1 ? 'bg-purple-600 text-white' :
                    'bg-slate-100 text-slate-400'
                  }`}>
                    {step > i + 1 ? <CheckCircle2 className="w-5 h-5" /> : i + 1}
                  </div>
                  <span className={`text-sm font-medium hidden sm:block ${step === i + 1 ? 'text-purple-700' : 'text-slate-400'}`}>{s}</span>
                  {i < 2 && <div className={`w-8 sm:w-16 h-0.5 ${step > i + 1 ? 'bg-green-500' : 'bg-slate-100'}`} />}
                </div>
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
              <h2 className="text-lg font-bold text-slate-900 mb-6">{t('personalInfo')}</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">{t('firstNamePassport')}</label>
                    <input type="text" placeholder="MOHAMED" className="input-field" dir="ltr" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">{t('lastNamePassport')}</label>
                    <input type="text" placeholder="AHMED" className="input-field" dir="ltr" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">{t('dateOfBirth')}</label>
                    <input type="date" className="input-field" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">{t('nationality')}</label>
                    <select className="input-field appearance-none">
                      <option>{isAr ? 'مصري' : 'Egyptian'}</option>
                      <option>{isAr ? 'سعودي' : 'Saudi'}</option>
                      <option>{isAr ? 'أخرى' : 'Other'}</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">{t('passportNo')}</label>
                    <input type="text" placeholder="A12345678" className="input-field" dir="ltr" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">{t('passportExpiry')}</label>
                    <input type="date" className="input-field" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">{t('expectedTravel')}</label>
                  <input type="date" className="input-field" />
                </div>
                <button onClick={() => setStep(2)} className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3.5 rounded-xl transition-all mt-4">
                  {t('nextUploadDocs')}
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
              <h2 className="text-lg font-bold text-slate-900 mb-2">{t('uploadRequired')}</h2>
              <p className="text-sm text-slate-500 mb-6">{t('uploadClearPhotos')}</p>

              <div className="space-y-4">
                {selectedVisa.documents.map(docType => {
                  const doc = docLabels[docType];
                  if (!doc) return null;
                  const uploaded = uploadedDocs[docType];
                  return (
                    <div key={docType} className={`border-2 rounded-xl p-4 transition-all ${
                      uploaded ? 'border-green-200 bg-green-50' : 'border-dashed border-slate-200 hover:border-purple-300'
                    }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${uploaded ? 'bg-green-100' : 'bg-slate-50'}`}>
                            {uploaded ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : <doc.icon className="w-5 h-5 text-slate-400" />}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 text-sm">{doc.label}</p>
                            <p className="text-xs text-slate-500">{doc.desc}</p>
                          </div>
                        </div>
                        {uploaded ? (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-green-600 font-medium">{t('uploaded')}</span>
                            <button onClick={() => setUploadedDocs(prev => { const n = {...prev}; delete n[docType]; return n; })} className="text-slate-400 hover:text-red-500">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => handleUpload(docType)} className="flex items-center gap-2 bg-purple-50 hover:bg-purple-100 text-purple-700 px-4 py-2 rounded-lg text-sm font-medium transition-all">
                            <Upload className="w-4 h-4" />
                            {t('upload')}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(1)} className="flex-1 btn-outline !border-slate-200 !text-slate-600">
                  {t('previous')}
                </button>
                <button onClick={() => setStep(3)} className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl transition-all">
                  {t('nextReview')}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
              <h2 className="text-lg font-bold text-slate-900 mb-6">{t('reviewApplication')}</h2>

              <div className="bg-purple-50 rounded-xl p-4 mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-purple-900">{selectedVisa.flag} {isAr ? selectedVisa.visaType : selectedVisa.visaTypeEn}</h3>
                  <span className="text-sm bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-medium">{isAr ? selectedVisa.duration : selectedVisa.durationEn}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-purple-600">{t('countryLabel')}</span>
                    <p className="font-semibold text-purple-900">{isAr ? selectedVisa.country : selectedVisa.countryEn}</p>
                  </div>
                  <div>
                    <span className="text-purple-600">{t('processingTime')}</span>
                    <p className="font-semibold text-purple-900">{isAr ? selectedVisa.processingTime : selectedVisa.processingTimeEn}</p>
                  </div>
                </div>
              </div>

              <div className="border border-slate-100 rounded-xl p-4 mb-6">
                <h3 className="font-bold text-slate-900 mb-3">{t('uploadedDocs')}</h3>
                <div className="space-y-2">
                  {selectedVisa.documents.map(docType => {
                    const doc = docLabels[docType];
                    const uploaded = uploadedDocs[docType];
                    return (
                      <div key={docType} className="flex items-center justify-between py-2">
                        <span className="text-sm text-slate-700">{doc?.label}</span>
                        {uploaded ? (
                          <span className="flex items-center gap-1 text-green-600 text-xs font-medium">
                            <CheckCircle2 className="w-4 h-4" /> {t('attachedDoc')}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-amber-600 text-xs font-medium">
                            <AlertCircle className="w-4 h-4" /> {t('notAttached')}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border border-slate-100 rounded-xl p-4 mb-6">
                <div className="flex items-center justify-between text-lg">
                  <span className="font-bold text-slate-900">{t('totalAmount')}</span>
                  <span className="font-black text-purple-700 text-2xl">{selectedVisa.price.toLocaleString()} {t('egp')}</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{t('includingFees')}</p>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="flex-1 btn-outline !border-slate-200 !text-slate-600">
                  {t('previous')}
                </button>
                <button className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3.5 rounded-xl transition-all text-lg">
                  {t('confirmAndPay')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      <div className="bg-gradient-to-br from-purple-600 to-purple-800 py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <FileCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{t('touristVisas')}</h1>
              <p className="text-purple-200 text-sm">{t('visasSubtitle')}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visaCountries.map(visa => (
            <div
              key={visa.id}
              className={`bg-white rounded-2xl border-2 p-5 cursor-pointer transition-all card-hover ${
                selected === visa.id ? 'border-purple-500 shadow-lg shadow-purple-100' : 'border-slate-100'
              }`}
              onClick={() => setSelected(visa.id)}
            >
              <div className="flex items-center gap-3 mb-4">
                <span className="text-4xl">{visa.flag}</span>
                <div>
                  <h3 className="font-bold text-slate-900">{isAr ? visa.country : visa.countryEn}</h3>
                  <p className="text-sm text-purple-600 font-medium">{isAr ? visa.visaType : visa.visaTypeEn}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-slate-50 rounded-lg p-2.5">
                  <p className="text-xs text-slate-400">{t('durationLabel')}</p>
                  <p className="font-semibold text-slate-900 text-sm">{isAr ? visa.duration : visa.durationEn}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-2.5">
                  <p className="text-xs text-slate-400">{t('processingLabel')}</p>
                  <p className="font-semibold text-slate-900 text-sm">{isAr ? visa.processingTime : visa.processingTimeEn}</p>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-xs text-slate-500 font-medium mb-2">{t('requirements')}:</p>
                <ul className="space-y-1">
                  {(isAr ? visa.requirements : visa.requirementsEn).slice(0, 3).map((req, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-slate-600">
                      <CheckCircle2 className="w-3 h-3 text-green-500 shrink-0" />
                      {req}
                    </li>
                  ))}
                  {visa.requirements.length > 3 && (
                    <li className="text-xs text-slate-400">+ {visa.requirements.length - 3} {t('moreRequirements')}</li>
                  )}
                </ul>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div className="text-2xl font-black text-purple-700">{visa.price.toLocaleString()} <span className="text-sm font-normal text-slate-500">{t('egp')}</span></div>
                <button
                  onClick={(e) => { e.stopPropagation(); setSelected(visa.id); setApplying(true); }}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-5 rounded-xl text-sm transition-all"
                >
                  {t('applyNow')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
