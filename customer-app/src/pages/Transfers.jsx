import { useState, useRef, useEffect, useCallback } from 'react';
import { Car, MapPin, Clock, Users, Briefcase, Shield, Plane, ChevronLeft, ArrowUpRight, Search, DollarSign, Star, Globe } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

const WHATSAPP = '201036889092';

const transferRoutes = [
  // === مصر Egypt ===
  { fromAr: 'مطار القاهرة', fromEn: 'Cairo Airport', toAr: 'وسط القاهرة', toEn: 'Downtown Cairo', countryAr: 'مصر', countryEn: 'Egypt', sedan: 15, suv: 25, van: 35, km: 25 },
  { fromAr: 'مطار القاهرة', fromEn: 'Cairo Airport', toAr: 'الأهرامات / الجيزة', toEn: 'Giza Pyramids', countryAr: 'مصر', countryEn: 'Egypt', sedan: 20, suv: 30, van: 40, km: 35 },
  { fromAr: 'مطار القاهرة', fromEn: 'Cairo Airport', toAr: 'القاهرة الجديدة / التجمع', toEn: 'New Cairo / 5th Settlement', countryAr: 'مصر', countryEn: 'Egypt', sedan: 12, suv: 20, van: 28, km: 15 },
  { fromAr: 'مطار القاهرة', fromEn: 'Cairo Airport', toAr: '6 أكتوبر / الشيخ زايد', toEn: '6th October / Sheikh Zayed', countryAr: 'مصر', countryEn: 'Egypt', sedan: 22, suv: 32, van: 42, km: 40 },
  { fromAr: 'مطار القاهرة', fromEn: 'Cairo Airport', toAr: 'العين السخنة', toEn: 'Ain Sokhna', countryAr: 'مصر', countryEn: 'Egypt', sedan: 55, suv: 75, van: 95, km: 140 },
  { fromAr: 'مطار القاهرة', fromEn: 'Cairo Airport', toAr: 'الإسكندرية', toEn: 'Alexandria', countryAr: 'مصر', countryEn: 'Egypt', sedan: 85, suv: 110, van: 140, km: 220 },
  { fromAr: 'مطار الغردقة', fromEn: 'Hurghada Airport', toAr: 'فنادق الغردقة', toEn: 'Hurghada Hotels', countryAr: 'مصر', countryEn: 'Egypt', sedan: 10, suv: 18, van: 25, km: 12 },
  { fromAr: 'مطار الغردقة', fromEn: 'Hurghada Airport', toAr: 'الجونة', toEn: 'El Gouna', countryAr: 'مصر', countryEn: 'Egypt', sedan: 18, suv: 28, van: 38, km: 30 },
  { fromAr: 'مطار شرم الشيخ', fromEn: 'Sharm Airport', toAr: 'نعمة باي', toEn: 'Naama Bay', countryAr: 'مصر', countryEn: 'Egypt', sedan: 10, suv: 18, van: 25, km: 10 },
  { fromAr: 'مطار شرم الشيخ', fromEn: 'Sharm Airport', toAr: 'دهب', toEn: 'Dahab', countryAr: 'مصر', countryEn: 'Egypt', sedan: 40, suv: 55, van: 70, km: 90 },
  { fromAr: 'مطار الأقصر', fromEn: 'Luxor Airport', toAr: 'فنادق الأقصر', toEn: 'Luxor Hotels', countryAr: 'مصر', countryEn: 'Egypt', sedan: 8, suv: 15, van: 22, km: 8 },
  { fromAr: 'مطار أسوان', fromEn: 'Aswan Airport', toAr: 'فنادق أسوان', toEn: 'Aswan Hotels', countryAr: 'مصر', countryEn: 'Egypt', sedan: 10, suv: 18, van: 25, km: 12 },
  { fromAr: 'مطار مرسى علم', fromEn: 'Marsa Alam Airport', toAr: 'فنادق مرسى علم', toEn: 'Marsa Alam Hotels', countryAr: 'مصر', countryEn: 'Egypt', sedan: 15, suv: 25, van: 35, km: 20 },
  { fromAr: 'مطار برج العرب', fromEn: 'Borg El Arab Airport', toAr: 'وسط الإسكندرية', toEn: 'Alexandria Center', countryAr: 'مصر', countryEn: 'Egypt', sedan: 20, suv: 30, van: 40, km: 40 },
  // === السعودية Saudi Arabia ===
  { fromAr: 'مطار الملك عبدالعزيز (جدة)', fromEn: 'Jeddah Airport', toAr: 'الحرم المكي / مكة', toEn: 'Makkah Al Haram', countryAr: 'السعودية', countryEn: 'Saudi Arabia', sedan: 55, suv: 75, van: 95, km: 80 },
  { fromAr: 'مطار الملك عبدالعزيز (جدة)', fromEn: 'Jeddah Airport', toAr: 'فنادق جدة', toEn: 'Jeddah Hotels', countryAr: 'السعودية', countryEn: 'Saudi Arabia', sedan: 25, suv: 38, van: 50, km: 20 },
  { fromAr: 'مطار الملك عبدالعزيز (جدة)', fromEn: 'Jeddah Airport', toAr: 'المدينة المنورة', toEn: 'Madinah', countryAr: 'السعودية', countryEn: 'Saudi Arabia', sedan: 180, suv: 220, van: 280, km: 420 },
  { fromAr: 'مطار الأمير محمد (المدينة)', fromEn: 'Madinah Airport', toAr: 'الحرم النبوي', toEn: 'Al Masjid Al Nabawi', countryAr: 'السعودية', countryEn: 'Saudi Arabia', sedan: 18, suv: 28, van: 38, km: 15 },
  { fromAr: 'مطار الملك خالد (الرياض)', fromEn: 'Riyadh Airport', toAr: 'وسط الرياض', toEn: 'Riyadh Center', countryAr: 'السعودية', countryEn: 'Saudi Arabia', sedan: 22, suv: 35, van: 45, km: 35 },
  { fromAr: 'مطار الملك فهد (الدمام)', fromEn: 'Dammam Airport', toAr: 'الخبر / الدمام', toEn: 'Khobar / Dammam', countryAr: 'السعودية', countryEn: 'Saudi Arabia', sedan: 18, suv: 28, van: 38, km: 25 },
  { fromAr: 'مطار أبها', fromEn: 'Abha Airport', toAr: 'فنادق أبها', toEn: 'Abha Hotels', countryAr: 'السعودية', countryEn: 'Saudi Arabia', sedan: 12, suv: 20, van: 28, km: 10 },
  { fromAr: 'مطار الطائف', fromEn: 'Taif Airport', toAr: 'فنادق الطائف', toEn: 'Taif Hotels', countryAr: 'السعودية', countryEn: 'Saudi Arabia', sedan: 15, suv: 25, van: 35, km: 20 },
  // === الإمارات UAE ===
  { fromAr: 'مطار دبي الدولي', fromEn: 'Dubai Airport (DXB)', toAr: 'وسط دبي / برج خليفة', toEn: 'Downtown Dubai / Burj Khalifa', countryAr: 'الإمارات', countryEn: 'UAE', sedan: 25, suv: 38, van: 50, km: 15 },
  { fromAr: 'مطار دبي الدولي', fromEn: 'Dubai Airport (DXB)', toAr: 'دبي مارينا / JBR', toEn: 'Dubai Marina / JBR', countryAr: 'الإمارات', countryEn: 'UAE', sedan: 30, suv: 45, van: 58, km: 35 },
  { fromAr: 'مطار دبي الدولي', fromEn: 'Dubai Airport (DXB)', toAr: 'نخلة جميرا', toEn: 'Palm Jumeirah', countryAr: 'الإمارات', countryEn: 'UAE', sedan: 35, suv: 50, van: 65, km: 40 },
  { fromAr: 'مطار دبي الدولي', fromEn: 'Dubai Airport (DXB)', toAr: 'أبوظبي', toEn: 'Abu Dhabi', countryAr: 'الإمارات', countryEn: 'UAE', sedan: 80, suv: 100, van: 130, km: 140 },
  { fromAr: 'مطار أبوظبي', fromEn: 'Abu Dhabi Airport', toAr: 'فنادق أبوظبي', toEn: 'Abu Dhabi Hotels', countryAr: 'الإمارات', countryEn: 'UAE', sedan: 25, suv: 38, van: 50, km: 30 },
  { fromAr: 'مطار الشارقة', fromEn: 'Sharjah Airport', toAr: 'دبي', toEn: 'Dubai', countryAr: 'الإمارات', countryEn: 'UAE', sedan: 35, suv: 50, van: 65, km: 40 },
  // === الخليج Gulf ===
  { fromAr: 'مطار حمد الدولي', fromEn: 'Hamad Airport (Doha)', toAr: 'فنادق الدوحة', toEn: 'Doha Hotels', countryAr: 'قطر', countryEn: 'Qatar', sedan: 22, suv: 35, van: 45, km: 20 },
  { fromAr: 'مطار البحرين', fromEn: 'Bahrain Airport', toAr: 'فنادق المنامة', toEn: 'Manama Hotels', countryAr: 'البحرين', countryEn: 'Bahrain', sedan: 15, suv: 25, van: 35, km: 10 },
  { fromAr: 'مطار الكويت', fromEn: 'Kuwait Airport', toAr: 'فنادق الكويت', toEn: 'Kuwait Hotels', countryAr: 'الكويت', countryEn: 'Kuwait', sedan: 18, suv: 28, van: 38, km: 15 },
  { fromAr: 'مطار مسقط', fromEn: 'Muscat Airport', toAr: 'فنادق مسقط', toEn: 'Muscat Hotels', countryAr: 'عُمان', countryEn: 'Oman', sedan: 20, suv: 30, van: 40, km: 25 },
  // === الأردن Jordan ===
  { fromAr: 'مطار الملكة علياء (عمّان)', fromEn: 'Amman Airport', toAr: 'وسط عمّان', toEn: 'Amman Center', countryAr: 'الأردن', countryEn: 'Jordan', sedan: 25, suv: 38, van: 50, km: 35 },
  { fromAr: 'مطار الملكة علياء (عمّان)', fromEn: 'Amman Airport', toAr: 'البحر الميت', toEn: 'Dead Sea', countryAr: 'الأردن', countryEn: 'Jordan', sedan: 55, suv: 75, van: 95, km: 60 },
  { fromAr: 'مطار الملكة علياء (عمّان)', fromEn: 'Amman Airport', toAr: 'البتراء', toEn: 'Petra', countryAr: 'الأردن', countryEn: 'Jordan', sedan: 120, suv: 150, van: 190, km: 230 },
  // === لبنان Lebanon ===
  { fromAr: 'مطار بيروت', fromEn: 'Beirut Airport', toAr: 'وسط بيروت', toEn: 'Beirut Center', countryAr: 'لبنان', countryEn: 'Lebanon', sedan: 20, suv: 30, van: 40, km: 10 },
  // === العراق Iraq ===
  { fromAr: 'مطار بغداد', fromEn: 'Baghdad Airport', toAr: 'وسط بغداد', toEn: 'Baghdad Center', countryAr: 'العراق', countryEn: 'Iraq', sedan: 25, suv: 38, van: 50, km: 20 },
  { fromAr: 'مطار أربيل', fromEn: 'Erbil Airport', toAr: 'فنادق أربيل', toEn: 'Erbil Hotels', countryAr: 'العراق', countryEn: 'Iraq', sedan: 15, suv: 25, van: 35, km: 10 },
  { fromAr: 'مطار النجف', fromEn: 'Najaf Airport', toAr: 'المراقد المقدسة', toEn: 'Holy Shrines', countryAr: 'العراق', countryEn: 'Iraq', sedan: 12, suv: 20, van: 28, km: 8 },
  { fromAr: 'مطار النجف', fromEn: 'Najaf Airport', toAr: 'كربلاء', toEn: 'Karbala', countryAr: 'العراق', countryEn: 'Iraq', sedan: 40, suv: 55, van: 70, km: 80 },
  // === المغرب Morocco ===
  { fromAr: 'مطار محمد الخامس (البيضاء)', fromEn: 'Casablanca Airport', toAr: 'وسط الدار البيضاء', toEn: 'Casablanca Center', countryAr: 'المغرب', countryEn: 'Morocco', sedan: 20, suv: 30, van: 40, km: 30 },
  { fromAr: 'مطار مراكش', fromEn: 'Marrakech Airport', toAr: 'المدينة القديمة / جامع الفنا', toEn: 'Medina / Jemaa el Fna', countryAr: 'المغرب', countryEn: 'Morocco', sedan: 10, suv: 18, van: 25, km: 6 },
  { fromAr: 'مطار طنجة', fromEn: 'Tangier Airport', toAr: 'وسط طنجة', toEn: 'Tangier Center', countryAr: 'المغرب', countryEn: 'Morocco', sedan: 15, suv: 25, van: 35, km: 12 },
  // === تونس Tunisia ===
  { fromAr: 'مطار تونس قرطاج', fromEn: 'Tunis Airport', toAr: 'وسط تونس', toEn: 'Tunis Center', countryAr: 'تونس', countryEn: 'Tunisia', sedan: 12, suv: 20, van: 28, km: 10 },
  { fromAr: 'مطار تونس قرطاج', fromEn: 'Tunis Airport', toAr: 'الحمامات', toEn: 'Hammamet', countryAr: 'تونس', countryEn: 'Tunisia', sedan: 40, suv: 55, van: 70, km: 65 },
  // === تركيا Turkey ===
  { fromAr: 'مطار إسطنبول الجديد', fromEn: 'Istanbul Airport (IST)', toAr: 'تقسيم / السلطان أحمد', toEn: 'Taksim / Sultanahmet', countryAr: 'تركيا', countryEn: 'Turkey', sedan: 40, suv: 55, van: 70, km: 50 },
  { fromAr: 'مطار صبيحة (إسطنبول)', fromEn: 'Sabiha Gokcen Airport', toAr: 'تقسيم', toEn: 'Taksim', countryAr: 'تركيا', countryEn: 'Turkey', sedan: 45, suv: 60, van: 78, km: 55 },
  { fromAr: 'مطار أنطاليا', fromEn: 'Antalya Airport', toAr: 'فنادق أنطاليا', toEn: 'Antalya Hotels', countryAr: 'تركيا', countryEn: 'Turkey', sedan: 20, suv: 30, van: 40, km: 15 },
  { fromAr: 'مطار أنطاليا', fromEn: 'Antalya Airport', toAr: 'ألانيا', toEn: 'Alanya', countryAr: 'تركيا', countryEn: 'Turkey', sedan: 55, suv: 75, van: 95, km: 130 },
  { fromAr: 'مطار طرابزون', fromEn: 'Trabzon Airport', toAr: 'فنادق طرابزون', toEn: 'Trabzon Hotels', countryAr: 'تركيا', countryEn: 'Turkey', sedan: 15, suv: 25, van: 35, km: 8 },
  { fromAr: 'مطار طرابزون', fromEn: 'Trabzon Airport', toAr: 'أوزنجول', toEn: 'Uzungol', countryAr: 'تركيا', countryEn: 'Turkey', sedan: 55, suv: 75, van: 95, km: 100 },
  { fromAr: 'مطار بودروم', fromEn: 'Bodrum Airport', toAr: 'فنادق بودروم', toEn: 'Bodrum Hotels', countryAr: 'تركيا', countryEn: 'Turkey', sedan: 25, suv: 38, van: 50, km: 35 },
  // === جورجيا Georgia ===
  { fromAr: 'مطار تبليسي', fromEn: 'Tbilisi Airport', toAr: 'وسط تبليسي', toEn: 'Tbilisi Center', countryAr: 'جورجيا', countryEn: 'Georgia', sedan: 15, suv: 25, van: 35, km: 18 },
  { fromAr: 'مطار باتومي', fromEn: 'Batumi Airport', toAr: 'وسط باتومي', toEn: 'Batumi Center', countryAr: 'جورجيا', countryEn: 'Georgia', sedan: 10, suv: 18, van: 25, km: 6 },
  // === أوروبا Europe ===
  { fromAr: 'مطار هيثرو (لندن)', fromEn: 'Heathrow Airport', toAr: 'وسط لندن', toEn: 'Central London', countryAr: 'بريطانيا', countryEn: 'UK', sedan: 70, suv: 95, van: 120, km: 30 },
  { fromAr: 'مطار شارل ديغول (باريس)', fromEn: 'CDG Airport (Paris)', toAr: 'وسط باريس', toEn: 'Central Paris', countryAr: 'فرنسا', countryEn: 'France', sedan: 60, suv: 80, van: 100, km: 30 },
  { fromAr: 'مطار فرانكفورت', fromEn: 'Frankfurt Airport', toAr: 'وسط فرانكفورت', toEn: 'Frankfurt Center', countryAr: 'ألمانيا', countryEn: 'Germany', sedan: 50, suv: 70, van: 90, km: 15 },
  { fromAr: 'مطار فيوميتشينو (روما)', fromEn: 'Rome Fiumicino Airport', toAr: 'وسط روما', toEn: 'Rome Center', countryAr: 'إيطاليا', countryEn: 'Italy', sedan: 55, suv: 75, van: 95, km: 32 },
  { fromAr: 'مطار برشلونة', fromEn: 'Barcelona Airport', toAr: 'وسط برشلونة', toEn: 'Barcelona Center', countryAr: 'إسبانيا', countryEn: 'Spain', sedan: 45, suv: 60, van: 78, km: 18 },
  { fromAr: 'مطار أثينا', fromEn: 'Athens Airport', toAr: 'وسط أثينا', toEn: 'Athens Center', countryAr: 'اليونان', countryEn: 'Greece', sedan: 40, suv: 55, van: 70, km: 35 },
  { fromAr: 'مطار سخيبول (أمستردام)', fromEn: 'Schiphol Airport', toAr: 'وسط أمستردام', toEn: 'Amsterdam Center', countryAr: 'هولندا', countryEn: 'Netherlands', sedan: 50, suv: 68, van: 85, km: 20 },
  { fromAr: 'مطار فيينا', fromEn: 'Vienna Airport', toAr: 'وسط فيينا', toEn: 'Vienna Center', countryAr: 'النمسا', countryEn: 'Austria', sedan: 40, suv: 55, van: 70, km: 20 },
  { fromAr: 'مطار زيورخ', fromEn: 'Zurich Airport', toAr: 'وسط زيورخ', toEn: 'Zurich Center', countryAr: 'سويسرا', countryEn: 'Switzerland', sedan: 55, suv: 75, van: 95, km: 12 },
  { fromAr: 'مطار براغ', fromEn: 'Prague Airport', toAr: 'وسط براغ', toEn: 'Prague Center', countryAr: 'التشيك', countryEn: 'Czech Republic', sedan: 25, suv: 38, van: 50, km: 18 },
  { fromAr: 'مطار بودابست', fromEn: 'Budapest Airport', toAr: 'وسط بودابست', toEn: 'Budapest Center', countryAr: 'المجر', countryEn: 'Hungary', sedan: 25, suv: 38, van: 50, km: 20 },
  // === آسيا Asia ===
  { fromAr: 'مطار سوفارنابومي (بانكوك)', fromEn: 'Bangkok Airport (BKK)', toAr: 'وسط بانكوك', toEn: 'Bangkok Center', countryAr: 'تايلاند', countryEn: 'Thailand', sedan: 20, suv: 30, van: 40, km: 30 },
  { fromAr: 'مطار كوالالمبور', fromEn: 'KL Airport (KLIA)', toAr: 'وسط كوالالمبور', toEn: 'KL Center', countryAr: 'ماليزيا', countryEn: 'Malaysia', sedan: 25, suv: 38, van: 50, km: 55 },
  { fromAr: 'مطار شانغي (سنغافورة)', fromEn: 'Changi Airport', toAr: 'وسط سنغافورة', toEn: 'Singapore Center', countryAr: 'سنغافورة', countryEn: 'Singapore', sedan: 22, suv: 35, van: 45, km: 20 },
  { fromAr: 'مطار بالي', fromEn: 'Bali Airport (DPS)', toAr: 'كوتا / سمينياك', toEn: 'Kuta / Seminyak', countryAr: 'إندونيسيا', countryEn: 'Indonesia', sedan: 12, suv: 20, van: 28, km: 10 },
  { fromAr: 'مطار بالي', fromEn: 'Bali Airport (DPS)', toAr: 'أوبود', toEn: 'Ubud', countryAr: 'إندونيسيا', countryEn: 'Indonesia', sedan: 22, suv: 32, van: 42, km: 35 },
];

