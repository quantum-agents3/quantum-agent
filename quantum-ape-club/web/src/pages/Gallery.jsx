import { useMemo, useState } from 'react'
import { SUPPLY, TRAIT_LABEL, TRAIT_ORDER, collection, traitCounts } from '../art/ape.js'
import { Ape, OpenSeaLink, fmt } from '../ui.jsx'
import { opensea } from '../chain.js'

const PAGE = 48
const FILTERS = TRAIT_ORDER

export default function Gallery({ data }) {
  const all = useMemo(() => collection(), [])
  const counts = useMemo(() => traitCounts(), [])
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(null)

  const ids = useMemo(() => {
    const out = []
    for (let id = 1; id <= SUPPLY; id++) {
      if (Object.entries(filters).every(([k, v]) => !v || all[id][k] === v)) out.push(id)
    }
    return out
  }, [all, filters])

  const pages = Math.max(1, Math.ceil(ids.length / PAGE))
  const shown = ids.slice(page * PAGE, page * PAGE + PAGE)
  const set = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(0) }
  const active = Object.values(filters).filter(Boolean).length

  return (
    <>
      <header className="page-head">
        <p className="eyebrow">04 · Gallery</p>
        <h2>All 1,997 apes</h2>
        <OpenSeaLink href={opensea} className="os-inline">Trade on OpenSea</OpenSeaLink>
        <p className="muted">
          Every ape is generated from the same open code. {data.revealed
            ? 'Numbers below are art numbers; your token shows its art in Stake.'
            : 'Numbers here are art numbers. Token numbers are shuffled on-chain at reveal, so nobody can snipe a rare one.'}
        </p>
      </header>

      <div className="filters">
        {FILTERS.map((k) => (
          <label key={k} className="select">
            <span>{TRAIT_LABEL[k]}</span>
            <select value={filters[k] || ''} onChange={(e) => set(k, e.target.value)}>
              <option value="">All</option>
              {Object.entries(counts[k]).sort((a, b) => a[1] - b[1]).map(([v, n]) => (
                <option key={v} value={v}>{v} · {n}</option>
              ))}
            </select>
          </label>
        ))}
        <div className="filters-meta">
          <b className="mono">{fmt(ids.length)}</b> apes
          {active > 0 && <button className="link" onClick={() => { setFilters({}); setPage(0) }}>Clear</button>}
        </div>
      </div>

      <div className="gallery">
        {shown.map((id) => (
          <button key={id} className="card" onClick={() => setOpen(id)}>
            <Ape id={id} />
            <span className="card-foot"><span className="mono">#{id}</span><span className="muted">{all[id].fur}</span></span>
          </button>
        ))}
        {!shown.length && <p className="empty">No ape has all of those traits.</p>}
      </div>

      <div className="pager">
        <button className="btn btn-sm btn-ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>← Prev</button>
        <span className="mono">{page + 1} / {pages}</span>
        <button className="btn btn-sm btn-ghost" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next →</button>
      </div>

      {open && (
        <div className="modal" onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-label={`Ape ${open}`}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <Ape id={open} className="modal-ape" />
            <div className="modal-body">
              <div className="modal-head">
                <h3>Quantum Ape · art #{open}</h3>
                <button className="toast-x" onClick={() => setOpen(null)} aria-label="Close">×</button>
              </div>
              <table className="traits">
                <tbody>
                  {TRAIT_ORDER.map((k) => {
                    const v = all[open][k]
                    const pct = (counts[k][v] / SUPPLY) * 100
                    return (
                      <tr key={k}>
                        <td className="muted">{TRAIT_LABEL[k]}</td>
                        <td><b>{v}</b></td>
                        <td className="mono">{pct.toFixed(1)}%</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
