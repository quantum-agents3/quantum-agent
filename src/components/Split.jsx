import { Fragment } from 'react'

// Splits a heading into words that slide up in sequence when the parent [data-r] reveals.
export default function Split({ text }) {
  return text.split(' ').map((w, i) => (
    <Fragment key={i}>{i > 0 && ' '}<span className="w"><i style={{ '--wd': `${i * 0.045}s` }}>{w}</i></span></Fragment>
  ))
}
