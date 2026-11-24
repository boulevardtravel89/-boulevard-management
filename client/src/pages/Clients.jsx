import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { CLIENT_STATUSES, getStatusLabel, formatMoney } from '../utils/constants';
import { Search, Plus, Filter, ChevronLeft } from 'lucide-react';
import PhoneActions from '../components/PhoneActions';

export default function Clients() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [employees, setEmployees] = useState([]);
  const [employeeFilter, setEmployeeFilter] = useState('');

  useEffect(() => {
    loadClients();
    if (user.role === 'owner') {
      api.get('/users').then(d => setEmployees(d.users.filter(u => u.role === 'sales')));
    }
  }, [search, statusFilter, employeeFilter]);

  async function loadClients() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (employeeFilter) params.set('assigned_to', employeeFilter);
      const data = await api.get(`/clients?${params.toString()}`);
      setClients(data.clients);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const paymentPercent = (c) => c.total_amount > 0 ? Math.round((c.paid_amount / c.total_amount) * 100) : 0;

  return (
    <div>
      <div className="filters-row">
        <div className="search-bar" style={{ flex: 1, maxWidth: 400 }}>
          <Search size={18} color="var(--text-light)" />
          <input placeholder="بحث بالاسم أو التليفون أو المحافظة..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-select" style={{ width: 'auto', minWidth: 140 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">كل الحالات</option>
          {CLIENT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        {user.role === 'owner' && (
          <select className="form-select" style={{ width: 'auto', minWidth: 140 }} value={employeeFilter} onChange={e => setEmployeeFilter(e.target.value)}>
            <option value="">كل الموظفين</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        )}
      </div>

      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>العميل</th>
                <th>التليفون</th>
                <th>الوجهة</th>
                <th>الحالة</th>
                <th>المبلغ</th>
                {user.role === 'owner' && <th>الموظف</th>}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={user.role === 'owner' ? 7 : 6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-light)' }}>جاري التحميل...</td></tr>
              ) : clients.length === 0 ? (
                <tr><td colSpan={user.role === 'owner' ? 7 : 6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-light)' }}>لا يوجد عملاء</td></tr>
              ) : (
                clients.map(c => (
                  <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/clients/${c.id}`)}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      {c.governorate && <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{c.governorate}</div>}
                    </td>
                    <td>
                      <div dir="ltr" style={{ textAlign: 'right', marginBottom: 4 }}>{c.phone}</div>
                      <PhoneActions phone={c.phone} size="small" />
                    </td>
                    <td>{c.destination || '-'}</td>
                    <td><span className={`status-badge status-${c.status}`}>{getStatusLabel(c.status)}</span></td>
                    <td>
                      <div style={{ fontSize: 13 }}>{formatMoney(c.paid_amount)} / {formatMoney(c.total_amount)}</div>
                      {c.total_amount > 0 && (
                        <div className="progress-bar" style={{ width: 80, marginTop: 4 }}>
                          <div className="progress-bar-fill" style={{ width: `${paymentPercent(c)}%`, background: paymentPercent(c) >= 100 ? 'var(--success)' : 'var(--primary)' }} />
                        </div>
                      )}
                    </td>
                    {user.role === 'owner' && (
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {c.assigned_to_color && <div className="avatar avatar-sm" style={{ background: c.assigned_to_color }}>{c.assigned_to_name?.[0]}</div>}
                          <span style={{ fontSize: 13 }}>{c.assigned_to_name || '-'}</span>
                        </div>
                      </td>
                    )}
                    <td><ChevronLeft size={16} color="var(--text-lighter)" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <button className="fab" onClick={() => navigate('/clients/new')} title="إضافة عميل">
        <Plus size={24} />
      </button>
    </div>
  );
}
