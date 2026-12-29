import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plane, Building, FileCheck, MapPin, Package, Star, ChevronLeft,
  Search, Users, Shield, Clock, Headphones, ArrowLeft, ArrowRight, Globe,
  Palmtree, Mountain, Landmark, Heart
} from 'lucide-react';
import { destinations, travelPackages } from '../data/destinations';
import { useLang } from '../contexts/LanguageContext';
import AirportInput from '../components/AirportInput';
import PassengerSelect from '../components/PassengerSelect';
import { searchFlightLink } from '../utils/affiliate';
import { flightSearchError, flightSearchPath, openResults, todayISO } from '../utils/flightSearch';

export default function Home() {
  const navigate = useNavigate();
  const [searchTab, setSearchTab] = useState('flights');
  const [flight, setFlight] = useState({ from: null, to: null, date: '', passengers: { adults: 1, children: 0, infants: 0 } });
  const [flightError, setFlightError] = useState('');
  const { t, isAr } = useLang();

  const updateFlight = (field) => (value) => {
    setFlight(prev => ({ ...prev, [field]: value }));
    setFlightError('');
  };

  function searchFlights() {
    const problem = flightSearchError(flight, isAr);
    setFlightError(problem);
    if (problem) return;
    const { from, to, date, passengers } = flight;
    // Results open in a new tab; this tab moves to the flights page with the same search filled in
    navigate(flightSearchPath(flight));
    openResults(searchFlightLink({ from: from.code, to: to.code, date, ...passengers }));
  }

  const services = [
    { icon: Plane, title: t('flightBooking'), desc: t('flightBookingDesc'), to: '/flights', color: 'from-blue-500 to-blue-600' },
    { icon: Building, title: t('hotelBooking'), desc: t('hotelBookingDesc'), to: '/hotels', color: 'from-emerald-500 to-emerald-600' },
    { icon: FileCheck, title: t('visaServices'), desc: t('visaServicesDesc'), to: '/visas', color: 'from-purple-500 to-purple-600' },
    { icon: Package, title: t('travelPackages'), desc: t('travelPackagesDesc'), to: '/packages', color: 'from-orange-500 to-orange-600' },
    { icon: MapPin, title: t('touristDest'), desc: t('touristDestDesc'), to: '/destinations', color: 'from-rose-500 to-rose-600' },
    { icon: Globe, title: t('vipServices'), desc: t('vipServicesDesc'), to: '/register?type=company', color: 'from-amber-500 to-amber-600' },
  ];

  const stats = [
    { value: '50,000+', label: t('happyClients') },
    { value: '120+', label: t('destinations_count') },
    { value: '500+', label: t('airlines_count') },
    { value: '24/7', label: t('support247') },
  ];

  const features = [
    { icon: Shield, title: t('secureBooking'), desc: t('secureBookingDesc') },
    { icon: Clock, title: t('instantConfirm'), desc: t('instantConfirmDesc') },
    { icon: Headphones, title: t('continuousSupport'), desc: t('continuousSupportDesc') },
    { icon: Users, title: t('experience'), desc: t('experienceDesc') },
  ];

  const categories = [
    { icon: Palmtree, label: t('beaches'), color: 'bg-cyan-50 text-cyan-700' },
    { icon: Mountain, label: t('mountains'), color: 'bg-green-50 text-green-700' },
    { icon: Landmark, label: t('history'), color: 'bg-amber-50 text-amber-700' },
    { icon: Heart, label: t('honeymoon'), color: 'bg-pink-50 text-pink-700' },
  ];

  const BackIcon = isAr ? ArrowLeft : ArrowRight;
  const NavIcon = isAr ? ChevronLeft : ({ className }) => <ChevronLeft className={`${className} rotate-180`} />;

  return (
    <div>
      <section className="relative min-h-[90vh] sm:min-h-screen gradient-hero">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 right-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-20 left-10 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMS41Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
        </div>

        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 pt-40 sm:pt-48 pb-20">
          <div className="text-center mb-12 animate-fade-in">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full px-4 py-2 mb-6">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-blue-200 text-sm font-medium">{t('heroTag')}</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight mb-4">
              {t('heroTitle1')}
              <span className="text-transparent bg-clip-text bg-gradient-to-l from-cyan-300 to-blue-300">{t('heroBrand')}</span>
              <br />
              <span className="text-3xl sm:text-4xl lg:text-5xl font-bold text-blue-200">{t('heroTitle2')}</span>
            </h1>
            <p className="text-blue-200/80 text-lg max-w-2xl mx-auto">
              {t('heroSub')}
            </p>
          </div>

          <div className="max-w-4xl mx-auto animate-slide-up">
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-1.5 mb-4">
              <div className="flex gap-1">
                {[
                  { id: 'flights', label: t('flights'), icon: Plane },
                  { id: 'hotels', label: t('hotels'), icon: Building },
                  { id: 'visas', label: t('visas'), icon: FileCheck },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setSearchTab(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all ${
                      searchTab === tab.id
                        ? 'bg-white text-brand-700 shadow-lg'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-2xl p-4 sm:p-6">
              {searchTab === 'flights' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <AirportInput
                    label={t('from')}
                    value={flight.from}
                    onChange={updateFlight('from')}
                    placeholder={isAr ? 'اكتب اسم المدينة...' : 'Type city...'}
                  />
                  <AirportInput
                    label={t('to')}
                    value={flight.to}
                    onChange={updateFlight('to')}
                    placeholder={isAr ? 'اكتب اسم المدينة...' : 'Type city...'}
                  />
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">{t('travelDate')}</label>
                    <input type="date" min={todayISO()} value={flight.date} onChange={e => updateFlight('date')(e.target.value)} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">{isAr ? 'المسافرين' : 'Passengers'}</label>
                    <PassengerSelect value={flight.passengers} onChange={updateFlight('passengers')} />
                  </div>
                  <button onClick={searchFlights} className="btn-primary sm:col-span-2 lg:col-span-1 flex items-center justify-center gap-2 self-end">
                    <Search className="w-4 h-4" />
                    {t('search')}
                  </button>
                  {flightError && <p role="alert" className="col-span-full text-sm font-medium text-red-600">{flightError}</p>}
                </div>
              )}
              {searchTab === 'hotels' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">{t('city')}</label>
                    <input type="text" placeholder={isAr ? 'دبي' : 'Dubai'} className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">{t('checkIn')}</label>
                    <input type="date" className="input-field text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">{t('checkOut')}</label>
                    <input type="date" className="input-field text-sm" />
                  </div>
                  <button onClick={() => navigate('/hotels')} className="btn-primary flex items-center justify-center gap-2 self-end">
                    <Search className="w-4 h-4" />
                    {t('search')}
                  </button>
                </div>
              )}
              {searchTab === 'visas' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-medium text-slate-500 mb-1 block">{t('country')}</label>
                    <input type="text" placeholder={isAr ? 'الإمارات العربية المتحدة' : 'United Arab Emirates'} className="input-field text-sm" />
                  </div>
                  <button onClick={() => navigate('/visas')} className="btn-primary flex items-center justify-center gap-2 self-end">
                    <Search className="w-4 h-4" />
                    {t('checkRequirements')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-slate-50 to-transparent" />
      </section>

      {/* Stats */}
      <section className="relative -mt-8 z-10 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6 grid grid-cols-2 sm:grid-cols-4 gap-6">
          {stats.map((s, i) => (
            <div key={i} className="text-center">
              <div className="text-2xl sm:text-3xl font-black text-brand-700">{s.value}</div>
              <div className="text-sm text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-3">{t('ourServices')}</h2>
          <p className="text-slate-500 max-w-xl mx-auto">{t('servicesDesc')}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((s, i) => (
            <Link
              key={i}
              to={s.to}
              className="group bg-white rounded-2xl p-6 border border-slate-100 card-hover"
            >
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${s.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <s.icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">{s.title}</h3>
              <p className="text-slate-500 text-sm">{s.desc}</p>
              <div className="flex items-center gap-1 mt-4 text-brand-600 text-sm font-medium">
                <span>{t('explore')}</span>
                <BackIcon className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="bg-slate-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2">{t('featuredDest')}</h2>
              <p className="text-slate-500">{t('featuredDestDesc')}</p>
            </div>
            <Link to="/destinations" className="hidden sm:flex items-center gap-1 text-brand-600 font-medium hover:gap-2 transition-all">
              {t('viewAll')} <ChevronLeft className={`w-4 h-4 ${!isAr ? 'rotate-180' : ''}`} />
            </Link>
          </div>

          <div className="flex flex-wrap gap-3 mb-8">
            {categories.map((c, i) => (
              <button key={i} className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${c.color}`}>
                <c.icon className="w-4 h-4" />
                {c.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {destinations.slice(0, 4).map(d => (
              <Link
                key={d.id}
                to={`/destinations/${d.id}`}
                className="group bg-white rounded-2xl overflow-hidden card-hover"
              >
                <div className="relative h-48 overflow-hidden">
                  <img src={d.image} alt={d.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-3 right-3 left-3">
                    <h3 className="text-white font-bold text-lg">{d.city}</h3>
                    <p className="text-white/80 text-sm">{d.country}</p>
                  </div>
                  <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md rounded-lg px-2 py-1 flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    <span className="text-xs font-bold">{d.rating}</span>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-slate-500 text-sm line-clamp-2 mb-3">{d.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">{d.flightTime}</span>
                    <div className="text-left">
                      <span className="text-xs text-slate-400">{t('startingFrom')}</span>
                      <div className="text-brand-700 font-bold">{d.startingPrice.toLocaleString()} {t('egp')}</div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-8 sm:hidden">
            <Link to="/destinations" className="btn-outline inline-flex items-center gap-2">
              {t('viewAll')} <ChevronLeft className={`w-4 h-4 ${!isAr ? 'rotate-180' : ''}`} />
            </Link>
          </div>
        </div>
      </section>

      {/* Packages */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2">{t('offersTitle')}</h2>
            <p className="text-slate-500">{t('offersDesc')}</p>
          </div>
          <Link to="/packages" className="hidden sm:flex items-center gap-1 text-brand-600 font-medium hover:gap-2 transition-all">
            {t('viewAll')} <ChevronLeft className={`w-4 h-4 ${!isAr ? 'rotate-180' : ''}`} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {travelPackages.slice(0, 3).map(pkg => (
            <Link key={pkg.id} to={`/packages/${pkg.id}`} className="group bg-white rounded-2xl overflow-hidden border border-slate-100 card-hover">
              <div className="relative h-52 overflow-hidden">
                <img src={pkg.image} alt={pkg.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <div className="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                  {t('discount')} {Math.round((1 - pkg.price / pkg.originalPrice) * 100)}%
                </div>
                <div className="absolute bottom-3 right-3">
                  <span className="bg-white/90 backdrop-blur-md text-xs font-medium px-3 py-1 rounded-full text-slate-700">
                    {pkg.type}
                  </span>
                </div>
              </div>
              <div className="p-5">
                <h3 className="font-bold text-lg text-slate-900 mb-1">{pkg.name}</h3>
                <p className="text-slate-500 text-sm mb-3">{pkg.destination} • {pkg.duration}</p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {pkg.includes.slice(0, 3).map((inc, i) => (
                    <span key={i} className="text-xs bg-brand-50 text-brand-700 px-2 py-1 rounded-md">
                      {inc}
                    </span>
                  ))}
                  {pkg.includes.length > 3 && (
                    <span className="text-xs bg-slate-50 text-slate-500 px-2 py-1 rounded-md">
                      +{pkg.includes.length - 3} {t('more')}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <span className="text-sm font-bold">{pkg.rating}</span>
                  </div>
                  <div className="text-left">
                    <span className="text-xs text-slate-400 line-through">{pkg.originalPrice.toLocaleString()} {t('egp')}</span>
                    <div className="text-xl font-black text-brand-700">{pkg.price.toLocaleString()} <span className="text-sm font-normal">{t('egp')}</span></div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-brand-700 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-3">{t('whyBoulevard')}</h2>
            <p className="text-blue-200">{t('whyDesc')}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <div key={i} className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center mx-auto mb-4">
                  <f.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-white font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-blue-200 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-cyan-500/20 rounded-full blur-3xl" />
          <div className="relative">
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">{t('readyToTravel')}</h2>
            <p className="text-slate-300 mb-8 max-w-lg mx-auto">
              {t('ctaDesc')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register?type=individual" className="btn-primary text-lg !py-4 !px-8 inline-flex items-center justify-center gap-2">
                <Users className="w-5 h-5" />
                {t('personalReg')}
              </Link>
              <Link to="/register?type=company" className="bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20 font-semibold py-4 px-8 rounded-xl transition-all text-lg inline-flex items-center justify-center gap-2">
                <Building className="w-5 h-5" />
                {t('companyReg')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
