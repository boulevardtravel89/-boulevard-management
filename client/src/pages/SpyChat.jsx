import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { formatTime, timeAgo } from '../utils/constants';
import { ArrowRight, ArrowLeft, Eye, MessageCircle, Users, Check, CheckCheck } from 'lucide-react';
import PhoneActions from '../components/PhoneActions';

export default function SpyChat() {
  const { employeeId, otherUserId } = useParams();
  const { user } = useAuth();
  const { lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [otherUser, setOtherUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    document.body.classList.add('chat-open');
    return () => document.body.classList.remove('chat-open');
  }, []);

  useEffect(() => {
    if (!employeeId) {
      loadEmployees();
    } else if (!otherUserId) {
      loadConversations(employeeId);
    } else {
      loadMessages(employeeId, otherUserId);
    }
  }, [employeeId, otherUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadEmployees() {
    setLoading(true);
    try {
      const data = await api.get('/users');
      setEmployees((data.users || data).filter(u => u.id !== user.id && u.is_active));
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  async function loadConversations(empId) {
    setLoading(true);
    try {
      const data = await api.get(`/messages/spy/conversations/${empId}`);
      setEmployee(data.employee);
      setConversations(data.conversations);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  async function loadMessages(empId, otherId) {
    setLoading(true);
    try {
      const data = await api.get(`/messages/spy/messages/${empId}/${otherId}`);
      setMessages(data.messages);
      setEmployee(data.employee);
      setOtherUser(data.otherUser);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  const initials = (name) => name?.split(' ').map(w => w[0]).join('').slice(0, 2) || '?';
  const roleLabel = (role) => role === 'moderator' ? (lang === 'ar' ? 'مديرة' : 'Moderator') : role === 'owner' ? (lang === 'ar' ? 'مالك' : 'Owner') : (lang === 'ar' ? 'مبيعات' : 'Sales');

  const phoneRegex = /(\+?[\d٠-٩۰-۹][\d٠-٩۰-۹\s\-]{7,15}[\d٠-٩۰-۹])/g;
  function hasPhone(content) {
    phoneRegex.lastIndex = 0;
    const result = phoneRegex.test(content);
    phoneRegex.lastIndex = 0;
    return result;
  }
  function renderContent(content) {
    const parts = content.split(phoneRegex);
    if (parts.length === 1) return content;
    return parts.map((part, i) => {
      if (phoneRegex.test(part)) {
        phoneRegex.lastIndex = 0;
        return (
          <div key={i} style={{ margin: '6px 0' }}>
            <PhoneActions phone={part.trim()} size="small" />
          </div>
        );
      }
      phoneRegex.lastIndex = 0;
      return part;
    });
  }

  if (user?.role !== 'owner') {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-light)' }}>{lang === 'ar' ? 'غير مصرح' : 'Not authorized'}</div>;
  }

  // Step 1: Choose employee
  if (!employeeId) {
    return (
      <div style={{ paddingBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Eye size={20} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
            {lang === 'ar' ? 'مراقبة الشات' : 'Monitor Chat'}
          </h3>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-lighter)', marginBottom: 16 }}>
          {lang === 'ar' ? 'اختر الموظف عشان تشوف الشات بتاعه' : 'Pick an employee to view their chat'}
        </p>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 30, color: 'var(--text-lighter)', fontSize: 13 }}>
            {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {employees.map(emp => (
              <button
                key={emp.id}
                onClick={() => navigate(`/spy-chat/${emp.id}`)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '14px 16px', borderRadius: 14,
                  border: '1px solid var(--border-light)',
                  background: 'var(--card-bg)', cursor: 'pointer',
                  textAlign: 'start',
                }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: 12, display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  background: emp.avatar_color || '#6366f1',
                  color: '#fff', fontWeight: 700, fontSize: 16,
                }}>
                  {initials(emp.name)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{emp.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-lighter)' }}>{roleLabel(emp.role)}</div>
                </div>
                <Eye size={16} style={{ color: 'var(--text-lighter)' }} />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Step 2: See employee's conversations
  if (!otherUserId) {
    return (
      <div style={{ paddingBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <button onClick={() => navigate('/spy-chat')} style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--primary)',
          }}>
            {isRTL ? <ArrowRight size={20} /> : <ArrowLeft size={20} />}
          </button>
          {employee && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 10, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                background: employee.avatar_color || '#6366f1', color: '#fff', fontWeight: 700, fontSize: 12,
              }}>
                {initials(employee.name)}
              </div>
              <div>
                <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{employee.name}</span>
                <span style={{ fontSize: 11, color: 'var(--text-lighter)', marginInlineStart: 6 }}>
                  {lang === 'ar' ? '- محادثاته' : '- Conversations'}
                </span>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 30, color: 'var(--text-lighter)', fontSize: 13 }}>
            {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
          </div>
        ) : conversations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)' }}>
            <MessageCircle size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
            <div style={{ fontSize: 13, fontWeight: 600 }}>{lang === 'ar' ? 'لا توجد محادثات' : 'No conversations'}</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {conversations.map(c => (
              <button
                key={c.user_id}
                onClick={() => navigate(`/spy-chat/${employeeId}/${c.user_id}`)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '12px 16px', borderRadius: 12,
                  border: '1px solid var(--border-light)',
                  background: 'var(--card-bg)', cursor: 'pointer',
                  textAlign: 'start',
                }}
              >
                <div style={{
                  width: 40, height: 40, borderRadius: 10, display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  background: c.avatar_color || '#6366f1',
                  color: '#fff', fontWeight: 700, fontSize: 14,
                }}>
                  {initials(c.name)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>
                    {c.name}
                    <span style={{ fontSize: 10, color: 'var(--text-lighter)', fontWeight: 400, marginInlineStart: 6 }}>
                      {roleLabel(c.role)}
                    </span>
                  </div>
                  {c.last_message && (
                    <div style={{ fontSize: 11, color: 'var(--text-lighter)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.last_message}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Step 3: View messages - same as regular chat
  return (
    <div className="chat-layout has-thread" style={{ margin: '-24px -28px' }}>
      <div className="chat-thread" style={{ display: 'flex', flex: 1 }}>
        {/* Header */}
        <div style={{
          padding: '12px 20px', borderBottom: '1px solid var(--border-light)',
          background: 'var(--bg-card)', display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <button onClick={() => navigate(`/spy-chat/${employeeId}`)} style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--primary)', display: 'flex',
          }}>
            {isRTL ? <ArrowRight size={20} /> : <ArrowLeft size={20} />}
          </button>
          {employee && otherUser && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                background: employee.avatar_color || '#6366f1', color: '#fff', fontWeight: 700, fontSize: 10,
              }}>
                {initials(employee.name)}
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-lighter)' }}>↔</span>
              <div style={{
                width: 28, height: 28, borderRadius: 8, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                background: otherUser.avatar_color || '#6366f1', color: '#fff', fontWeight: 700, fontSize: 10,
              }}>
                {initials(otherUser.name)}
              </div>
              <div style={{ marginInlineStart: 4 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)' }}>
                  {employee.name} ↔ {otherUser.name}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-lighter)' }}>
                  <Eye size={10} style={{ verticalAlign: 'middle', marginInlineEnd: 3 }} />
                  {lang === 'ar' ? 'وضع المراقبة - للقراءة فقط' : 'Monitor mode - read only'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Messages */}
        <div className="chat-messages" style={{ flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 30, color: 'var(--text-lighter)', fontSize: 13 }}>
              {lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
            </div>
          ) : messages.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-lighter)' }}>
              <MessageCircle size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
              <div style={{ fontSize: 13 }}>{lang === 'ar' ? 'لا توجد رسائل' : 'No messages'}</div>
            </div>
          ) : (
            messages.map((m, i) => {
              const isFromEmployee = m.sender_id === parseInt(employeeId);
              const phoneMsg = hasPhone(m.content);
              return (
                <div key={m.id || i} style={{
                  display: 'flex', flexDirection: 'column',
                  alignItems: isFromEmployee ? (isRTL ? 'flex-start' : 'flex-end') : (isRTL ? 'flex-end' : 'flex-start'),
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2, paddingInlineStart: 4 }}>
                    <div style={{
                      width: 18, height: 18, borderRadius: 9,
                      background: m.sender_color || '#6366f1',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 8, fontWeight: 700, color: '#fff',
                    }}>
                      {initials(m.sender_name)}
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 600, color: m.sender_color || 'var(--primary)' }}>
                      {m.sender_name}
                    </span>
                  </div>
                  <div className={`message-bubble ${isFromEmployee ? 'sent' : 'received'}`}
                    style={phoneMsg ? {
                      background: 'transparent',
                      color: 'var(--text)',
                      border: 'none',
                      padding: '4px 0',
                    } : undefined}
                  >
                    {renderContent(m.content)}
                  </div>
                  <div className="message-time" style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    {formatTime(m.created_at, lang)}
                    {m.is_read ? (
                      <CheckCheck size={14} color="#34b7f1" style={{ flexShrink: 0 }} />
                    ) : (
                      <Check size={14} color="#999" style={{ flexShrink: 0 }} />
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Read-only footer */}
        <div style={{
          padding: '12px 20px', borderTop: '1px solid var(--border-light)',
          background: 'var(--bg-card)', textAlign: 'center',
        }}>
          <div style={{ fontSize: 11, color: 'var(--text-lighter)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <Eye size={12} />
            {lang === 'ar' ? 'وضع المراقبة - للقراءة فقط' : 'Monitor mode - read only'}
          </div>
        </div>
      </div>
    </div>
  );
}
