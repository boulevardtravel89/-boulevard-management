import { useState } from 'react';
import {
  Plane, Search, ArrowLeftRight, Users,
  Clock, Luggage, Wifi, Coffee, SortAsc, BadgePercent, TrendingDown
} from 'lucide-react';
import { airlines } from '../data/destinations';
import { useLang } from '../contexts/LanguageContext';
import AirportInput from '../components/AirportInput';
import BookingModal from '../components/BookingModal';
import AirlineLogo from '../components/AirlineLogo';
import { searchFlightLink, isConfigured } from '../utils/affiliate';

const MARKUP_PERCENT = 5;

function applyMarkup(basePrice) {
  const markup = Math.round(basePrice * MARKUP_PERCENT / 100);
  const ourPrice = basePrice + markup;
  const marketPrice = Math.round(ourPrice * 1.12);
  const saving = marketPrice - ourPrice;
  return { ourPrice, marketPrice, saving, markup };
}

const mockFlights = [
  { id: 1, airline: airlines[0], from: 'CAI', to: 'DXB', departure: '08:30', arrival: '13:45', duration: '3h 15m', durationAr: '3س 15د', stops: 0, basePrice: 4500, class: 'economy', amenities: ['wifi', 'meal', 'luggage'] },
  { id: 2, airline: airlines[1], from: 'CAI', to: 'DXB', departure: '14:00', arrival: '19:30', duration: '3h 30m', durationAr: '3س 30د', stops: 0, basePrice: 6200, class: 'economy', amenities: ['wifi', 'meal', 'luggage', 'entertainment'] },
  { id: 3, airline: airlines[4], from: 'CAI', to: 'DXB', departure: '06:15', arrival: '14:00', duration: '5h 45m', durationAr: '5س 45د', stops: 1, stopCity: 'إسطنبول', stopCityEn: 'Istanbul', basePrice: 3800, class: 'economy', amenities: ['wifi', 'meal', 'luggage'] },
  { id: 4, airline: airlines[2], from: 'CAI', to: 'DXB', departure: '22:00', arrival: '06:30', duration: '6h 30m', durationAr: '6س 30د', stops: 1, stopCity: 'الدوحة', stopCityEn: 'Doha', basePrice: 3500, class: 'economy', amenities: ['wifi', 'meal', 'luggage', 'entertainment'] },
  { id: 5, airline: airlines[5], from: 'CAI', to: 'DXB', departure: '11:00', arrival: '16:15', duration: '3h 15m', durationAr: '3س 15د', stops: 0, basePrice: 3200, class: 'economy', amenities: ['meal', 'luggage'] },
  { id: 6, airline: airlines[0], from: 'CAI', to: 'DXB', departure: '17:30', arrival: '22:45', duration: '3h 15m', durationAr: '3س 15د', stops: 0, basePrice: 5100, class: 'business', amenities: ['wifi', 'meal', 'luggage', 'entertainment', 'lounge'] },
];

