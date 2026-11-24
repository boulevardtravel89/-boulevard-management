export const GOVERNORATES = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'البحر الأحمر',
  'البحيرة', 'الفيوم', 'الغربية', 'الإسماعيلية', 'المنوفية',
  'المنيا', 'القليوبية', 'الوادي الجديد', 'السويس', 'أسوان',
  'أسيوط', 'بني سويف', 'بورسعيد', 'دمياط', 'الشرقية',
  'جنوب سيناء', 'كفر الشيخ', 'مطروح', 'الأقصر', 'قنا',
  'شمال سيناء', 'سوهاج'
];

export const GOVERNORATES_EN = [
  'Cairo', 'Giza', 'Alexandria', 'Dakahlia', 'Red Sea',
  'Beheira', 'Fayoum', 'Gharbia', 'Ismailia', 'Monufia',
  'Minya', 'Qalyubia', 'New Valley', 'Suez', 'Aswan',
  'Asyut', 'Beni Suef', 'Port Said', 'Damietta', 'Sharqia',
  'South Sinai', 'Kafr El Sheikh', 'Matrouh', 'Luxor', 'Qena',
  'North Sinai', 'Sohag'
];

export const CLIENT_STATUSES = [
  { value: 'new', labelAr: 'جديد', labelEn: 'New' },
  { value: 'contacted', labelAr: 'تم التواصل', labelEn: 'Contacted' },
  { value: 'interested', labelAr: 'مهتم', labelEn: 'Interested' },
  { value: 'negotiating', labelAr: 'تفاوض', labelEn: 'Negotiating' },
  { value: 'booked', labelAr: 'تم الحجز', labelEn: 'Booked' },
  { value: 'paid', labelAr: 'تم الدفع', labelEn: 'Paid' },
  { value: 'completed', labelAr: 'مكتمل', labelEn: 'Completed' },
  { value: 'cancelled', labelAr: 'ملغي', labelEn: 'Cancelled' },
  { value: 'lost', labelAr: 'مفقود', labelEn: 'Lost' },
];

export const SERVICE_TYPES_AR = [
  'تأشيرة', 'باكدج سياحي', 'حجز فندق', 'حجز طيران',
  'حجز فندق + طيران', 'برنامج سياحي كامل', 'تأمين سفر', 'خدمات أخرى',
];

export const SERVICE_TYPES_EN = [
  'Visa', 'Tour Package', 'Hotel Booking', 'Flight Booking',
  'Hotel + Flight', 'Full Tour Program', 'Travel Insurance', 'Other Services',
];

export const DESTINATIONS_AR = [
  'تركيا', 'السعودية', 'الإمارات', 'ماليزيا', 'إندونيسيا',
  'تايلاند', 'جورجيا', 'أذربيجان', 'المغرب', 'تونس',
  'إيطاليا', 'فرنسا', 'إسبانيا', 'ألمانيا', 'بريطانيا',
  'اليونان', 'النمسا', 'سويسرا', 'هولندا', 'التشيك',
  'المالديف', 'سريلانكا', 'الهند', 'اليابان', 'كوريا الجنوبية',
  'أمريكا', 'كندا', 'البرازيل', 'الأردن', 'لبنان',
  'عمان', 'البحرين', 'الكويت', 'قطر',
];

export const DESTINATIONS_EN = [
  'Turkey', 'Saudi Arabia', 'UAE', 'Malaysia', 'Indonesia',
  'Thailand', 'Georgia', 'Azerbaijan', 'Morocco', 'Tunisia',
  'Italy', 'France', 'Spain', 'Germany', 'UK',
  'Greece', 'Austria', 'Switzerland', 'Netherlands', 'Czech Republic',
  'Maldives', 'Sri Lanka', 'India', 'Japan', 'South Korea',
  'USA', 'Canada', 'Brazil', 'Jordan', 'Lebanon',
  'Oman', 'Bahrain', 'Kuwait', 'Qatar',
];

export function getGovernoratesList(lang) {
  return lang === 'en' ? GOVERNORATES_EN : GOVERNORATES;
}

export function getServiceTypes(lang) {
  return lang === 'en' ? SERVICE_TYPES_EN : SERVICE_TYPES_AR;
}

export function getDestinations(lang) {
  return lang === 'en' ? DESTINATIONS_EN : DESTINATIONS_AR;
}

export function getStatusLabel(status, lang = 'ar') {
  const s = CLIENT_STATUSES.find(s => s.value === status);
  if (!s) return status;
  return lang === 'en' ? s.labelEn : s.labelAr;
}

export function getStatusOptions(lang) {
  return CLIENT_STATUSES.map(s => ({
    value: s.value,
    label: lang === 'en' ? s.labelEn : s.labelAr,
  }));
}

export function getGreeting(lang = 'ar') {
  const hour = new Date().getHours();
  if (lang === 'en') return hour < 12 ? 'Good Morning' : 'Good Evening';
  return hour < 12 ? 'صباح الخير' : 'مساء الخير';
}

export function formatDate(dateStr, lang = 'ar') {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString(lang === 'en' ? 'en-US' : 'ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatTime(dateStr, lang = 'ar') {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleTimeString(lang === 'en' ? 'en-US' : 'ar-EG', { hour: '2-digit', minute: '2-digit' });
}

export function formatMoney(amount, lang = 'ar') {
  if (!amount && amount !== 0) return lang === 'en' ? '0' : '٠';
  return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ar-EG').format(amount);
}

export function timeAgo(dateStr, lang = 'ar') {
  if (!dateStr) return '';
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now - date) / 1000);

  if (lang === 'en') {
    if (diff < 60) return 'Now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return formatDate(dateStr, 'en');
  }

  if (diff < 60) return 'الآن';
  if (diff < 3600) return `منذ ${Math.floor(diff / 60)} دقيقة`;
  if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} ساعة`;
  if (diff < 604800) return `منذ ${Math.floor(diff / 86400)} يوم`;
  return formatDate(dateStr, 'ar');
}
