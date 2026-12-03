import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import {
  Wallet, TrendingUp, TrendingDown, Plus, Trash2, ChevronDown, ChevronUp,
  UtensilsCrossed, Car, Home, Zap, Phone, ShoppingBag, Heart, GraduationCap,
  Plane, Gift, Briefcase, DollarSign, Building, Coffee, Shirt, Wrench,
  Baby, Dumbbell, Fuel, PiggyBank, CreditCard, ArrowLeft, ArrowRight, X, Check
} from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

const EXPENSE_CATEGORIES = [
  { key: 'food', ar: 'أكل', en: 'Food', icon: UtensilsCrossed, color: '#F97316' },
  { key: 'transport', ar: 'مواصلات', en: 'Transport', icon: Car, color: '#3B82F6' },
  { key: 'rent', ar: 'إيجار', en: 'Rent', icon: Home, color: '#8B5CF6' },
  { key: 'bills', ar: 'فواتير', en: 'Bills', icon: Zap, color: '#EAB308' },
  { key: 'phone', ar: 'تليفون', en: 'Phone', icon: Phone, color: '#06B6D4' },
  { key: 'shopping', ar: 'تسوق', en: 'Shopping', icon: ShoppingBag, color: '#EC4899' },
  { key: 'health', ar: 'صحة', en: 'Health', icon: Heart, color: '#EF4444' },
  { key: 'education', ar: 'تعليم', en: 'Education', icon: GraduationCap, color: '#6366F1' },
  { key: 'travel', ar: 'سفر', en: 'Travel', icon: Plane, color: '#14B8A6' },
  { key: 'gifts', ar: 'هدايا', en: 'Gifts', icon: Gift, color: '#F43F5E' },
  { key: 'clothes', ar: 'ملابس', en: 'Clothes', icon: Shirt, color: '#A855F7' },
  { key: 'coffee', ar: 'مشروبات', en: 'Drinks', icon: Coffee, color: '#78350F' },
  { key: 'gym', ar: 'رياضة', en: 'Gym', icon: Dumbbell, color: '#059669' },
  { key: 'fuel', ar: 'بنزين', en: 'Fuel', icon: Fuel, color: '#D97706' },
  { key: 'baby', ar: 'أطفال', en: 'Kids', icon: Baby, color: '#FB923C' },
  { key: 'maintenance', ar: 'صيانة', en: 'Maintenance', icon: Wrench, color: '#64748B' },
  { key: 'other_expense', ar: 'أخرى', en: 'Other', icon: CreditCard, color: '#94A3B8' },
];

