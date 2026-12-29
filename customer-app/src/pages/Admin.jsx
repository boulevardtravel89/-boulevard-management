import { useState, useEffect } from 'react';
import { BarChart3, Users, Plane, Building, Car, Clock, CheckCircle2, XCircle, AlertCircle, Trash2, Eye, TrendingUp, DollarSign, Calendar, MessageCircle, Phone as PhoneIcon, Mail, MapPin } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { getBookings, updateBookingStatus, deleteBooking, getBookingStats } from '../utils/bookings';

const statusColors = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

const typeIcons = { flight: Plane, hotel: Building, transfer: Car };

export default function Admin() {
  const { isAr } = useLang();
  const { isAdmin, isLoggedIn, verifyAdmin } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({});
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [pin, setPin] = useState('');
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    if (isAdmin) setAuthed(true);
  }, [isAdmin]);

  useEffect(() => {
    if (authed) refresh();
  }, [authed]);

  function refresh() {
    setBookings(getBookings());
    setStats(getBookingStats());
  }

  function handleStatus(id, status) {
    updateBookingStatus(id, status);
    refresh();
  }

  function handleDelete(id) {
    deleteBooking(id);
    refresh();
    setSelected(null);
  }

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter);

  if (!authed) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white pt-28 flex items-start justify-center">
        <div className="bg-white rounded-2xl shadow-lg border p-8 w-full max-w-sm text-center">
          <div className="w-16 h-16 mx-auto bg-blue-100 rounded-2xl flex items-center justify-center mb-4">
            <BarChart3 className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-800 mb-2">{isAr ? 'لوحة التحكم' : 'Admin Dashboard'}</h1>
          <p className="text-sm text-slate-500 mb-6">{isAr ? 'أدخل رمز الدخول' : 'Enter access PIN'}</p>
          <input
            type="password"
            value={pin}
            onChange={e => setPin(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && pin === '2027') { verifyAdmin(pin); setAuthed(true); } }}
            className="input-field text-center text-2xl tracking-[8px] mb-4"
            placeholder="••••"
            maxLength={4}
          />
          <button
            onClick={() => { if (pin === '2027') { verifyAdmin(pin); setAuthed(true); } }}
            className="btn-primary w-full"
          >
            {isAr ? 'دخول' : 'Enter'}
          </button>
          <p className="text-xs text-slate-400 mt-3">{isAr ? 'الرمز الافتراضي: 2027' : 'Default PIN: 2027'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white pt-24 pb-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{isAr ? 'لوحة التحكم' : 'Dashboard'}</h1>
            <p className="text-sm text-slate-500">{isAr ? 'إدارة الحجوزات والمتابعة' : 'Manage bookings & tracking'}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
              <span className="flex items-center gap-1"><PhoneIcon className="w-3.5 h-3.5 text-blue-500" /> +201036889092</span>
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-blue-500" /> Egypt</span>
            </div>
          </div>
          <button onClick={refresh} className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1 self-end sm:self-auto">
            <Clock className="w-4 h-4" />
            {isAr ? 'تحديث' : 'Refresh'}
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: isAr ? 'إجمالي الحجوزات' : 'Total Bookings', value: stats.total || 0, icon: BarChart3, color: 'blue' },
            { label: isAr ? 'بانتظار التأكيد' : 'Pending', value: stats.pending || 0, icon: AlertCircle, color: 'amber' },
            { label: isAr ? 'مؤكدة' : 'Confirmed', value: stats.confirmed || 0, icon: CheckCircle2, color: 'green' },
            { label: isAr ? 'الإيرادات (ج.م)' : 'Revenue (EGP)', value: (stats.totalRevenue || 0).toLocaleString(), icon: TrendingUp, color: 'emerald' },
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-xl border p-4">
              <div className="flex items-center justify-between mb-2">
                <stat.icon className={`w-5 h-5 text-${stat.color}-500`} />
                <span className="text-xs text-slate-400">{stat.label}</span>
              </div>
              <p className={`text-2xl font-black text-${stat.color}-600`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="flex gap-2 flex-wrap mb-4">
          {[
            { id: 'all', label: isAr ? 'الكل' : 'All', count: stats.total },
            { id: 'pending', label: isAr ? 'بانتظار' : 'Pending', count: stats.pending },
            { id: 'confirmed', label: isAr ? 'مؤكدة' : 'Confirmed', count: stats.confirmed },
            { id: 'completed', label: isAr ? 'مكتملة' : 'Completed', count: stats.completed },
            { id: 'cancelled', label: isAr ? 'ملغية' : 'Cancelled', count: stats.cancelled },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                filter === f.id ? 'bg-blue-600 text-white' : 'bg-white border text-slate-600 hover:border-blue-300'
              }`}
            >
              {f.label} ({f.count || 0})
            </button>
          ))}
        </div>

        {/* Bookings List */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border p-12 text-center">
            <BarChart3 className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500">{isAr ? 'لا توجد حجوزات حتى الآن' : 'No bookings yet'}</p>
            <p className="text-xs text-slate-400 mt-1">{isAr ? 'الحجوزات الجديدة ستظهر هنا تلقائياً' : 'New bookings will appear here automatically'}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(booking => {
              const TypeIcon = typeIcons[booking.type] || Plane;
              return (
                <div key={booking.id} className="bg-white rounded-xl border hover:shadow-md transition-shadow p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                        <TypeIcon className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-800 text-sm">{booking.id}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[booking.status]}`}>
                            {booking.status === 'pending' ? (isAr ? 'بانتظار' : 'Pending') :
                             booking.status === 'confirmed' ? (isAr ? 'مؤكد' : 'Confirmed') :
                             booking.status === 'completed' ? (isAr ? 'مكتمل' : 'Completed') :
                             (isAr ? 'ملغي' : 'Cancelled')}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 truncate">
                          {booking.passenger?.firstName} {booking.passenger?.lastName} — {booking.passenger?.phone}
                        </p>
                        <p className="text-xs text-slate-400">
                          {booking.item?.name} {booking.item?.from ? `(${booking.item.from} → ${booking.item.to})` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-lg font-bold text-blue-600">{(booking.price || 0).toLocaleString()} <span className="text-xs font-normal text-slate-400">{isAr ? 'ج.م' : 'EGP'}</span></span>
                    </div>

                    <div className="flex gap-1 shrink-0">
                      {booking.status === 'pending' && (
                        <>
                          <button onClick={() => handleStatus(booking.id, 'confirmed')} className="p-2 rounded-lg bg-green-50 hover:bg-green-100 text-green-600" title={isAr ? 'تأكيد' : 'Confirm'}>
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleStatus(booking.id, 'cancelled')} className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600" title={isAr ? 'إلغاء' : 'Cancel'}>
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {booking.status === 'confirmed' && (
                        <button onClick={() => handleStatus(booking.id, 'completed')} className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-600" title={isAr ? 'اكتمل' : 'Complete'}>
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => setSelected(booking)} className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600" title={isAr ? 'تفاصيل' : 'Details'}>
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(booking.id)} className="p-2 rounded-lg bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-500" title={isAr ? 'حذف' : 'Delete'}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-300 mt-2">{new Date(booking.createdAt).toLocaleString('ar-EG')}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Booking Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">{isAr ? 'تفاصيل الحجز' : 'Booking Details'}</h3>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="font-bold text-blue-800 text-lg">{selected.id}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[selected.status]}`}>{selected.status}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-slate-400 text-xs">{isAr ? 'الاسم' : 'Name'}</span><p className="font-medium">{selected.passenger?.firstName} {selected.passenger?.lastName}</p></div>
                <div><span className="text-slate-400 text-xs">{isAr ? 'الهاتف' : 'Phone'}</span><p className="font-medium">{selected.passenger?.phone}</p></div>
                <div><span className="text-slate-400 text-xs">{isAr ? 'البريد' : 'Email'}</span><p className="font-medium text-xs">{selected.passenger?.email}</p></div>
                <div><span className="text-slate-400 text-xs">{isAr ? 'جواز السفر' : 'Passport'}</span><p className="font-medium">{selected.passenger?.passport || '—'}</p></div>
              </div>
              <div className="flex gap-2 mt-3">
                <a
                  href={`https://wa.me/${(selected.passenger?.phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(
                    `مرحباً ${selected.passenger?.firstName}، معك بوليڤارد ترافلز بخصوص حجزك رقم ${selected.id}. `
                  )}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-green-500 text-white text-sm font-semibold hover:bg-green-600"
                >
                  <MessageCircle className="w-4 h-4" />
                  {isAr ? 'واتساب العميل' : 'WhatsApp Client'}
                </a>
                <a
                  href={`tel:${selected.passenger?.phone}`}
                  className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-blue-500 text-white text-sm font-semibold hover:bg-blue-600"
                >
                  <PhoneIcon className="w-4 h-4" />
                  {isAr ? 'اتصل بالعميل' : 'Call Client'}
                </a>
              </div>
              <div className="border-t pt-3">
                <span className="text-slate-400 text-xs">{isAr ? 'الخدمة' : 'Service'}</span>
                <p className="font-medium">{selected.item?.name}</p>
                {selected.item?.from && <p className="text-slate-500">{selected.item.from} → {selected.item.to}</p>}
              </div>
              <div className="border-t pt-3 flex justify-between">
                <span className="text-slate-400">{isAr ? 'المبلغ' : 'Amount'}</span>
                <span className="text-xl font-black text-blue-600">{(selected.price || 0).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}</span>
              </div>
              <div className="border-t pt-3 text-xs text-slate-400">
                <p>{isAr ? 'تاريخ الحجز' : 'Booked on'}: {new Date(selected.createdAt).toLocaleString('ar-EG')}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
