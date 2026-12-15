export default function Logo({ light = false }) {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <rect width="32" height="32" rx="9" className="fill-brand-600" />
        <path d="M8 15.5L16 9l8 6.5V24h-5.5v-5h-5v5H8z" fill="#fff" />
      </svg>
      <span className={`font-display text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Nest<span className="text-brand-500">ora</span>
      </span>
    </span>
  );
}
