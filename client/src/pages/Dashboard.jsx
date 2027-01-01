import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useYear } from '../contexts/YearContext';
import { api } from '../utils/api';
import { getGreeting, getStatusLabel, formatMoney, timeAgo } from '../utils/constants';
import { Users, CalendarClock, DollarSign, TrendingUp, Plus, CheckCircle, Clock, AlertTriangle, UserCheck, BarChart3, MapPin, PieChart, XCircle, ChevronDown, ChevronUp, Trophy, Star, Award, Flame } from 'lucide-react';
import PhoneActions, { toEnglishNumerals } from '../components/PhoneActions';

function CelebrationConfetti({ onDone }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = [
      '#D4A517', '#F5D060', '#FFD700', '#FFA500',
      '#ff3b30', '#ff6b6b', '#A78BFA', '#C4B5FD',
      '#34D399', '#6EE7B7', '#60A5FA', '#F472B6',
      '#FBBF24', '#E879F9', '#fff', '#38BDF8',
    ];

    const shapes = [];
    const totalPieces = 180;

    for (let i = 0; i < totalPieces; i++) {
      const isStarShape = Math.random() < 0.25;
      shapes.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.6,
        w: isStarShape ? 0 : 4 + Math.random() * 8,
        h: isStarShape ? 0 : 8 + Math.random() * 14,
        r: isStarShape ? 4 + Math.random() * 5 : 0,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 5,
        swing: Math.random() * Math.PI * 2,
        swingSpeed: 0.02 + Math.random() * 0.04,
        isStar: isStarShape,
        opacity: 1,
      });
    }

    for (let i = 0; i < 30; i++) {
      shapes.push({
        x: Math.random() * canvas.width,
        y: -10 - Math.random() * canvas.height * 0.3,
        w: 2 + Math.random() * 3,
        h: 2 + Math.random() * 3,
        r: 0,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: 0,
        rotSpeed: 0,
        vx: (Math.random() - 0.5) * 2,
        vy: 1 + Math.random() * 2,
        swing: Math.random() * Math.PI * 2,
        swingSpeed: 0.01 + Math.random() * 0.02,
        isStar: false,
        isDot: true,
        opacity: 0.7 + Math.random() * 0.3,
      });
    }

    function drawStar(cx, cy, r, rot, color, alpha) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const method = i === 0 ? 'moveTo' : 'lineTo';
        ctx[method](Math.cos(angle) * r, Math.sin(angle) * r);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }

    let startTime = Date.now();
    let animId;

    function animate() {
      const elapsed = Date.now() - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let allDone = true;
      const fadeStart = 1600;

      for (const p of shapes) {
        p.swing += p.swingSpeed;
        p.x += p.vx + Math.sin(p.swing) * 1.5;
        p.y += p.vy;
        p.rotation += p.rotSpeed;

        if (elapsed > fadeStart) {
          p.opacity = Math.max(0, 1 - (elapsed - fadeStart) / 800);
        }

        if (p.y < canvas.height + 40 && p.opacity > 0) {
          allDone = false;
          if (p.isStar) {
            drawStar(p.x, p.y, p.r, p.rotation, p.color, p.opacity);
          } else if (p.isDot) {
            ctx.globalAlpha = p.opacity;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.w, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
          } else {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = p.opacity;
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
          }
        }
      }

      ctx.globalAlpha = 1;

      if (allDone || elapsed > 2800) {
        cancelAnimationFrame(animId);
        if (onDone) onDone();
        return;
      }
      animId = requestAnimationFrame(animate);
    }

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [onDone]);

  return (
    <canvas ref={canvasRef} style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      zIndex: 9999, pointerEvents: 'none',
    }} />
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { onlineUsers, followupAlarms, dataVersion } = useSocket();
  const { t, lang, isRTL } = useLanguage();
  const { selectedYear } = useYear();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [todayFollowups, setTodayFollowups] = useState([]);
  const [teamStatus, setTeamStatus] = useState([]);
  const [dashStats, setDashStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFollowupDetails, setShowFollowupDetails] = useState(false);
  const [selectedDashEmployee, setSelectedDashEmployee] = useState(null);
  const [topPerformers, setTopPerformers] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const confettiTriggered = useRef(false);

  useEffect(() => {
    loadData();
  }, [dataVersion, selectedYear]);

  async function loadData() {
    try {
      const [statsData, followupsData] = await Promise.all([
        api.get(`/clients/stats?year=${selectedYear}`),
        api.get('/clients/today-followups'),
      ]);
      setStats(statsData.stats);
      setTodayFollowups(followupsData.followups);

      try {
        const perfData = await api.get('/users/top-performers');
        setTopPerformers(perfData);
      } catch {}

      if (user.role === 'owner') {
        const [teamData, dashData] = await Promise.all([
          api.get('/users'),
          api.get(`/accounts/dashboard-stats?year=${selectedYear}`),
        ]);
        const employees = teamData.users.filter(u => u.role !== 'owner');
        const withStats = await Promise.all(employees.map(async emp => {
          const s = await api.get(`/users/${emp.id}/stats`);
          return { ...emp, stats: s.stats };
        }));
        setTeamStatus(withStats);
        setDashStats(dashData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function completeFollowup(id) {
    try {
      await api.patch(`/followups/${id}`, { is_completed: true });
      if (user.role === 'owner') {
        setTodayFollowups(prev => prev.map(f => f.id === id ? { ...f, is_completed: true } : f));
      } else {
        setTodayFollowups(prev => prev.filter(f => f.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{t('loading')}</div>;

  const roleLabel = (role) => role === 'moderator' ? t('moderator') : t('sales');

  const STATUS_COLORS = {
    new: '#6366f1', contacted: '#8b5cf6', interested: '#06b6d4',
    negotiating: '#f59e0b', booked: '#22c55e', paid: '#10b981',
    completed: '#4CAF7D', cancelled: '#ef4444', lost: '#94a3b8',
  };

  return (
    <div>
      <div style={{ marginBottom: 24, overflow: 'hidden' }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, wordBreak: 'break-word' }}>{getGreeting(lang)}{lang === 'ar' ? '، ' : ', '}{user.name}</h2>
        <p style={{ color: 'var(--text-light)', fontSize: 13 }}>
          {user.role === 'owner' ? t('company_overview') : t('your_summary')}
        </p>
      </div>

      {todayFollowups.length > 0 && (() => {
        const pending = todayFollowups.filter(f => !f.is_completed);
        const completed = todayFollowups.filter(f => f.is_completed);
        const groups = {};
        todayFollowups.forEach(f => {
          const key = f.user_id || 'unknown';
          if (!groups[key]) {
            groups[key] = { userId: f.user_id, name: f.assigned_to_name || '—', avatarColor: f.avatar_color || '#4F7CAC', total: 0, done: 0 };
          }
          groups[key].total++;
          if (f.is_completed) groups[key].done++;
        });
        const empList = Object.values(groups).sort((a, b) => b.total - a.total);

        return (
          <div style={{
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
            borderRadius: 16,
            padding: '14px 16px',
            marginBottom: 16,
            boxShadow: '0 4px 20px rgba(15, 52, 96, 0.25)',
            overflow: 'hidden',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: user.role === 'owner' && empList.length > 0 ? 12 : 0 }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: 'rgba(255, 255, 255, 0.12)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <CalendarClock size={18} color="#e0e0e0" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>
                  {new Intl.NumberFormat('en-US').format(todayFollowups.length)}
                  <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.7, marginInlineStart: 4 }}>
                    {lang === 'ar' ? 'متابعة اليوم' : 'follow-ups today'}
                  </span>
                </div>
                {completed.length > 0 && (
                  <div style={{ fontSize: 11, color: '#4ade80', fontWeight: 600, marginTop: 2 }}>
                    <CheckCircle size={11} style={{ verticalAlign: 'middle', marginInlineEnd: 3 }} />
                    {lang === 'ar'
                      ? `تم التواصل مع ${new Intl.NumberFormat('en-US').format(completed.length)} من ${new Intl.NumberFormat('en-US').format(todayFollowups.length)}`
                      : `${new Intl.NumberFormat('en-US').format(completed.length)} of ${new Intl.NumberFormat('en-US').format(todayFollowups.length)} done`
                    }
                  </div>
                )}
              </div>
            </div>

            {user.role === 'owner' && empList.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {empList.map(emp => {
                  const initials = (emp.name || '').split(' ').map(w => w[0]).join('').slice(0, 2);
                  const isSelected = selectedDashEmployee === emp.userId;
                  const remaining = emp.total - emp.done;
                  const progressPct = emp.total > 0 ? (emp.done / emp.total) * 100 : 0;
                  return (
                    <button key={emp.userId}
                      onClick={() => { setSelectedDashEmployee(isSelected ? null : emp.userId); setShowFollowupDetails(true); }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                        padding: '8px 10px', borderRadius: 10, cursor: 'pointer',
                        background: isSelected ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)',
                        border: isSelected ? '1.5px solid rgba(255,255,255,0.35)' : '1.5px solid rgba(255,255,255,0.08)',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <div style={{
                        width: 28, height: 28, borderRadius: 8, background: emp.avatarColor,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#fff', fontSize: 10, fontWeight: 700, flexShrink: 0,
                      }}>{initials}</div>
                      <div style={{ flex: 1, minWidth: 0, textAlign: 'start' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>{emp.name}</span>
                          <span style={{ fontSize: 11, fontWeight: 700, color: remaining === 0 ? '#4ade80' : '#fff', flexShrink: 0 }}>
                            {emp.done > 0 && <span style={{ color: '#4ade80' }}>{new Intl.NumberFormat('en-US').format(emp.done)}</span>}
                            {emp.done > 0 && <span style={{ color: 'rgba(255,255,255,0.4)' }}>/</span>}
                            {new Intl.NumberFormat('en-US').format(emp.total)}
                          </span>
                        </div>
                        <div style={{
                          height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.1)',
                          marginTop: 4, overflow: 'hidden',
                        }}>
                          <div style={{
                            height: '100%', borderRadius: 2,
                            background: progressPct === 100 ? '#4ade80' : progressPct > 0 ? '#60a5fa' : 'transparent',
                            width: `${progressPct}%`,
                            transition: 'width 0.5s ease',
                          }} />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/clients')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: 'var(--primary-lighter)', color: 'var(--primary)' }}><Users size={22} /></div>
          <div className="stat-value">{stats?.total || 0}</div>
          <div className="stat-label">{t('total_clients')}</div>
        </div>
        <div className="stat-card" onClick={() => setShowFollowupDetails(!showFollowupDetails)} style={{ cursor: 'pointer', position: 'relative' }}>
          <div className="stat-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}><CalendarClock size={22} /></div>
          <div className="stat-value">{todayFollowups.length}</div>
          <div className="stat-label">{t('today_followups')}</div>
          {user.role === 'owner' && todayFollowups.length > 0 && (
            <div style={{ position: 'absolute', top: 8, left: 8 }}>
              {showFollowupDetails ? <ChevronUp size={16} color="var(--text-light)" /> : <ChevronDown size={16} color="var(--text-light)" />}
            </div>
          )}
        </div>
        <div className="stat-card" onClick={() => navigate('/accounts')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}><DollarSign size={22} /></div>
          <div className="stat-value">{formatMoney(stats?.revenue?.paid || 0, lang)}</div>
          <div className="stat-label">{t('payments')}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/clients?filter=this_month')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: '#F3E8FF', color: '#7C3AED' }}><TrendingUp size={22} /></div>
          <div className="stat-value">{stats?.this_month || 0}</div>
          <div className="stat-label">{t('this_month_clients')}</div>
        </div>
      </div>

      {/* Follow-up Details Panel - Owner (filtered by employee chip) */}
      {user.role === 'owner' && showFollowupDetails && selectedDashEmployee && todayFollowups.length > 0 && (() => {
        const filtered = todayFollowups.filter(f => !f.is_completed && f.user_id === selectedDashEmployee);
        const empName = filtered[0]?.assigned_to_name || '';
        if (filtered.length === 0) return null;
        return (
          <div className="card" style={{ marginBottom: 20, overflow: 'hidden' }}>
            <div style={{
              padding: '12px 20px',
              background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
                <CalendarClock size={16} color="#e0e0e0" />
                {empName} — {new Intl.NumberFormat('en-US').format(filtered.length)} {lang === 'ar' ? 'متابعة' : 'follow-ups'}
              </h3>
              <button onClick={() => { setSelectedDashEmployee(null); setShowFollowupDetails(false); }} style={{
                background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 6,
                padding: '4px 10px', cursor: 'pointer', color: '#fff', fontSize: 11, fontWeight: 600,
              }}>✕</button>
            </div>
            <div style={{ padding: 0 }}>
              {filtered.map(f => (
                <div key={f.id} onClick={() => navigate(`/clients/${f.client_id}`)} style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px',
                  borderBottom: '1px solid var(--border-light)',
                  cursor: 'pointer', transition: 'background 0.15s',
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{f.client_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>
                      {f.destination && <span><MapPin size={11} style={{ verticalAlign: 'middle' }} /> {f.destination}</span>}
                      {f.reason && <span style={{ marginInlineStart: 8 }}>• {f.reason}</span>}
                    </div>
                    {f.client_phone && (
                      <div style={{ marginTop: 6 }} onClick={e => e.stopPropagation()}>
                        <PhoneActions phone={f.client_phone} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Employee Appreciation - Certificate Cards */}
      {topPerformers && (() => {
        const now = new Date();
        const currentHour = now.getHours();
        const currentDay = now.getDay();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const isLastDayOfMonth = tomorrow.getDate() === 1;
        const isThursday = currentDay === 4;

        const showDay = currentHour >= 17 || currentHour < 8;
        const showWeek = isThursday && currentHour >= 8;
        const showMonth = isLastDayOfMonth;

        const MSGS_DAY = {
          ar: [
            'تميزت اليوم بأدائك الرائع! استمر في هذا الإبداع والتألق',
            'جهدك اليوم يصنع فرقاً حقيقياً في نجاح الشركة',
            'أداؤك اليوم يثبت أنك من أفضل الكفاءات في فريقنا',
            'عمل متميز! أنت فخر بوليڤارد اليوم',
            'بأدائك المميز بتبني نجاح الشركة كل يوم',
            'نفتخر بيك وبأدائك المتميز اليوم',
          ],
          en: [
            'You excelled today! Keep up the creativity and brilliance',
            'Your effort today makes a real difference in our success',
            'Today proves you are among our finest talents',
            'Outstanding work! You are Boulevard\'s pride today',
            'Your performance builds our company\'s success every day',
            'We are proud of your exceptional performance today',
          ],
        };
        const MSGS_WEEK = {
          ar: [
            'أسبوع مليء بالإنجازات! تفانيك يستحق كل التقدير والاحترام',
            'أداؤك هذا الأسبوع استثنائي ومُلهم لكل الفريق',
            'بطل الأسبوع بجدارة واستحقاق! نفتخر بيك في بوليڤارد',
            'أسبوع حافل بالنجاحات بفضل مجهودك المتواصل',
          ],
          en: [
            'A week full of achievements! Your dedication deserves all appreciation',
            'Your performance this week is exceptional and inspiring',
            'Champion of the week deservedly! Boulevard is proud of you',
            'A week of successes thanks to your continuous effort',
          ],
        };
        const MSGS_MONTH = {
          ar: [
            'شهر كامل من التميز والإبداع! أنت قدوة حقيقية للجميع في بوليڤارد',
            'إنجازاتك هذا الشهر تتكلم عن نفسها. ألف مبروك يا بطل!',
            'الموظف المثالي للشهر بجدارة واستحقاق! فخر بوليڤارد للرحلات',
            'أداء استثنائي على مدار الشهر يستحق أعلى درجات التقدير والتكريم',
          ],
          en: [
            'A full month of excellence! A true role model for everyone at Boulevard',
            'Your achievements speak for themselves. Congratulations champion!',
            'Ideal employee of the month deservedly! Boulevard Travels\' pride',
            'Exceptional month-long performance deserving the highest appreciation',
          ],
        };

        const dayOfYear = Math.floor((Date.now() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
        const weekOfYear = Math.floor(dayOfYear / 7);
        const monthIdx = now.getMonth();

        const todayBest = topPerformers.today?.[0];
        const weekBest = topPerformers.week?.[0];
        const monthBest = topPerformers.month?.[0];

        const hasDay = showDay && todayBest && (todayBest.new_clients > 0 || todayBest.followups_done > 0 || todayBest.actions > 0);
        const hasWeek = showWeek && weekBest && (weekBest.new_clients > 0 || weekBest.followups_done > 0);
        const hasMonth = showMonth && monthBest && (monthBest.new_clients > 0 || monthBest.followups_done > 0);

        if (!hasDay && !hasWeek && !hasMonth) return null;

        if (!confettiTriggered.current) {
          const todayKey = 'boulevard_confetti_' + now.toISOString().split('T')[0];
          try {
            if (!localStorage.getItem(todayKey)) {
              localStorage.setItem(todayKey, '1');
              confettiTriggered.current = true;
              setTimeout(() => setShowConfetti(true), 400);
            }
          } catch {}
          confettiTriggered.current = true;
        }

        const CertificateCard = ({ emp, type, title, subtitle, msg, stats, onCelebrate }) => {
          if (!emp) return null;
          const themes = {
            day: {
              bg: 'linear-gradient(160deg, #0F1724 0%, #1B2838 40%, #1E2D42 70%, #162234 100%)',
              accent: '#D4A517', accentLight: '#F5D060', accentDim: 'rgba(212,165,23,0.15)',
              glow: 'rgba(212,165,23,0.08)', borderAccent: 'rgba(212,165,23,0.3)',
              statBg: 'rgba(212,165,23,0.12)', statBorder: 'rgba(212,165,23,0.25)',
            },
            week: {
              bg: 'linear-gradient(160deg, #1A1035 0%, #251A45 40%, #2D1F55 70%, #1E1540 100%)',
              accent: '#A78BFA', accentLight: '#C4B5FD', accentDim: 'rgba(167,139,250,0.15)',
              glow: 'rgba(167,139,250,0.08)', borderAccent: 'rgba(167,139,250,0.3)',
              statBg: 'rgba(167,139,250,0.12)', statBorder: 'rgba(167,139,250,0.25)',
            },
            month: {
              bg: 'linear-gradient(160deg, #0A1A17 0%, #122A22 40%, #163830 70%, #0E2420 100%)',
              accent: '#34D399', accentLight: '#6EE7B7', accentDim: 'rgba(52,211,153,0.15)',
              glow: 'rgba(52,211,153,0.08)', borderAccent: 'rgba(52,211,153,0.3)',
              statBg: 'rgba(52,211,153,0.12)', statBorder: 'rgba(52,211,153,0.25)',
            },
          };
          const th = themes[type];
          const initials = emp.name?.split(' ').map(w => w[0]).join('').slice(0, 2);

          return (
            <div onClick={onCelebrate} style={{
              background: th.bg, borderRadius: 20, position: 'relative', overflow: 'hidden',
              border: `1px solid ${th.borderAccent}`, cursor: 'pointer', userSelect: 'none',
              boxShadow: `0 12px 40px rgba(0,0,0,0.4), inset 0 1px 0 ${th.borderAccent}`,
              transition: 'transform 0.15s',
            }} onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'} onMouseUp={e => e.currentTarget.style.transform = ''}>
              {/* Subtle glow effect at top */}
              <div style={{
                position: 'absolute', top: -60, left: '50%', transform: 'translateX(-50%)',
                width: 200, height: 120, borderRadius: '50%',
                background: `radial-gradient(ellipse, ${th.glow} 0%, transparent 70%)`,
                pointerEvents: 'none',
              }} />

              {/* Inner decorative border */}
              <div style={{
                position: 'absolute', inset: 8, border: `1px solid ${th.borderAccent}`,
                borderRadius: 12, pointerEvents: 'none', opacity: 0.5,
              }} />

              {/* Corner ornaments */}
              {[{t:12,l:12},{b:12,l:12},{b:12,r:12}].map((p,i) => (
                <div key={i} style={{
                  position:'absolute', ...Object.fromEntries(Object.entries(p).map(([k,v])=>[{t:'top',b:'bottom',l:'left',r:'right'}[k],v])),
                  color: th.accent, fontSize: 14, opacity: 0.35, lineHeight: 1,
                }}>✦</div>
              ))}

              {/* Logo badge - top right */}
              <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{
                  width: 44, height: 44, borderRadius: '50%',
                  background: '#ffffff',
                  border: `2px solid ${th.accent}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: `0 3px 14px rgba(0,0,0,0.3), 0 0 20px ${th.glow}`,
                }}>
                  <img src="/logo.png" alt="" loading="eager" decoding="sync" style={{ width: 38, height: 38, objectFit: 'contain', borderRadius: '50%' }} />
                </div>
                <div style={{ display: 'flex', gap: 1, marginTop: 2 }}>
                  <span style={{ fontSize: 9, color: '#D4A517', filter: 'drop-shadow(0 1px 2px rgba(212,165,23,0.6))' }}>★</span>
                  <span style={{ fontSize: 11, color: '#D4A517', filter: 'drop-shadow(0 1px 2px rgba(212,165,23,0.6))', marginTop: -2 }}>★</span>
                  <span style={{ fontSize: 9, color: '#D4A517', filter: 'drop-shadow(0 1px 2px rgba(212,165,23,0.6))' }}>★</span>
                </div>
              </div>

              {/* Medal ribbon - top left */}
              <div style={{ position: 'absolute', top: 0, left: 36, zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <svg width="34" height="74" viewBox="0 0 34 74" fill="none" style={{ filter: 'drop-shadow(0 3px 10px rgba(180,140,20,0.45))' }}>
                  <path d="M6 0H15V44L10.5 39.5L6 44V0Z" fill="#C9951A"/>
                  <path d="M6 0H15V44L10.5 39.5L6 44V0Z" fill="url(#ribbonGold1)"/>
                  <path d="M19 0H28V44L23.5 39.5L19 44V0Z" fill="#E8B931"/>
                  <path d="M19 0H28V44L23.5 39.5L19 44V0Z" fill="url(#ribbonGold2)"/>
                  <circle cx="17" cy="56" r="14" fill="url(#medalGold)"/>
                  <circle cx="17" cy="56" r="11.5" fill="none" stroke="#F5E6A3" strokeWidth="0.8" opacity="0.7"/>
                  <circle cx="17" cy="56" r="13" fill="none" stroke="#C9951A" strokeWidth="0.5" opacity="0.5"/>
                  <text x="17" y="60.5" textAnchor="middle" fill="#FFF8DC" fontSize="13" fontWeight="800" style={{ textShadow: '0 0 6px rgba(255,215,0,0.8)' }}>
                    {type === 'day' ? '★' : type === 'week' ? '♛' : '✦'}
                  </text>
                  <defs>
                    <linearGradient id="ribbonGold1" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8B6914" stopOpacity="0.3"/>
                      <stop offset="40%" stopColor="#FFD700" stopOpacity="0.15"/>
                      <stop offset="100%" stopColor="#8B6914" stopOpacity="0.2"/>
                    </linearGradient>
                    <linearGradient id="ribbonGold2" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#FFD700" stopOpacity="0.1"/>
                      <stop offset="50%" stopColor="#FFF8DC" stopOpacity="0.3"/>
                      <stop offset="100%" stopColor="#DAA520" stopOpacity="0.15"/>
                    </linearGradient>
                    <radialGradient id="medalGold" cx="40%" cy="35%">
                      <stop offset="0%" stopColor="#FFE066"/>
                      <stop offset="40%" stopColor="#D4A517"/>
                      <stop offset="80%" stopColor="#B8860B"/>
                      <stop offset="100%" stopColor="#996515"/>
                    </radialGradient>
                  </defs>
                </svg>
              </div>

              <div style={{ padding: '20px 22px 22px', textAlign: 'center', position: 'relative' }}>

                {/* Certificate header */}
                <div style={{
                  fontSize: 11, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase',
                  color: th.accent, opacity: 0.7, marginBottom: 4,
                  fontFamily: "'Tajawal', 'Cairo', sans-serif",
                }}>
                  {lang === 'ar' ? 'شهادة تقدير' : 'Certificate of Appreciation'}
                </div>

                {/* Decorative top line */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 16 }}>
                  <div style={{ width: 40, height: 1, background: `linear-gradient(90deg, transparent, ${th.accent})` }} />
                  <div style={{ color: th.accent, fontSize: 10, opacity: 0.6 }}>✦</div>
                  <div style={{ width: 40, height: 1, background: `linear-gradient(90deg, ${th.accent}, transparent)` }} />
                </div>

                {/* Photo/Avatar with premium ring */}
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: 14 }}>
                  <div style={{
                    width: 88, height: 88, borderRadius: '50%',
                    background: `conic-gradient(from 0deg, ${th.accent}, ${th.accentLight}, ${th.accent}, ${th.accentDim}, ${th.accent})`,
                    padding: 3, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: `0 0 24px ${th.glow}, 0 4px 12px rgba(0,0,0,0.3)`,
                  }}>
                    {emp.photo ? (
                      <img src={emp.photo} alt={emp.name} style={{
                        width: 82, height: 82, borderRadius: '50%', objectFit: 'cover',
                        border: '2px solid rgba(0,0,0,0.3)',
                      }} />
                    ) : (
                      <div style={{
                        width: 82, height: 82, borderRadius: '50%',
                        background: `linear-gradient(135deg, ${emp.avatar_color || '#6366f1'}, ${emp.avatar_color || '#6366f1'}cc)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#fff', fontSize: 26, fontWeight: 800, letterSpacing: 1,
                        border: '2px solid rgba(0,0,0,0.2)',
                      }}>
                        {initials}
                      </div>
                    )}
                  </div>
                  <div style={{
                    position: 'absolute', bottom: -6, left: '50%', transform: 'translateX(-50%)',
                    fontSize: 22, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.4))',
                  }}>
                    {type === 'day' ? '⭐' : type === 'week' ? '🏆' : '👑'}
                  </div>
                </div>

                {/* Title */}
                <div style={{
                  fontSize: 21, fontWeight: 900, color: th.accent,
                  marginBottom: 2, letterSpacing: 0.3,
                  fontFamily: "'Tajawal', 'Cairo', sans-serif",
                  textShadow: `0 0 20px ${th.glow}`,
                }}>
                  {title}
                </div>

                {/* Decorative separator */}
                <div style={{
                  width: 60, height: 1, margin: '8px auto',
                  background: `linear-gradient(90deg, transparent, ${th.accent}88, transparent)`,
                }} />

                {/* Employee name */}
                <div style={{
                  fontSize: 24, fontWeight: 800, color: '#fff',
                  marginBottom: 6, letterSpacing: 0.3,
                  fontFamily: "'Tajawal', 'Cairo', sans-serif",
                  textShadow: '0 2px 8px rgba(0,0,0,0.3)',
                }}>
                  {emp.name}
                </div>

                {/* Subtitle badge */}
                <div style={{
                  display: 'inline-block',
                  background: th.accentDim,
                  border: `1px solid ${th.borderAccent}`,
                  padding: '4px 16px', borderRadius: 20,
                  fontSize: 12, fontWeight: 700, color: th.accent, marginBottom: 12,
                }}>
                  {subtitle}
                </div>

                {/* Motivational text */}
                <div style={{
                  fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 1.7,
                  padding: '10px 14px',
                  background: 'rgba(255,255,255,0.04)',
                  borderRadius: 10, marginBottom: 16,
                  border: '1px solid rgba(255,255,255,0.06)',
                  fontStyle: 'italic',
                }}>
                  &ldquo;{msg}&rdquo;
                </div>

                {/* Stats */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
                  {stats.filter(s => s.val > 0).map((s, i) => (
                    <div key={i} style={{
                      background: th.statBg, borderRadius: 10, padding: '8px 16px',
                      textAlign: 'center', border: `1px solid ${th.statBorder}`,
                      minWidth: 65,
                    }}>
                      <div style={{ fontSize: 20, fontWeight: 800, color: th.accent }}>{s.val}</div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', fontWeight: 600 }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Company footer */}
                <div style={{
                  paddingTop: 12,
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  textAlign: 'center',
                }}>
                  <span style={{
                    fontSize: 12, fontWeight: 700, color: '#4F7CAC',
                    letterSpacing: 2, textTransform: 'uppercase',
                    fontFamily: "'Tajawal', sans-serif",
                  }}>
                    Boulevard Travels
                  </span>
                </div>
              </div>
            </div>
          );
        };

        const clientsLbl = lang === 'ar' ? 'عملاء جدد' : 'New Clients';
        const followLbl = lang === 'ar' ? 'متابعات' : 'Follow-ups';
        const revenueLbl = lang === 'ar' ? 'إيرادات' : 'Revenue';

        return (
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={20} style={{ color: '#D4A517' }} />
              {lang === 'ar' ? 'تكريم الموظفين' : 'Employee Recognition'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 18 }}>
              {hasDay && (
                <CertificateCard onCelebrate={() => setShowConfetti(true)}
                  emp={todayBest} type="day"
                  title={lang === 'ar' ? 'الموظف المثالي اليوم' : 'Ideal Employee Today'}
                  subtitle={lang === 'ar' ? '⭐ أفضل أداء اليوم' : '⭐ Best Performance Today'}
                  msg={(lang === 'ar' ? MSGS_DAY.ar : MSGS_DAY.en)[dayOfYear % (lang === 'ar' ? MSGS_DAY.ar : MSGS_DAY.en).length]}
                  stats={[
                    { val: todayBest.new_clients, label: clientsLbl },
                    { val: todayBest.followups_done, label: followLbl },
                    { val: todayBest.actions, label: lang === 'ar' ? 'نشاط' : 'Actions' },
                  ]}
                />
              )}
              {hasWeek && (
                <CertificateCard onCelebrate={() => setShowConfetti(true)}
                  emp={weekBest} type="week"
                  title={lang === 'ar' ? 'أفضل موظف في الأسبوع' : 'Best Employee of the Week'}
                  subtitle={lang === 'ar' ? '🏆 بطل الأسبوع' : '🏆 Champion of the Week'}
                  msg={(lang === 'ar' ? MSGS_WEEK.ar : MSGS_WEEK.en)[weekOfYear % (lang === 'ar' ? MSGS_WEEK.ar : MSGS_WEEK.en).length]}
                  stats={[
                    { val: weekBest.new_clients, label: clientsLbl },
                    { val: weekBest.followups_done, label: followLbl },
                    { val: weekBest.revenue > 0 ? formatMoney(weekBest.revenue, lang) : 0, label: revenueLbl },
                  ]}
                />
              )}
              {hasMonth && (
                <CertificateCard onCelebrate={() => setShowConfetti(true)}
                  emp={monthBest} type="month"
                  title={lang === 'ar' ? 'الموظف المثالي للشهر' : 'Ideal Employee of the Month'}
                  subtitle={lang === 'ar' ? '👑 نجم الشهر' : '👑 Star of the Month'}
                  msg={(lang === 'ar' ? MSGS_MONTH.ar : MSGS_MONTH.en)[monthIdx % (lang === 'ar' ? MSGS_MONTH.ar : MSGS_MONTH.en).length]}
                  stats={[
                    { val: monthBest.new_clients, label: clientsLbl },
                    { val: monthBest.followups_done, label: followLbl },
                    { val: monthBest.revenue > 0 ? formatMoney(monthBest.revenue, lang) : 0, label: revenueLbl },
                  ]}
                />
              )}
            </div>
          </div>
        );
      })()}

      {/* Owner Charts Section */}
      {user.role === 'owner' && dashStats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 20, marginBottom: 20 }}>
          {/* Monthly Revenue Chart */}
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <div className="card-header">
              <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <BarChart3 size={18} style={{ color: 'var(--primary)' }} />
                {t('monthly_revenue')}
              </h3>
            </div>
            <div style={{ padding: '12px 20px 20px' }}>
              {dashStats.monthlyRevenue.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-light)' }}>{t('no_data')}</div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 160, paddingTop: 8 }}>
                  {dashStats.monthlyRevenue.map(m => {
                    const maxVal = Math.max(...dashStats.monthlyRevenue.map(x => x.paid || 1));
                    const height = Math.max(((m.paid / maxVal) * 130), 4);
                    const monthLabel = new Date(m.month + '-01').toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US', { month: 'short' });
                    return (
                      <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--primary)' }}>{formatMoney(m.paid, lang)}</div>
                        <div style={{ width: '100%', maxWidth: 48, height, background: 'linear-gradient(180deg, var(--primary) 0%, var(--primary-light) 100%)', borderRadius: '6px 6px 2px 2px', transition: 'height 0.5s ease' }} />
                        <div style={{ fontSize: 11, color: 'var(--text-light)' }}>{monthLabel}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-lighter)' }}>{m.clients} {t('client')}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Top Destinations */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={18} style={{ color: 'var(--accent)' }} />
                {t('top_destinations')}
              </h3>
            </div>
            <div style={{ padding: '8px 20px 16px' }}>
              {dashStats.topDestinations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-light)' }}>{t('no_data')}</div>
              ) : (
                dashStats.topDestinations.map((d, i) => {
                  const maxCount = dashStats.topDestinations[0].count;
                  const pct = (d.count / maxCount) * 100;
                  const colors = ['#4F7CAC', '#E8B931', '#4CAF7D', '#7C3AED', '#06b6d4', '#f59e0b', '#ef4444', '#8b5cf6'];
                  return (
                    <div key={d.destination} style={{ marginBottom: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 3 }}>
                        <span style={{ fontWeight: 500 }}>{d.destination}</span>
                        <span style={{ color: 'var(--text-light)' }}>{d.count}</span>
                      </div>
                      <div style={{ height: 6, background: 'var(--border-light)', borderRadius: 3 }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: colors[i % colors.length], borderRadius: 3, transition: 'width 0.5s ease' }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Status Breakdown */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <PieChart size={18} style={{ color: '#7C3AED' }} />
                {t('status_breakdown')}
              </h3>
            </div>
            <div style={{ padding: '8px 20px 16px' }}>
              {dashStats.statusBreakdown.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-light)' }}>{t('no_data')}</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {dashStats.statusBreakdown.map(s => {
                    const total = dashStats.statusBreakdown.reduce((a, x) => a + x.count, 0);
                    const pct = ((s.count / total) * 100).toFixed(0);
                    return (
                      <div key={s.status} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLORS[s.status] || '#94a3b8', flexShrink: 0 }} />
                        <span style={{ flex: 1, fontWeight: 500 }}>{getStatusLabel(s.status, lang)}</span>
                        <span style={{ color: 'var(--text-light)', minWidth: 32, textAlign: 'end' }}>{s.count}</span>
                        <span style={{ color: 'var(--text-lighter)', fontSize: 11, minWidth: 32, textAlign: 'end' }}>{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Employee Performance - Owner only */}
      {user.role === 'owner' && dashStats?.employeePerformance?.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <h3 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingUp size={18} style={{ color: 'var(--success)' }} />
              {t('employee_performance')}
            </h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: 'var(--bg)' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'start', fontWeight: 600, fontSize: 13, color: 'var(--text-light)' }}>{t('employee')}</th>
                  <th style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 600, fontSize: 13, color: 'var(--text-light)' }}>{t('total_clients')}</th>
                  <th style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 600, fontSize: 13, color: 'var(--text-light)' }}>{t('converted')}</th>
                  <th style={{ padding: '10px 16px', textAlign: 'end', fontWeight: 600, fontSize: 13, color: 'var(--text-light)' }}>{t('revenue')} ({t('egp')})</th>
                </tr>
              </thead>
              <tbody>
                {dashStats.employeePerformance.map(emp => (
                  <tr key={emp.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="avatar" style={{ background: emp.avatar_color, width: 32, height: 32, fontSize: 12 }}>
                          {emp.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
                        </div>
                        <span style={{ fontWeight: 600 }}>{emp.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '10px 16px', textAlign: 'center' }}>{emp.total_clients}</td>
                    <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                      <span style={{ background: 'var(--success-light)', color: 'var(--success)', padding: '2px 8px', borderRadius: 12, fontSize: 13, fontWeight: 600 }}>
                        {emp.converted}
                      </span>
                    </td>
                    <td style={{ padding: '10px 16px', textAlign: 'end', fontWeight: 700, color: 'var(--primary)' }}>{formatMoney(emp.revenue, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: user.role === 'owner' ? 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))' : '1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>{t('today_followups_title')}</h3>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/followups')}>{t('view_all')}</button>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {todayFollowups.filter(f => !f.is_completed).length === 0 ? (
              <div className="empty-state" style={{ padding: 32 }}>
                <CheckCircle size={36} color="var(--success)" />
                <h3>{t('no_followups_today')}</h3>
                <p>{t('well_done')}</p>
              </div>
            ) : (
              todayFollowups.filter(f => !f.is_completed).slice(0, 8).map(f => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{f.client_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)', display: 'flex', gap: 12, marginTop: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span dir="ltr">{toEnglishNumerals(f.client_phone)}</span>
                      {f.reason && <span>• {f.reason}</span>}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <PhoneActions phone={f.client_phone} size="small" />
                    </div>
                    {user.role === 'owner' && f.assigned_to_name && (
                      <div style={{ fontSize: 11, color: 'var(--primary)', marginTop: 2 }}>
                        <UserCheck size={12} style={{ verticalAlign: 'middle' }} /> {f.assigned_to_name}
                      </div>
                    )}
                  </div>
                  <button className="btn btn-success btn-sm" onClick={() => completeFollowup(f.id)} title={t('done')}>
                    <CheckCircle size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {user.role === 'owner' && (
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>{t('team_status')}</h3>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('/team')}>{t('manage')}</button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {teamStatus.length === 0 ? (
                <div className="empty-state" style={{ padding: 32 }}>
                  <Users size={36} />
                  <h3>{t('no_employees_yet')}</h3>
                  <p>{t('add_employees_hint')}</p>
                </div>
              ) : (
                teamStatus.map(emp => (
                  <div key={emp.id} className="employee-card">
                    <div style={{ position: 'relative' }}>
                      {emp.photo ? (
                        <img src={emp.photo} alt={emp.name} style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-light)' }} />
                      ) : (
                        <div className="avatar" style={{ background: emp.avatar_color }}>
                          {emp.name?.split(' ').map(w => w[0]).join('').slice(0, 2)}
                        </div>
                      )}
                      <span className={`online-dot ${onlineUsers[emp.id] || emp.is_online ? 'online' : 'offline'}`} style={{ position: 'absolute', bottom: 0, right: 0, border: '2px solid #fff' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{emp.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                        {roleLabel(emp.role)}
                        {emp.last_seen && !emp.is_online && <span> • {t('last_seen')} {timeAgo(emp.last_seen, lang)}</span>}
                      </div>
                    </div>
                    <div className="employee-stats">
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text)' }}>{emp.stats?.total_clients || 0}</div>
                        <div style={{ fontSize: 11 }}>{t('client')}</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text)' }}>{emp.stats?.pending_followups || 0}</div>
                        <div style={{ fontSize: 11 }}>{t('followup')}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {(user.role === 'owner' || user.role === 'sales') && (
        <button className="fab" onClick={() => navigate('/clients/new')} title={t('add_client')}>
          <Plus size={24} />
        </button>
      )}

      {showConfetti && <CelebrationConfetti onDone={() => setShowConfetti(false)} />}
    </div>
  );
}
