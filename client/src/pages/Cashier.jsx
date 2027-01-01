import { useState, useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useYear } from '../contexts/YearContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import {
  Wallet, TrendingUp, TrendingDown, Trash2,
  UtensilsCrossed, Car, Home, Zap, ShoppingBag, Heart,
  Plane, Briefcase, DollarSign, Building,
  CreditCard, ArrowLeft, ArrowRight, X, Check, Coffee,
  HandCoins, Gift, RotateCcw, User, Landmark, Pencil, AlertTriangle, PartyPopper
} from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

const EXPENSE_CATS = [
  { key: 'food', ar: 'أكل', en: 'Food', icon: UtensilsCrossed, color: '#F97316' },
  { key: 'coffee', ar: 'كافيه', en: 'Cafe', icon: Coffee, color: '#92400E' },
  { key: 'transport', ar: 'مواصلات', en: 'Transport', icon: Car, color: '#3B82F6' },
  { key: 'rent', ar: 'إيجار', en: 'Rent', icon: Home, color: '#8B5CF6' },
  { key: 'bills', ar: 'فواتير', en: 'Bills', icon: Zap, color: '#EAB308' },
  { key: 'shopping', ar: 'تسوق', en: 'Shopping', icon: ShoppingBag, color: '#EC4899' },
  { key: 'health', ar: 'صحة', en: 'Health', icon: Heart, color: '#EF4444' },
  { key: 'salaries', ar: 'رواتب', en: 'Salaries', icon: Briefcase, color: '#14B8A6' },
  { key: 'loan', ar: 'قرض', en: 'Loan', icon: CreditCard, color: '#6366F1' },
  { key: 'tips', ar: 'إكرامية', en: 'Tips', icon: Gift, color: '#94A3B8' },
  { key: 'money_return', ar: 'رد فلوس', en: 'Money Return', icon: RotateCcw, color: '#F43F5E' },
  { key: 'personal', ar: 'مصاريف شخصية', en: 'Personal', icon: User, color: '#0EA5E9' },
  { key: 'debts', ar: 'ديون', en: 'Debts', icon: Landmark, color: '#7C3AED' },
  { key: 'losses', ar: 'خسائر', en: 'Losses', icon: AlertTriangle, color: '#DC2626' },
  { key: 'events', ar: 'مناسبات', en: 'Events', icon: PartyPopper, color: '#D946EF' },
];

const INCOME_CATS = [
  { key: 'salary', ar: 'مرتب', en: 'Salary', icon: Briefcase, color: '#22C55E' },
  { key: 'business', ar: 'بيزنس', en: 'Business', icon: Building, color: '#3B82F6' },
  { key: 'freelance', ar: 'فريلانس', en: 'Freelance', icon: DollarSign, color: '#8B5CF6' },
  { key: 'owed', ar: 'فلوس ليا', en: 'Owed', icon: HandCoins, color: '#F59E0B' },
  { key: 'refund', ar: 'استرجاع شغل', en: 'Work Refund', icon: RotateCcw, color: '#14B8A6' },
  { key: 'other_income', ar: 'أخرى', en: 'Other', icon: Wallet, color: '#94A3B8' },
];

const ALL_CATS = [...EXPENSE_CATS, ...INCOME_CATS];
function getCat(key) {
  return ALL_CATS.find(c => c.key === key) || { key, ar: key, en: key, icon: CreditCard, color: '#94A3B8' };
}

