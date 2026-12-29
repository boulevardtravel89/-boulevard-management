import { useState, useRef, useEffect, useCallback } from 'react';
import { Building, Search, MapPin, Star, Globe, ArrowUpRight } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { searchHotelLink } from '../utils/affiliate';

const destinations = [
  { nameAr: 'مكة المكرمة', nameEn: 'Makkah', countryAr: 'السعودية', countryEn: 'Saudi Arabia', search: 'Mecca' },
  { nameAr: 'المدينة المنورة', nameEn: 'Madinah', countryAr: 'السعودية', countryEn: 'Saudi Arabia', search: 'Medina' },
  { nameAr: 'الرياض', nameEn: 'Riyadh', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'جدة', nameEn: 'Jeddah', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'الدمام', nameEn: 'Dammam', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'الطائف', nameEn: 'Taif', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'دبي', nameEn: 'Dubai', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'أبوظبي', nameEn: 'Abu Dhabi', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'الشارقة', nameEn: 'Sharjah', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'رأس الخيمة', nameEn: 'Ras Al Khaimah', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'القاهرة', nameEn: 'Cairo', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الإسكندرية', nameEn: 'Alexandria', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'شرم الشيخ', nameEn: 'Sharm El Sheikh', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الغردقة', nameEn: 'Hurghada', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الأقصر', nameEn: 'Luxor', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'أسوان', nameEn: 'Aswan', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'مرسى علم', nameEn: 'Marsa Alam', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'العين السخنة', nameEn: 'Ain Sokhna', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'إسطنبول', nameEn: 'Istanbul', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'أنطاليا', nameEn: 'Antalya', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'طرابزون', nameEn: 'Trabzon', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'بودروم', nameEn: 'Bodrum', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'أنقرة', nameEn: 'Ankara', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'بورصة', nameEn: 'Bursa', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'الدوحة', nameEn: 'Doha', countryAr: 'قطر', countryEn: 'Qatar' },
  { nameAr: 'المنامة', nameEn: 'Manama', countryAr: 'البحرين', countryEn: 'Bahrain' },
  { nameAr: 'الكويت', nameEn: 'Kuwait City', countryAr: 'الكويت', countryEn: 'Kuwait' },
  { nameAr: 'مسقط', nameEn: 'Muscat', countryAr: 'عُمان', countryEn: 'Oman' },
  { nameAr: 'عمّان', nameEn: 'Amman', countryAr: 'الأردن', countryEn: 'Jordan' },
  { nameAr: 'بيروت', nameEn: 'Beirut', countryAr: 'لبنان', countryEn: 'Lebanon' },
  { nameAr: 'الدار البيضاء', nameEn: 'Casablanca', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'مراكش', nameEn: 'Marrakech', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'تونس', nameEn: 'Tunis', countryAr: 'تونس', countryEn: 'Tunisia' },
  { nameAr: 'لندن', nameEn: 'London', countryAr: 'بريطانيا', countryEn: 'United Kingdom' },
  { nameAr: 'باريس', nameEn: 'Paris', countryAr: 'فرنسا', countryEn: 'France' },
  { nameAr: 'روما', nameEn: 'Rome', countryAr: 'إيطاليا', countryEn: 'Italy' },
  { nameAr: 'برشلونة', nameEn: 'Barcelona', countryAr: 'إسبانيا', countryEn: 'Spain' },
  { nameAr: 'أمستردام', nameEn: 'Amsterdam', countryAr: 'هولندا', countryEn: 'Netherlands' },
  { nameAr: 'فيينا', nameEn: 'Vienna', countryAr: 'النمسا', countryEn: 'Austria' },
  { nameAr: 'ميونخ', nameEn: 'Munich', countryAr: 'ألمانيا', countryEn: 'Germany' },
  { nameAr: 'برلين', nameEn: 'Berlin', countryAr: 'ألمانيا', countryEn: 'Germany' },
  { nameAr: 'زيورخ', nameEn: 'Zurich', countryAr: 'سويسرا', countryEn: 'Switzerland' },
  { nameAr: 'جنيف', nameEn: 'Geneva', countryAr: 'سويسرا', countryEn: 'Switzerland' },
  { nameAr: 'أثينا', nameEn: 'Athens', countryAr: 'اليونان', countryEn: 'Greece' },
  { nameAr: 'براغ', nameEn: 'Prague', countryAr: 'التشيك', countryEn: 'Czech Republic' },
  { nameAr: 'بودابست', nameEn: 'Budapest', countryAr: 'المجر', countryEn: 'Hungary' },
  { nameAr: 'تبليسي', nameEn: 'Tbilisi', countryAr: 'جورجيا', countryEn: 'Georgia' },
  { nameAr: 'باتومي', nameEn: 'Batumi', countryAr: 'جورجيا', countryEn: 'Georgia' },
  { nameAr: 'باكو', nameEn: 'Baku', countryAr: 'أذربيجان', countryEn: 'Azerbaijan' },
  { nameAr: 'كوالالمبور', nameEn: 'Kuala Lumpur', countryAr: 'ماليزيا', countryEn: 'Malaysia' },
  { nameAr: 'بانكوك', nameEn: 'Bangkok', countryAr: 'تايلاند', countryEn: 'Thailand' },
  { nameAr: 'بالي', nameEn: 'Bali', countryAr: 'إندونيسيا', countryEn: 'Indonesia' },
  { nameAr: 'جاكرتا', nameEn: 'Jakarta', countryAr: 'إندونيسيا', countryEn: 'Indonesia' },
  { nameAr: 'سنغافورة', nameEn: 'Singapore', countryAr: 'سنغافورة', countryEn: 'Singapore' },
  { nameAr: 'طوكيو', nameEn: 'Tokyo', countryAr: 'اليابان', countryEn: 'Japan' },
  { nameAr: 'سيول', nameEn: 'Seoul', countryAr: 'كوريا الجنوبية', countryEn: 'South Korea' },
  { nameAr: 'المالديف', nameEn: 'Maldives', countryAr: 'المالديف', countryEn: 'Maldives' },
  { nameAr: 'سريلانكا', nameEn: 'Colombo', countryAr: 'سريلانكا', countryEn: 'Sri Lanka' },
  { nameAr: 'نيويورك', nameEn: 'New York', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'موسكو', nameEn: 'Moscow', countryAr: 'روسيا', countryEn: 'Russia' },
  { nameAr: 'يريفان', nameEn: 'Yerevan', countryAr: 'أرمينيا', countryEn: 'Armenia' },
];

function useLocalAutocomplete() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);

  const search = useCallback((q) => {
    setQuery(q);
    if (!q || q.length < 1) { setResults([]); setOpen(false); return; }
    const lower = q.toLowerCase();
    const matched = destinations.filter(d =>
      d.nameAr.includes(q) || d.nameEn.toLowerCase().includes(lower) ||
      d.countryAr.includes(q) || d.countryEn.toLowerCase().includes(lower) ||
      (d.search && d.search.toLowerCase().includes(lower))
    ).slice(0, 8);
    setResults(matched);
    setOpen(matched.length > 0);
  }, []);

  return { query, setQuery, results, open, setOpen, search };
}

