import { useState, useRef, useEffect, useCallback } from 'react';
import { Building, Search, MapPin, Star, Globe, ArrowUpRight } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { searchHotelLink } from '../utils/affiliate';

const destinations = [
  // === السعودية Saudi Arabia ===
  { nameAr: 'مكة المكرمة', nameEn: 'Makkah', countryAr: 'السعودية', countryEn: 'Saudi Arabia', search: 'Mecca' },
  { nameAr: 'المدينة المنورة', nameEn: 'Madinah', countryAr: 'السعودية', countryEn: 'Saudi Arabia', search: 'Medina' },
  { nameAr: 'الرياض', nameEn: 'Riyadh', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'جدة', nameEn: 'Jeddah', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'الدمام', nameEn: 'Dammam', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'الخبر', nameEn: 'Khobar', countryAr: 'السعودية', countryEn: 'Saudi Arabia', search: 'Al Khobar' },
  { nameAr: 'الطائف', nameEn: 'Taif', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'أبها', nameEn: 'Abha', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'تبوك', nameEn: 'Tabuk', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'الجبيل', nameEn: 'Jubail', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'ينبع', nameEn: 'Yanbu', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'نجران', nameEn: 'Najran', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'حائل', nameEn: 'Hail', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'جازان', nameEn: 'Jazan', countryAr: 'السعودية', countryEn: 'Saudi Arabia', search: 'Gizan' },
  { nameAr: 'الباحة', nameEn: 'Al Baha', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'القصيم', nameEn: 'Qassim', countryAr: 'السعودية', countryEn: 'Saudi Arabia', search: 'Buraydah' },
  { nameAr: 'الأحساء', nameEn: 'Al Ahsa', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'العلا', nameEn: 'AlUla', countryAr: 'السعودية', countryEn: 'Saudi Arabia' },
  { nameAr: 'الجوف', nameEn: 'Al Jouf', countryAr: 'السعودية', countryEn: 'Saudi Arabia', search: 'Sakaka' },
  // === الإمارات UAE ===
  { nameAr: 'دبي', nameEn: 'Dubai', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'أبوظبي', nameEn: 'Abu Dhabi', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'الشارقة', nameEn: 'Sharjah', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'رأس الخيمة', nameEn: 'Ras Al Khaimah', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'العين', nameEn: 'Al Ain', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'عجمان', nameEn: 'Ajman', countryAr: 'الإمارات', countryEn: 'UAE' },
  { nameAr: 'الفجيرة', nameEn: 'Fujairah', countryAr: 'الإمارات', countryEn: 'UAE' },
  // === مصر Egypt ===
  { nameAr: 'القاهرة', nameEn: 'Cairo', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الإسكندرية', nameEn: 'Alexandria', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'شرم الشيخ', nameEn: 'Sharm El Sheikh', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الغردقة', nameEn: 'Hurghada', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الأقصر', nameEn: 'Luxor', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'أسوان', nameEn: 'Aswan', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'مرسى علم', nameEn: 'Marsa Alam', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'العين السخنة', nameEn: 'Ain Sokhna', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'دهب', nameEn: 'Dahab', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'طابا', nameEn: 'Taba', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الساحل الشمالي', nameEn: 'North Coast', countryAr: 'مصر', countryEn: 'Egypt', search: 'Marsa Matrouh' },
  { nameAr: 'مرسى مطروح', nameEn: 'Marsa Matrouh', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الجونة', nameEn: 'El Gouna', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'سيوة', nameEn: 'Siwa', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'بورسعيد', nameEn: 'Port Said', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الإسماعيلية', nameEn: 'Ismailia', countryAr: 'مصر', countryEn: 'Egypt' },
  { nameAr: 'الفيوم', nameEn: 'Fayoum', countryAr: 'مصر', countryEn: 'Egypt' },
  // === الخليج Gulf ===
  { nameAr: 'الدوحة', nameEn: 'Doha', countryAr: 'قطر', countryEn: 'Qatar' },
  { nameAr: 'المنامة', nameEn: 'Manama', countryAr: 'البحرين', countryEn: 'Bahrain' },
  { nameAr: 'الكويت', nameEn: 'Kuwait City', countryAr: 'الكويت', countryEn: 'Kuwait' },
  { nameAr: 'مسقط', nameEn: 'Muscat', countryAr: 'عُمان', countryEn: 'Oman' },
  { nameAr: 'صلالة', nameEn: 'Salalah', countryAr: 'عُمان', countryEn: 'Oman' },
  { nameAr: 'نزوى', nameEn: 'Nizwa', countryAr: 'عُمان', countryEn: 'Oman' },
  { nameAr: 'صحار', nameEn: 'Sohar', countryAr: 'عُمان', countryEn: 'Oman' },
  // === الأردن Jordan ===
  { nameAr: 'عمّان', nameEn: 'Amman', countryAr: 'الأردن', countryEn: 'Jordan' },
  { nameAr: 'العقبة', nameEn: 'Aqaba', countryAr: 'الأردن', countryEn: 'Jordan' },
  { nameAr: 'البتراء', nameEn: 'Petra', countryAr: 'الأردن', countryEn: 'Jordan', search: 'Wadi Musa' },
  { nameAr: 'البحر الميت', nameEn: 'Dead Sea', countryAr: 'الأردن', countryEn: 'Jordan' },
  // === لبنان Lebanon ===
  { nameAr: 'بيروت', nameEn: 'Beirut', countryAr: 'لبنان', countryEn: 'Lebanon' },
  { nameAr: 'جبيل', nameEn: 'Byblos', countryAr: 'لبنان', countryEn: 'Lebanon', search: 'Jbeil' },
  { nameAr: 'جونية', nameEn: 'Jounieh', countryAr: 'لبنان', countryEn: 'Lebanon' },
  // === العراق Iraq ===
  { nameAr: 'بغداد', nameEn: 'Baghdad', countryAr: 'العراق', countryEn: 'Iraq' },
  { nameAr: 'أربيل', nameEn: 'Erbil', countryAr: 'العراق', countryEn: 'Iraq' },
  { nameAr: 'البصرة', nameEn: 'Basra', countryAr: 'العراق', countryEn: 'Iraq' },
  { nameAr: 'السليمانية', nameEn: 'Sulaymaniyah', countryAr: 'العراق', countryEn: 'Iraq' },
  { nameAr: 'النجف', nameEn: 'Najaf', countryAr: 'العراق', countryEn: 'Iraq' },
  { nameAr: 'كربلاء', nameEn: 'Karbala', countryAr: 'العراق', countryEn: 'Iraq' },
  // === فلسطين Palestine ===
  { nameAr: 'القدس', nameEn: 'Jerusalem', countryAr: 'فلسطين', countryEn: 'Palestine' },
  { nameAr: 'بيت لحم', nameEn: 'Bethlehem', countryAr: 'فلسطين', countryEn: 'Palestine' },
  { nameAr: 'رام الله', nameEn: 'Ramallah', countryAr: 'فلسطين', countryEn: 'Palestine' },
  // === سوريا Syria ===
  { nameAr: 'دمشق', nameEn: 'Damascus', countryAr: 'سوريا', countryEn: 'Syria' },
  { nameAr: 'حلب', nameEn: 'Aleppo', countryAr: 'سوريا', countryEn: 'Syria' },
  // === تركيا Turkey ===
  { nameAr: 'إسطنبول', nameEn: 'Istanbul', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'أنطاليا', nameEn: 'Antalya', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'طرابزون', nameEn: 'Trabzon', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'بودروم', nameEn: 'Bodrum', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'أنقرة', nameEn: 'Ankara', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'بورصة', nameEn: 'Bursa', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'إزمير', nameEn: 'Izmir', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'كابادوكيا', nameEn: 'Cappadocia', countryAr: 'تركيا', countryEn: 'Turkey', search: 'Goreme' },
  { nameAr: 'فتحية', nameEn: 'Fethiye', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'مرمريس', nameEn: 'Marmaris', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'كوشاداسي', nameEn: 'Kusadasi', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'دالامان', nameEn: 'Dalaman', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'ألانيا', nameEn: 'Alanya', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'سيدا', nameEn: 'Side', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'كيمر', nameEn: 'Kemer', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'بيليك', nameEn: 'Belek', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'سابانجا', nameEn: 'Sapanca', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'أبانت', nameEn: 'Abant', countryAr: 'تركيا', countryEn: 'Turkey', search: 'Bolu' },
  { nameAr: 'أوزنجول', nameEn: 'Uzungol', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'ريزا', nameEn: 'Rize', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'قونيا', nameEn: 'Konya', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'أضنة', nameEn: 'Adana', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'غازي عنتاب', nameEn: 'Gaziantep', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'سامسون', nameEn: 'Samsun', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'ديار بكر', nameEn: 'Diyarbakir', countryAr: 'تركيا', countryEn: 'Turkey' },
  { nameAr: 'أنطاكيا', nameEn: 'Antakya', countryAr: 'تركيا', countryEn: 'Turkey', search: 'Hatay' },
  { nameAr: 'باموكالي', nameEn: 'Pamukkale', countryAr: 'تركيا', countryEn: 'Turkey', search: 'Denizli' },
  // === القوقاز Caucasus ===
  { nameAr: 'تبليسي', nameEn: 'Tbilisi', countryAr: 'جورجيا', countryEn: 'Georgia' },
  { nameAr: 'باتومي', nameEn: 'Batumi', countryAr: 'جورجيا', countryEn: 'Georgia' },
  { nameAr: 'كوتايسي', nameEn: 'Kutaisi', countryAr: 'جورجيا', countryEn: 'Georgia' },
  { nameAr: 'باكو', nameEn: 'Baku', countryAr: 'أذربيجان', countryEn: 'Azerbaijan' },
  { nameAr: 'غابالا', nameEn: 'Gabala', countryAr: 'أذربيجان', countryEn: 'Azerbaijan' },
  { nameAr: 'شيكي', nameEn: 'Sheki', countryAr: 'أذربيجان', countryEn: 'Azerbaijan' },
  { nameAr: 'يريفان', nameEn: 'Yerevan', countryAr: 'أرمينيا', countryEn: 'Armenia' },
  // === إيران Iran ===
  { nameAr: 'طهران', nameEn: 'Tehran', countryAr: 'إيران', countryEn: 'Iran' },
  { nameAr: 'أصفهان', nameEn: 'Isfahan', countryAr: 'إيران', countryEn: 'Iran' },
  { nameAr: 'مشهد', nameEn: 'Mashhad', countryAr: 'إيران', countryEn: 'Iran' },
  { nameAr: 'شيراز', nameEn: 'Shiraz', countryAr: 'إيران', countryEn: 'Iran' },
  { nameAr: 'تبريز', nameEn: 'Tabriz', countryAr: 'إيران', countryEn: 'Iran' },
  // === شمال أفريقيا North Africa ===
  { nameAr: 'الدار البيضاء', nameEn: 'Casablanca', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'مراكش', nameEn: 'Marrakech', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'فاس', nameEn: 'Fez', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'طنجة', nameEn: 'Tangier', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'أغادير', nameEn: 'Agadir', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'الرباط', nameEn: 'Rabat', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'شفشاون', nameEn: 'Chefchaouen', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'الصويرة', nameEn: 'Essaouira', countryAr: 'المغرب', countryEn: 'Morocco' },
  { nameAr: 'تونس العاصمة', nameEn: 'Tunis', countryAr: 'تونس', countryEn: 'Tunisia' },
  { nameAr: 'الحمامات', nameEn: 'Hammamet', countryAr: 'تونس', countryEn: 'Tunisia' },
  { nameAr: 'سوسة', nameEn: 'Sousse', countryAr: 'تونس', countryEn: 'Tunisia' },
  { nameAr: 'جربة', nameEn: 'Djerba', countryAr: 'تونس', countryEn: 'Tunisia' },
  { nameAr: 'سيدي بوسعيد', nameEn: 'Sidi Bou Said', countryAr: 'تونس', countryEn: 'Tunisia' },
  { nameAr: 'الجزائر العاصمة', nameEn: 'Algiers', countryAr: 'الجزائر', countryEn: 'Algeria' },
  { nameAr: 'وهران', nameEn: 'Oran', countryAr: 'الجزائر', countryEn: 'Algeria' },
  { nameAr: 'قسنطينة', nameEn: 'Constantine', countryAr: 'الجزائر', countryEn: 'Algeria' },
  { nameAr: 'طرابلس', nameEn: 'Tripoli', countryAr: 'ليبيا', countryEn: 'Libya' },
  { nameAr: 'الخرطوم', nameEn: 'Khartoum', countryAr: 'السودان', countryEn: 'Sudan' },
  { nameAr: 'نواكشوط', nameEn: 'Nouakchott', countryAr: 'موريتانيا', countryEn: 'Mauritania' },
  // === بريطانيا UK ===
  { nameAr: 'لندن', nameEn: 'London', countryAr: 'بريطانيا', countryEn: 'United Kingdom' },
  { nameAr: 'مانشستر', nameEn: 'Manchester', countryAr: 'بريطانيا', countryEn: 'United Kingdom' },
  { nameAr: 'برمنغهام', nameEn: 'Birmingham', countryAr: 'بريطانيا', countryEn: 'United Kingdom' },
  { nameAr: 'إدنبرة', nameEn: 'Edinburgh', countryAr: 'بريطانيا', countryEn: 'United Kingdom' },
  { nameAr: 'ليفربول', nameEn: 'Liverpool', countryAr: 'بريطانيا', countryEn: 'United Kingdom' },
  { nameAr: 'أكسفورد', nameEn: 'Oxford', countryAr: 'بريطانيا', countryEn: 'United Kingdom' },
  // === فرنسا France ===
  { nameAr: 'باريس', nameEn: 'Paris', countryAr: 'فرنسا', countryEn: 'France' },
  { nameAr: 'نيس', nameEn: 'Nice', countryAr: 'فرنسا', countryEn: 'France' },
  { nameAr: 'مرسيليا', nameEn: 'Marseille', countryAr: 'فرنسا', countryEn: 'France' },
  { nameAr: 'ليون', nameEn: 'Lyon', countryAr: 'فرنسا', countryEn: 'France' },
  { nameAr: 'كان', nameEn: 'Cannes', countryAr: 'فرنسا', countryEn: 'France' },
  { nameAr: 'ستراسبورغ', nameEn: 'Strasbourg', countryAr: 'فرنسا', countryEn: 'France' },
  // === ألمانيا Germany ===
  { nameAr: 'برلين', nameEn: 'Berlin', countryAr: 'ألمانيا', countryEn: 'Germany' },
  { nameAr: 'ميونخ', nameEn: 'Munich', countryAr: 'ألمانيا', countryEn: 'Germany' },
  { nameAr: 'فرانكفورت', nameEn: 'Frankfurt', countryAr: 'ألمانيا', countryEn: 'Germany' },
  { nameAr: 'هامبورغ', nameEn: 'Hamburg', countryAr: 'ألمانيا', countryEn: 'Germany' },
  { nameAr: 'دوسلدورف', nameEn: 'Dusseldorf', countryAr: 'ألمانيا', countryEn: 'Germany' },
  { nameAr: 'كولونيا', nameEn: 'Cologne', countryAr: 'ألمانيا', countryEn: 'Germany' },
  { nameAr: 'شتوتغارت', nameEn: 'Stuttgart', countryAr: 'ألمانيا', countryEn: 'Germany' },
  // === إيطاليا Italy ===
  { nameAr: 'روما', nameEn: 'Rome', countryAr: 'إيطاليا', countryEn: 'Italy' },
  { nameAr: 'ميلانو', nameEn: 'Milan', countryAr: 'إيطاليا', countryEn: 'Italy' },
  { nameAr: 'البندقية', nameEn: 'Venice', countryAr: 'إيطاليا', countryEn: 'Italy' },
  { nameAr: 'فلورنسا', nameEn: 'Florence', countryAr: 'إيطاليا', countryEn: 'Italy' },
  { nameAr: 'نابولي', nameEn: 'Naples', countryAr: 'إيطاليا', countryEn: 'Italy' },
  { nameAr: 'أمالفي', nameEn: 'Amalfi', countryAr: 'إيطاليا', countryEn: 'Italy' },
  { nameAr: 'كاتانيا', nameEn: 'Catania', countryAr: 'إيطاليا', countryEn: 'Italy' },
  // === إسبانيا Spain ===
  { nameAr: 'مدريد', nameEn: 'Madrid', countryAr: 'إسبانيا', countryEn: 'Spain' },
  { nameAr: 'برشلونة', nameEn: 'Barcelona', countryAr: 'إسبانيا', countryEn: 'Spain' },
  { nameAr: 'مالقة', nameEn: 'Malaga', countryAr: 'إسبانيا', countryEn: 'Spain' },
  { nameAr: 'إشبيلية', nameEn: 'Seville', countryAr: 'إسبانيا', countryEn: 'Spain' },
  { nameAr: 'مايوركا', nameEn: 'Mallorca', countryAr: 'إسبانيا', countryEn: 'Spain', search: 'Palma de Mallorca' },
  { nameAr: 'تينيريفي', nameEn: 'Tenerife', countryAr: 'إسبانيا', countryEn: 'Spain' },
  { nameAr: 'إيبيزا', nameEn: 'Ibiza', countryAr: 'إسبانيا', countryEn: 'Spain' },
  { nameAr: 'غرناطة', nameEn: 'Granada', countryAr: 'إسبانيا', countryEn: 'Spain' },
  { nameAr: 'فالنسيا', nameEn: 'Valencia', countryAr: 'إسبانيا', countryEn: 'Spain' },
  // === باقي أوروبا الغربية ===
  { nameAr: 'أمستردام', nameEn: 'Amsterdam', countryAr: 'هولندا', countryEn: 'Netherlands' },
  { nameAr: 'روتردام', nameEn: 'Rotterdam', countryAr: 'هولندا', countryEn: 'Netherlands' },
  { nameAr: 'بروكسل', nameEn: 'Brussels', countryAr: 'بلجيكا', countryEn: 'Belgium' },
  { nameAr: 'بروج', nameEn: 'Bruges', countryAr: 'بلجيكا', countryEn: 'Belgium' },
  { nameAr: 'زيورخ', nameEn: 'Zurich', countryAr: 'سويسرا', countryEn: 'Switzerland' },
  { nameAr: 'جنيف', nameEn: 'Geneva', countryAr: 'سويسرا', countryEn: 'Switzerland' },
  { nameAr: 'إنترلاكن', nameEn: 'Interlaken', countryAr: 'سويسرا', countryEn: 'Switzerland' },
  { nameAr: 'لوسيرن', nameEn: 'Lucerne', countryAr: 'سويسرا', countryEn: 'Switzerland' },
  { nameAr: 'فيينا', nameEn: 'Vienna', countryAr: 'النمسا', countryEn: 'Austria' },
  { nameAr: 'سالزبورغ', nameEn: 'Salzburg', countryAr: 'النمسا', countryEn: 'Austria' },
  { nameAr: 'إنسبروك', nameEn: 'Innsbruck', countryAr: 'النمسا', countryEn: 'Austria' },
  { nameAr: 'لشبونة', nameEn: 'Lisbon', countryAr: 'البرتغال', countryEn: 'Portugal' },
  { nameAr: 'بورتو', nameEn: 'Porto', countryAr: 'البرتغال', countryEn: 'Portugal' },
  { nameAr: 'دبلن', nameEn: 'Dublin', countryAr: 'أيرلندا', countryEn: 'Ireland' },
  // === اسكندنافيا Scandinavia ===
  { nameAr: 'كوبنهاغن', nameEn: 'Copenhagen', countryAr: 'الدنمارك', countryEn: 'Denmark' },
  { nameAr: 'ستوكهولم', nameEn: 'Stockholm', countryAr: 'السويد', countryEn: 'Sweden' },
  { nameAr: 'أوسلو', nameEn: 'Oslo', countryAr: 'النرويج', countryEn: 'Norway' },
  { nameAr: 'هلسنكي', nameEn: 'Helsinki', countryAr: 'فنلندا', countryEn: 'Finland' },
  { nameAr: 'ريكيافيك', nameEn: 'Reykjavik', countryAr: 'آيسلندا', countryEn: 'Iceland' },
  // === اليونان Greece ===
  { nameAr: 'أثينا', nameEn: 'Athens', countryAr: 'اليونان', countryEn: 'Greece' },
  { nameAr: 'سانتوريني', nameEn: 'Santorini', countryAr: 'اليونان', countryEn: 'Greece' },
  { nameAr: 'ميكونوس', nameEn: 'Mykonos', countryAr: 'اليونان', countryEn: 'Greece' },
  { nameAr: 'كريت', nameEn: 'Crete', countryAr: 'اليونان', countryEn: 'Greece', search: 'Heraklion' },
  { nameAr: 'رودس', nameEn: 'Rhodes', countryAr: 'اليونان', countryEn: 'Greece' },
  { nameAr: 'سالونيك', nameEn: 'Thessaloniki', countryAr: 'اليونان', countryEn: 'Greece' },
  { nameAr: 'كورفو', nameEn: 'Corfu', countryAr: 'اليونان', countryEn: 'Greece' },
  { nameAr: 'زاكينثوس', nameEn: 'Zakynthos', countryAr: 'اليونان', countryEn: 'Greece' },
  // === أوروبا الوسطى والشرقية ===
  { nameAr: 'براغ', nameEn: 'Prague', countryAr: 'التشيك', countryEn: 'Czech Republic' },
  { nameAr: 'بودابست', nameEn: 'Budapest', countryAr: 'المجر', countryEn: 'Hungary' },
  { nameAr: 'وارسو', nameEn: 'Warsaw', countryAr: 'بولندا', countryEn: 'Poland' },
  { nameAr: 'كراكوف', nameEn: 'Krakow', countryAr: 'بولندا', countryEn: 'Poland' },
  { nameAr: 'بوخارست', nameEn: 'Bucharest', countryAr: 'رومانيا', countryEn: 'Romania' },
  { nameAr: 'صوفيا', nameEn: 'Sofia', countryAr: 'بلغاريا', countryEn: 'Bulgaria' },
  { nameAr: 'زغرب', nameEn: 'Zagreb', countryAr: 'كرواتيا', countryEn: 'Croatia' },
  { nameAr: 'دوبروفنيك', nameEn: 'Dubrovnik', countryAr: 'كرواتيا', countryEn: 'Croatia' },
  { nameAr: 'سبليت', nameEn: 'Split', countryAr: 'كرواتيا', countryEn: 'Croatia' },
  { nameAr: 'بلغراد', nameEn: 'Belgrade', countryAr: 'صربيا', countryEn: 'Serbia' },
  { nameAr: 'ليوبليانا', nameEn: 'Ljubljana', countryAr: 'سلوفينيا', countryEn: 'Slovenia' },
  { nameAr: 'بليد', nameEn: 'Bled', countryAr: 'سلوفينيا', countryEn: 'Slovenia' },
  { nameAr: 'تيرانا', nameEn: 'Tirana', countryAr: 'ألبانيا', countryEn: 'Albania' },
  { nameAr: 'سراييفو', nameEn: 'Sarajevo', countryAr: 'البوسنة', countryEn: 'Bosnia' },
  { nameAr: 'سكوبيه', nameEn: 'Skopje', countryAr: 'مقدونيا', countryEn: 'North Macedonia' },
  { nameAr: 'بودفا', nameEn: 'Budva', countryAr: 'الجبل الأسود', countryEn: 'Montenegro' },
  { nameAr: 'كوتور', nameEn: 'Kotor', countryAr: 'الجبل الأسود', countryEn: 'Montenegro' },
  { nameAr: 'قبرص', nameEn: 'Larnaca', countryAr: 'قبرص', countryEn: 'Cyprus', search: 'Cyprus' },
  { nameAr: 'مالطا', nameEn: 'Valletta', countryAr: 'مالطا', countryEn: 'Malta', search: 'Malta' },
  // === روسيا Russia ===
  { nameAr: 'موسكو', nameEn: 'Moscow', countryAr: 'روسيا', countryEn: 'Russia' },
  { nameAr: 'سانت بطرسبرغ', nameEn: 'Saint Petersburg', countryAr: 'روسيا', countryEn: 'Russia' },
  { nameAr: 'سوتشي', nameEn: 'Sochi', countryAr: 'روسيا', countryEn: 'Russia' },
  // === جنوب آسيا South Asia ===
  { nameAr: 'نيودلهي', nameEn: 'New Delhi', countryAr: 'الهند', countryEn: 'India' },
  { nameAr: 'مومباي', nameEn: 'Mumbai', countryAr: 'الهند', countryEn: 'India' },
  { nameAr: 'غوا', nameEn: 'Goa', countryAr: 'الهند', countryEn: 'India' },
  { nameAr: 'جايبور', nameEn: 'Jaipur', countryAr: 'الهند', countryEn: 'India' },
  { nameAr: 'أغرا', nameEn: 'Agra', countryAr: 'الهند', countryEn: 'India' },
  { nameAr: 'بنغالور', nameEn: 'Bangalore', countryAr: 'الهند', countryEn: 'India' },
  { nameAr: 'كيرالا', nameEn: 'Kerala', countryAr: 'الهند', countryEn: 'India', search: 'Kochi' },
  { nameAr: 'كولومبو', nameEn: 'Colombo', countryAr: 'سريلانكا', countryEn: 'Sri Lanka' },
  { nameAr: 'كاندي', nameEn: 'Kandy', countryAr: 'سريلانكا', countryEn: 'Sri Lanka' },
  { nameAr: 'المالديف', nameEn: 'Maldives', countryAr: 'المالديف', countryEn: 'Maldives', search: 'Male' },
  { nameAr: 'كاتماندو', nameEn: 'Kathmandu', countryAr: 'نيبال', countryEn: 'Nepal' },
  { nameAr: 'إسلام آباد', nameEn: 'Islamabad', countryAr: 'باكستان', countryEn: 'Pakistan' },
  { nameAr: 'لاهور', nameEn: 'Lahore', countryAr: 'باكستان', countryEn: 'Pakistan' },
  { nameAr: 'دكا', nameEn: 'Dhaka', countryAr: 'بنغلاديش', countryEn: 'Bangladesh' },
  // === جنوب شرق آسيا Southeast Asia ===
  { nameAr: 'بانكوك', nameEn: 'Bangkok', countryAr: 'تايلاند', countryEn: 'Thailand' },
  { nameAr: 'بوكيت', nameEn: 'Phuket', countryAr: 'تايلاند', countryEn: 'Thailand' },
  { nameAr: 'شيانغ ماي', nameEn: 'Chiang Mai', countryAr: 'تايلاند', countryEn: 'Thailand' },
  { nameAr: 'باتايا', nameEn: 'Pattaya', countryAr: 'تايلاند', countryEn: 'Thailand' },
  { nameAr: 'كوساموي', nameEn: 'Koh Samui', countryAr: 'تايلاند', countryEn: 'Thailand' },
  { nameAr: 'كرابي', nameEn: 'Krabi', countryAr: 'تايلاند', countryEn: 'Thailand' },
  { nameAr: 'كوالالمبور', nameEn: 'Kuala Lumpur', countryAr: 'ماليزيا', countryEn: 'Malaysia' },
  { nameAr: 'بينانغ', nameEn: 'Penang', countryAr: 'ماليزيا', countryEn: 'Malaysia' },
  { nameAr: 'لنكاوي', nameEn: 'Langkawi', countryAr: 'ماليزيا', countryEn: 'Malaysia' },
  { nameAr: 'سنغافورة', nameEn: 'Singapore', countryAr: 'سنغافورة', countryEn: 'Singapore' },
  { nameAr: 'بالي', nameEn: 'Bali', countryAr: 'إندونيسيا', countryEn: 'Indonesia' },
  { nameAr: 'جاكرتا', nameEn: 'Jakarta', countryAr: 'إندونيسيا', countryEn: 'Indonesia' },
  { nameAr: 'يوغياكرتا', nameEn: 'Yogyakarta', countryAr: 'إندونيسيا', countryEn: 'Indonesia' },
  { nameAr: 'مانيلا', nameEn: 'Manila', countryAr: 'الفلبين', countryEn: 'Philippines' },
  { nameAr: 'سيبو', nameEn: 'Cebu', countryAr: 'الفلبين', countryEn: 'Philippines' },
  { nameAr: 'بوراكاي', nameEn: 'Boracay', countryAr: 'الفلبين', countryEn: 'Philippines' },
  { nameAr: 'هانوي', nameEn: 'Hanoi', countryAr: 'فيتنام', countryEn: 'Vietnam' },
  { nameAr: 'هو تشي منه', nameEn: 'Ho Chi Minh City', countryAr: 'فيتنام', countryEn: 'Vietnam', search: 'Saigon' },
  { nameAr: 'دا نانغ', nameEn: 'Da Nang', countryAr: 'فيتنام', countryEn: 'Vietnam' },
  { nameAr: 'سيم ريب', nameEn: 'Siem Reap', countryAr: 'كمبوديا', countryEn: 'Cambodia' },
  { nameAr: 'بنوم بنه', nameEn: 'Phnom Penh', countryAr: 'كمبوديا', countryEn: 'Cambodia' },
  { nameAr: 'يانغون', nameEn: 'Yangon', countryAr: 'ميانمار', countryEn: 'Myanmar' },
  { nameAr: 'لاوس', nameEn: 'Vientiane', countryAr: 'لاوس', countryEn: 'Laos', search: 'Luang Prabang' },
  // === شرق آسيا East Asia ===
  { nameAr: 'طوكيو', nameEn: 'Tokyo', countryAr: 'اليابان', countryEn: 'Japan' },
  { nameAr: 'أوساكا', nameEn: 'Osaka', countryAr: 'اليابان', countryEn: 'Japan' },
  { nameAr: 'كيوتو', nameEn: 'Kyoto', countryAr: 'اليابان', countryEn: 'Japan' },
  { nameAr: 'سيول', nameEn: 'Seoul', countryAr: 'كوريا الجنوبية', countryEn: 'South Korea' },
  { nameAr: 'بوسان', nameEn: 'Busan', countryAr: 'كوريا الجنوبية', countryEn: 'South Korea' },
  { nameAr: 'جيجو', nameEn: 'Jeju', countryAr: 'كوريا الجنوبية', countryEn: 'South Korea' },
  { nameAr: 'بكين', nameEn: 'Beijing', countryAr: 'الصين', countryEn: 'China' },
  { nameAr: 'شنغهاي', nameEn: 'Shanghai', countryAr: 'الصين', countryEn: 'China' },
  { nameAr: 'غوانزو', nameEn: 'Guangzhou', countryAr: 'الصين', countryEn: 'China' },
  { nameAr: 'هونغ كونغ', nameEn: 'Hong Kong', countryAr: 'هونغ كونغ', countryEn: 'Hong Kong' },
  { nameAr: 'ماكاو', nameEn: 'Macau', countryAr: 'ماكاو', countryEn: 'Macau' },
  { nameAr: 'تايبيه', nameEn: 'Taipei', countryAr: 'تايوان', countryEn: 'Taiwan' },
  { nameAr: 'أولان باتور', nameEn: 'Ulaanbaatar', countryAr: 'منغوليا', countryEn: 'Mongolia' },
  // === أستراليا ونيوزيلندا ===
  { nameAr: 'سيدني', nameEn: 'Sydney', countryAr: 'أستراليا', countryEn: 'Australia' },
  { nameAr: 'ملبورن', nameEn: 'Melbourne', countryAr: 'أستراليا', countryEn: 'Australia' },
  { nameAr: 'بريزبن', nameEn: 'Brisbane', countryAr: 'أستراليا', countryEn: 'Australia' },
  { nameAr: 'بيرث', nameEn: 'Perth', countryAr: 'أستراليا', countryEn: 'Australia' },
  { nameAr: 'غولد كوست', nameEn: 'Gold Coast', countryAr: 'أستراليا', countryEn: 'Australia' },
  { nameAr: 'أوكلاند', nameEn: 'Auckland', countryAr: 'نيوزيلندا', countryEn: 'New Zealand' },
  { nameAr: 'كوينزتاون', nameEn: 'Queenstown', countryAr: 'نيوزيلندا', countryEn: 'New Zealand' },
  // === أفريقيا Africa ===
  { nameAr: 'جوهانسبرغ', nameEn: 'Johannesburg', countryAr: 'جنوب أفريقيا', countryEn: 'South Africa' },
  { nameAr: 'كيب تاون', nameEn: 'Cape Town', countryAr: 'جنوب أفريقيا', countryEn: 'South Africa' },
  { nameAr: 'ديربان', nameEn: 'Durban', countryAr: 'جنوب أفريقيا', countryEn: 'South Africa' },
  { nameAr: 'نيروبي', nameEn: 'Nairobi', countryAr: 'كينيا', countryEn: 'Kenya' },
  { nameAr: 'مومباسا', nameEn: 'Mombasa', countryAr: 'كينيا', countryEn: 'Kenya' },
  { nameAr: 'أديس أبابا', nameEn: 'Addis Ababa', countryAr: 'إثيوبيا', countryEn: 'Ethiopia' },
  { nameAr: 'دار السلام', nameEn: 'Dar es Salaam', countryAr: 'تنزانيا', countryEn: 'Tanzania' },
  { nameAr: 'زنجبار', nameEn: 'Zanzibar', countryAr: 'تنزانيا', countryEn: 'Tanzania' },
  { nameAr: 'لاغوس', nameEn: 'Lagos', countryAr: 'نيجيريا', countryEn: 'Nigeria' },
  { nameAr: 'أكرا', nameEn: 'Accra', countryAr: 'غانا', countryEn: 'Ghana' },
  { nameAr: 'داكار', nameEn: 'Dakar', countryAr: 'السنغال', countryEn: 'Senegal' },
  { nameAr: 'كمبالا', nameEn: 'Kampala', countryAr: 'أوغندا', countryEn: 'Uganda' },
  { nameAr: 'كيغالي', nameEn: 'Kigali', countryAr: 'رواندا', countryEn: 'Rwanda' },
  { nameAr: 'موريشيوس', nameEn: 'Mauritius', countryAr: 'موريشيوس', countryEn: 'Mauritius' },
  { nameAr: 'سيشل', nameEn: 'Seychelles', countryAr: 'سيشل', countryEn: 'Seychelles', search: 'Mahe' },
  { nameAr: 'مدغشقر', nameEn: 'Antananarivo', countryAr: 'مدغشقر', countryEn: 'Madagascar' },
  // === أمريكا الشمالية ===
  { nameAr: 'نيويورك', nameEn: 'New York', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'لوس أنجلوس', nameEn: 'Los Angeles', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'ميامي', nameEn: 'Miami', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'لاس فيغاس', nameEn: 'Las Vegas', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'سان فرانسيسكو', nameEn: 'San Francisco', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'واشنطن', nameEn: 'Washington', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'شيكاغو', nameEn: 'Chicago', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'أورلاندو', nameEn: 'Orlando', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'هاواي', nameEn: 'Honolulu', countryAr: 'أمريكا', countryEn: 'United States', search: 'Hawaii' },
  { nameAr: 'بوسطن', nameEn: 'Boston', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'سياتل', nameEn: 'Seattle', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'أتلانتا', nameEn: 'Atlanta', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'دالاس', nameEn: 'Dallas', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'هيوستن', nameEn: 'Houston', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'دنفر', nameEn: 'Denver', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'سان دييغو', nameEn: 'San Diego', countryAr: 'أمريكا', countryEn: 'United States' },
  { nameAr: 'تورونتو', nameEn: 'Toronto', countryAr: 'كندا', countryEn: 'Canada' },
  { nameAr: 'فانكوفر', nameEn: 'Vancouver', countryAr: 'كندا', countryEn: 'Canada' },
  { nameAr: 'مونتريال', nameEn: 'Montreal', countryAr: 'كندا', countryEn: 'Canada' },
  { nameAr: 'كانكون', nameEn: 'Cancun', countryAr: 'المكسيك', countryEn: 'Mexico' },
  { nameAr: 'مكسيكو سيتي', nameEn: 'Mexico City', countryAr: 'المكسيك', countryEn: 'Mexico' },
  { nameAr: 'بلايا ديل كارمن', nameEn: 'Playa del Carmen', countryAr: 'المكسيك', countryEn: 'Mexico' },
  // === أمريكا الجنوبية ===
  { nameAr: 'ريو دي جانيرو', nameEn: 'Rio de Janeiro', countryAr: 'البرازيل', countryEn: 'Brazil' },
  { nameAr: 'ساو باولو', nameEn: 'Sao Paulo', countryAr: 'البرازيل', countryEn: 'Brazil' },
  { nameAr: 'بوينس آيرس', nameEn: 'Buenos Aires', countryAr: 'الأرجنتين', countryEn: 'Argentina' },
  { nameAr: 'سانتياغو', nameEn: 'Santiago', countryAr: 'تشيلي', countryEn: 'Chile' },
  { nameAr: 'بوغوتا', nameEn: 'Bogota', countryAr: 'كولومبيا', countryEn: 'Colombia' },
  { nameAr: 'كارتاخينا', nameEn: 'Cartagena', countryAr: 'كولومبيا', countryEn: 'Colombia' },
  { nameAr: 'ليما', nameEn: 'Lima', countryAr: 'بيرو', countryEn: 'Peru' },
  { nameAr: 'كوسكو', nameEn: 'Cusco', countryAr: 'بيرو', countryEn: 'Peru' },
  { nameAr: 'بنما', nameEn: 'Panama City', countryAr: 'بنما', countryEn: 'Panama' },
  // === الكاريبي ===
  { nameAr: 'هافانا', nameEn: 'Havana', countryAr: 'كوبا', countryEn: 'Cuba' },
  { nameAr: 'مونتيغو باي', nameEn: 'Montego Bay', countryAr: 'جامايكا', countryEn: 'Jamaica' },
  { nameAr: 'بونتا كانا', nameEn: 'Punta Cana', countryAr: 'جمهورية الدومينيكان', countryEn: 'Dominican Republic' },
  { nameAr: 'ناسو', nameEn: 'Nassau', countryAr: 'الباهاماس', countryEn: 'Bahamas' },
  { nameAr: 'أروبا', nameEn: 'Aruba', countryAr: 'أروبا', countryEn: 'Aruba' },
  // === وسط آسيا Central Asia ===
  { nameAr: 'طشقند', nameEn: 'Tashkent', countryAr: 'أوزبكستان', countryEn: 'Uzbekistan' },
  { nameAr: 'سمرقند', nameEn: 'Samarkand', countryAr: 'أوزبكستان', countryEn: 'Uzbekistan' },
  { nameAr: 'بخارى', nameEn: 'Bukhara', countryAr: 'أوزبكستان', countryEn: 'Uzbekistan' },
  { nameAr: 'ألماتي', nameEn: 'Almaty', countryAr: 'كازاخستان', countryEn: 'Kazakhstan' },
  { nameAr: 'أستانا', nameEn: 'Astana', countryAr: 'كازاخستان', countryEn: 'Kazakhstan' },
  { nameAr: 'بيشكك', nameEn: 'Bishkek', countryAr: 'قيرغيزستان', countryEn: 'Kyrgyzstan' },
  // === جزر المحيط ===
  { nameAr: 'فيجي', nameEn: 'Fiji', countryAr: 'فيجي', countryEn: 'Fiji', search: 'Nadi' },
  { nameAr: 'تاهيتي', nameEn: 'Tahiti', countryAr: 'بولينيزيا الفرنسية', countryEn: 'French Polynesia', search: 'Papeete' },
  { nameAr: 'بورا بورا', nameEn: 'Bora Bora', countryAr: 'بولينيزيا الفرنسية', countryEn: 'French Polynesia' },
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
