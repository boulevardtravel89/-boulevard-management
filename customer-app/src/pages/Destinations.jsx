import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin, Star, Clock, Banknote, Languages, Calendar, Plane,
  FileCheck, ChevronLeft, ArrowRight, ArrowLeft, Tag, Heart
} from 'lucide-react';
import { destinations } from '../data/destinations';
import { useLang } from '../contexts/LanguageContext';

function DestinationDetail() {
  const { id } = useParams();
  const { t, isAr } = useLang();
  const dest = destinations.find(d => d.id === id);
  if (!dest) return <div className="min-h-screen pt-32 text-center text-slate-500">{t('notFound')}</div>;

  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      <div className="relative h-72 sm:h-96">
        <img src={dest.image} alt={isAr ? dest.name : dest.nameEn} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="absolute bottom-0 right-0 left-0 p-6 sm:p-10">
          <Link to="/destinations" className="flex items-center gap-1 text-white/70 hover:text-white text-sm mb-3">
            <BackArrow className="w-4 h-4" />
            {t('allDestinations')}
          </Link>
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-1">{isAr ? dest.city : dest.cityEn}</h1>
          <p className="text-white/80 text-lg">{isAr ? dest.name : dest.nameEn}</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Plane className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-slate-400">{t('flightTimeLabel')}</p>
              <p className="font-semibold text-slate-900 text-sm">{isAr ? dest.flightTime : dest.flightTimeEn}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
              <Banknote className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-slate-400">{t('currencyLabel')}</p>
              <p className="font-semibold text-slate-900 text-sm">{isAr ? dest.currency : dest.currencyEn}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
              <Languages className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-slate-400">{t('languageLabel')}</p>
              <p className="font-semibold text-slate-900 text-sm">{isAr ? dest.language : dest.languageEn}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-slate-400">{t('bestTimeLabel')}</p>
              <p className="font-semibold text-slate-900 text-sm">{isAr ? dest.bestSeason : dest.bestSeasonEn}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-3">{t('aboutDestination')}</h2>
              <p className="text-slate-600 leading-relaxed">{isAr ? dest.description : dest.descriptionEn}</p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-4">{t('topAttractions')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(isAr ? dest.attractions : dest.attractionsEn).map((a, i) => (
                  <div key={i} className="flex items-center gap-3 bg-slate-50 rounded-xl p-3">
                    <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 font-bold text-sm">
                      {i + 1}
                    </div>
                    <span className="font-medium text-slate-700">{a}</span>
                  </div>
                ))}
              </div>
            </div>

            {dest.visaRequired && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-2">
                  <FileCheck className="w-5 h-5 text-amber-600" />
                  <h3 className="font-bold text-amber-900">{t('needsVisa')}</h3>
                </div>
                <p className="text-amber-800 text-sm mb-3">
                  {isAr
                    ? `${dest.name} تتطلب ${dest.visaType} - يمكنك التقديم من خلالنا بسهولة`
                    : `${dest.nameEn} requires a ${dest.visaTypeEn} - you can apply easily through us`
                  }
                </p>
                <Link to="/visas" className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2 px-5 rounded-xl text-sm transition-all">
                  <FileCheck className="w-4 h-4" />
                  {t('applyVisa')}
                </Link>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="bg-white rounded-2xl shadow-sm p-5">
              <div className="flex items-center gap-1 mb-3">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <span className="text-xl font-black text-slate-900">{dest.rating}</span>
                <span className="text-sm text-slate-400">/5</span>
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                {(isAr ? dest.tags : dest.tagsEn).map((tg, i) => (
                  <span key={i} className="text-xs bg-brand-50 text-brand-700 px-3 py-1 rounded-full font-medium">
                    {tg}
                  </span>
                ))}
              </div>
              <div className="border-t border-slate-100 pt-4">
                <p className="text-sm text-slate-400">{t('pricesStartFrom')}</p>
                <p className="text-3xl font-black text-brand-700 mb-4">{dest.startingPrice.toLocaleString()} <span className="text-sm font-normal text-slate-500">{t('egp')}</span></p>
                <div className="space-y-2">
                  <Link to="/flights" className="block w-full text-center btn-primary">
                    {t('bookFlight')}
                  </Link>
                  <Link to="/hotels" className="block w-full text-center btn-outline">
                    {t('bookHotel')}
                  </Link>
                  <Link to="/packages" className="block w-full text-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 px-6 rounded-xl transition-all">
                    {t('browsePackages')}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Destinations() {
  const { id } = useParams();
  const [filter, setFilter] = useState('all');
  const { t, isAr } = useLang();

  if (id) return <DestinationDetail />;

  const tagMap = {
    all: t('all'),
    'شواطئ': isAr ? 'شواطئ' : 'Beaches',
    'ثقافة': isAr ? 'ثقافة' : 'Culture',
    'مغامرة': isAr ? 'مغامرة' : 'Adventure',
    'فخامة': isAr ? 'فخامة' : 'Luxury',
    'عائلي': isAr ? 'عائلي' : 'Family',
    'اقتصادي': isAr ? 'اقتصادي' : 'Budget',
    'دينية': isAr ? 'دينية' : 'Religious',
  };

  const tags = ['all', 'شواطئ', 'ثقافة', 'مغامرة', 'فخامة', 'عائلي', 'اقتصادي', 'دينية'];
  const filtered = filter === 'all'
    ? destinations
    : destinations.filter(d => d.tags.includes(filter));

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      <div className="bg-gradient-to-br from-rose-500 to-pink-600 py-10 sm:py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{t('touristDestinations')}</h1>
              <p className="text-rose-100 text-sm">{t('destinationsSubtitle')}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6 no-scrollbar">
          {tags.map(tg => (
            <button
              key={tg}
              onClick={() => setFilter(tg)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                filter === tg ? 'bg-rose-500 text-white shadow-lg' : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              {tagMap[tg]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(d => (
            <Link
              key={d.id}
              to={`/destinations/${d.id}`}
              className="group bg-white rounded-2xl overflow-hidden card-hover"
            >
              <div className="relative h-56 overflow-hidden">
                <img src={d.image} alt={isAr ? d.name : d.nameEn} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-3 right-3 left-3">
                  <h3 className="text-white font-bold text-xl mb-0.5">{isAr ? d.city : d.cityEn}</h3>
                  <p className="text-white/80 text-sm">{isAr ? d.country : d.countryEn}</p>
                </div>
                <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md rounded-lg px-2 py-1 flex items-center gap-1">
                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                  <span className="text-xs font-bold">{d.rating}</span>
                </div>
                {d.visaRequired && (
                  <div className="absolute top-3 right-3 bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded-lg">
                    {t('visaRequired')}
                  </div>
                )}
              </div>
              <div className="p-5">
                <p className="text-slate-500 text-sm line-clamp-2 mb-3">{isAr ? d.description : d.descriptionEn}</p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {(isAr ? d.tags : d.tagsEn).map((tg, i) => (
                    <span key={i} className="text-xs bg-slate-50 text-slate-500 px-2 py-1 rounded-md">
                      {tg}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-sm text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {isAr ? d.flightTime : d.flightTimeEn}
                  </span>
                  <div className="text-left">
                    <span className="text-xs text-slate-400">{t('startingFrom')}</span>
                    <div className="text-xl font-black text-rose-600">{d.startingPrice.toLocaleString()} <span className="text-sm font-normal">{t('egp')}</span></div>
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