const popularDestinations = [
  { nameAr: 'مكة المكرمة', nameEn: 'Makkah', country: 'السعودية', countryEn: 'Saudi Arabia', img: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=400&q=80' },
  { nameAr: 'دبي', nameEn: 'Dubai', country: 'الإمارات', countryEn: 'UAE', img: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=400&q=80' },
  { nameAr: 'إسطنبول', nameEn: 'Istanbul', country: 'تركيا', countryEn: 'Turkey', img: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=400&q=80' },
  { nameAr: 'القاهرة', nameEn: 'Cairo', country: 'مصر', countryEn: 'Egypt', img: 'https://images.unsplash.com/photo-1572252009286-268acec5ca0a?w=400&q=80' },
  { nameAr: 'المدينة المنورة', nameEn: 'Madinah', country: 'السعودية', countryEn: 'Saudi Arabia', img: 'https://images.unsplash.com/photo-1590076215667-875d4ef2d7de?w=400&q=80' },
  { nameAr: 'شرم الشيخ', nameEn: 'Sharm El Sheikh', country: 'مصر', countryEn: 'Egypt', img: 'https://images.unsplash.com/photo-1548041347-390744c58da4?w=400&q=80' },
];

function getDefaultDates() {
  const today = new Date();
  const checkIn = new Date(today);
  checkIn.setDate(today.getDate() + 7);
  const checkOut = new Date(checkIn);
  checkOut.setDate(checkIn.getDate() + 3);
  const fmt = d => d.toISOString().split('T')[0];
  return { checkIn: fmt(checkIn), checkOut: fmt(checkOut) };
}

export default function Hotels() {
  const { t, isAr } = useLang();
  const ac = useLocalAutocomplete();
  const acRef = useRef(null);
  const defaults = getDefaultDates();
  const [checkIn, setCheckIn] = useState(defaults.checkIn);
  const [checkOut, setCheckOut] = useState(defaults.checkOut);
  const [guests, setGuests] = useState(2);
  const [selectedEn, setSelectedEn] = useState('');

  useEffect(() => {
    const handler = (e) => { if (acRef.current && !acRef.current.contains(e.target)) ac.setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSelect = (item) => {
    ac.setQuery(isAr ? item.nameAr : item.nameEn);
    setSelectedEn(item.nameEn);
    ac.setOpen(false);
  };

  const handleSearch = () => {
    if (!ac.query) return;
    const city = selectedEn || ac.query;
    const url = searchHotelLink({ city, checkIn, checkOut, guests });
    window.open(url, '_blank');
  };

  const handleDestinationClick = (dest) => {
    ac.setQuery(isAr ? dest.nameAr : dest.nameEn);
    setSelectedEn(dest.nameEn);
    const url = searchHotelLink({ city: dest.nameEn, checkIn, checkOut, guests });
    window.open(url, '_blank');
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
              <div className="lg:col-span-2" ref={acRef}>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('cityOrHotel')}</label>
                <div className="relative">
                  <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={ac.query}
                    onChange={e => { ac.search(e.target.value); setSelectedEn(''); }}
                    onFocus={() => ac.results.length > 0 && ac.setOpen(true)}
                    placeholder={isAr ? 'اكتب اسم المدينة أو الفندق...' : 'Type city or hotel name...'}
                    className="input-field pr-10 text-sm"
                  />
                  {ac.loading && (
                    <div className="absolute left-3 top-1/2 -translate-y-1/2">
                      <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                  {ac.open && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 max-h-72 overflow-y-auto">
                      {ac.results.map((item, i) => (
                        <button
                          key={i}
                          onClick={() => handleSelect(item)}
                          className="w-full text-right px-4 py-3 hover:bg-emerald-50 flex items-center gap-3 transition-colors border-b border-slate-50 last:border-0"
                        >
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-blue-50">
                            <MapPin className="w-4 h-4 text-blue-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate">{isAr ? item.nameAr : item.nameEn}</div>
                            <div className="text-xs text-slate-500 truncate">{isAr ? item.countryAr : item.countryEn}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('checkIn')}</label>
                <input type="date" value={checkIn} onChange={e => setCheckIn(e.target.value)} className="input-field text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('checkOut')}</label>
                <input type="date" value={checkOut} onChange={e => setCheckOut(e.target.value)} className="input-field text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('roomsGuests')}</label>
                <select value={guests} onChange={e => setGuests(Number(e.target.value))} className="input-field text-sm appearance-none">
                  <option value={1}>{isAr ? '1 ضيف' : '1 Guest'}</option>
                  <option value={2}>{isAr ? '2 ضيوف' : '2 Guests'}</option>
                  <option value={3}>{isAr ? '3 ضيوف' : '3 Guests'}</option>
                  <option value={4}>{isAr ? '4 ضيوف' : '4 Guests'}</option>
                  <option value={5}>{isAr ? '5 ضيوف' : '5 Guests'}</option>
                  <option value={6}>{isAr ? '6 ضيوف' : '6 Guests'}</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={handleSearch} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-8 rounded-xl flex items-center gap-2 transition-all">
                <Search className="w-4 h-4" />
                {t('searchHotels')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Globe className="w-5 h-5 text-emerald-600" />
            <h2 className="text-xl font-bold text-slate-900">{isAr ? 'وجهات مشهورة' : 'Popular Destinations'}</h2>
          </div>
          <p className="text-slate-500 text-sm">{isAr ? 'اختر وجهتك وشوف الفنادق بأسعار لحظية' : 'Choose a destination and see hotels with live prices'}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {popularDestinations.map((dest, i) => (
            <button
              key={i}
              onClick={() => handleDestinationClick(dest)}
              className="group relative rounded-2xl overflow-hidden h-48 sm:h-56 text-right"
            >
              <img src={dest.img} alt={isAr ? dest.nameAr : dest.nameEn} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-0 right-0 left-0 p-4">
                <h3 className="text-white font-bold text-lg">{isAr ? dest.nameAr : dest.nameEn}</h3>
                <p className="text-white/80 text-xs">{isAr ? dest.country : dest.countryEn}</p>
              </div>
              <div className="absolute top-3 left-3 w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowUpRight className="w-4 h-4 text-white" />
              </div>
            </button>
          ))}
        </div>

        <div className="mt-10 bg-emerald-50 rounded-2xl p-6 text-center">
          <Star className="w-8 h-8 text-emerald-600 mx-auto mb-3" />
          <h3 className="font-bold text-slate-900 mb-2">{isAr ? 'أسعار حقيقية ومحدّثة' : 'Real & Updated Prices'}</h3>
          <p className="text-slate-600 text-sm max-w-lg mx-auto">
            {isAr
              ? 'بنجيبلك أسعار الفنادق لحظياً من أكبر مواقع الحجز في العالم. اكتب اسم المدينة أو الفندق واضغط بحث عشان تشوف الأسعار الحقيقية.'
              : 'We fetch live hotel prices from the world\'s largest booking platforms. Type your destination and click search to see real prices.'}
          </p>
        </div>
      </div>
    </div>
  );
}
