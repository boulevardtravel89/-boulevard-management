import { CLIENT_STATUSES } from '../utils/constants';

export default function StatusBadge({ status }) {
  const info = CLIENT_STATUSES[status] || { label: status, color: '#718096', bg: 'rgba(113, 128, 150, 0.1)' };
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: '4px 12px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: 600,
      color: info.color,
      background: info.bg,
      whiteSpace: 'nowrap',
    }}>
      <span style={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: info.color,
        marginLeft: 6,
        flexShrink: 0,
      }} />
      {info.label}
    </span>
  );
}
