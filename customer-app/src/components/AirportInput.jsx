import { useState, useRef, useEffect } from 'react';
import { MapPin } from 'lucide-react';
import airports from '../data/airports';
import { useLang } from '../contexts/LanguageContext';

function displayName(airport, isAr) {
  if (!airport) return '';
  return `${isAr ? airport.city : airport.cityEn} (${airport.code})`;
}

// value is the selected airport object (or null); onChange gets the airport, or null while the text matches none.
export default function AirportInput({ label, placeholder, value, onChange, className = '' }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const ref = useRef();
  const { isAr } = useLang();

  useEffect(() => {
    if (value) setQuery(displayName(value, isAr));
  }, [value, isAr]);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  function search(q) {
    setQuery(q);
    const lower = q.trim().toLowerCase();
    if (value) onChange?.(null);
    if (!lower) { setResults([]); setOpen(false); return; }
    const matched = airports.filter(a =>
      a.code.toLowerCase().includes(lower) ||
      a.city.includes(lower) ||
      a.cityEn.toLowerCase().includes(lower) ||
      a.country.includes(lower) ||
      a.countryEn.toLowerCase().includes(lower) ||
      a.name.includes(lower) ||
      a.nameEn.toLowerCase().includes(lower)
    ).slice(0, 8);
    setResults(matched);
    setOpen(matched.length > 0);
  }

  function select(airport) {
    setQuery(displayName(airport, isAr));
    setResults([]);
    setOpen(false);
    onChange?.(airport);
  }

  // A full city name or code typed without tapping the list still counts as a choice
  function handleBlur(e) {
    if (value || ref.current?.contains(e.relatedTarget)) return;
    const typed = query.trim().toLowerCase();
    const match = typed && results.find(a =>
      [a.code, a.city, a.cityEn].some(name => name.toLowerCase() === typed)
    );
    if (match) select(match);
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {label && <label className="text-xs font-medium text-slate-500 mb-1 block">{label}</label>}
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={e => search(e.target.value)}
          onFocus={() => { if (results.length) setOpen(true); }}
          onBlur={handleBlur}
          placeholder={placeholder}
          className="input-field text-sm w-full"
          autoComplete="off"
        />
      </div>
      {open && (
        <div className="absolute z-50 top-full mt-1 w-full bg-white rounded-xl shadow-2xl border border-slate-200 max-h-72 overflow-y-auto">
          {results.map(a => (
            <button
              key={a.code + a.nameEn}
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => select(a)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors text-right"
            >
              <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-700 text-sm">{a.code}</span>
                  <span className="font-semibold text-slate-800 text-sm truncate">
                    {isAr ? a.city : a.cityEn}
                  </span>
                </div>
                <p className="text-xs text-slate-400 truncate">{isAr ? a.name : a.nameEn}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
