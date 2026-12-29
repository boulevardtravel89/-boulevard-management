import { useState, useRef, useEffect } from 'react';
import {
  Plane, Search, ArrowLeftRight, Users, ChevronDown, Minus, Plus,
  Clock, TrendingDown, ExternalLink, Shield, Award, Headphones
} from 'lucide-react';
import { airlines } from '../data/destinations';
import { useLang } from '../contexts/LanguageContext';
import AirportInput from '../components/AirportInput';
import AirlineLogo from '../components/AirlineLogo';
import { searchFlightLink, isConfigured } from '../utils/affiliate';

export default function Flights() {
  const [tripType, setTripType] = useState('roundtrip');
  const [fromAirport, setFromAirport] = useState(null);
  const [toAirport, setToAirport] = useState(null);
  const [departDate, setDepartDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [cabinClass, setCabinClass] = useState('economy');
  const [stops, setStops] = useState('any');
  const [searching, setSearching] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const passRef = useRef(null);
  const { t, isAr } = useLang();

  useEffect(() => {
    function handleClick(e) {
      if (passRef.current && !passRef.current.contains(e.target)) setPassOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function handleSearch() {
    if (!fromAirport || !toAirport) {
      alert(isAr ? 'اختر مدينة المغادرة والوصول' : 'Select departure and arrival cities');
      return;
    }
    if (!departDate) {
      alert(isAr ? 'اختر تاريخ المغادرة' : 'Select departure date');
      return;
    }

    setSearching(true);

    const url = searchFlightLink({
      from: fromAirport.code,
      to: toAirport.code,
      date: departDate,
      returnDate: tripType === 'roundtrip' ? returnDate : '',
      adults,
      children,
      infants,
      cabinClass,
      stops,
    });

    setTimeout(() => {
      window.open(url, '_blank');
      setSearching(false);
    }, 1500);
  }

  const tripTypes = [
    { id: 'roundtrip', label: t('roundTrip') },
    { id: 'oneway', label: t('oneWay') },
    { id: 'multicity', label: t('multiCity') },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      {/* Search Header */}
      <div className="gradient-brand py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <Plane className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{t('flightSearch')}</h1>
              <p className="text-blue-200 text-sm">{isAr ? 'أسعار حقيقية مباشرة من شركات الطيران' : 'Real-time prices direct from airlines'}</p>
            </div>
          </div>

          <div className="bg-green-500/20 border border-green-400/30 rounded-xl p-3 mb-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-400/20 flex items-center justify-center shrink-0">
              <TrendingDown className="w-5 h-5 text-green-300" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">
                {isAr ? 'أسعار حقيقية ومحدّثة لحظياً — قارن أسعار كل شركات الطيران في مكان واحد' : 'Real-time prices — Compare all airlines in one place'}
              </p>
              <p className="text-green-200 text-xs">
                {isAr ? 'احجز مباشرة بأفضل سعر متاح!' : 'Book directly at the best available price!'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-6">
            <div className="flex gap-3 mb-5">
              {tripTypes.map(tp => (
                <button
                  key={tp.id}
                  onClick={() => setTripType(tp.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    tripType === tp.id ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {tp.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2 relative">
                <AirportInput
                  label={t('from')}
                  placeholder={isAr ? 'اكتب اسم المدينة أو المطار...' : 'Type city or airport...'}
                  value={isAr ? 'القاهرة (CAI)' : 'Cairo (CAI)'}
                  onChange={setFromAirport}
                />
                <button className="absolute left-0 top-1/2 -translate-x-1/2 translate-y-1 w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center hover:bg-slate-50 z-10">
                  <ArrowLeftRight className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <div className="lg:col-span-2">
                <AirportInput
                  label={t('to')}
                  placeholder={isAr ? 'اكتب اسم المدينة أو المطار...' : 'Type city or airport...'}
                  value={isAr ? 'دبي (DXB)' : 'Dubai (DXB)'}
                  onChange={setToAirport}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('departure')}</label>
                <input type="date" className="input-field text-sm" value={departDate} onChange={e => setDepartDate(e.target.value)} />
              </div>
              {tripType === 'roundtrip' && (
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">{t('returnDate')}</label>
                  <input type="date" className="input-field text-sm" value={returnDate} onChange={e => setReturnDate(e.target.value)} />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-4">
              {/* Passenger Selector */}
              <div className="relative" ref={passRef}>
                <button
                  type="button"
                  onClick={() => setPassOpen(!passOpen)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:border-blue-300 bg-white text-sm font-medium text-slate-700 transition-all"
                >
                  <Users className="w-4 h-4 text-blue-600" />
                  <span>{adults + children + infants} {isAr ? 'مسافر' : 'Passenger'}{(adults + children + infants) > 1 && !isAr ? 's' : ''}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${passOpen ? 'rotate-180' : ''}`} />
                </button>
                {passOpen && (
                  <div className="absolute top-full mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 p-5 z-50 w-72" style={isAr ? { right: 0 } : { left: 0 }}>
                    {[
                      { label: isAr ? 'بالغين' : 'Adults', sub: isAr ? '+12 سنة' : '12+ years', value: adults, set: setAdults, min: 1, max: 9 },
                      { label: isAr ? 'أطفال' : 'Children', sub: isAr ? '2-12 سنة' : '2-12 years', value: children, set: setChildren, min: 0, max: 6 },
                      { label: isAr ? 'رضّع' : 'Infants', sub: isAr ? 'أقل من سنتين' : 'Under 2', value: infants, set: setInfants, min: 0, max: 4 },
                    ].map((p, i) => (
                      <div key={i} className={`flex items-center justify-between ${i > 0 ? 'mt-4 pt-4 border-t border-slate-100' : ''}`}>
                        <div>
                          <p className="font-semibold text-slate-800 text-sm">{p.label}</p>
                          <p className="text-xs text-slate-400">{p.sub}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => p.value > p.min && p.set(p.value - 1)}
                            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                              p.value > p.min ? 'bg-slate-100 hover:bg-slate-200 text-slate-600' : 'bg-slate-50 text-slate-300 cursor-not-allowed'
                            }`}
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-6 text-center font-bold text-slate-800">{p.value}</span>
                          <button
                            type="button"
                            onClick={() => p.value < p.max && p.set(p.value + 1)}
                            className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-all"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cabin Class */}
              <select value={cabinClass} onChange={e => setCabinClass(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:ring-2 focus:ring-blue-100 focus:border-blue-300">
                <option value="economy">{t('economy')}</option>
                <option value="business">{t('business')}</option>
                <option value="first">{t('firstClass')}</option>
              </select>

              {/* Stops Filter */}
              <select value={stops} onChange={e => setStops(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:ring-2 focus:ring-blue-100 focus:border-blue-300">
                <option value="any">{isAr ? 'الكل' : 'Any stops'}</option>
                <option value="direct">{isAr ? 'مباشر فقط' : 'Direct only'}</option>
                <option value="1">{isAr ? 'محطة واحدة' : '1 Stop'}</option>
                <option value="2">{isAr ? 'محطتين' : '2 Stops'}</option>
              </select>

              {/* Search Button */}
              <button
                onClick={handleSearch}
                disabled={searching}
                className={`btn-primary ${isAr ? 'mr-auto' : 'ml-auto'} flex items-center gap-2 ${searching ? 'opacity-70' : ''}`}
              >
                {searching ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {isAr ? 'جاري البحث...' : 'Searching...'}
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    {t('searchFlights')}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* How it works */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <h3 className="text-xl font-bold text-slate-800 text-center mb-8">
          {isAr ? 'كيف يعمل الحجز؟' : 'How does booking work?'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
          {[
            {
              icon: Search,
              title: isAr ? 'ابحث وقارن' : 'Search & Compare',
              desc: isAr ? 'ابحث عن رحلتك وقارن أسعار كل شركات الطيران في مكان واحد' : 'Search and compare prices from all airlines in one place',
              step: '1',
            },
            {
              icon: Shield,
              title: isAr ? 'احجز بأمان' : 'Book Safely',
              desc: isAr ? 'اختر الرحلة المناسبة واحجز مباشرة بأسعار حقيقية ومضمونة' : 'Choose your flight and book directly at real guaranteed prices',
              step: '2',
            },
            {
              icon: Headphones,
              title: isAr ? 'دعم متواصل' : '24/7 Support',
              desc: isAr ? 'فريقنا جاهز لمساعدتك في أي وقت قبل وأثناء وبعد السفر' : 'Our team is ready to help you anytime before and after travel',
              step: '3',
            },
          ].map((item, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-6 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 flex items-center justify-center mb-4 relative">
                <item.icon className="w-7 h-7 text-blue-600" />
                <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">{item.step}</span>
              </div>
              <h4 className="font-bold text-slate-800 mb-2">{item.title}</h4>
              <p className="text-sm text-slate-500">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Airlines */}
        <h3 className="text-lg font-bold text-slate-800 text-center mb-6">
          {isAr ? 'شركات الطيران المتاحة' : 'Available Airlines'}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {airlines.slice(0, 5).map(a => (
            <div key={a.code} className="bg-white rounded-xl p-4 flex flex-col items-center border border-slate-100 hover:shadow-md transition-shadow">
              <AirlineLogo code={a.code} size="lg" />
              <p className="text-sm font-medium text-slate-700 mt-2">{a.name}</p>
            </div>
          ))}
        </div>

        {/* Features */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 bg-white rounded-xl border p-4">
            <Award className="w-8 h-8 text-amber-500 shrink-0" />
            <div>
              <p className="font-semibold text-slate-800 text-sm">{isAr ? 'أسعار حقيقية' : 'Real Prices'}</p>
              <p className="text-xs text-slate-500">{isAr ? 'مباشرة من شركات الطيران' : 'Direct from airlines'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-white rounded-xl border p-4">
            <Shield className="w-8 h-8 text-green-500 shrink-0" />
            <div>
              <p className="font-semibold text-slate-800 text-sm">{isAr ? 'حجز آمن 100%' : '100% Safe Booking'}</p>
              <p className="text-xs text-slate-500">{isAr ? 'دفع مشفّر ومحمي' : 'Encrypted & protected payment'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-white rounded-xl border p-4">
            <Headphones className="w-8 h-8 text-blue-500 shrink-0" />
            <div>
              <p className="font-semibold text-slate-800 text-sm">{isAr ? 'دعم 24/7' : '24/7 Support'}</p>
              <p className="text-xs text-slate-500">{isAr ? 'فريق بوليڤارد معاك' : 'Boulevard team with you'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
