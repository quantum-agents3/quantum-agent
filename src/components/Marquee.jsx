const ITEMS = ['SQL warehouses', 'Log search', 'Web research', 'Code execution', 'GitHub', 'Ticketing', 'Vector stores', 'Spreadsheets', 'Your own APIs', 'Slack']

export default function Marquee() {
  const all = [...ITEMS, ...ITEMS]
  return (
    <div className="marquee" aria-label={`Connects to: ${ITEMS.join(', ')}`}>
      <div className="track" aria-hidden="true">
        {all.map((t, i) => <span key={i}>{t}</span>)}
      </div>
    </div>
  )
}