export default function Cashier() {
  const { lang, isRTL } = useLanguage();
  const { selectedYear } = useYear();
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [month, setMonth] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('expense');
  const [selectedCat, setSelectedCat] = useState(null);
  const [filterCat, setFilterCat] = useState(null);
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const amountRef = useRef(null);
  const descRef = useRef(null);
  const suggestionsRef = useRef(null);

  useEffect(() => {
    document.body.classList.add('cashier-open');
    return () => document.body.classList.remove('cashier-open');
  }, []);

  useEffect(() => {
    const monthYear = parseInt(month.split('-')[0]);
    if (monthYear !== selectedYear) {
      setMonth(`${selectedYear}-01`);
    }
  }, [selectedYear]);

  useEffect(() => { loadData(); }, [month]);

  useEffect(() => {
    if (selectedCat) {
      api.get(`/cashier/suggestions?category=${selectedCat}`).then(r => setSuggestions(r.suggestions || [])).catch(() => {});
    } else {
      setSuggestions([]);
    }
    setShowSuggestions(false);
  }, [selectedCat]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target) &&
          descRef.current && !descRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => { document.removeEventListener('mousedown', handleClickOutside); document.removeEventListener('touchstart', handleClickOutside); };
  }, []);

  function handleDescChange(val) {
    setDesc(val);
    if (val.trim() && suggestions.length > 0) {
      const filtered = suggestions.filter(s => s.includes(val.trim()));
      setFilteredSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setShowSuggestions(false);
    }
  }

  function pickSuggestion(s) {
    setDesc(s);
    setShowSuggestions(false);
  }

  async function loadData() {
    setLoading(true);
    try {
      const [eRes, sRes] = await Promise.all([
        api.get(`/cashier?month=${month}`),
        api.get(`/cashier/summary?month=${month}`),
      ]);
      setEntries(eRes.entries || []);
      setSummary(sRes);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  async function handleSave() {
    if (!selectedCat || !amount || parseFloat(amount) <= 0) return;
    setSaving(true);
    try {
      const savedDesc = desc;
      await api.post('/cashier', {
        type: tab,
        category: selectedCat,
        amount: parseFloat(amount),
        description: desc || null,
        entry_date: new Date().toISOString().split('T')[0],
      });
      if (savedDesc && !suggestions.includes(savedDesc)) setSuggestions(prev => [...prev, savedDesc].sort());
      setSelectedCat(null);
      setAmount('');
      setDesc('');
      setShowSuggestions(false);
      await loadData();
    } catch (err) { console.error(err); }
    setSaving(false);
  }

  async function handleDelete(id) {
    try { await api.delete(`/cashier/${id}`); loadData(); } catch {}
  }

  function handleStartEdit(entry) {
    setEditingEntry(entry);
    setSelectedCat(entry.category);
    setAmount(String(entry.amount));
    setDesc(entry.description || '');
    setTimeout(() => amountRef.current?.focus(), 100);
  }

  async function handleUpdate() {
    if (!editingEntry || !amount || parseFloat(amount) <= 0) return;
    setSaving(true);
    try {
      await api.put(`/cashier/${editingEntry.id}`, {
        amount: parseFloat(amount),
        description: desc || null,
        category: selectedCat,
      });
      setEditingEntry(null);
      setSelectedCat(null);
      setAmount('');
      setDesc('');
      await loadData();
    } catch (err) { console.error(err); }
    setSaving(false);
  }

  function changeMonth(dir) {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    if (d.getFullYear() !== selectedYear) return;
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  function handleCatClick(key) {
    if (editingEntry) {
      setSelectedCat(key);
      return;
    }
    if (selectedCat === key) {
      setSelectedCat(null);
      setFilterCat(null);
      setAmount('');
      setDesc('');
    } else {
      setSelectedCat(key);
      setFilterCat(key);
      setAmount('');
      setDesc('');
      setTimeout(() => amountRef.current?.focus(), 100);
    }
  }

  const monthLabel = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1);
    return lang === 'ar'
      ? d.toLocaleDateString('ar-u-nu-latn', { month: 'long', year: 'numeric' })
      : d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [month, lang]);

  const income = summary?.totals?.income || 0;
  const expense = summary?.totals?.expense || 0;
  const balance = income - expense;
  const catLabel = (c) => lang === 'ar' ? c.ar : c.en;
  const cats = tab === 'expense' ? EXPENSE_CATS : INCOME_CATS;

  const groupedByDay = useMemo(() => {
    let filtered = entries.filter(e => e.type === tab);
    if (filterCat) filtered = filtered.filter(e => e.category === filterCat);
    const map = {};
    filtered.forEach(e => {
      const day = e.entry_date?.split('T')[0] || e.entry_date;
      if (!map[day]) map[day] = [];
      map[day].push(e);
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [entries, tab, filterCat]);

  if (user?.role !== 'owner') {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{lang === 'ar' ? 'غير مصرح' : 'Not authorized'}</div>;
  }

  const selCat = selectedCat ? getCat(selectedCat) : null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0,
      bottom: 'calc(56px + env(safe-area-inset-bottom, 0px))',
      display: 'flex', flexDirection: 'column',
      background: 'var(--bg)', zIndex: 80,
      overflow: 'hidden',
      margin: 0,
    }}>

      {/* ═══ TOP: Balance + Month ═══ */}
      <div style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        padding: '10px 16px 12px',
        flexShrink: 0,
      }}>
        {/* Month nav */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <button onClick={() => changeMonth(-1)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', padding: 5, borderRadius: 8, display: 'flex', color: '#94A3B8' }}>
            {isRTL ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
          </button>
          <span style={{ fontWeight: 700, fontSize: 13, color: '#E2E8F0' }}>{monthLabel}</span>
          <button onClick={() => changeMonth(1)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', padding: 5, borderRadius: 8, display: 'flex', color: '#94A3B8' }}>
            {isRTL ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
          </button>
        </div>

        {/* Balance row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Balance */}
          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#64748B', letterSpacing: 1, marginBottom: 2 }}>
              {lang === 'ar' ? 'الرصيد' : 'BALANCE'}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: balance >= 0 ? '#4ADE80' : '#F87171', fontFamily: 'system-ui', lineHeight: 1 }}>
              {fmt(balance)}
            </div>
          </div>
          {/* Divider */}
          <div style={{ width: 1, height: 32, background: 'rgba(255,255,255,0.1)' }} />
          {/* Income */}
          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, marginBottom: 2 }}>
              <TrendingUp size={10} style={{ color: '#4ADE80' }} />
              <span style={{ fontSize: 9, fontWeight: 700, color: '#4ADE80', letterSpacing: 0.5 }}>{lang === 'ar' ? 'دخل' : 'IN'}</span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', fontFamily: 'system-ui' }}>{fmt(income)}</div>
          </div>
          {/* Divider */}
          <div style={{ width: 1, height: 32, background: 'rgba(255,255,255,0.1)' }} />
          {/* Expense */}
          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, marginBottom: 2 }}>
              <TrendingDown size={10} style={{ color: '#F87171' }} />
              <span style={{ fontSize: 9, fontWeight: 700, color: '#F87171', letterSpacing: 0.5 }}>{lang === 'ar' ? 'صرف' : 'OUT'}</span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', fontFamily: 'system-ui' }}>{fmt(expense)}</div>
          </div>
        </div>
      </div>

      {/* ═══ TAB TOGGLE ═══ */}
      <div style={{ display: 'flex', padding: '8px 16px 0', gap: 0, flexShrink: 0 }}>
        {[
          { t: 'expense', label: lang === 'ar' ? 'مصروفات' : 'Expenses', color: '#EF4444' },
          { t: 'income', label: lang === 'ar' ? 'دخل' : 'Income', color: '#22C55E' },
        ].map(x => (
          <button
            key={x.t}
            onClick={() => { setTab(x.t); setSelectedCat(null); setFilterCat(null); setAmount(''); setDesc(''); setEditingEntry(null); }}
            style={{
              flex: 1, padding: '8px 0', border: 'none', cursor: 'pointer',
              fontWeight: 700, fontSize: 13,
              background: 'transparent',
              color: tab === x.t ? x.color : 'var(--text-lighter)',
              borderBottom: tab === x.t ? `2.5px solid ${x.color}` : '2.5px solid transparent',
              transition: 'all 0.15s',
            }}
          >
            {x.label}
          </button>
        ))}
      </div>

      {/* ═══ ICONS GRID ═══ */}
      <div style={{ padding: '10px 16px 6px', flexShrink: 0 }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 8,
        }}>
          {cats.map(cat => {
            const Icon = cat.icon;
            const sel = selectedCat === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => handleCatClick(cat.key)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                  padding: '10px 2px 8px', borderRadius: 14, border: 'none', cursor: 'pointer',
                  background: sel ? cat.color + '15' : 'var(--card-bg)',
                  outline: sel ? `2.5px solid ${cat.color}` : '1px solid var(--border-light)',
                  transition: 'all 0.15s',
                  boxShadow: sel ? `0 2px 12px ${cat.color}25` : '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{
                  width: 38, height: 38, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: sel ? cat.color + '20' : cat.color + '0D',
                  transition: 'all 0.15s',
                }}>
                  <Icon size={19} style={{ color: cat.color }} strokeWidth={sel ? 2.5 : 2} />
                </div>
                <span style={{
                  fontSize: 10, fontWeight: 700, lineHeight: 1.1,
                  color: sel ? cat.color : 'var(--text-light)',
                }}>
                  {catLabel(cat)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ═══ QUICK INPUT (shows when category selected) ═══ */}
      {selectedCat && selCat && (
        <div style={{
          padding: '8px 16px 10px', flexShrink: 0,
          borderTop: '1px solid var(--border-light)',
          background: selCat.color + '06',
        }}>
          {editingEntry && (
            <div style={{ fontSize: 11, fontWeight: 700, color: '#F59E0B', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Pencil size={12} />
              {lang === 'ar' ? 'تعديل' : 'Editing'}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                ref={amountRef}
                type="text"
                inputMode="decimal"
                value={amount ? fmt(parseFloat(amount)) : ''}
                onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                placeholder={lang === 'ar' ? 'المبلغ' : 'Amount'}
                dir="ltr"
                style={{
                  width: '100%', padding: '10px 36px 10px 10px', borderRadius: 10,
                  border: `1.5px solid ${selCat.color}40`,
                  background: 'var(--card-bg)',
                  fontSize: 18, fontWeight: 700, color: 'var(--text)',
                  fontFamily: 'system-ui', outline: 'none', boxSizing: 'border-box',
                  textAlign: 'left',
                }}
              />
              <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', fontSize: 10, fontWeight: 700, color: 'var(--text-lighter)' }}>
                {lang === 'ar' ? 'ج.م' : 'EGP'}
              </span>
            </div>
            <div style={{ flex: 0.7, position: 'relative' }}>
              <input
                ref={descRef}
                type="text"
                value={desc}
                onChange={e => handleDescChange(e.target.value)}
                onFocus={() => { if (desc.trim() && filteredSuggestions.length > 0) setShowSuggestions(true); }}
                placeholder={lang === 'ar' ? 'وصف' : 'Note'}
                autoComplete="off"
                style={{
                  width: '100%', padding: '10px', borderRadius: 10,
                  border: '1px solid var(--border-light)', background: 'var(--card-bg)',
                  fontSize: 12, color: 'var(--text)', outline: 'none', boxSizing: 'border-box',
                }}
              />
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div ref={suggestionsRef} style={{
                  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
                  background: 'var(--card-bg)', border: '1px solid var(--border-light)',
                  borderRadius: 10, marginTop: 4, maxHeight: 150, overflowY: 'auto',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                }}>
                  {filteredSuggestions.map((s, i) => (
                    <div
                      key={i}
                      onClick={() => pickSuggestion(s)}
                      style={{
                        padding: '9px 12px', fontSize: 12, fontWeight: 500,
                        color: 'var(--text)', cursor: 'pointer',
                        borderBottom: i < filteredSuggestions.length - 1 ? '1px solid var(--border-light)' : 'none',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover, rgba(0,0,0,0.04))'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {s}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={editingEntry ? handleUpdate : handleSave}
              disabled={saving || !amount}
              style={{
                width: 42, height: 42, borderRadius: 12, border: 'none', cursor: !amount ? 'default' : 'pointer',
                background: !amount ? 'var(--border-light)' : editingEntry ? '#F59E0B' : selCat.color,
                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, opacity: saving ? 0.5 : 1,
                boxShadow: amount ? `0 2px 10px ${editingEntry ? '#F59E0B' : selCat.color}40` : 'none',
              }}
            >
              {editingEntry ? <Pencil size={18} /> : <Check size={20} />}
            </button>
            <button
              onClick={() => { setSelectedCat(null); setAmount(''); setDesc(''); setFilterCat(null); setEditingEntry(null); }}
              style={{
                width: 42, height: 42, borderRadius: 12, border: '1px solid var(--border-light)',
                background: 'var(--card-bg)', color: 'var(--text-lighter)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* ═══ FILTER INDICATOR ═══ */}
      {filterCat && !selectedCat && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '6px 16px', flexShrink: 0,
          background: getCat(filterCat).color + '10',
          borderTop: '1px solid var(--border-light)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {(() => { const fc = getCat(filterCat); const FIcon = fc.icon; return <FIcon size={13} style={{ color: fc.color }} />; })()}
            <span style={{ fontSize: 11, fontWeight: 700, color: getCat(filterCat).color }}>
              {catLabel(getCat(filterCat))}
            </span>
          </div>
          <button onClick={() => setFilterCat(null)} style={{
            background: 'none', border: '1px solid var(--border-light)', borderRadius: 8,
            padding: '3px 10px', cursor: 'pointer', fontSize: 10, fontWeight: 600,
            color: 'var(--text-light)',
          }}>
            {lang === 'ar' ? 'عرض الكل' : 'Show All'}
          </button>
        </div>
      )}

      {/* ═══ TRANSACTIONS LIST (scrollable) ═══ */}
      <div style={{
        flex: 1, overflowY: 'auto', overflowX: 'hidden',
        WebkitOverflowScrolling: 'touch',
        overscrollBehavior: 'contain',
        touchAction: 'pan-y',
        padding: '0 16px 8px',
      }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 30, color: 'var(--text-lighter)', fontSize: 13 }}>
            {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
          </div>
        ) : groupedByDay.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 20px', color: 'var(--text-lighter)' }}>
            <Wallet size={28} style={{ opacity: 0.25, marginBottom: 6 }} />
            <div style={{ fontSize: 13, fontWeight: 600 }}>{lang === 'ar' ? 'لا توجد حركات' : 'No entries'}</div>
            <div style={{ fontSize: 11, marginTop: 2, opacity: 0.6 }}>{lang === 'ar' ? 'اختر تصنيف وسجل أول حركة' : 'Pick a category to start'}</div>
          </div>
        ) : (
          groupedByDay.map(([day, dayEntries]) => {
            const dayDate = new Date(day + 'T00:00:00');
            const dayTotal = dayEntries.reduce((s, e) => s + (e.amount || 0), 0);
            const isToday = day === new Date().toISOString().split('T')[0];
            const dayLabel = lang === 'ar'
              ? dayDate.toLocaleDateString('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'short' })
              : dayDate.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' });

            return (
              <div key={day} style={{ marginTop: 10 }}>
                {/* Day header */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  marginBottom: 6, padding: '0 2px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: isToday ? 'var(--primary)' : 'var(--text)' }}>
                      {isToday ? (lang === 'ar' ? 'النهاردة' : 'Today') : dayLabel}
                    </span>
                    {isToday && (
                      <span style={{ fontSize: 10, color: 'var(--text-lighter)', fontWeight: 500 }}>{dayLabel}</span>
                    )}
                  </div>
                  <span style={{
                    fontSize: 12, fontWeight: 700, fontFamily: 'system-ui',
                    color: tab === 'income' ? '#22C55E' : '#EF4444',
                  }}>
                    {tab === 'income' ? '+' : '-'}{fmt(dayTotal)}
                  </span>
                </div>

                {/* Day entries */}
                <div style={{
                  background: 'var(--card-bg)', borderRadius: 12,
                  border: '1px solid var(--border-light)', overflow: 'hidden',
                }}>
                  {dayEntries.map((entry, idx) => {
                    const cat = getCat(entry.category);
                    const Icon = cat.icon;
                    return (
                      <div key={entry.id} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '10px 12px',
                        borderBottom: idx < dayEntries.length - 1 ? '1px solid var(--border-light)' : 'none',
                      }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 9,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: cat.color + '12', flexShrink: 0,
                        }}>
                          <Icon size={15} style={{ color: cat.color }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>{catLabel(cat)}</div>
                          {entry.description && (
                            <div style={{ fontSize: 10, color: 'var(--text-lighter)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {entry.description}
                            </div>
                          )}
                        </div>
                        <span style={{
                          fontSize: 13, fontWeight: 700, fontFamily: 'system-ui',
                          color: entry.type === 'income' ? '#22C55E' : '#EF4444',
                        }}>
                          {fmt(entry.amount)}
                        </span>
                        <button onClick={() => handleStartEdit(entry)} style={{
                          background: 'none', border: 'none', cursor: 'pointer', padding: 3,
                          color: 'var(--text-lighter)', opacity: 0.4,
                        }}>
                          <Pencil size={13} />
                        </button>
                        <button onClick={() => handleDelete(entry.id)} style={{
                          background: 'none', border: 'none', cursor: 'pointer', padding: 3,
                          color: 'var(--text-lighter)', opacity: 0.35,
                        }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