export default function Flights() {
  const [tripType, setTripType] = useState('roundtrip');
  const [searched, setSearched] = useState(false);
  const [sortBy, setSortBy] = useState('price');
  const [booking, setBooking] = useState(null);
  const [fromAirport, setFromAirport] = useState(null);
  const [toAirport, setToAirport] = useState(null);
  const [departDate, setDepartDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const { t, isAr } = useLang();

  function handleSearch() {
    if (isConfigured() && fromAirport && toAirport) {
      const url = searchFlightLink({
        from: fromAirport.code,
        to: toAirport.code,
        date: departDate,
        returnDate: tripType === 'roundtrip' ? returnDate : '',
      });
      window.open(url, '_blank');
    }
    setSearched(true);
  }

  const sorted = [...mockFlights].sort((a, b) => {
    if (sortBy === 'price') return a.basePrice - b.basePrice;
    if (sortBy === 'duration') return a.duration.localeCompare(b.duration);
    if (sortBy === 'departure') return a.departure.localeCompare(b.departure);
    return 0;
  });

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
              <p className="text-blue-200 text-sm">{t('flightSearchDesc')}</p>
            </div>
          </div>

          {/* Best Price Guarantee Banner */}
          <div className="bg-green-500/20 border border-green-400/30 rounded-xl p-3 mb-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-400/20 flex items-center justify-center shrink-0">
              <TrendingDown className="w-5 h-5 text-green-300" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">
                {isAr ? 'ضمان أفضل سعر — أسعارنا أقل من السوق بنسبة تصل لـ 12%' : 'Best Price Guarantee — Our prices are up to 12% lower than market'}
              </p>
              <p className="text-green-200 text-xs">
                {isAr ? 'احجز من بوليفارد ووفّر على كل رحلة!' : 'Book with Boulevard and save on every flight!'}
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
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-slate-400" />
                <span className="text-xs text-slate-500">{isAr ? 'بالغين' : 'Adults'}</span>
                <select className="border-none bg-transparent font-medium text-slate-700 focus:ring-0 p-0 w-12">
                  <option>1</option>
                  <option>2</option>
                  <option>3</option>
                  <option>4</option>
                  <option>5</option>
                  <option>6</option>
                </select>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-xs text-slate-500">{isAr ? 'أطفال (2-12)' : 'Children (2-12)'}</span>
                <select className="border-none bg-transparent font-medium text-slate-700 focus:ring-0 p-0 w-12">
                  <option>0</option>
                  <option>1</option>
                  <option>2</option>
                  <option>3</option>
                  <option>4</option>
                </select>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-xs text-slate-500">{isAr ? 'رضع (0-2)' : 'Infants (0-2)'}</span>
                <select className="border-none bg-transparent font-medium text-slate-700 focus:ring-0 p-0 w-12">
                  <option>0</option>
                  <option>1</option>
                  <option>2</option>
                </select>
              </div>
              <div className="flex items-center gap-1 text-sm">
                <select className="border-none bg-transparent font-medium text-slate-700 focus:ring-0 p-0">
                  <option>{t('economy')}</option>
                  <option>{t('business')}</option>
                  <option>{t('firstClass')}</option>
                </select>
              </div>
              <button
                onClick={handleSearch}
                className={`btn-primary ${isAr ? 'mr-auto' : 'ml-auto'} flex items-center gap-2`}
              >
                <Search className="w-4 h-4" />
                {t('searchFlights')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      {searched && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {mockFlights.length} {t('flightsAvailable')}
              </h2>
              <p className="text-sm text-slate-500">{isAr ? 'القاهرة → دبي' : 'Cairo → Dubai'}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-3 py-2">
                <SortAsc className="w-4 h-4 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="border-none bg-transparent text-sm font-medium text-slate-700 focus:ring-0 p-0"
                >
                  <option value="price">{t('price')}</option>
                  <option value="duration">{t('duration')}</option>
                  <option value="departure">{t('departureTime')}</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {sorted.map(flight => {
              const { ourPrice, marketPrice, saving } = applyMarkup(flight.basePrice);
              return (
                <div key={flight.id} className="bg-white rounded-2xl border border-slate-100 p-5 card-hover">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    {/* Airline */}
                    <div className="flex items-center gap-3 sm:w-40">
                      <AirlineLogo code={flight.airline.code} />
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">{flight.airline.name}</p>
                        <p className="text-xs text-slate-400">{flight.airline.code}-{flight.id}0{flight.id}</p>
                      </div>
                    </div>

                    {/* Route */}
                    <div className="flex-1 flex items-center gap-4">
                      <div className="text-center">
                        <p className="text-xl font-bold text-slate-900">{flight.departure}</p>
                        <p className="text-xs text-slate-500">{flight.from}</p>
                      </div>
                      <div className="flex-1 flex flex-col items-center">
                        <p className="text-xs text-slate-400 mb-1">{isAr ? flight.durationAr : flight.duration}</p>
                        <div className="w-full flex items-center">
                          <div className="w-2 h-2 rounded-full border-2 border-brand-500" />
                          <div className="flex-1 border-t-2 border-dashed border-slate-200 relative">
                            {flight.stops > 0 && (
                              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-amber-400 border-2 border-white" />
                            )}
                          </div>
                          <Plane className="w-4 h-4 text-brand-500 -rotate-90" />
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          {flight.stops === 0
                            ? t('direct')
                            : `${t('stopIn')} ${isAr ? flight.stopCity : flight.stopCityEn}`
                          }
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-xl font-bold text-slate-900">{flight.arrival}</p>
                        <p className="text-xs text-slate-500">{flight.to}</p>
                      </div>
                    </div>

                    {/* Price with markup */}
                    <div className="text-left sm:w-48 flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <div className="flex gap-2 sm:mb-1">
                        {flight.amenities.includes('wifi') && <Wifi className="w-4 h-4 text-slate-300" />}
                        {flight.amenities.includes('meal') && <Coffee className="w-4 h-4 text-slate-300" />}
                        {flight.amenities.includes('luggage') && <Luggage className="w-4 h-4 text-slate-300" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-xs text-slate-400 line-through">{marketPrice.toLocaleString()}</span>
                          <span className="text-[10px] bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded">
                            {t('youSave')} {saving.toLocaleString()}
                          </span>
                        </div>
                        <p className="text-2xl font-black text-brand-700">{ourPrice.toLocaleString()}</p>
                        <p className="text-xs text-slate-400">{t('egp')} {t('perPerson')}</p>
                      </div>
                      <button
                        onClick={() => setBooking({ ...flight, displayPrice: ourPrice })}
                        className="btn-primary text-sm !py-2 !px-5 mt-1"
                      >
                        {t('bookNow')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Price comparison note */}
          <div className="mt-6 bg-blue-50 rounded-xl p-4 flex items-start gap-3">
            <BadgePercent className="w-6 h-6 text-brand-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800">
                {isAr ? 'أسعار بوليفارد أقل من السوق' : 'Boulevard prices are lower than market'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {isAr
                  ? 'نحصل على أسعار خاصة من شركات الطيران ونقدمها لك بأقل الأسعار الممكنة. السعر المشطوب هو متوسط سعر السوق على المنصات الأخرى.'
                  : 'We get special rates from airlines and offer them to you at the lowest prices. The crossed-out price is the average market price on other platforms.'
                }
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Initial state */}
      {!searched && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center">
            <Plane className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-400 mb-2">{t('searchForFlight')}</h3>
            <p className="text-slate-400 text-sm">{t('enterDetails')}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-12">
            {airlines.slice(0, 5).map(a => (
              <div key={a.code} className="bg-white rounded-xl p-4 flex flex-col items-center border border-slate-100">
                <AirlineLogo code={a.code} size="lg" />
                <p className="text-sm font-medium text-slate-700 mt-2">{a.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {booking && (
        <BookingModal item={booking} type="flight" onClose={() => setBooking(null)} />
      )}
    </div>
  );
}
