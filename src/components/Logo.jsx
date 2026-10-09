export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tn-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2A7262" />
          <stop offset="1" stopColor="#123A33" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#tn-logo-g)" />
      <circle cx="20" cy="20" r="12.5" fill="none" stroke="#B6F09C" strokeOpacity=".35" strokeWidth="1.5" />
      <path d="M22.4 7.5 12.5 22h6.6l-2 10.5 10.4-15h-6.9z" fill="#B6F09C" />
    </svg>
  )
}

export default function Logo({ light = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className={`font-display text-lg font-bold tracking-[0.14em] ${light ? 'text-white' : 'text-brand-800'}`}>
        TERRANOVA
      </span>
    </span>
  )
}
