import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Package, Star, CheckCircle2, Calendar, MapPin, Clock,
  Users, ArrowRight, ArrowLeft, ChevronLeft, Plane, Building, FileCheck, Phone
} from 'lucide-react';
import { travelPackages } from '../data/destinations';
import { useLang } from '../contexts/LanguageContext';

function PackageDetail() {
  const { id } = useParams();
  const { t, isAr } = useLang();
  const pkg = travelPackages.find(p => p.id === id);
  if (!pkg) return <div className="min-h-screen pt-32 text-center text-slate-500">{t('packageNotFound')}</div>;

  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const itinerary = isAr
    ? ['الوصول والاستقبال في المطار', 'جولة سياحية مع مرشد', 'يوم حر للتسوق والاستكشاف', 'زيارة أبرز المعالم', 'المغادرة والتوديع']
    : ['Arrival & airport reception', 'Guided sightseeing tour', 'Free day for shopping & exploration', 'Visit top landmarks', 'Departure & farewell'];

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      <div className="relative h-72 sm:h-96">
        <img src={pkg.image} alt={isAr ? pkg.name : pkg.nameEn} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="absolute bottom-0 right-0 left-0 p-6 sm:p-10">
          <Link to="/packages" className="flex items-center gap-1 text-white/70 hover:text-white text-sm mb-3">
            <BackArrow className="w-4 h-4" />
            {t('allPackages')}
          </Link>
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
              {t('discount')} {Math.round((1 - pkg.price / pkg.originalPrice) * 100)}%
            </span>
            <span className="bg-white/20 backdrop-blur-md text-white text-xs font-medium px-3 py-1 rounded-full">
              {isAr ? pkg.type : pkg.typeEn}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white">{isAr ? pkg.name : pkg.nameEn}</h1>
          <p className="text-white/80 mt-1">{isAr ? pkg.destination : pkg.destinationEn}</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center bg-slate-50 rounded-xl p-3">
                  <Calendar className="w-5 h-5 text-brand-600 mx-auto mb-1" />
                  <p className="text-xs text-slate-400">{t('durationLabel')}</p>
                  <p className="font-bold text-slate-900 text-sm">{isAr ? pkg.duration : pkg.durationEn}</p>
                </div>
                <div className="text-center bg-slate-50 rounded-xl p-3">
                  <MapPin className="w-5 h-5 text-brand-600 mx-auto mb-1" />
                  <p className="text-xs text-slate-400">{t('destinationLabel')}</p>
                  <p className="font-bold text-slate-900 text-sm">{(isAr ? pkg.destination : pkg.destinationEn).split(/[،,]/)[0]}</p>
                </div>
                <div className="text-center bg-slate-50 rounded-xl p-3">
                  <Star className="w-5 h-5 text-amber-500 fill-amber-500 mx-auto mb-1" />
                  <p className="text-xs text-slate-400">{t('ratingLabel')}</p>
                  <p className="font-bold text-slate-900 text-sm">{pkg.rating}/5</p>
                </div>
              </div>

              <h2 className="text-lg font-bold text-slate-900 mb-4">{t('packageIncludes')}</h2>
              <div className="space-y-3">
                {(isAr ? pkg.includes : pkg.includesEn).map((inc, i) => (
                  <div key={i} className="flex items-center gap-3 bg-green-50 rounded-xl p-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                    <span className="font-medium text-green-900">{inc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">{t('suggestedItinerary')}</h2>
              <div className="space-y-4">
                {itinerary.map((day, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center text-brand-700 font-bold text-sm">{i + 1}</div>
                      {i < 4 && <div className="w-0.5 h-full bg-brand-100 mt-1" />}
                    </div>
                    <div className="pb-4">
                      <p className="font-semibold text-slate-900">{t('day')} {i + 1}</p>
                      <p className="text-sm text-slate-500">{day}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="bg-white rounded-2xl shadow-xl p-5 sticky top-24">
              <div className="mb-4">
                <span className="text-sm text-slate-400 line-through">{pkg.originalPrice.toLocaleString()} {t('egp')}</span>
                <div className="text-3xl font-black text-brand-700">{pkg.price.toLocaleString()} <span className="text-sm font-normal text-slate-500">{t('egp')} {t('perPerson')}</span></div>
              </div>
              <div className="space-y-3 mb-5">
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">{t('travelDateLabel')}</label>
                  <input type="date" className="input-field text-sm" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">{t('travelersCount')}</label>
                  <select className="input-field text-sm appearance-none">
                    <option>{t('personCount1')}</option>
                    <option>{t('personCount2')}</option>
                    <option>{t('personCount3')}</option>
                    <option>{t('personCount4')}</option>
                    <option>{t('personCount5')}</option>
                  </select>
                </div>
              </div>
              <button className="w-full btn-primary text-lg !py-4">{t('bookPackage')}</button>
              <button className="w-full flex items-center justify-center gap-2 mt-3 text-brand-600 font-semibold py-3 hover:bg-brand-50 rounded-xl transition-all">
                <Phone className="w-4 h-4" />
                {t('whatsappContact')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Packages() {
  const { id } = useParams();
  const [filter, setFilter] = useState('all');
  const { t, isAr } = useLang();

  if (id) return <PackageDetail />;

  const typeMap = {
    all: t('all'),
    'عائلي': isAr ? 'عائلي' : 'Family',
    'ثقافي': isAr ? 'ثقافي' : 'Cultural',
    'شهر عسل': isAr ? 'شهر عسل' : 'Honeymoon',
    'دينية': isAr ? 'دينية' : 'Religious',
    'مغامرة': isAr ? 'مغامرة' : 'Adventure',
  };

  const types = ['all', 'عائلي', 'ثقافي', 'شهر عسل', 'دينية', 'مغامرة'];
  const filtered = filter === 'all'
    ? travelPackages
    : travelPackages.filter(p => p.type === filter);

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      <div className="bg-gradient-to-br from-orange-500 to-amber-600 py-10 sm:py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{t('travelPackagesTitle')}</h1>
              <p className="text-orange-100 text-sm">{t('packagesSubtitle')}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6 no-scrollbar">
          {types.map(tp => (
            <button
              key={tp}
              onClick={() => setFilter(tp)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                filter === tp ? 'bg-orange-500 text-white shadow-lg' : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              {typeMap[tp]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(pkg => (
            <Link key={pkg.id} to={`/packages/${pkg.id}`} className="group bg-white rounded-2xl overflow-hidden card-hover">
              <div className="relative h-56 overflow-hidden">
                <img src={pkg.image} alt={isAr ? pkg.name : pkg.nameEn} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <div className="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                  {t('discount')} {Math.round((1 - pkg.price / pkg.originalPrice) * 100)}%
                </div>
                <div className="absolute bottom-3 right-3 left-3 flex items-end justify-between">
                  <div>
                    <h3 className="text-white font-bold text-xl">{isAr ? pkg.name : pkg.nameEn}</h3>
                    <p className="text-white/80 text-sm">{isAr ? pkg.destination : pkg.destinationEn}</p>
                  </div>
                  <span className="bg-white/90 backdrop-blur-md text-xs font-medium px-3 py-1 rounded-full text-slate-700">
                    {isAr ? pkg.type : pkg.typeEn}
                  </span>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-4 mb-4 text-sm text-slate-500">
                  <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {isAr ? pkg.duration : pkg.durationEn}</span>
                  <span className="flex items-center gap-1"><Star className="w-4 h-4 text-amber-500 fill-amber-500" /> {pkg.rating}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {(isAr ? pkg.includes : pkg.includesEn).slice(0, 4).map((inc, i) => (
                    <span key={i} className="flex items-center gap-1 text-xs bg-green-50 text-green-700 px-2 py-1 rounded-md">
                      <CheckCircle2 className="w-3 h-3" />
                      {inc}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-xs text-slate-400 line-through">{pkg.originalPrice.toLocaleString()} {t('egp')}</span>
                  <div className="text-left">
                    <div className="text-2xl font-black text-orange-600">{pkg.price.toLocaleString()} <span className="text-sm font-normal text-slate-500">{t('egp')}</span></div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
