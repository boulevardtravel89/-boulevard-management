import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import {
  Wallet, TrendingUp, TrendingDown, Plus, Trash2, ChevronDown, ChevronUp,
  UtensilsCrossed, Car, Home, Zap, ShoppingBag, Heart,
  Plane, Briefcase, DollarSign, Building,
  CreditCard, ArrowLeft, ArrowRight, X, Check
} from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

const EXPENSE_CATEGORIES = [
  { key: 'food', ar: 'أكل', en: 'Food', icon: UtensilsCrossed, color: '#F97316' },
  { key: 'transport', ar: 'مواصلات', en: 'Transport', icon: Car, color: '#3B82F6' },
  { key: 'rent', ar: 'إيجار', en: 'Rent', icon: Home, color: '#8B5CF6' },
  { key: 'bills', ar: 'فواتير', en: 'Bills', icon: Zap, color: '#EAB308' },
  { key: 'shopping', ar: 'تسوق', en: 'Shopping', icon: ShoppingBag, color: '#EC4899' },
  { key: 'health', ar: 'صحة', en: 'Health', icon: Heart, color: '#EF4444' },
  { key: 'travel', ar: 'سفر', en: 'Travel', icon: Plane, color: '#14B8A6' },
  { key: 'other_expense', ar: 'أخرى', en: 'Other', icon: CreditCard, color: '#94A3B8' },
];

const INCOME_CATEGORIES = [
  { key: 'salary', ar: 'مرتب', en: 'Salary', icon: Briefcase, color: '#22C55E' },
  { key: 'business', ar: 'بيزنس', en: 'Business', icon: Building, color: '#3B82F6' },
  { key: 'freelance', ar: 'فريلانس', en: 'Freelance', icon: DollarSign, color: '#8B5CF6' },
  { key: 'other_income', ar: 'أخرى', en: 'Other', icon: Wallet, color: '#94A3B8' },
];

const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

function getCat(key) {
  return ALL_CATEGORIES.find(c => c.key === key) || { key, ar: key, en: key, icon: CreditCard, color: '#94A3B8' };
}

