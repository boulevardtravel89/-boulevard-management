import { useState } from 'react';
import { Car, MapPin, Clock, Users, Briefcase, Shield, Star, Plane, ChevronLeft, ExternalLink } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import BookingModal from '../components/BookingModal';
import { transferLink, isConfigured } from '../utils/affiliate';

const transferVehicles = [
  { id: 1, type: 'sedan', nameAr: 'سيدان اقتصادية', nameEn: 'Economy Sedan', passengers: 3, bags: 2, price: 450, image: 'cars/sedan-economy.jpg', features: ['wifi', 'water', 'ac'] },
  { id: 2, type: 'sedan', nameAr: 'سيدان بيزنس', nameEn: 'Business Sedan', passengers: 3, bags: 3, price: 750, image: 'cars/sedan-business.jpg', features: ['wifi', 'water', 'ac', 'newspaper'] },
  { id: 3, type: 'suv', nameAr: 'SUV عائلي', nameEn: 'Family SUV', passengers: 6, bags: 4, price: 950, image: 'cars/suv.jpg', features: ['wifi', 'water', 'ac', 'childSeat'] },
  { id: 4, type: 'van', nameAr: 'ميني فان VIP', nameEn: 'VIP Mini Van', passengers: 7, bags: 7, price: 1200, image: 'cars/van.jpg', features: ['wifi', 'water', 'ac', 'tv'] },
  { id: 5, type: 'limousine', nameAr: 'ليموزين فاخرة', nameEn: 'Luxury Limousine', passengers: 3, bags: 3, price: 1800, image: 'cars/limousine.jpg', features: ['wifi', 'water', 'ac', 'champagne'] },
];

const popularRoutes = [
  { fromAr: 'مطار القاهرة', fromEn: 'Cairo Airport', toAr: 'وسط البلد', toEn: 'Downtown', price: 350 },
  { fromAr: 'مطار القاهرة', fromEn: 'Cairo Airport', toAr: 'الهرم', toEn: 'Pyramids', price: 400 },
  { fromAr: 'مطار دبي', fromEn: 'Dubai Airport', toAr: 'برج خليفة', toEn: 'Burj Khalifa', price: 180 },
  { fromAr: 'مطار إسطنبول', fromEn: 'Istanbul Airport', toAr: 'تقسيم', toEn: 'Taksim', price: 250 },
  { fromAr: 'مطار الملك عبدالعزيز', fromEn: 'King Abdulaziz Airport', toAr: 'الحرم المكي', toEn: 'Al Haram', price: 200 },
  { fromAr: 'مطار شرم الشيخ', fromEn: 'Sharm Airport', toAr: 'نعمة باي', toEn: 'Naama Bay', price: 150 },
];

