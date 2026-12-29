import { useState, useRef, useEffect } from 'react';
import { Users, ChevronDown, Minus, Plus } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

const MAX_TOTAL = 9;

// value: { adults, children, infants }
export default function PassengerSelect({ value, onChange, className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { isAr } = useLang();
  const { adults, children, infants } = value;
  const total = adults + children + infants;

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function change(key, count) {
    const next = { ...value, [key]: count };
    // Each infant sits on an adult's lap
    next.infants = Math.min(next.infants, next.adults);
    onChange(next);
  }

  const rows = [
    { key: 'adults', label: isAr ? 'بالغين' : 'Adults', sub: isAr ? '+12 سنة' : '12+ years', min: 1, max: MAX_TOTAL },
    { key: 'children', label: isAr ? 'أطفال' : 'Children', sub: isAr ? '2-12 سنة' : '2-12 years', min: 0, max: MAX_TOTAL },
    { key: 'infants', label: isAr ? 'رضّع' : 'Infants', sub: isAr ? 'أقل من سنتين' : 'Under 2', min: 0, max: adults },
  ];

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 hover:border-blue-300 bg-white text-sm font-medium text-slate-700 transition-all"
      >
        <Users className="w-4 h-4 text-blue-600 shrink-0" />
        <span className="whitespace-nowrap">{total} {isAr ? 'مسافر' : total > 1 ? 'Passengers' : 'Passenger'}</span>
        <ChevronDown className={`w-4 h-4 ms-auto text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-full start-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 p-5 z-50 w-72 max-w-[80vw]">
          {rows.map((p, i) => {
            const count = value[p.key];
            const canRemove = count > p.min;
            const canAdd = count < p.max && total < MAX_TOTAL;
            return (
              <div key={p.key} className={`flex items-center justify-between ${i > 0 ? 'mt-4 pt-4 border-t border-slate-100' : ''}`}>
                <div>
                  <p className="font-semibold text-slate-800 text-sm">{p.label}</p>
                  <p className="text-xs text-slate-400">{p.sub}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={`${p.label} -`}
                    disabled={!canRemove}
                    onClick={() => change(p.key, count - 1)}
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-all bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:bg-slate-50 disabled:text-slate-300 disabled:cursor-not-allowed"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-6 text-center font-bold text-slate-800">{count}</span>
                  <button
                    type="button"
                    aria-label={`${p.label} +`}
                    disabled={!canAdd}
                    onClick={() => change(p.key, count + 1)}
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-all bg-blue-600 hover:bg-blue-700 text-white disabled:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