export default function Cashier() {
  const { lang, isRTL } = useLanguage();
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [month, setMonth] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; });
  const [showAdd, setShowAdd] = useState(false);
  const [addType, setAddType] = useState('expense');
  const [addCategory, setAddCategory] = useState('');
  const [addAmount, setAddAmount] = useState('');
  const [addDesc, setAddDesc] = useState('');
  const [addDate, setAddDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedDay, setExpandedDay] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState(null);

  useEffect(() => { loadData(); }, [month]);

  useEffect(() => {
    if (showAdd) {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.top = `-${window.scrollY}px`;
    } else {
      const scrollY = document.body.style.top;
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.top = '';
      window.scrollTo(0, parseInt(scrollY || '0') * -1);
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.top = '';
    };
  }, [showAdd]);

  async function loadData() {
    setLoading(true);
    try {
      const [entriesRes, summaryRes] = await Promise.all([
        api.get(`/cashier?month=${month}`),
        api.get(`/cashier/summary?month=${month}`),
      ]);
      setEntries(entriesRes.entries || []);
      setSummary(summaryRes);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  async function handleAdd() {
    if (!addCategory || !addAmount || parseFloat(addAmount) <= 0) return;
    setSaving(true);
    try {
      await api.post('/cashier', {
        type: addType,
        category: addCategory,
        amount: parseFloat(addAmount),
        description: addDesc || null,
        entry_date: addDate,
      });
      setShowAdd(false);
      setAddCategory('');
      setAddAmount('');
      setAddDesc('');
      setAddDate(new Date().toISOString().split('T')[0]);
      loadData();
    } catch (err) {
      console.error(err);
    }
    setSaving(false);
  }

  async function handleDelete(id) {
    try {
      await api.delete(`/cashier/${id}`);
      loadData();
    } catch (err) {
      console.error(err);
    }
  }

  function changeMonth(dir) {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    setCategoryFilter(null);
    setExpandedDay(null);
  }

  const monthLabel = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1);
    return lang === 'ar'
      ? d.toLocaleDateString('ar-u-nu-latn', { month: 'long', year: 'numeric' })
      : d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [month, lang]);

  const filteredEntries = categoryFilter
    ? entries.filter(e => e.category === categoryFilter)
    : entries;

  const groupedByDay = useMemo(() => {
    const map = {};
    filteredEntries.forEach(e => {
      const day = e.entry_date?.split('T')[0] || e.entry_date;
      if (!map[day]) map[day] = [];
      map[day].push(e);
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredEntries]);

  const income = summary?.totals?.income || 0;
  const expense = summary?.totals?.expense || 0;
  const balance = income - expense;
  const catLabel = (c) => lang === 'ar' ? c.ar : c.en;

  const categories = addType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  if (user?.role !== 'owner') {
    return (
      <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>
        {lang === 'ar' ? 'غير مصرح لك' : 'Not authorized'}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', paddingBottom: 24, overflowX: 'hidden' }}>

      {/* Balance Card — Glass Dark */}
      <div style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        borderRadius: 16, padding: '16px 16px 14px', marginBottom: 14,
        boxShadow: '0 4px 20px rgba(15, 52, 96, 0.25)',
        overflow: 'hidden', position: 'relative',
      }}>
        <div style={{ position: 'absolute', top: -30, right: -30, width: 100, height: 100, borderRadius: '50%', background: 'rgba(99,102,241,0.08)' }} />

        {/* Month nav inside the card */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, position: 'relative' }}>
          <button onClick={() => changeMonth(-1)} style={{ background: 'rgba(255,255,255,0.08)', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 8, display: 'flex', color: '#94A3B8' }}>
            {isRTL ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
          </button>
          <span style={{ fontWeight: 700, fontSize: 14, color: '#E2E8F0', letterSpacing: 0.3 }}>{monthLabel}</span>
          <button onClick={() => changeMonth(1)} style={{ background: 'rgba(255,255,255,0.08)', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 8, display: 'flex', color: '#94A3B8' }}>
            {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
          </button>
        </div>

        {/* Balance */}
        <div style={{ textAlign: 'center', marginBottom: 16, position: 'relative' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#94A3B8', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>
            {lang === 'ar' ? 'الرصيد' : 'BALANCE'}
          </div>
          <div style={{
            fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em',
            color: balance >= 0 ? '#4ADE80' : '#F87171',
            fontFamily: 'system-ui', lineHeight: 1.1,
          }}>
            {fmt(balance)}
            <span style={{ fontSize: 13, fontWeight: 600, opacity: 0.6, marginInlineStart: 4 }}>{lang === 'ar' ? 'ج.م' : 'EGP'}</span>
          </div>
        </div>

        {/* Income / Expense row */}
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{
            flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: '10px 12px',
            border: '1px solid rgba(255,255,255,0.08)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
              <div style={{ width: 22, height: 22, borderRadius: 6, background: 'rgba(34,197,94,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingUp size={12} style={{ color: '#4ADE80' }} />
              </div>
              <span style={{ color: '#4ADE80', fontSize: 10, fontWeight: 700, letterSpacing: 0.5 }}>
                {lang === 'ar' ? 'دخل' : 'INCOME'}
              </span>
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', fontFamily: 'system-ui' }}>
              {fmt(income)}
            </div>
          </div>
          <div style={{
            flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: '10px 12px',
            border: '1px solid rgba(255,255,255,0.08)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
              <div style={{ width: 22, height: 22, borderRadius: 6, background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingDown size={12} style={{ color: '#F87171' }} />
              </div>
              <span style={{ color: '#F87171', fontSize: 10, fontWeight: 700, letterSpacing: 0.5 }}>
                {lang === 'ar' ? 'مصروفات' : 'EXPENSES'}
              </span>
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', fontFamily: 'system-ui' }}>
              {fmt(expense)}
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      {summary?.byCategory?.length > 0 && (
        <div style={{
          background: 'var(--card-bg)', borderRadius: 14, padding: '12px 14px', marginBottom: 12,
          border: '1px solid var(--border-light)',
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {summary.byCategory.map(item => {
              const cat = getCat(item.category);
              const Icon = cat.icon;
              const isActive = categoryFilter === item.category;
              return (
                <button
                  key={`${item.type}-${item.category}`}
                  onClick={() => setCategoryFilter(isActive ? null : item.category)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '6px 10px', borderRadius: 10, border: 'none', cursor: 'pointer',
                    background: isActive ? cat.color + '18' : 'var(--bg)',
                    outline: isActive ? `2px solid ${cat.color}` : '1px solid var(--border-light)',
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{
                    width: 24, height: 24, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: cat.color + '15',
                  }}>
                    <Icon size={12} style={{ color: cat.color }} />
                  </div>
                  <div style={{ textAlign: isRTL ? 'right' : 'left' }}>
                    <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text)', lineHeight: 1.2 }}>{catLabel(cat)}</div>
                    <div style={{ fontSize: 10, color: item.type === 'income' ? '#22C55E' : '#EF4444', fontWeight: 700, fontFamily: 'system-ui', lineHeight: 1.2 }}>
                      {fmt(item.total)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          {categoryFilter && (
            <button onClick={() => setCategoryFilter(null)} style={{
              marginTop: 8, background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--primary)', fontSize: 11, fontWeight: 600,
            }}>
              {lang === 'ar' ? 'عرض الكل ✕' : 'Show all ✕'}
            </button>
          )}
        </div>
      )}

      {/* Daily Breakdown */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)' }}>
          {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
        </div>
      ) : groupedByDay.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '40px 20px', color: 'var(--text-lighter)',
          background: 'var(--card-bg)', borderRadius: 14, border: '1px solid var(--border-light)',
        }}>
          <Wallet size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
          <div style={{ fontSize: 14, fontWeight: 600 }}>{lang === 'ar' ? 'لا توجد حركات' : 'No entries yet'}</div>
          <div style={{ fontSize: 12, marginTop: 4, opacity: 0.6 }}>{lang === 'ar' ? 'اضغط + لإضافة أول حركة' : 'Tap + to add your first entry'}</div>
        </div>
      ) : (
        groupedByDay.map(([day, dayEntries]) => {
          const dayIncome = dayEntries.filter(e => e.type === 'income').reduce((s, e) => s + (e.amount || 0), 0);
          const dayExpense = dayEntries.filter(e => e.type === 'expense').reduce((s, e) => s + (e.amount || 0), 0);
          const isExpanded = expandedDay === day;
          const dayDate = new Date(day + 'T00:00:00');
          const dayLabel = lang === 'ar'
            ? dayDate.toLocaleDateString('ar-u-nu-latn', { weekday: 'short', day: 'numeric', month: 'short' })
            : dayDate.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });

          return (
            <div key={day} style={{
              background: 'var(--card-bg)', borderRadius: 12, marginBottom: 8,
              border: '1px solid var(--border-light)', overflow: 'hidden',
            }}>
              <button
                onClick={() => setExpandedDay(isExpanded ? null : day)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 14px', background: 'none', border: 'none', cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {isExpanded ? <ChevronUp size={14} style={{ color: 'var(--text-light)' }} /> : <ChevronDown size={14} style={{ color: 'var(--text-light)' }} />}
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>{dayLabel}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-lighter)', background: 'var(--bg)', padding: '1px 6px', borderRadius: 20, fontWeight: 600 }}>
                    {dayEntries.length}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 10, fontSize: 12, fontWeight: 700, fontFamily: 'system-ui' }}>
                  {dayIncome > 0 && <span style={{ color: '#22C55E' }}>+{fmt(dayIncome)}</span>}
                  {dayExpense > 0 && <span style={{ color: '#EF4444' }}>-{fmt(dayExpense)}</span>}
                </div>
              </button>

              {isExpanded && (
                <div style={{ borderTop: '1px solid var(--border-light)' }}>
                  {dayEntries.map(entry => {
                    const cat = getCat(entry.category);
                    const Icon = cat.icon;
                    return (
                      <div key={entry.id} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '10px 14px', borderBottom: '1px solid var(--border-light)',
                      }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center',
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
                        <div style={{
                          fontSize: 13, fontWeight: 700, fontFamily: 'system-ui',
                          color: entry.type === 'income' ? '#22C55E' : '#EF4444',
                        }}>
                          {entry.type === 'income' ? '+' : '-'}{fmt(entry.amount)}
                        </div>
                        <button onClick={() => handleDelete(entry.id)} style={{
                          background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                          color: 'var(--text-lighter)', opacity: 0.4,
                        }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })
      )}

      {/* FAB */}
      <button
        onClick={() => setShowAdd(true)}
        style={{
          position: 'fixed', bottom: 'calc(70px + env(safe-area-inset-bottom, 0px))',
          right: 20, width: 52, height: 52, borderRadius: 14,
          background: 'linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)',
          color: '#fff', border: '1px solid rgba(255,255,255,0.15)', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(15, 52, 96, 0.4)',
          zIndex: 50,
        }}
      >
        <Plus size={24} />
      </button>

      {/* Add Entry — Full Screen */}
      {showAdd && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 200,
            background: 'var(--card-bg)',
            display: 'flex', flexDirection: 'column',
            overflowX: 'hidden', overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
            overscrollBehavior: 'contain',
            touchAction: 'pan-y',
          }}
          onTouchMove={e => e.stopPropagation()}
        >
          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '10px 16px', borderBottom: '1px solid var(--border-light)',
            background: 'var(--card-bg)', zIndex: 10,
            paddingTop: 'max(10px, env(safe-area-inset-top, 0px))',
          }}>
            <button onClick={() => setShowAdd(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-light)', padding: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
              <X size={18} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>{lang === 'ar' ? 'إلغاء' : 'Cancel'}</span>
            </button>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>
              {lang === 'ar' ? 'إضافة حركة' : 'Add Entry'}
            </span>
            <button
              onClick={handleAdd}
              disabled={saving || !addCategory || !addAmount}
              style={{
                background: 'none', border: 'none', cursor: !addCategory || !addAmount ? 'default' : 'pointer',
                padding: 4, display: 'flex', alignItems: 'center', gap: 4,
                color: !addCategory || !addAmount ? 'var(--text-lighter)' : addType === 'expense' ? '#EF4444' : '#22C55E',
                fontWeight: 700, fontSize: 13,
                opacity: saving ? 0.5 : 1,
              }}
            >
              <Check size={18} />
              {saving ? '...' : (lang === 'ar' ? 'حفظ' : 'Save')}
            </button>
          </div>

          <div style={{ padding: '14px 16px', flex: 1 }}>
            {/* Type Toggle */}
            <div style={{
              display: 'flex', background: 'var(--bg)', borderRadius: 10, padding: 3, marginBottom: 14,
            }}>
              {[
                { type: 'expense', label: lang === 'ar' ? 'مصروف' : 'Expense', color: '#EF4444' },
                { type: 'income', label: lang === 'ar' ? 'دخل' : 'Income', color: '#22C55E' },
              ].map(t => (
                <button
                  key={t.type}
                  onClick={() => { setAddType(t.type); setAddCategory(''); }}
                  style={{
                    flex: 1, padding: '9px 0', borderRadius: 8, border: 'none', cursor: 'pointer',
                    fontWeight: 700, fontSize: 14, transition: 'all 0.15s',
                    background: addType === t.type ? t.color + '12' : 'transparent',
                    color: addType === t.type ? t.color : 'var(--text-lighter)',
                    outline: addType === t.type ? `2px solid ${t.color}30` : 'none',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Amount — big prominent input */}
            <div style={{ position: 'relative', marginBottom: 14 }}>
              <input
                type="text"
                inputMode="decimal"
                value={addAmount ? fmt(parseFloat(addAmount)) : ''}
                onChange={e => {
                  const raw = e.target.value.replace(/[^0-9.]/g, '');
                  setAddAmount(raw);
                }}
                placeholder="0"
                dir="ltr"
                autoFocus
                style={{
                  width: '100%', padding: '16px 50px 16px 16px', borderRadius: 14,
                  border: `2px solid ${addType === 'expense' ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}`,
                  background: addType === 'expense' ? 'rgba(239,68,68,0.04)' : 'rgba(34,197,94,0.04)',
                  fontSize: 28, fontWeight: 800, color: 'var(--text)',
                  fontFamily: 'system-ui', outline: 'none', boxSizing: 'border-box',
                  textAlign: 'center',
                }}
              />
              <span style={{
                position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)',
                fontSize: 14, fontWeight: 700, color: 'var(--text-lighter)',
              }}>
                {lang === 'ar' ? 'ج.م' : 'EGP'}
              </span>
            </div>

            {/* Category Grid — 4 columns */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14,
            }}>
              {categories.map(cat => {
                const Icon = cat.icon;
                const selected = addCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    onClick={() => setAddCategory(cat.key)}
                    style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                      padding: '10px 4px', borderRadius: 12, border: 'none', cursor: 'pointer',
                      background: selected ? cat.color + '15' : 'var(--bg)',
                      outline: selected ? `2.5px solid ${cat.color}` : '1px solid var(--border-light)',
                      transition: 'all 0.15s',
                      transform: selected ? 'scale(1.04)' : 'scale(1)',
                    }}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: selected ? cat.color + '22' : cat.color + '0D',
                      transition: 'all 0.15s',
                    }}>
                      <Icon size={18} style={{ color: cat.color }} />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 600, color: selected ? cat.color : 'var(--text-light)' }}>
                      {catLabel(cat)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Description + Date */}
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={addDesc}
                onChange={e => setAddDesc(e.target.value)}
                placeholder={lang === 'ar' ? 'وصف (اختياري)' : 'Description (optional)'}
                style={{
                  flex: 1, padding: '11px 14px', borderRadius: 10,
                  border: '1px solid var(--border-light)', background: 'var(--bg)',
                  fontSize: 13, color: 'var(--text)', outline: 'none', boxSizing: 'border-box',
                }}
              />
              <input
                type="date"
                value={addDate}
                onChange={e => setAddDate(e.target.value)}
                style={{
                  width: 130, padding: '11px 10px', borderRadius: 10,
                  border: '1px solid var(--border-light)', background: 'var(--bg)',
                  fontSize: 12, color: 'var(--text)', outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
