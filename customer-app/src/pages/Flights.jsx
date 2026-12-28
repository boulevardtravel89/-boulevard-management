import { useState } from 'react';
import {
  Plane, Search, ArrowLeftRight, Calendar, Users, ChevronDown,
  Clock, Luggage, Wifi, Coffee, Star, Filter, SortAsc
} from 'lucide-react';
import { airports, airlines } from '../data/destinations';

const mockFlights = [
  { id: 1, airline: airlines[0], from: 'CAI', to: 'DXB', departure: '08:30', arrival: '13:45', duration: '3س 15د', stops: 0, price: 4500, class: 'economy', amenities: ['wifi', 'meal', 'luggage'] },
  { id: 2, airline: airlines[1], from: 'CAI', to: 'DXB', departure: '14:00', arrival: '19:30', duration: '3س 30د', stops: 0, price: 6200, class: 'economy', amenities: ['wifi', 'meal', 'luggage', 'entertainment'] },
  { id: 3, airline: airlines[4], from: 'CAI', to: 'DXB', departure: '06:15', arrival: '14:00', duration: '5س 45د', stops: 1, stopCity: 'إسطنبول', price: 3800, class: 'economy', amenities: ['wifi', 'meal', 'luggage'] },
  { id: 4, airline: airlines[2], from: 'CAI', to: 'DXB', departure: '22:00', arrival: '06:30', duration: '6س 30د', stops: 1, stopCity: 'الدوحة', price: 3500, class: 'economy', amenities: ['wifi', 'meal', 'luggage', 'entertainment'] },
  { id: 5, airline: airlines[5], from: 'CAI', to: 'DXB', departure: '11:00', arrival: '16:15', duration: '3س 15د', stops: 0, price: 3200, class: 'economy', amenities: ['meal', 'luggage'] },
  { id: 6, airline: airlines[0], from: 'CAI', to: 'DXB', departure: '17:30', arrival: '22:45', duration: '3س 15د', stops: 0, price: 5100, class: 'business', amenities: ['wifi', 'meal', 'luggage', 'entertainment', 'lounge'] },
];

export default function Flights() {
  const [tripType, setTripType] = useState('roundtrip');
  const [searched, setSearched] = useState(false);
  const [sortBy, setSortBy] = useState('price');

  const sorted = [...mockFlights].sort((a, b) => {
    if (sortBy === 'price') return a.price - b.price;
    if (sortBy === 'duration') return a.duration.localeCompare(b.duration);
    if (sortBy === 'departure') return a.departure.localeCompare(b.departure);
    return 0;
  });

  return (
    <div className="min-h-screen bg-slate-50 pt-20">
      {/* Search Header */}
      <div className="gradient-brand py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <Plane className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">حجز طيران</h1>
              <p className="text-blue-200 text-sm">ابحث عن أفضل الأسعار من 500+ شركة طيران</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-6">
            <div className="flex gap-3 mb-5">
              {[
                { id: 'roundtrip', label: 'ذهاب وعودة' },
                { id: 'oneway', label: 'ذهاب فقط' },
                { id: 'multicity', label: 'وجهات متعددة' },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setTripType(t.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    tripType === t.id ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2 relative">
                <label className="text-xs font-medium text-slate-500 mb-1 block">من</label>
                <input type="text" defaultValue="القاهرة (CAI)" className="input-field text-sm" />
                <button className="absolute left-0 top-1/2 -translate-x-1/2 translate-y-1 w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center hover:bg-slate-50 z-10">
                  <ArrowLeftRight className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <div className="lg:col-span-2">
                <label className="text-xs font-medium text-slate-500 mb-1 block">إلى</label>
                <input type="text" defaultValue="دبي (DXB)" className="input-field text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">المغادرة</label>
                <input type="date" className="input-field text-sm" />
              </div>
              {tripType === 'roundtrip' && (
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">العودة</label>
                  <input type="date" className="input-field text-sm" />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-4">
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-slate-400" />
                <select className="border-none bg-transparent font-medium text-slate-700 focus:ring-0 p-0">
                  <option>1 مسافر</option>
                  <option>2 مسافرين</option>
                  <option>3 مسافرين</option>
                  <option>4 مسافرين</option>
                  <option>5+ مسافرين</option>
                </select>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <select className="border-none bg-transparent font-medium text-slate-700 focus:ring-0 p-0">
                  <option>اقتصادي</option>
                  <option>رجال الأعمال</option>
                  <option>الدرجة الأولى</option>
                </select>
              </div>
              <button
                onClick={() => setSearched(true)}
                className="btn-primary mr-auto flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                بحث عن رحلات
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
                {mockFlights.length} رحلة متاحة
              </h2>
              <p className="text-sm text-slate-500">القاهرة → دبي</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-3 py-2">
                <SortAsc className="w-4 h-4 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="border-none bg-transparent text-sm font-medium text-slate-700 focus:ring-0 p-0"
                >
                  <option value="price">السعر</option>
                  <option value="duration">المدة</option>
                  <option value="departure">وقت المغادرة</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {sorted.map(flight => (
              <div key={flight.id} className="bg-white rounded-2xl border border-slate-100 p-5 card-hover">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Airline */}
                  <div className="flex items-center gap-3 sm:w-40">
                    <span className="text-2xl">{flight.airline.logo}</span>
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
                      <p className="text-xs text-slate-400 mb-1">{flight.duration}</p>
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
                        {flight.stops === 0 ? 'مباشر' : `توقف في ${flight.stopCity}`}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-slate-900">{flight.arrival}</p>
                      <p className="text-xs text-slate-500">{flight.to}</p>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="text-left sm:w-40 flex sm:flex-col items-center sm:items-end justify-between">
                    <div className="flex gap-2 sm:mb-2">
                      {flight.amenities.includes('wifi') && <Wifi className="w-4 h-4 text-slate-300" />}
                      {flight.amenities.includes('meal') && <Coffee className="w-4 h-4 text-slate-300" />}
                      {flight.amenities.includes('luggage') && <Luggage className="w-4 h-4 text-slate-300" />}
                    </div>
                    <div>
                      <p className="text-2xl font-black text-brand-700">{flight.price.toLocaleString()}</p>
                      <p className="text-xs text-slate-400">ج.م / للشخص</p>
                    </div>
                    <button className="btn-primary text-sm !py-2 !px-5 mt-2">
                      احجز الآن
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Initial state */}
      {!searched && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center">
            <Plane className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-400 mb-2">ابحث عن رحلتك القادمة</h3>
            <p className="text-slate-400 text-sm">أدخل تفاصيل السفر واضغط بحث للعثور على أفضل الأسعار</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-12">
            {airlines.slice(0, 5).map(a => (
              <div key={a.code} className="bg-white rounded-xl p-4 text-center border border-slate-100">
                <span className="text-3xl block mb-2">{a.logo}</span>
                <p className="text-sm font-medium text-slate-700">{a.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
