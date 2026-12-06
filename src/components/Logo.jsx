export default function Logo({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <ellipse cx="16" cy="16" rx="13" ry="5" fill="none" stroke="currentColor" strokeWidth="1.4" opacity=".55" />
      <line x1="16" y1="16" x2="24" y2="7" stroke="#ff2e7e" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="24" cy="7" r="3" fill="#ff2e7e" />
    </svg>
  )
}
