import { BatteryCharging, Clock, MapPin, Navigation, Search, Star, Zap } from 'lucide-react'

/** Pure CSS/SVG phone showing a stylised TERRANOVA app screen. */
export default function PhoneMockup({ variant = 'map', className = '' }) {
  return (
    <div className={`relative mx-auto w-[260px] sm:w-[280px] ${className}`}>
      <div className="relative rounded-[44px] bg-brand-950 p-[10px] shadow-[0_40px_80px_-20px_rgba(6,23,20,0.55)] ring-1 ring-white/10">
        <div className="absolute left-1/2 top-[18px] z-20 h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-black" />
        <div className="relative h-[540px] overflow-hidden rounded-[35px] bg-paper sm:h-[570px]">
          {variant === 'map' ? <MapScreen /> : <BookingScreen />}
        </div>
      </div>
    </div>
  )
}

function StatusBar({ dark }) {
  return (
    <div className={`flex items-center justify-between px-6 pt-4 text-[11px] font-semibold ${dark ? 'text-white' : 'text-ink'}`}>
      <span>9:41</span>
      <span className="flex items-center gap-1">
        <span className="h-2 w-3 rounded-sm bg-current opacity-80" />
        <span className="h-2.5 w-5 rounded-[3px] border border-current p-[1px]">
          <span className="block h-full w-3/4 rounded-[1px] bg-current" />
        </span>
      </span>
    </div>
  )
}

function MapScreen() {
  return (
    <div className="relative h-full">
      {/* stylised map */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 280 570" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="280" height="570" fill="#E9EFE8" />
        <path d="M-10 120 C60 140 120 90 300 150" stroke="#fff" strokeWidth="14" fill="none" />
        <path d="M-10 330 C80 300 160 380 300 320" stroke="#fff" strokeWidth="18" fill="none" />
        <path d="M90 -10 C110 150 60 300 120 580" stroke="#fff" strokeWidth="12" fill="none" />
        <path d="M210 -10 C190 200 240 360 200 580" stroke="#fff" strokeWidth="9" fill="none" />
        <rect x="18" y="170" width="58" height="70" rx="8" fill="#D7E6D3" />
        <rect x="150" y="190" width="40" height="90" rx="8" fill="#D7E6D3" />
        <path d="M0 470 Q140 430 280 480 V570 H0z" fill="#CFE3EE" />
        <path d="M120 330 C150 300 170 250 196 236" stroke="#1E5B4F" strokeWidth="4" strokeDasharray="2 7" strokeLinecap="round" fill="none" />
      </svg>

      <StatusBar />

      <div className="relative mx-4 mt-3 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-3 text-[12px] text-ink/50 shadow-soft">
        <Search className="h-4 w-4 text-brand-600" /> Search stations near you
      </div>

      <div className="relative mx-4 mt-2 flex gap-1.5">
        {['CCS2', 'Type 2', 'Fast 60kW'].map((c, i) => (
          <span
            key={c}
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${i === 0 ? 'bg-brand-600 text-white' : 'bg-white text-ink/70'}`}
          >
            {c}
          </span>
        ))}
      </div>

      {/* pins */}
      <Pin className="left-[176px] top-[205px]" active />
      <Pin className="left-[40px] top-[260px]" />
      <Pin className="left-[210px] top-[355px]" />
      <span className="absolute left-[112px] top-[320px] flex h-4 w-4 items-center justify-center">
        <span className="absolute h-4 w-4 animate-pulse-ring rounded-full bg-blue-500/40" />
        <span className="h-3 w-3 rounded-full border-2 border-white bg-blue-500 shadow" />
      </span>

      {/* bottom sheet */}
      <div className="absolute inset-x-3 bottom-3 rounded-3xl bg-white p-4 shadow-lift">
        <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-[14px] font-bold leading-tight text-ink">Terranova Hub – Andheri</p>
            <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-ink/55">
              <MapPin className="h-3 w-3" /> Link Road · 1.2 km
            </p>
          </div>
          <span className="flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
            <Star className="h-2.5 w-2.5 fill-current" /> 4.6
          </span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
          <Mini label="Available" value="3/4" accent />
          <Mini label="Power" value="60kW" />
          <Mini label="Price" value="₹120/h" />
        </div>
        <div className="mt-3 flex gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Navigation className="h-4 w-4" />
          </span>
          <span className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 text-[12px] font-semibold text-white">
            <Zap className="h-3.5 w-3.5 fill-lime-soft text-lime-soft" /> Book a slot
          </span>
        </div>
      </div>
    </div>
  )
}

function BookingScreen() {
  const slots = ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00']
  const taken = new Set(['10:30', '11:00', '13:00'])
  return (
    <div className="relative h-full bg-gradient-to-b from-brand-800 via-brand-700 to-paper to-[42%]">
      <StatusBar dark />
      <div className="px-5 pt-4 text-white">
        <p className="text-[11px] uppercase tracking-widest text-lime-soft/90">Charging session</p>
        <p className="font-display text-[20px] font-bold">Nexon EV</p>
      </div>
      <div className="mt-3 flex justify-center">
        <div className="relative h-[150px] w-[150px]">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r="50" stroke="rgba(255,255,255,.15)" strokeWidth="10" fill="none" />
            <circle cx="60" cy="60" r="50" stroke="#B6F09C" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray="314" strokeDashoffset="69" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
            <BatteryCharging className="h-5 w-5 text-lime-soft" />
            <span className="font-display text-[30px] font-bold leading-none">78%</span>
            <span className="text-[10px] text-white/70">~18 min left</span>
          </div>
        </div>
      </div>
      <div className="absolute inset-x-3 bottom-3 rounded-3xl bg-white p-4 shadow-lift">
        <div className="flex items-center justify-between">
          <p className="font-display text-[13px] font-bold">Pick a slot · Today</p>
          <Clock className="h-4 w-4 text-ink/40" />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {slots.map((s) => (
            <span
              key={s}
              className={`rounded-lg py-1.5 text-center text-[11px] font-semibold ${
                taken.has(s) ? 'bg-paper text-ink/30 line-through' : s === '12:00' ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700'
              }`}
            >
              {s}
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-paper px-3 py-2 text-[11px]">
          <span className="text-ink/60">90 min · CCS2 · P2</span>
          <span className="font-bold text-ink">₹180.00</span>
        </div>
        <span className="mt-2.5 flex h-9 items-center justify-center rounded-xl bg-lime-soft text-[12px] font-bold text-brand-900">Pay with UPI</span>
      </div>
    </div>
  )
}

function Mini({ label, value, accent }) {
  return (
    <div className={`rounded-xl px-1 py-1.5 ${accent ? 'bg-lime-soft/50' : 'bg-paper'}`}>
      <p className="text-[12px] font-bold text-ink">{value}</p>
      <p className="text-[9px] text-ink/50">{label}</p>
    </div>
  )
}

function Pin({ className, active }) {
  return (
    <span className={`absolute ${className}`}>
      <svg width={active ? 30 : 24} height={active ? 38 : 30} viewBox="0 0 32 40" aria-hidden="true">
        <path d="M16 39s13-12.4 13-23A13 13 0 0 0 3 16c0 10.6 13 23 13 23z" fill={active ? '#1E5B4F' : '#3F8A75'} stroke={active ? '#7ED957' : '#fff'} strokeWidth="2.5" />
        <path d="M17.5 8 11 18h4.5l-1.5 7 7-10h-4.6z" fill="#B6F09C" />
      </svg>
    </span>
  )
}
