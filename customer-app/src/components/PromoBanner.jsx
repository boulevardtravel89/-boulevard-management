import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plane, Tag, Zap, X, ChevronLeft } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

const promos = [
  {
    id: 1,
    textAr: 'خصم 20% على رحلات دبي - احجز قبل نهاية الشهر!',
    textEn: '20% OFF Dubai flights - Book before month end!',
    icon: Plane,
    color: 'from-blue-600 to-cyan-500',
    link: '/flights',
    badge: { ar: 'عرض محدود', en: 'Limited' }
  },
  {
    id: 2,
    textAr: 'باقة إسطنبول 7 أيام بـ 9,500 ج.م بدل 12,000 ج.م',
    textEn: 'Istanbul 7-day package 9,500 EGP instead of 12,000 EGP',
    icon: Tag,
    color: 'from-orange-500 to-red-500',
    link: '/packages/istanbul-7d',
    badge: { ar: 'عرض حصري', en: 'Hot Deal' }
  },
  {
    id: 3,
    textAr: 'تأشيرة الإمارات في 3 أيام فقط - قدّم الآن!',
    textEn: 'UAE visa in just 3 days - Apply now!',
    icon: Zap,
    color: 'from-purple-600 to-pink-500',
    link: '/visas',
    badge: { ar: 'سريع', en: 'Fast' }
  },
  {
    id: 4,
    textAr: 'أسعار خاصة لحجوزات الشركات - وفّر حتى 30%',
    textEn: 'Special corporate rates - Save up to 30%',
    icon: Tag,
    color: 'from-emerald-600 to-teal-500',
    link: '/register?type=company',
    badge: { ar: 'للشركات', en: 'Corporate' }
  },
];

export default function PromoBanner() {
  const { lang } = useLang();
  const [current, setCurrent] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent(prev => (prev + 1) % promos.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  if (dismissed) return null;

  const promo = promos[current];

  return (
    <div className={`fixed top-0 left-0 right-0 z-[60] bg-gradient-to-r ${promo.color}`}>
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
        <Link
          to={promo.link}
          className="flex-1 min-w-0 flex items-center justify-center gap-3 text-white group"
        >
          <span className="bg-white/20 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide whitespace-nowrap shrink-0">
            {lang === 'ar' ? promo.badge.ar : promo.badge.en}
          </span>
          <promo.icon className="w-4 h-4 shrink-0" />
          <span className="text-sm font-medium truncate min-w-0">
            {lang === 'ar' ? promo.textAr : promo.textEn}
          </span>
          <ChevronLeft className={`w-4 h-4 shrink-0 group-hover:translate-x-[-2px] transition-transform ${lang === 'en' ? 'rotate-180' : ''}`} />
        </Link>
        <button onClick={() => setDismissed(true)} className="text-white/60 hover:text-white shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