const vehicleTypes = [
  { id: 'sedan', nameAr: 'سيدان', nameEn: 'Sedan', passengers: 3, bags: 2, descAr: 'مريحة لـ 1-3 ركاب', descEn: 'Comfortable for 1-3 passengers', icon: '🚗' },
  { id: 'suv', nameAr: 'SUV عائلي', nameEn: 'Family SUV', passengers: 6, bags: 4, descAr: 'مثالية للعائلات حتى 6 ركاب', descEn: 'Perfect for families up to 6', icon: '🚙' },
  { id: 'van', nameAr: 'ميني فان / VIP', nameEn: 'Mini Van / VIP', passengers: 8, bags: 8, descAr: 'للمجموعات الكبيرة حتى 8 ركاب', descEn: 'For large groups up to 8', icon: '🚐' },
];

const countries = [...new Set(transferRoutes.map(r => r.countryEn))];

function useRouteSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);

  const search = useCallback((q) => {
    setQuery(q);
    if (!q || q.length < 2) { setResults([]); setOpen(false); return; }
    const lower = q.toLowerCase();
    const matched = transferRoutes.filter(r =>
      r.fromAr.includes(q) || r.fromEn.toLowerCase().includes(lower) ||
      r.toAr.includes(q) || r.toEn.toLowerCase().includes(lower) ||
      r.countryAr.includes(q) || r.countryEn.toLowerCase().includes(lower)
    ).slice(0, 8);
    setResults(matched);
    setOpen(matched.length > 0);
  }, []);

  return { query, setQuery, results, open, setOpen, search };
}

