/** The Nomster mascot. Source art lives in /design; the cut-out used here is public/icons/logo.png. */
export function Logo({ className = 'logo' }: { className?: string }) {
  return <img className={className} src="/icons/logo.png" alt="Nomster" width="256" height="256" decoding="async" draggable={false} />
}
