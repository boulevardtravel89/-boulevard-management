import { useState } from 'react';
import {
  Building, Search, Star, MapPin, Wifi, Car, Waves, Coffee,
  Dumbbell, SortAsc, Heart
} from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

const mockHotels = [
  {
    id: 1, name: 'JW Marriott Marquis Dubai', nameAr: 'جي دبليو ماريوت ماركيز دبي',
    location: 'الخليج التجاري، دبي', locationEn: 'Business Bay, Dubai', stars: 5, rating: 4.8, reviews: 2340,
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
    price: 1200, originalPrice: 1600,
    amenities: ['wifi', 'pool', 'gym', 'parking', 'breakfast', 'spa'],
    roomType: 'غرفة ديلوكس', roomTypeEn: 'Deluxe Room'
  },
  {
    id: 2, name: 'Hilton Istanbul Bosphorus', nameAr: 'هيلتون إسطنبول البوسفور',
    location: 'بشكتاش، إسطنبول', locationEn: 'Besiktas, Istanbul', stars: 5, rating: 4.6, reviews: 1890,
    image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800&q=80',
    price: 850, originalPrice: 1100,
    amenities: ['wifi', 'pool', 'gym', 'parking', 'breakfast'],
    roomType: 'غرفة بإطلالة على البوسفور', roomTypeEn: 'Bosphorus View Room'
  },
  {
    id: 3, name: 'Atlantis The Palm', nameAr: 'أتلانتس النخلة',
    location: 'نخلة جميرا، دبي', locationEn: 'Palm Jumeirah, Dubai', stars: 5, rating: 4.9, reviews: 5200,
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
    price: 2500, originalPrice: 3200,
    amenities: ['wifi', 'pool', 'gym', 'parking', 'breakfast', 'spa', 'beach'],
    roomType: 'جناح أوشن كينغ', roomTypeEn: 'Ocean King Suite'
  },
  {
    id: 4, name: 'Four Seasons Maldives', nameAr: 'فور سيزونز المالديف',
    location: 'كودا هورا، المالديف', locationEn: 'Kuda Huraa, Maldives', stars: 5, rating: 5.0, reviews: 890,
    image: 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=800&q=80',
    price: 5000, originalPrice: 6500,
    amenities: ['wifi', 'pool', 'gym', 'spa', 'beach', 'diving'],
    roomType: 'فيلا مائية', roomTypeEn: 'Water Villa'
  },
  {
    id: 5, name: 'Swissotel The Bosphorus', nameAr: 'سويس أوتيل البوسفور',
    location: 'بشكتاش، إسطنبول', locationEn: 'Besiktas, Istanbul', stars: 5, rating: 4.5, reviews: 1200,
    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80',
    price: 750, originalPrice: 950,
    amenities: ['wifi', 'pool', 'gym', 'parking', 'breakfast'],
    roomType: 'غرفة كلاسيك', roomTypeEn: 'Classic Room'
  },
  {
    id: 6, name: 'Rooms Hotel Tbilisi', nameAr: 'رومز هوتل تبليسي',
    location: 'فيرا، تبليسي', locationEn: 'Vera, Tbilisi', stars: 4, rating: 4.7, reviews: 670,
    image: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=800&q=80',
    price: 350, originalPrice: 450,
    amenities: ['wifi', 'gym', 'parking', 'breakfast'],
    roomType: 'غرفة سوبيريور', roomTypeEn: 'Superior Room'
  },
];

