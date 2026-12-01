export function Logo({ className = 'logo' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Nomster">
      <rect width="48" height="48" rx="11" fill="var(--accent)" />
      <circle cx="24" cy="24" r="12.9" fill="none" stroke="#fff" strokeWidth="2.6" />
      <path d="M19.9 24.6 L22.6 27.4 L28.6 20.4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
