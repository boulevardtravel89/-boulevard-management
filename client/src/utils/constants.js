export const GOVERNORATES = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'البحر الأحمر',
  'البحيرة', 'الفيوم', 'الغربية', 'الإسماعيلية', 'المنوفية',
  'المنيا', 'القليوبية', 'الوادي الجديد', 'السويس', 'أسوان',
  'أسيوط', 'بني سويف', 'بورسعيد', 'دمياط', 'الشرقية',
  'جنوب سيناء', 'كفر الشيخ', 'مطروح', 'الأقصر', 'قنا',
  'شمال سيناء', 'سوهاج'
];

export const CLIENT_STATUSES = [
  { value: 'new', label: 'جديد', color: 'new' },
  { value: 'contacted', label: 'تم التواصل', color: 'contacted' },
  { value: 'interested', label: 'مهتم', color: 'interested' },
  { value: 'negotiating', label: 'تفاوض', color: 'negotiating' },
  { value: 'booked', label: 'تم الحجز', color: 'booked' },
  { value: 'paid', label: 'تم الدفع', color: 'paid' },
  { value: 'completed', label: 'مكتمل', color: 'completed' },
  { value: 'cancelled', label: 'ملغي', color: 'cancelled' },
  { value: 'lost', label: 'مفقود', color: 'lost' },
];

export const SERVICE_TYPES = [
  'تأشيرة',
  'باكدج سياحي',
  'حجز فندق',
  'حجز طيران',
  'حجز فندق + طيران',
  'برنامج سياحي كامل',
  'تأمين سفر',
  'خدمات أخرى',
];

export const DESTINATIONS = [
  'تركيا', 'السعودية', 'الإمارات', 'ماليزيا', 'إندونيسيا',
  'تايلاند', 'جورجيا', 'أذربيجان', 'المغرب', 'تونس',
  'إيطاليا', 'فرنسا', 'إسبانيا', 'ألمانيا', 'بريطانيا',
  'اليونان', 'النمسا', 'سويسرا', 'هولندا', 'التشيك',
  'المالديف', 'سريلانكا', 'الهند', 'اليابان', 'كوريا الجنوبية',
  'أمريكا', 'كندا', 'البرازيل', 'الأردن', 'لبنان',
  'عمان', 'البحرين', 'الكويت', 'قطر',
];

export function getStatusLabel(status) {
  return CLIENT_STATUSES.find(s => s.value === status)?.label || status;
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'صباح الخير';
  if (hour < 18) return 'مساء الخير';
  return 'مساء الخير';
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

export function formatMoney(amount) {
  if (!amount && amount !== 0) return '٠';
  return new Intl.NumberFormat('ar-EG').format(amount);
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now - date) / 1000);

  if (diff < 60) return 'الآن';
  if (diff < 3600) return `منذ ${Math.floor(diff / 60)} دقيقة`;
  if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} ساعة`;
  if (diff < 604800) return `منذ ${Math.floor(diff / 86400)} يوم`;
  return formatDate(dateStr);
}
