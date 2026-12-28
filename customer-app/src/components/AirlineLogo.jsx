const logos = {
  MS: { bg: '#00205B', text: 'MS', accent: '#C8102E', label: 'EGYPTAIR' },
  EK: { bg: '#D71921', text: 'EK', accent: '#fff', label: 'EMIRATES' },
  QR: { bg: '#5C0632', text: 'QR', accent: '#C4A35A', label: 'QATAR' },
  SV: { bg: '#006747', text: 'SV', accent: '#fff', label: 'SAUDIA' },
  TK: { bg: '#E31837', text: 'TK', accent: '#fff', label: 'TURKISH' },
  FZ: { bg: '#F26522', text: 'FZ', accent: '#fff', label: 'FLYDUBAI' },
  WY: { bg: '#00A651', text: 'WY', accent: '#C8102E', label: 'OMANAIR' },
  GF: { bg: '#C6993E', text: 'GF', accent: '#1C3F60', label: 'GULFAIR' },
  KU: { bg: '#005EB8', text: 'KU', accent: '#fff', label: 'KUWAIT' },
  RJ: { bg: '#002F6C', text: 'RJ', accent: '#C8102E', label: 'ROYAL' },
  SM: { bg: '#FF6600', text: 'SM', accent: '#fff', label: 'AIRCAIRO' },
  CC: { bg: '#E30613', text: 'CC', accent: '#1C1C1C', label: 'FLYCAIRO' },
  G9: { bg: '#ED1C24', text: 'G9', accent: '#fff', label: 'ARABIA' },
};

export default function AirlineLogo({ code, size = 'md' }) {
  const airline = logos[code] || { bg: '#64748b', text: code, accent: '#fff', label: code };
  const s = size === 'lg' ? 'w-12 h-12 text-sm' : size === 'sm' ? 'w-8 h-8 text-[9px]' : 'w-10 h-10 text-[10px]';

  return (
    <div
      className={`${s} rounded-lg flex flex-col items-center justify-center font-black shrink-0 shadow-sm`}
      style={{ background: airline.bg, color: airline.accent }}
    >
      <span className="leading-none tracking-tight">{airline.text}</span>
      <span className="text-[6px] font-semibold opacity-80 leading-none mt-0.5">{airline.label}</span>
    </div>
  );
}