export default function Transfers() {
  const { t, isAr } = useLang();
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('sedan');
  const rs = useRouteSearch();
  const searchRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (searchRef.current && !searchRef.current.contains(e.target)) rs.setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filteredRoutes = selectedCountry === 'all'
    ? transferRoutes
    : transferRoutes.filter(r => r.countryEn === selectedCountry);

  function handleBook(route) {
    const vName = vehicleTypes.find(v => v.id === selectedVehicle);
    const price = route[selectedVehicle];
    const msg = isAr
      ? `مرحباً، أريد حجز توصيلة:\n🚗 النوع: ${vName?.nameAr}\n📍 من: ${route.fromAr}\n📍 إلى: ${route.toAr}\n💰 السعر التقريبي: $${price}\nأرجو التأكيد والمساعدة.`
      : `Hello, I'd like to book a transfer:\n🚗 Type: ${vName?.nameEn}\n📍 From: ${route.fromEn}\n📍 To: ${route.toEn}\n💰 Approx Price: $${price}\nPlease confirm.`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank');
  }

  function handleSearchBook(route) {
    rs.setOpen(false);
    rs.setQuery(isAr ? `${route.fromAr} → ${route.toAr}` : `${route.fromEn} → ${route.toEn}`);
    handleBook(route);
  }

  function handleCustomSearch() {
    const msg = isAr
      ? `مرحباً، أريد حجز توصيلة:\n📍 المسار: ${rs.query}\nأرجو إرسال السعر والتفاصيل.`
      : `Hello, I'd like to book a transfer:\n📍 Route: ${rs.query}\nPlease send me the price and details.`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank');
  }

  const countryNamesAr = { Egypt: 'مصر', 'Saudi Arabia': 'السعودية', UAE: 'الإمارات', Qatar: 'قطر', Bahrain: 'البحرين', Kuwait: 'الكويت', Oman: 'عُمان', Jordan: 'الأردن', Lebanon: 'لبنان', Iraq: 'العراق', Morocco: 'المغرب', Tunisia: 'تونس', Turkey: 'تركيا', Georgia: 'جورجيا', UK: 'بريطانيا', France: 'فرنسا', Germany: 'ألمانيا', Italy: 'إيطاليا', Spain: 'إسبانيا', Greece: 'اليونان', Netherlands: 'هولندا', Austria: 'النمسا', Switzerland: 'سويسرا', 'Czech Republic': 'التشيك', Hungary: 'المجر', Thailand: 'تايلاند', Malaysia: 'ماليزيا', Singapore: 'سنغافورة', Indonesia: 'إندونيسيا' };

  return (
    <div className="min-h-screen bg-slate-50 pt-28">
      {/* Hero */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-800 py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <Car className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{isAr ? 'توصيلات المطار والليموزين' : 'Airport Transfers & Limousine'}</h1>
              <p className="text-blue-100 text-sm">{isAr ? 'استقبال من المطار لأي مكان في العالم - أسعار مباشرة بالدولار' : 'Airport pickup to any destination worldwide - prices in USD'}</p>
            </div>
          </div>

          {/* Search */}
          <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-6">
            <div ref={searchRef} className="relative">
              <label className="text-xs font-medium text-slate-500 mb-1 block">{isAr ? 'ابحث عن مسارك (من المطار لفين؟)' : 'Search your route (Airport to where?)'}</label>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={rs.query}
                  onChange={e => rs.search(e.target.value)}
                  onFocus={() => rs.results.length > 0 && rs.setOpen(true)}
                  placeholder={isAr ? 'اكتب اسم المطار أو المدينة...' : 'Type airport or city name...'}
                  className="input-field pr-10 text-sm"
                />
                {rs.open && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 max-h-72 overflow-y-auto">
                    {rs.results.map((route, i) => (
                      <button
                        key={i}
                        onClick={() => handleSearchBook(route)}
                        className="w-full text-right px-4 py-3 hover:bg-blue-50 flex items-center gap-3 transition-colors border-b border-slate-50 last:border-0"
                      >
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-blue-50">
                          <Car className="w-4 h-4 text-blue-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {isAr ? route.fromAr : route.fromEn} → {isAr ? route.toAr : route.toEn}
                          </div>
                          <div className="text-xs text-slate-500">{isAr ? route.countryAr : route.countryEn} • {route.km} km</div>
                        </div>
                        <div className="text-left shrink-0">
                          <span className="text-sm font-bold text-blue-600">${route[selectedVehicle]}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={handleCustomSearch} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-8 rounded-xl flex items-center gap-2 transition-all">
                <Car className="w-4 h-4" />
                {isAr ? 'احجز توصيلتك' : 'Book Transfer'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Plane, labelAr: 'متابعة الرحلة', labelEn: 'Flight Tracking', color: 'blue' },
            { icon: Shield, labelAr: 'إلغاء مجاني', labelEn: 'Free Cancellation', color: 'green' },
            { icon: Users, labelAr: 'استقبال بالاسم', labelEn: 'Meet & Greet', color: 'purple' },
            { icon: MapPin, labelAr: 'باب لباب', labelEn: 'Door to Door', color: 'orange' },
          ].map((f, i) => (
            <div key={i} className={`bg-white rounded-xl p-3 border text-center shadow-sm`}>
              <f.icon className={`w-5 h-5 text-${f.color}-600 mx-auto mb-1`} />
              <p className="text-xs font-medium text-slate-700">{isAr ? f.labelAr : f.labelEn}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Vehicle Types */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">{isAr ? 'اختر نوع السيارة' : 'Choose Vehicle Type'}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {vehicleTypes.map(v => (
            <button
              key={v.id}
              onClick={() => setSelectedVehicle(v.id)}
              className={`p-4 rounded-xl border-2 text-right transition-all ${selectedVehicle === v.id ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white hover:border-blue-200'}`}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{v.icon}</span>
                <div>
                  <p className="font-bold text-slate-900">{isAr ? v.nameAr : v.nameEn}</p>
                  <p className="text-xs text-slate-500">{isAr ? v.descAr : v.descEn}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    <Users className="w-3 h-3 inline" /> {v.passengers} • <Briefcase className="w-3 h-3 inline" /> {v.bags}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Country Filter */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Globe className="w-5 h-5 text-blue-600" />
          {isAr ? 'المسارات المتاحة' : 'Available Routes'}
        </h2>
        <div className="flex gap-2 flex-wrap mb-4">
          <button
            onClick={() => setSelectedCountry('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${selectedCountry === 'all' ? 'bg-blue-600 text-white' : 'bg-white border text-slate-600 hover:border-blue-300'}`}
          >
            {isAr ? 'الكل' : 'All'}
          </button>
          {countries.map(c => (
            <button
              key={c}
              onClick={() => setSelectedCountry(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${selectedCountry === c ? 'bg-blue-600 text-white' : 'bg-white border text-slate-600 hover:border-blue-300'}`}
            >
              {isAr ? (countryNamesAr[c] || c) : c}
            </button>
          ))}
        </div>

        {/* Routes Grid */}
        <div className="grid gap-3 pb-12">
          {filteredRoutes.map((route, i) => (
            <div key={i} className="bg-white rounded-xl border hover:shadow-md transition-shadow p-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm flex-wrap">
                    <span className="flex items-center gap-1 text-blue-600 font-medium">
                      <Plane className="w-4 h-4" />
                      {isAr ? route.fromAr : route.fromEn}
                    </span>
                    <ChevronLeft className={`w-4 h-4 text-slate-300 ${isAr ? '' : 'rotate-180'}`} />
                    <span className="flex items-center gap-1 text-slate-800 font-medium">
                      <MapPin className="w-4 h-4 text-red-400" />
                      {isAr ? route.toAr : route.toEn}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                    <span>{isAr ? route.countryAr : route.countryEn}</span>
                    <span>•</span>
                    <span>{route.km} km</span>
                    <span>•</span>
                    <span>{isAr ? `~${Math.round(route.km / 50 * 60)} دقيقة` : `~${Math.round(route.km / 50 * 60)} min`}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-xl font-bold text-blue-600">${route[selectedVehicle]}</p>
                    <p className="text-[10px] text-slate-400">{isAr ? vehicleTypes.find(v => v.id === selectedVehicle)?.nameAr : vehicleTypes.find(v => v.id === selectedVehicle)?.nameEn}</p>
                  </div>
                  <button
                    onClick={() => handleBook(route)}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2 px-5 rounded-lg transition-all flex items-center gap-1"
                  >
                    {isAr ? 'احجز' : 'Book'}
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Custom Route CTA */}
        <div className="mb-12 bg-gradient-to-r from-blue-50 to-blue-100 rounded-2xl p-6 text-center">
          <Car className="w-10 h-10 text-blue-600 mx-auto mb-3" />
          <h3 className="font-bold text-slate-900 mb-2 text-lg">{isAr ? 'مسارك مش موجود؟' : 'Route not listed?'}</h3>
          <p className="text-slate-600 text-sm max-w-lg mx-auto mb-4">
            {isAr
              ? 'تواصل معانا على واتساب وهنوفرلك توصيلة من أي مكان لأي مكان في العالم بأفضل سعر.'
              : 'Contact us on WhatsApp and we\'ll arrange a transfer from anywhere to anywhere worldwide at the best price.'}
          </p>
          <a
            href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(isAr ? 'مرحباً، أريد حجز توصيلة من مكان لمكان غير موجود في القائمة.' : 'Hello, I need a transfer for a route not listed.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-8 rounded-xl transition-all"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.625.846 5.059 2.284 7.034L.789 23.492a.5.5 0 00.611.611l4.458-1.495A11.952 11.952 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-2.344 0-4.509-.8-6.228-2.143l-.435-.345-3.201 1.073 1.073-3.201-.345-.435A9.956 9.956 0 012 12C2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/></svg>
            {isAr ? 'تواصل على واتساب' : 'Contact on WhatsApp'}
          </a>
        </div>

        {/* Pricing Note */}
        <div className="mb-12 bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <h3 className="font-bold text-amber-900 mb-2">{isAr ? 'ملاحظة عن الأسعار' : 'Pricing Note'}</h3>
          <ul className="text-sm text-amber-800 space-y-1">
            <li>• {isAr ? 'الأسعار بالدولار الأمريكي وتشمل الاستقبال بلوحة باسمك' : 'Prices in USD include meet & greet with name board'}</li>
            <li>• {isAr ? 'الأسعار تقريبية وقد تختلف حسب الوقت والمسافة الفعلية' : 'Prices are approximate and may vary by time and actual distance'}</li>
            <li>• {isAr ? 'الحجز مؤكد بعد التواصل على واتساب والاتفاق النهائي' : 'Booking confirmed after WhatsApp contact and final agreement'}</li>
            <li>• {isAr ? 'إلغاء مجاني قبل 24 ساعة من الموعد' : 'Free cancellation up to 24 hours before pickup'}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
