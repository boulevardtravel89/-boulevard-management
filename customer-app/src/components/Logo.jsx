// Boulevard Travels logo. `light` is the white version for dark backgrounds.
export default function Logo({ light = false, className = 'h-12' }) {
  const file = light ? 'logo-light.png' : 'logo.png';
  return (
    <img
      src={`${import.meta.env.BASE_URL}${file}`}
      alt="Boulevard Travels"
      width="480"
      height="281"
      className={`${className} w-auto`}
    />
  );
}
