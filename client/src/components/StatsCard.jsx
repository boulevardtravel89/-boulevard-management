export default function StatsCard({ icon: Icon, value, label, color = 'var(--primary)', bg }) {
  return (
    <div className="card fade-in" style={{
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      padding: '20px 24px',
    }}>
      <div style={{
        width: 48,
        height: 48,
        borderRadius: 'var(--radius)',
        background: bg || `${color}15`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <div style={{
          fontSize: 24,
          fontWeight: 700,
          color: 'var(--text)',
          lineHeight: 1.2,
        }}>
          {value}
        </div>
        <div style={{
          fontSize: 13,
          color: 'var(--text-light)',
          marginTop: 2,
        }}>
          {label}
        </div>
      </div>
    </div>
  );
}