export default function Hotels() {
  const [searched, setSearched] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [liked, setLiked] = useState(new Set());
  const { t, isAr } = useLang();

  const amenityIcons = {
    wifi: { icon: Wifi, label: t('wifi') },
    pool: { icon: Waves, label: t('pool') },
    gym: { icon: Dumbbell, label: t('gym') },
    parking: { icon: Car, label: t('parking') },
    breakfast: { icon: Coffee, label: t('breakfast') },
  };

  const toggleLike = (id) => {
    setLiked(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <Building className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{t('hotelSearch')}</h1>
              <p className="text-emerald-100 text-sm">{t('hotelSearchDesc')}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="lg:col-span-2">
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('cityOrHotel')}</label>
                <div className="relative">
                  <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input type="text" defaultValue={isAr ? 'دبي، الإمارات' : 'Dubai, UAE'} className="input-field pr-10 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('checkIn')}</label>
                <input type="date" className="input-field text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('checkOut')}</label>
                <input type="date" className="input-field text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('roomsGuests')}</label>
                <select className="input-field text-sm appearance-none">
                  <option>{isAr ? '1 غرفة، 2 ضيوف' : '1 Room, 2 Guests'}</option>
                  <option>{isAr ? '1 غرفة، 1 ضيف' : '1 Room, 1 Guest'}</option>
                  <option>{isAr ? '2 غرفة، 4 ضيوف' : '2 Rooms, 4 Guests'}</option>
                  <option>{isAr ? '3 غرف، 6 ضيوف' : '3 Rooms, 6 Guests'}</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={() => setSearched(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-8 rounded-xl flex items-center gap-2 transition-all">
                <Search className="w-4 h-4" />
                {t('searchHotels')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {searched && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900">
              {mockHotels.length} {t('hotelsAvailable')} {isAr ? 'في دبي' : 'in Dubai'}
            </h2>
            <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-3 py-2">
              <SortAsc className="w-4 h-4 text-slate-400" />
              <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="border-none bg-transparent text-sm font-medium text-slate-700 focus:ring-0 p-0">
                <option value="recommended">{t('bestRated')}</option>
                <option value="price-low">{t('lowestPrice')}</option>
                <option value="price-high">{t('highestPrice')}</option>
                <option value="stars">{t('stars')}</option>
              </select>
            </div>
          </div>

          <div className="space-y-5">
            {mockHotels.map(hotel => (
              <div key={hotel.id} className="bg-white rounded-2xl border border-slate-100 overflow-hidden card-hover">
                <div className="flex flex-col sm:flex-row">
                  <div className="relative sm:w-72 h-56 sm:h-auto">
                    <img src={hotel.image} alt={isAr ? hotel.nameAr : hotel.name} className="w-full h-full object-cover" />
                    <button
                      onClick={() => toggleLike(hotel.id)}
                      className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center hover:bg-white transition-all"
                    >
                      <Heart className={`w-5 h-5 ${liked.has(hotel.id) ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
                    </button>
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md rounded-lg px-2 py-1 flex items-center gap-1">
                      {'★'.repeat(hotel.stars).split('').map((_, i) => (
                        <Star key={i} className="w-3 h-3 text-amber-500 fill-amber-500" />
                      )).slice(0, 5)}
                    </div>
                  </div>
                  <div className="flex-1 p-5 flex flex-col">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">{isAr ? hotel.nameAr : hotel.name}</h3>
                          <p className="text-sm text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {isAr ? hotel.location : hotel.locationEn}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 bg-brand-50 rounded-lg px-2 py-1">
                          <Star className="w-4 h-4 text-brand-600 fill-brand-600" />
                          <span className="font-bold text-brand-700">{hotel.rating}</span>
                        </div>
                      </div>
                      <p className="text-sm text-slate-500 mb-3">{isAr ? hotel.roomType : hotel.roomTypeEn}</p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {hotel.amenities.slice(0, 5).map(a => {
                          const am = amenityIcons[a];
                          if (!am) return null;
                          return (
                            <span key={a} className="flex items-center gap-1 text-xs bg-slate-50 text-slate-600 px-2 py-1 rounded-md">
                              <am.icon className="w-3 h-3" />
                              {am.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex items-end justify-between pt-3 border-t border-slate-100">
                      <div>
                        <span className="text-xs text-slate-400">({hotel.reviews.toLocaleString()} {t('reviews')})</span>
                      </div>
                      <div className="text-left">
                        <span className="text-xs text-slate-400 line-through">{hotel.originalPrice.toLocaleString()} {t('egp')}</span>
                        <div className="text-2xl font-black text-emerald-700">{hotel.price.toLocaleString()} <span className="text-sm font-normal text-slate-500">{t('egp')} {t('perNight')}</span></div>
                        <button
                          onClick={() => {
                            const msg = isAr
                              ? `مرحباً، أريد حجز فندق:\n🏨 ${hotel.nameAr}\n📍 ${hotel.locationAr}\n💰 ${hotel.price.toLocaleString()} ج.م / ليلة\n⭐ ${hotel.stars} نجوم`
                              : `Hello, I'd like to book a hotel:\n🏨 ${hotel.name}\n📍 ${hotel.location}\n💰 ${hotel.price.toLocaleString()} EGP/night\n⭐ ${hotel.stars} stars`;
                            window.open(`https://wa.me/201000000000?text=${encodeURIComponent(msg)}`, '_blank');
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-6 rounded-xl text-sm transition-all mt-2"
                        >
                          {t('bookNow')}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!searched && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
          <Building className="w-16 h-16 text-slate-200 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-400 mb-2">{t('findIdealHotel')}</h3>
          <p className="text-slate-400 text-sm">{t('enterDestDate')}</p>
        </div>
      )}
    </div>
  );
}