const INCOME_CATEGORIES = [
  { key: 'salary', ar: 'مرتب', en: 'Salary', icon: Briefcase, color: '#22C55E' },
  { key: 'business', ar: 'بيزنس', en: 'Business', icon: Building, color: '#3B82F6' },
  { key: 'freelance', ar: 'فريلانس', en: 'Freelance', icon: DollarSign, color: '#8B5CF6' },
  { key: 'investment', ar: 'استثمار', en: 'Investment', icon: TrendingUp, color: '#14B8A6' },
  { key: 'gift_income', ar: 'هدية', en: 'Gift', icon: Gift, color: '#F43F5E' },
  { key: 'savings', ar: 'مدخرات', en: 'Savings', icon: PiggyBank, color: '#EAB308' },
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
      {/* Balance Card */}
      <div style={{
        background: 'linear-gradient(135deg, #1E293B 0%, #334155 50%, #1E293B 100%)',
        borderRadius: 20, padding: '24px 20px', marginBottom: 20,
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
        border: '1px solid rgba(255,255,255,0.08)',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', top: -40, right: -40, width: 120, height: 120, borderRadius: '50%', background: 'rgba(99,102,241,0.1)' }} />
        <div style={{ position: 'absolute', bottom: -20, left: -20, width: 80, height: 80, borderRadius: '50%', background: 'rgba(34,197,94,0.08)' }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={20} style={{ color: '#94A3B8' }} />
            <span style={{ color: '#94A3B8', fontSize: 13, fontWeight: 600 }}>
              {lang === 'ar' ? 'الرصيد المتبقي' : 'Balance'}
            </span>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: 24, position: 'relative' }}>
          <div style={{
            fontSize: 36, fontWeight: 800, letterSpacing: '-0.02em',
            color: balance >= 0 ? '#4ADE80' : '#F87171',
            fontFamily: 'system-ui',
          }}>
            {fmt(balance)} <span style={{ fontSize: 14, fontWeight: 600, opacity: 0.7 }}>{lang === 'ar' ? 'ج.م' : 'EGP'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{
            flex: 1, background: 'rgba(34,197,94,0.1)', borderRadius: 14, padding: '14px 16px',
            border: '1px solid rgba(34,197,94,0.15)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <TrendingUp size={14} style={{ color: '#4ADE80' }} />
              <span style={{ color: '#4ADE80', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                {lang === 'ar' ? 'دخل' : 'Income'}
              </span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', fontFamily: 'system-ui' }}>
              {fmt(income)}
            </div>
          </div>
          <div style={{
            flex: 1, background: 'rgba(239,68,68,0.1)', borderRadius: 14, padding: '14px 16px',
            border: '1px solid rgba(239,68,68,0.15)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <TrendingDown size={14} style={{ color: '#F87171' }} />
              <span style={{ color: '#F87171', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                {lang === 'ar' ? 'مصروفات' : 'Expenses'}
              </span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', fontFamily: 'system-ui' }}>
              {fmt(expense)}
            </div>
          </div>
        </div>
      </div>

      {/* Month Selector */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'var(--card-bg)', borderRadius: 14, padding: '10px 16px', marginBottom: 16,
        border: '1px solid var(--border-light)',
      }}>
        <button onClick={() => changeMonth(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: 'var(--primary)', display: 'flex' }}>
          {isRTL ? <ArrowRight size={20} /> : <ArrowLeft size={20} />}
        </button>
        <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{monthLabel}</span>
        <button onClick={() => changeMonth(1)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: 'var(--primary)', display: 'flex' }}>
          {isRTL ? <ArrowLeft size={20} /> : <ArrowRight size={20} />}
        </button>
      </div>

      {/* Category Breakdown */}
      {summary?.byCategory?.length > 0 && (
        <div style={{
          background: 'var(--card-bg)', borderRadius: 16, padding: 16, marginBottom: 16,
          border: '1px solid var(--border-light)',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 12 }}>
            {lang === 'ar' ? 'التصنيفات' : 'Categories'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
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
                    padding: '8px 12px', borderRadius: 12, border: 'none', cursor: 'pointer',
                    background: isActive ? cat.color + '22' : 'var(--bg)',
                    outline: isActive ? `2px solid ${cat.color}` : '1px solid var(--border-light)',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{
                    width: 28, height: 28, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: cat.color + '18',
                  }}>
                    <Icon size={14} style={{ color: cat.color }} />
                  </div>
                  <div style={{ textAlign: isRTL ? 'right' : 'left' }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text)' }}>{catLabel(cat)}</div>
                    <div style={{ fontSize: 11, color: item.type === 'income' ? '#22C55E' : '#EF4444', fontWeight: 700, fontFamily: 'system-ui' }}>
                      {fmt(item.total)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          {categoryFilter && (
            <button onClick={() => setCategoryFilter(null)} style={{
              marginTop: 10, background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--primary)', fontSize: 12, fontWeight: 600,
            }}>
              {lang === 'ar' ? 'عرض الكل' : 'Show all'}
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
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)', fontSize: 14 }}>
          {lang === 'ar' ? 'لا توجد حركات هذا الشهر' : 'No entries this month'}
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
              background: 'var(--card-bg)', borderRadius: 14, marginBottom: 10,
              border: '1px solid var(--border-light)', overflow: 'hidden',
            }}>
              <button
                onClick={() => setExpandedDay(isExpanded ? null : day)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '14px 16px', background: 'none', border: 'none', cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {isExpanded ? <ChevronUp size={16} style={{ color: 'var(--text-light)' }} /> : <ChevronDown size={16} style={{ color: 'var(--text-light)' }} />}
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{dayLabel}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-lighter)', background: 'var(--bg)', padding: '2px 8px', borderRadius: 20 }}>
                    {dayEntries.length}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 12, fontSize: 12, fontWeight: 700, fontFamily: 'system-ui' }}>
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
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '12px 16px', borderBottom: '1px solid var(--border-light)',
                      }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: cat.color + '15', flexShrink: 0,
                        }}>
                          <Icon size={18} style={{ color: cat.color }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{catLabel(cat)}</div>
                          {entry.description && (
                            <div style={{ fontSize: 11, color: 'var(--text-lighter)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {entry.description}
                            </div>
                          )}
                        </div>
                        <div style={{
                          fontSize: 14, fontWeight: 700, fontFamily: 'system-ui',
                          color: entry.type === 'income' ? '#22C55E' : '#EF4444',
                        }}>
                          {entry.type === 'income' ? '+' : '-'}{fmt(entry.amount)}
                        </div>
                        <button onClick={() => handleDelete(entry.id)} style={{
                          background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                          color: 'var(--text-lighter)', opacity: 0.5,
                        }}>
                          <Trash2 size={14} />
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
          right: 20, width: 56, height: 56, borderRadius: 16,
          background: 'linear-gradient(135deg, var(--primary) 0%, #6366F1 100%)',
          color: '#fff', border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 6px 24px rgba(99,102,241,0.4)',
          zIndex: 50, transition: 'transform 0.2s',
        }}
      >
        <Plus size={26} />
      </button>

      {/* Add Entry Modal - Full Screen */}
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
            padding: '12px 16px', borderBottom: '1px solid var(--border-light)',
            position: 'sticky', top: 0, background: 'var(--card-bg)', zIndex: 10,
            paddingTop: 'max(12px, env(safe-area-inset-top, 0px))',
          }}>
            <button onClick={() => setShowAdd(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-light)', padding: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
              <X size={20} />
              <span style={{ fontSize: 14, fontWeight: 600 }}>{lang === 'ar' ? 'إلغاء' : 'Cancel'}</span>
            </button>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
              {lang === 'ar' ? 'إضافة حركة' : 'Add Entry'}
            </h3>
            <div style={{ width: 70 }} />
          </div>

          <div style={{ padding: '12px 16px', flex: 1 }}>
            {/* Type Toggle */}
            <div style={{
              display: 'flex', background: 'var(--bg)', borderRadius: 10, padding: 3, marginBottom: 12,
            }}>
              {[
                { type: 'expense', label: lang === 'ar' ? 'مصروف' : 'Expense', color: '#EF4444' },
                { type: 'income', label: lang === 'ar' ? 'دخل' : 'Income', color: '#22C55E' },
              ].map(t => (
                <button
                  key={t.type}
                  onClick={() => { setAddType(t.type); setAddCategory(''); }}
                  style={{
                    flex: 1, padding: '8px 0', borderRadius: 8, border: 'none', cursor: 'pointer',
                    fontWeight: 700, fontSize: 13, transition: 'all 0.2s',
                    background: addType === t.type ? t.color + '15' : 'transparent',
                    color: addType === t.type ? t.color : 'var(--text-lighter)',
                    outline: addType === t.type ? `2px solid ${t.color}40` : 'none',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Category Grid - Compact 5 columns */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, marginBottom: 12,
            }}>
              {categories.map(cat => {
                const Icon = cat.icon;
                const selected = addCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    onClick={() => setAddCategory(cat.key)}
                    style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                      padding: '8px 2px', borderRadius: 10, border: 'none', cursor: 'pointer',
                      background: selected ? cat.color + '18' : 'var(--bg)',
                      outline: selected ? `2px solid ${cat.color}` : '1px solid var(--border-light)',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{
                      width: 30, height: 30, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: selected ? cat.color + '25' : cat.color + '10',
                    }}>
                      <Icon size={15} style={{ color: cat.color }} />
                    </div>
                    <span style={{ fontSize: 9, fontWeight: 600, color: selected ? cat.color : 'var(--text-light)', lineHeight: 1.2 }}>
                      {catLabel(cat)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Amount + Description row */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <input
                  type="text"
                  inputMode="decimal"
                  value={addAmount ? fmt(parseFloat(addAmount)) : ''}
                  onChange={e => {
                    const raw = e.target.value.replace(/[^0-9.]/g, '');
                    setAddAmount(raw);
                  }}
                  placeholder={lang === 'ar' ? 'المبلغ' : 'Amount'}
                  dir="ltr"
                  style={{
                    width: '100%', padding: '12px 40px 12px 12px', borderRadius: 10,
                    border: '1px solid var(--border-light)', background: 'var(--bg)',
                    fontSize: 18, fontWeight: 700, color: 'var(--text)',
                    fontFamily: 'system-ui', outline: 'none', boxSizing: 'border-box',
                    textAlign: 'left',
                  }}
                />
                <span style={{
                  position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                  fontSize: 11, fontWeight: 600, color: 'var(--text-lighter)',
                }}>
                  {lang === 'ar' ? 'ج.م' : 'EGP'}
                </span>
              </div>
              <input
                type="text"
                value={addDesc}
                onChange={e => setAddDesc(e.target.value)}
                placeholder={lang === 'ar' ? 'وصف (اختياري)' : 'Description'}
                style={{
                  flex: 1, padding: '12px', borderRadius: 10,
                  border: '1px solid var(--border-light)', background: 'var(--bg)',
                  fontSize: 13, color: 'var(--text)', outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Date */}
            <div style={{ marginBottom: 14 }}>
              <input
                type="date"
                value={addDate}
                onChange={e => setAddDate(e.target.value)}
                style={{
                  width: '100%', padding: '10px 12px', borderRadius: 10,
                  border: '1px solid var(--border-light)', background: 'var(--bg)',
                  fontSize: 13, color: 'var(--text)', outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Save Button */}
            <button
              onClick={handleAdd}
              disabled={saving || !addCategory || !addAmount}
              style={{
                width: '100%', padding: '14px', borderRadius: 12, border: 'none',
                cursor: saving || !addCategory || !addAmount ? 'not-allowed' : 'pointer',
                background: !addCategory || !addAmount ? 'var(--border-light)'
                  : addType === 'expense'
                    ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
                    : 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)',
                color: !addCategory || !addAmount ? 'var(--text-lighter)' : '#fff',
                fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: !addCategory || !addAmount ? 'none' : '0 4px 16px rgba(0,0,0,0.15)',
                opacity: saving ? 0.6 : 1,
                marginBottom: 'env(safe-area-inset-bottom, 0px)',
              }}
            >
              <Check size={18} />
              {saving ? (lang === 'ar' ? 'جاري الحفظ...' : 'Saving...') : (lang === 'ar' ? 'حفظ' : 'Save')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
