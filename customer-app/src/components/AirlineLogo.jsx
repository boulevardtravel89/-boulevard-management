// Airline marks live in public/airlines/{IATA code}.svg
const withLogo = ['MS', 'EK', 'QR', 'SV', 'TK', 'FZ', 'WY', 'GF', 'KU', 'RJ', 'G9'];

const sizes = {
  sm: 'w-8 h-8 p-1 text-[10px]',
  md: 'w-10 h-10 p-1 text-xs',
  lg: 'w-20 h-20 p-2.5 text-lg',
};

export default function AirlineLogo({ code, name, size = 'md' }) {
  return (
    <div className={`${sizes[size] || sizes.md} rounded-xl bg-white border border-slate-100 flex items-center justify-center shrink-0 font-bold text-slate-500`}>
      {withLogo.includes(code) ? (
        <img
          src={`${import.meta.env.BASE_URL}airlines/${code}.svg`}
          alt={name || code}
          className="w-full h-full object-contain"
        />
      ) : code}
    </div>
  );
}
