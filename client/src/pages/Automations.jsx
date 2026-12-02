import { useState, useEffect, useCallback, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { timeAgo } from '../utils/constants';
import {
  Zap, UserPlus, AlertTriangle, CalendarClock, BarChart3,
  Shuffle, MessageSquare, UserX, CheckCircle2, Play,
  Activity, ChevronDown, ChevronUp, RefreshCw, TrendingUp, Clock
} from 'lucide-react';

const fmt = new Intl.NumberFormat('en-US');

function ToggleSwitch({ checked, onChange, disabled }) {
  return (
    <button
      onClick={() => !disabled && onChange(!checked)}
      style={{
        width: 48, height: 26, borderRadius: 13, border: 'none',
        background: checked ? '#22c55e' : '#d1d5db',
        position: 'relative', cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 0.2s', flexShrink: 0,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <span style={{
        position: 'absolute', top: 2,
        left: checked ? 24 : 2,
        width: 22, height: 22, borderRadius: 11,
        background: '#fff',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        transition: 'left 0.2s',
      }} />
    </button>
  );
}

const RULE_META = {
  auto_followup_new: {
    icon: UserPlus, color: '#6366f1',
    descAr: 'إنشاء متابعة تلقائية للعملاء الجدد بعد {v} يوم',
    descEn: 'Auto-create follow-up for new clients after {v} days',
    configFields: [{ key: 'days_after', labelAr: 'عدد الأيام بعد الإنشاء', labelEn: 'Days after creation', type: 'number', min: 1, max: 30 }],
  },
  payment_overdue: {
    icon: AlertTriangle, color: '#f59e0b',
    descAr: 'تنبيه عند تأخر دفع العميل أكثر من {v} يوم',
    descEn: 'Alert when client payment is overdue by {v} days',
    configFields: [{ key: 'days_overdue', labelAr: 'عدد أيام التأخير', labelEn: 'Days overdue', type: 'number', min: 1, max: 60 }],
  },
  submission_reminder: {
    icon: CalendarClock, color: '#3b82f6',
    descAr: 'تذكير قبل موعد التسليم بـ {v} يوم',
    descEn: 'Reminder {v} days before submission date',
    configFields: [{ key: 'days_before', labelAr: 'أيام قبل الموعد', labelEn: 'Days before', type: 'number', min: 1, max: 30 }],
  },
  daily_summary: {
    icon: BarChart3, color: '#10b981',
    descAr: 'إرسال تقرير يومي بالإحصائيات في جروب الفريق',
    descEn: 'Send daily stats report to team group',
    configFields: [{ key: 'hour', labelAr: 'ساعة الإرسال (UTC)', labelEn: 'Send hour (UTC)', type: 'number', min: 0, max: 23 }],
  },
  auto_assign: {
    icon: Shuffle, color: '#8b5cf6',
    descAr: 'توزيع العملاء الجدد تلقائياً على فريق المبيعات',
    descEn: 'Auto-assign new clients to sales team',
    configFields: [{ key: 'method', labelAr: 'طريقة التوزيع', labelEn: 'Assignment method', type: 'select', options: [{ value: 'round_robin', labelAr: 'بالتناوب', labelEn: 'Round Robin' }] }],
  },
  welcome_message: {
    icon: MessageSquare, color: '#06b6d4',
    descAr: 'إرسال رسالة ترحيب تلقائية للموظفين الجدد',
    descEn: 'Auto-send welcome message to new employees',
    configFields: [],
  },
  inactive_client: {
    icon: UserX, color: '#ef4444',
    descAr: 'تنبيه عند عدم تحديث بيانات العميل لأكثر من {v} يوم',
    descEn: 'Alert when client data not updated for {v} days',
    configFields: [{ key: 'days_inactive', labelAr: 'أيام عدم النشاط', labelEn: 'Days inactive', type: 'number', min: 3, max: 60 }],
  },
  followup_completion: {
    icon: CheckCircle2, color: '#14b8a6',
    descAr: 'تنبيه الموظفين بالمتابعات غير المكتملة',
    descEn: 'Alert employees about incomplete follow-ups',
    configFields: [{ key: 'alert_hour', labelAr: 'ساعة التنبيه (UTC)', labelEn: 'Alert hour (UTC)', type: 'number', min: 0, max: 23 }],
  },
};

function getDesc(type, config, lang) {
  const meta = RULE_META[type];
  if (!meta) return '';
  const tpl = lang === 'ar' ? meta.descAr : meta.descEn;
  const field = meta.configFields[0];
  if (!field) return tpl;
  const v = config?.[field.key] ?? '';
  return tpl.replace('{v}', v);
}

export default function Automations() {
  const { lang, isRTL } = useLanguage();
  const [rules, setRules] = useState([]);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ total_runs_today: 0, rules_active: 0, last_run_at: null });
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [runningId, setRunningId] = useState(null);
  const [toast, setToast] = useState(null);
  const saveTimers = useRef({});

  const loadAll = useCallback(async () => {
    try {
      const [rulesData, logsData, statsData] = await Promise.all([
        api.get('/automations'),
        api.get('/automations/logs'),
        api.get('/automations/stats'),
      ]);
      setRules(rulesData.rules || []);
      setLogs(logsData.logs || []);
      setStats(statsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  async function toggleRule(id) {
    try {
      setRules(prev => prev.map(r => r.id === id ? { ...r, is_active: !r.is_active } : r));
      await api.put(`/automations/${id}/toggle`);
      const s = await api.get('/automations/stats');
      setStats(s);
    } catch (err) {
      console.error(err);
      setRules(prev => prev.map(r => r.id === id ? { ...r, is_active: !r.is_active } : r));
    }
  }

  function updateConfig(id, key, value) {
    setRules(prev => prev.map(r => {
      if (r.id !== id) return r;
      const newConfig = { ...r.config, [key]: value };
      return { ...r, config: newConfig };
    }));
    if (saveTimers.current[id]) clearTimeout(saveTimers.current[id]);
    saveTimers.current[id] = setTimeout(async () => {
      try {
        const rule = rules.find(r => r.id === id);
        const cfg = { ...rule?.config, [key]: value };
        await api.put(`/automations/${id}/config`, { config: cfg });
        showToast(lang === 'ar' ? 'تم الحفظ' : 'Saved');
      } catch (err) {
        console.error(err);
      }
    }, 800);
  }

  async function runManual(id) {
    setRunningId(id);
    try {
      const res = await api.post(`/automations/run/${id}`);
      showToast(lang === 'ar' ? `تم التنفيذ — ${res.actions_taken || 0} إجراء` : `Executed — ${res.actions_taken || 0} actions`);
      loadAll();
    } catch (err) {
      showToast(lang === 'ar' ? 'خطأ في التنفيذ' : 'Execution error');
    } finally {
      setRunningId(null);
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
        <RefreshCw size={28} style={{ animation: 'spin 1s linear infinite', color: 'var(--primary)' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const statCards = [
    { icon: Zap, color: '#6366f1', value: fmt.format(stats.rules_active || 0), labelAr: 'القواعد النشطة', labelEn: 'Active Rules' },
    { icon: Activity, color: '#10b981', value: fmt.format(stats.total_runs_today || 0), labelAr: 'تم التنفيذ اليوم', labelEn: 'Executed Today' },
    { icon: Clock, color: '#f59e0b', value: stats.last_run_at ? timeAgo(stats.last_run_at, lang) : (lang === 'ar' ? 'لم يتم بعد' : 'Not yet'), labelAr: 'آخر تنفيذ', labelEn: 'Last Run' },
    { icon: TrendingUp, color: '#3b82f6', value: '100%', labelAr: 'معدل النجاح', labelEn: 'Success Rate' },
  ];

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)',
          background: '#1e293b', color: '#fff', padding: '10px 24px', borderRadius: 10,
          fontSize: 14, fontWeight: 600, zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          animation: 'fadeIn 0.3s ease',
        }}>
          {toast}
        </div>
      )}
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateX(-50%) translateY(-10px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        .auto-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,0.08) !important; transform: translateY(-1px); }
        .auto-card { transition: box-shadow 0.2s, transform 0.2s; }
        .run-btn:hover { background: var(--primary) !important; color: #fff !important; }
      `}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={22} color="#fff" />
          </div>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
              {lang === 'ar' ? 'الأتمتة' : 'Automation'}
            </h2>
            <p style={{ fontSize: 12, color: 'var(--text-lighter)', margin: 0 }}>
              {lang === 'ar' ? 'إدارة القواعد التلقائية لتسهيل العمل' : 'Manage automation rules to streamline your workflow'}
            </p>
          </div>
        </div>
        <button onClick={loadAll} className="btn btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--primary)' }}>
          <RefreshCw size={16} />
          {lang === 'ar' ? 'تحديث' : 'Refresh'}
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 24 }}>
        {statCards.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} style={{
              background: 'var(--bg-card)', borderRadius: 12, padding: '16px',
              border: '1px solid var(--border-light)',
              display: 'flex', alignItems: 'center', gap: 12,
              borderInlineStart: `3px solid ${s.color}`,
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 8,
                background: s.color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon size={18} style={{ color: s.color }} />
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', lineHeight: 1.2 }}>{s.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-lighter)', marginTop: 2 }}>{lang === 'ar' ? s.labelAr : s.labelEn}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Rules Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))', gap: 14, marginBottom: 28 }}>
        {rules.map(rule => {
          const meta = RULE_META[rule.type] || { icon: Zap, color: '#6366f1', configFields: [] };
          const Icon = meta.icon;
          const isExpanded = expanded === rule.id;
          const desc = getDesc(rule.type, rule.config, lang);
          const isRunning = runningId === rule.id;

          return (
            <div key={rule.id} className="auto-card" style={{
              background: 'var(--bg-card)', borderRadius: 14,
              border: '1px solid var(--border-light)',
              overflow: 'hidden',
            }}>
              {/* Card Header */}
              <div style={{ padding: '16px 18px', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 10, flexShrink: 0,
                  background: meta.color + '12',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  position: 'relative',
                }}>
                  <Icon size={20} style={{ color: meta.color }} />
                  <span style={{
                    position: 'absolute', top: -2, [isRTL ? 'left' : 'right']: -2,
                    width: 10, height: 10, borderRadius: 5,
                    background: rule.is_active ? '#22c55e' : '#d1d5db',
                    border: '2px solid var(--bg-card)',
                    animation: rule.is_active ? 'pulse 2s ease-in-out infinite' : 'none',
                  }} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', margin: 0 }}>
                      {lang === 'ar' ? rule.name_ar : rule.name}
                    </h4>
                    <ToggleSwitch checked={rule.is_active} onChange={() => toggleRule(rule.id)} />
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-light)', margin: '4px 0 0', lineHeight: 1.5 }}>{desc}</p>
                </div>
              </div>

              {/* Card Actions */}
              <div style={{
                padding: '8px 18px', borderTop: '1px solid var(--border-light)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: 'rgba(0,0,0,0.015)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {rule.is_active && (
                    <button
                      className="run-btn"
                      onClick={() => runManual(rule.id)}
                      disabled={isRunning}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 6,
                        border: '1px solid var(--primary)', background: 'transparent',
                        color: 'var(--primary)', cursor: isRunning ? 'wait' : 'pointer',
                        opacity: isRunning ? 0.6 : 1,
                      }}
                    >
                      {isRunning ? <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Play size={13} />}
                      {lang === 'ar' ? 'تشغيل' : 'Run'}
                    </button>
                  )}
                  {rule.total_runs > 0 && (
                    <span style={{
                      fontSize: 11, color: 'var(--text-lighter)', background: 'var(--border-light)',
                      padding: '2px 8px', borderRadius: 10,
                    }}>
                      {fmt.format(rule.total_runs)} {lang === 'ar' ? 'مرة' : 'runs'}
                    </span>
                  )}
                </div>
                {meta.configFields.length > 0 && (
                  <button
                    onClick={() => setExpanded(isExpanded ? null : rule.id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 4,
                      fontSize: 12, color: 'var(--text-lighter)', background: 'none', border: 'none',
                      cursor: 'pointer', padding: '4px 0',
                    }}
                  >
                    {lang === 'ar' ? 'الإعدادات' : 'Settings'}
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                )}
              </div>

              {/* Config Panel */}
              {isExpanded && meta.configFields.length > 0 && (
                <div style={{
                  padding: '14px 18px', borderTop: '1px solid var(--border-light)',
                  background: 'rgba(99,102,241,0.03)',
                }}>
                  {meta.configFields.map(field => (
                    <div key={field.key} style={{ marginBottom: 10 }}>
                      <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-light)', display: 'block', marginBottom: 4 }}>
                        {lang === 'ar' ? field.labelAr : field.labelEn}
                      </label>
                      {field.type === 'number' ? (
                        <input
                          type="number"
                          value={rule.config?.[field.key] ?? ''}
                          min={field.min}
                          max={field.max}
                          onChange={e => updateConfig(rule.id, field.key, parseInt(e.target.value) || 0)}
                          style={{
                            width: '100%', padding: '8px 12px', borderRadius: 8,
                            border: '1px solid var(--border-light)', background: 'var(--bg-card)',
                            fontSize: 14, color: 'var(--text)', outline: 'none',
                          }}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          value={rule.config?.[field.key] ?? ''}
                          onChange={e => updateConfig(rule.id, field.key, e.target.value)}
                          style={{
                            width: '100%', padding: '8px 12px', borderRadius: 8,
                            border: '1px solid var(--border-light)', background: 'var(--bg-card)',
                            fontSize: 14, color: 'var(--text)', outline: 'none',
                          }}
                        >
                          {field.options.map(opt => (
                            <option key={opt.value} value={opt.value}>{lang === 'ar' ? opt.labelAr : opt.labelEn}</option>
                          ))}
                        </select>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Activity Log */}
      <div style={{
        background: 'var(--bg-card)', borderRadius: 14,
        border: '1px solid var(--border-light)', overflow: 'hidden',
      }}>
        <div style={{
          padding: '14px 18px', borderBottom: '1px solid var(--border-light)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <Activity size={18} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', margin: 0 }}>
            {lang === 'ar' ? 'سجل النشاط' : 'Activity Log'}
          </h3>
        </div>

        {logs.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-lighter)' }}>
            <Activity size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
            <p style={{ fontSize: 14, margin: 0 }}>{lang === 'ar' ? 'لا توجد سجلات بعد' : 'No activity yet'}</p>
          </div>
        ) : (
          <div style={{ maxHeight: 360, overflow: 'auto' }}>
            {logs.map((log, i) => {
              const meta = RULE_META[log.rule_type] || { icon: Zap, color: '#6366f1' };
              const LogIcon = meta.icon;
              return (
                <div key={log.id || i} style={{
                  padding: '10px 18px', borderBottom: '1px solid var(--border-light)',
                  display: 'flex', alignItems: 'center', gap: 10,
                  fontSize: 13,
                }}>
                  <div style={{
                    width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                    background: meta.color + '12',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <LogIcon size={14} style={{ color: meta.color }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontWeight: 600, color: 'var(--text)' }}>
                      {lang === 'ar' ? (log.rule_name_ar || log.rule_name) : (log.rule_name || log.rule_type)}
                    </span>
                    <span style={{ color: 'var(--text-light)', marginInlineStart: 6 }}>{log.action}</span>
                    {log.details && <span style={{ color: 'var(--text-lighter)', marginInlineStart: 4 }}>— {log.details}</span>}
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-lighter)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {timeAgo(log.created_at, lang)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