export default function Transfers() {
  const { t, isAr } = useLang();
  const [searched, setSearched] = useState(false);
  const [booking, setBooking] = useState(null);
  const [vehicleType, setVehicleType] = useState('all');

  const filtered = vehicleType === 'all' ? transferVehicles : transferVehicles.filter(v => v.type === vehicleType);

  function handleSearch() {
    if (isConfigured()) {
      window.open(transferLink({ from: '', to: '' }), '_blank');
    }
    setSearched(true);
  }

  function handleBook(vehicle) {
    if (isConfigured()) {
      window.open(transferLink({ from: '', to: '' }), '_blank');
    } else {
      setBooking({ ...vehicle, displayPrice: vehicle.price, name: isAr ? vehicle.nameAr : vehicle.nameEn });
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white pt-20">
      {/* Hero */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-12">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{t('airportTransfers')}</h1>
              <p className="text-blue-100 text-sm">{t('transfersDesc')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search Form */}
      <div className="max-w-6xl mx-auto px-4 -mt-6">
        <div className="bg-white rounded-2xl shadow-lg p-6 border">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">{t('pickupLocation')}</label>
              <div className="relative">
                <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="text" className="input-field text-sm pr-10" placeholder={isAr ? 'مطار القاهرة الدولي' : 'Cairo International Airport'} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">{t('dropoffLocation')}</label>
              <div className="relative">
                <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="text" className="input-field text-sm pr-10" placeholder={isAr ? 'الفندق أو العنوان' : 'Hotel or address'} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">{t('pickupDate')}</label>
              <input type="date" className="input-field text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">{t('pickupTime')}</label>
              <input type="time" className="input-field text-sm" />
            </div>
          </div>
          <div className="mt-4 flex justify-center">
            <button onClick={handleSearch} className="btn-primary flex items-center gap-2 px-8">
              <Car className="w-4 h-4" />
              {t('searchTransfers')}
            </button>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-4 mt-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Plane, label: t('flightTracking'), color: 'blue' },
            { icon: Shield, label: t('freeCancellation'), color: 'green' },
            { icon: Users, label: t('meetGreet'), color: 'purple' },
            { icon: MapPin, label: t('doorToDoor'), color: 'orange' },
          ].map((f, i) => (
            <div key={i} className="bg-white rounded-xl p-4 border text-center">
              <div className={`w-10 h-10 rounded-lg bg-${f.color}-50 flex items-center justify-center mx-auto mb-2`}>
                <f.icon className={`w-5 h-5 text-${f.color}-600`} />
              </div>
              <p className="text-sm font-medium text-slate-700">{f.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Vehicle Filter */}
      <div className="max-w-6xl mx-auto px-4 mt-8">
        <div className="flex gap-2 flex-wrap">
          {[
            { id: 'all', label: isAr ? 'الكل' : 'All' },
            { id: 'sedan', label: t('sedan') },
            { id: 'suv', label: t('suv') },
            { id: 'van', label: t('van') },
            { id: 'limousine', label: t('limousine') },
          ].map(vt => (
            <button
              key={vt.id}
              onClick={() => setVehicleType(vt.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${vehicleType === vt.id ? 'bg-blue-600 text-white' : 'bg-white border text-slate-600 hover:border-blue-300'}`}
            >
              {vt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicles */}
      <div className="max-w-6xl mx-auto px-4 mt-6 pb-12">
        <div className="grid gap-4">
          {filtered.map(vehicle => (
            <div key={vehicle.id} className="bg-white rounded-xl border hover:shadow-lg transition-shadow p-4 md:p-6">
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                <img
                  src={`${import.meta.env.BASE_URL}${vehicle.image}`}
                  alt={isAr ? vehicle.nameAr : vehicle.nameEn}
                  loading="lazy"
                  className="w-full md:w-72 aspect-[16/10] object-cover rounded-xl bg-slate-100"
                />
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-800">{isAr ? vehicle.nameAr : vehicle.nameEn}</h3>
                  <div className="flex flex-wrap gap-3 mt-2 text-sm text-slate-500">
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {t('upTo')} {vehicle.passengers} {t('passengersLabel')}
                    </span>
                    <span className="flex items-center gap-1">
                      <Briefcase className="w-4 h-4" />
                      {vehicle.bags} {t('bagsLabel')}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <span className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-full">{t('freeCancellation')}</span>
                    <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full">{t('meetGreet')}</span>
                    <span className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded-full">{t('flightTracking')}</span>
                  </div>
                </div>
                <div className={`text-center md:${isAr ? 'text-left' : 'text-right'}`}>
                  <p className="text-2xl font-bold text-blue-600">{vehicle.price.toLocaleString()}</p>
                  <p className="text-xs text-slate-400">{t('egp')}</p>
                  <button onClick={() => handleBook(vehicle)} className="btn-primary text-sm mt-2 px-6">{t('bookTransfer')}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-400 text-center mt-4">
          {isAr ? 'الصور توضيحية، وقد يختلف الموديل حسب المتاح.' : 'Photos are illustrative; the model may vary by availability.'}
        </p>
      </div>

      {/* Popular Routes */}
      <div className="bg-slate-50 py-12">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-xl font-bold text-slate-800 mb-6">{t('popularRoutes')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {popularRoutes.map((route, i) => (
              <div key={i} className="bg-white rounded-xl border p-4 hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-blue-500" />
                  <span className="font-medium">{isAr ? route.fromAr : route.fromEn}</span>
                  <ChevronLeft className={`w-4 h-4 text-slate-300 ${isAr ? '' : 'rotate-180'}`} />
                  <span className="font-medium">{isAr ? route.toAr : route.toEn}</span>
                </div>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs text-slate-400">{isAr ? 'يبدأ من' : 'From'}</span>
                  <span className="text-lg font-bold text-blue-600">{route.price} {t('egp')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {booking && <BookingModal item={booking} type="transfer" onClose={() => setBooking(null)} />}
    </div>
  );
}
