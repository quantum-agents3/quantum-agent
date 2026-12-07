// Writes the 1997 animated SVGs + metadata for IPFS.
//   node generate.mjs                       -> out/images, out/hidden (+ draft metadata)
// After calling reveal() on the contract, read revealOffset() and build the real metadata:
//   IMAGES_CID=bafy... REVEAL_OFFSET=123 node generate.mjs
// images/N.svg is art N; metadata/T.json is token T and points at art ((T-1+offset)%1997)+1.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SUPPLY, apeSvg, hiddenSvg, metadata, traitCounts, TRAIT_ORDER, TRAIT_LABEL } from '../web/src/art/ape.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.join(here, 'out')
const imagesCid = process.env.IMAGES_CID
const imageBase = imagesCid ? `ipfs://${imagesCid}/` : 'ipfs://IMAGES_CID/'
const offset = Number(process.env.REVEAL_OFFSET || 0)

for (const d of ['images', 'metadata', 'hidden']) fs.mkdirSync(path.join(out, d), { recursive: true })

let bytes = 0
for (let id = 1; id <= SUPPLY; id++) {
  const svg = apeSvg(id)
  bytes += svg.length
  fs.writeFileSync(path.join(out, 'images', `${id}.svg`), svg)
  // metadata files named "1.json": contract serves baseURI + id + ".json"
  fs.writeFileSync(path.join(out, 'metadata', `${id}.json`), JSON.stringify(metadata(id, imageBase, offset), null, 2))
}
fs.writeFileSync(path.join(out, 'hidden', 'hidden.svg'), hiddenSvg())
fs.writeFileSync(path.join(out, 'hidden', 'hidden.json'), JSON.stringify({
  name: 'Quantum Ape (unrevealed)',
  description: 'Quantum Ape Club: 1997 animated pixel apes on Robinhood Chain. Reveal soon.',
  image: 'ipfs://HIDDEN_CID/hidden.svg',
}, null, 2))

const counts = traitCounts()
let report = `# Quantum Ape Club rarity\n\n${SUPPLY} apes, avg image ${(bytes / SUPPLY / 1024).toFixed(1)} KB.\n`
for (const k of TRAIT_ORDER) {
  report += `\n## ${TRAIT_LABEL[k]}\n\n| Value | Count | % |\n|---|---:|---:|\n`
  for (const [v, n] of Object.entries(counts[k]).sort((a, b) => b[1] - a[1])) {
    report += `| ${v} | ${n} | ${((n / SUPPLY) * 100).toFixed(1)} |\n`
  }
}
fs.writeFileSync(path.join(out, 'RARITY.md'), report)
console.log(`Wrote ${SUPPLY} apes to ${path.relative(process.cwd(), out)} (images use ${imageBase}, reveal offset ${offset})`)
