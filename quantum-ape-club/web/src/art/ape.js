// Quantum Ape Club: deterministic animated pixel-art apes.
// Shared by the website (previews, gallery) and art/generate.mjs (the 1997 files).
// Every ape is a 32×32 pixel SVG; motion uses SMIL so it plays inside <img> tags
// and on marketplaces without scripts.

export const SIZE = 32
export const SUPPLY = 1997
export const COLLECTION_SEED = 'quantum-ape-club/genesis/1997'

const OUT = '#111111'

// ---------------------------------------------------------------- traits

const FURS = {
  Classic: { base: '#7a4a2a', shade: '#5c3519', light: '#9a6438', skin: '#d9a77a', skinShade: '#b9875c' },
  Midnight: { base: '#2f2f3a', shade: '#1f1f28', light: '#454555', skin: '#8f7f73', skinShade: '#75665b' },
  Golden: { base: '#c8912e', shade: '#a3731f', light: '#e0ad4a', skin: '#f1d29a', skinShade: '#d6b277' },
  Silver: { base: '#9da3ab', shade: '#7d838b', light: '#c0c5cc', skin: '#e4e1dc', skinShade: '#c9c5bf' },
  Cream: { base: '#e2cda9', shade: '#c9b38d', light: '#f2e4c8', skin: '#fff3e0', skinShade: '#ead8bd' },
  Zombie: { base: '#6f8f5a', shade: '#557343', light: '#8bab72', skin: '#b9c9a0', skinShade: '#9cae83' },
  Robot: { base: '#8a97a8', shade: '#6a7686', light: '#b0bccb', skin: '#cfd8e3', skinShade: '#aab5c2' },
  Quantum: { base: '#3b2bd9', shade: '#2a1e9c', light: '#6a5cff', skin: '#9ff3ff', skinShade: '#62cfe0' },
}

const BGS = {
  Paper: '#f3f0e8', Mint: '#cdeedc', Sky: '#cde2f6', Lilac: '#e2d8f4',
  Sand: '#f1e0c0', Concrete: '#d8d8d4', Coral: '#f6cfc2', Ink: '#151515',
}

// [value, weight]
const TABLE = {
  background: [['Paper', 16], ['Mint', 14], ['Sky', 14], ['Lilac', 12], ['Sand', 12], ['Concrete', 12], ['Coral', 12], ['Ink', 8]],
  pattern: [['Plain', 55], ['Grid', 20], ['Halftone', 15], ['Stars', 10]],
  fur: [['Classic', 22], ['Midnight', 16], ['Golden', 14], ['Silver', 13], ['Cream', 13], ['Zombie', 10], ['Robot', 8], ['Quantum', 4]],
  eyes: [['Normal', 26], ['Sleepy', 14], ['Shades', 13], ['3D Glasses', 11], ['Visor', 10], ['Diamond', 9], ['Void', 9], ['Laser', 8]],
  mouth: [['Neutral', 24], ['Smirk', 18], ['Grin', 16], ['Frown', 12], ['Cigar', 11], ['Gold Grill', 10], ['Bubblegum', 9]],
  head: [['None', 18], ['Beanie', 15], ['Cap', 15], ['Headphones', 13], ['Mohawk', 11], ['Antenna', 10], ['Crown', 9], ['Halo', 9]],
  outfit: [['None', 14], ['Hoodie', 19], ['Tee', 18], ['Suit', 14], ['Puffer', 13], ['Lab Coat', 11], ['Gold Chain', 11]],
  earring: [['None', 88], ['Gold', 9], ['Diamond', 3]],
}
export const TRAIT_ORDER = ['background', 'pattern', 'fur', 'eyes', 'mouth', 'head', 'outfit', 'earring']
export const TRAIT_LABEL = {
  background: 'Background', pattern: 'Pattern', fur: 'Fur', eyes: 'Eyes',
  mouth: 'Mouth', head: 'Head', outfit: 'Outfit', earring: 'Earring',
}

const HAT_COLORS = ['#e4572e', '#2e86de', '#1b1b1b', '#f4d35e', '#43aa8b', '#9b5de5', '#f15bb5']
const CLOTH_COLORS = ['#e4572e', '#2e86de', '#1b1b1b', '#f4d35e', '#43aa8b', '#9b5de5', '#ececec', '#ff8c42']

// ---------------------------------------------------------------- rng

function hash32(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick(r, rows) {
  const total = rows.reduce((s, [, w]) => s + w, 0)
  let x = r() * total
  for (const [v, w] of rows) {
    if ((x -= w) < 0) return v
  }
  return rows[rows.length - 1][0]
}

function rollTraits(id, salt) {
  const r = rng(hash32(`${COLLECTION_SEED}#${id}#${salt}`))
  const t = {}
  for (const k of TRAIT_ORDER) t[k] = pick(r, TABLE[k])
  // dark background gets stars more often; stars only look right on Ink
  if (t.pattern === 'Stars' && t.background !== 'Ink') t.pattern = 'Plain'
  if (t.background === 'Ink' && r() < 0.6) t.pattern = 'Stars'
  // halo/antenna/crown sit above the head; headphones cover ears, so no earring
  if (t.head === 'Headphones') t.earring = 'None'
  t.hatColor = HAT_COLORS[Math.floor(r() * HAT_COLORS.length)]
  t.clothColor = CLOTH_COLORS[Math.floor(r() * CLOTH_COLORS.length)]
  t.phase = Math.floor(r() * 1000) / 1000 // animation offset, so the collection doesn't blink in sync
  return t
}

const dna = (t) => TRAIT_ORDER.map((k) => t[k]).join('|') + `|${t.hatColor}|${t.clothColor}`

let cache = null
/** All 1997 apes, ids 1..SUPPLY. Deterministic and unique. */
export function collection() {
  if (cache) return cache
  const seen = new Set()
  const list = [null]
  for (let id = 1; id <= SUPPLY; id++) {
    let salt = 0
    let t
    do t = rollTraits(id, salt++)
    while (seen.has(dna(t)))
    seen.add(dna(t))
    list.push(t)
  }
  cache = list
  return list
}

export const traitsOf = (id) => collection()[id]

/** How many apes carry each trait value, for rarity display. */
export function traitCounts() {
  const counts = {}
  for (const k of TRAIT_ORDER) counts[k] = {}
  for (const t of collection().slice(1)) {
    for (const k of TRAIT_ORDER) counts[k][t[k]] = (counts[k][t[k]] || 0) + 1
  }
  return counts
}

/** Art index shown by token `tokenId` once revealed (see QuantumApeClub.revealOffset). */
export const artOf = (tokenId, offset) => ((tokenId - 1 + Number(offset)) % SUPPLY) + 1

/** OpenSea-style metadata for token `tokenId`. `imageBase` like "ipfs://CID/". */
export function metadata(tokenId, imageBase, offset = 0) {
  const art = artOf(tokenId, offset)
  const t = traitsOf(art)
  return {
    name: `Quantum Ape #${tokenId}`,
    description: 'Quantum Ape Club: 1997 animated pixel apes on Robinhood Chain. Stake to farm $QAPE.',
    image: `${imageBase}${art}.svg`,
    attributes: TRAIT_ORDER.map((k) => ({ trait_type: TRAIT_LABEL[k], value: t[k] })),
  }
}

// ---------------------------------------------------------------- canvas

class Grid {
  constructor() { this.m = new Map() }
  px(x, y, c) { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) this.m.set(y * SIZE + x, c) }
  rect(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.px(x, y, c) }
  rows(spec, c) { for (const [y, x0, x1] of spec) for (let x = x0; x <= x1; x++) this.px(x, y, c) }
  has(x, y) { return this.m.has(y * SIZE + x) }
  get(x, y) { return this.m.get(y * SIZE + x) }
  del(x, y) { this.m.delete(y * SIZE + x) }
  // 1px outline around everything drawn so far
  outline(c = OUT) {
    const add = []
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      if (this.has(x, y)) continue
      if (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1)) add.push([x, y])
    }
    for (const [x, y] of add) this.px(x, y, c)
  }
  // merge horizontal runs into rects to keep files small
  svg() {
    let s = ''
    for (let y = 0; y < SIZE; y++) {
      let x = 0
      while (x < SIZE) {
        const c = this.get(x, y)
        if (!c) { x++; continue }
        let w = 1
        while (x + w < SIZE && this.get(x + w, y) === c) w++
        s += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`
        x += w
      }
    }
    return s
  }
}

const span = (y0, y1, x0, x1) => Array.from({ length: y1 - y0 + 1 }, (_, i) => [y0 + i, x0, x1])

const HEAD = [[5, 12, 19], [6, 10, 21], [7, 9, 22], ...span(8, 19, 8, 23), [20, 9, 22], [21, 10, 21], [22, 12, 19]]
const FACE = [[9, 11, 14], [9, 17, 20], ...span(10, 14, 10, 21), ...span(15, 20, 11, 20), [21, 12, 19]]
const BODY = [[25, 8, 23], [26, 6, 25], ...span(27, 31, 4, 27)]

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)))
  const r = ch(n >> 16), g = ch((n >> 8) & 255), b = ch(n & 255)
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)
}

// ---------------------------------------------------------------- drawing

function drawBase(g, f, t) {
  // body + neck
  g.rows(BODY, f.base)
  g.rect(12, 22, 19, 24, f.base)
  for (let y = 27; y <= 31; y++) { g.px(26, y, f.shade); g.px(27, y, f.shade) }
  // ears
  g.rect(5, 11, 7, 15, f.base); g.del(5, 11); g.del(5, 15)
  g.rect(24, 11, 26, 15, f.base); g.del(26, 11); g.del(26, 15)
  g.rect(6, 12, 6, 14, f.skin); g.rect(25, 12, 25, 14, f.skinShade)
  // head
  g.rows(HEAD, f.base)
  for (let y = 9; y <= 19; y++) { g.px(22, y, f.shade); g.px(23, y, f.shade) }
  g.px(21, 20, f.shade); g.px(22, 20, f.shade)
  for (const [x, y] of [[10, 7], [11, 7], [12, 6], [9, 8], [10, 8], [9, 9]]) g.px(x, y, f.light)
  // face
  g.rows(FACE, f.skin)
  for (let y = 10; y <= 14; y++) g.px(21, y, f.skinShade)
  for (let y = 15; y <= 20; y++) g.px(20, y, f.skinShade)
  g.rows([[21, 12, 19]], f.skinShade)
  // brows + nose
  g.rows([[11, 11, 13], [11, 18, 20]], f.shade)
  g.px(14, 16, '#2b1d14'); g.px(17, 16, '#2b1d14')
  if (t.fur === 'Robot') {
    for (const [x, y] of [[9, 10], [22, 10], [9, 18], [22, 18], [6, 28], [25, 28]]) g.px(x, y, '#e8edf3')
    g.rows([[23, 13, 18]], f.shade)
  }
  if (t.fur === 'Zombie') { g.px(19, 15, '#8a3b3b'); g.px(12, 20, '#8a3b3b') }
}

function drawOutfit(g, t, f) {
  const c = t.clothColor
  const dark = shade(c, 0.78)
  switch (t.outfit) {
    case 'Hoodie':
      g.rows(BODY, c)
      g.rows([[25, 8, 11], [25, 20, 23], [26, 6, 9], [26, 22, 25]], dark)
      g.rect(12, 24, 19, 25, f.base)
      g.rect(13, 26, 13, 29, '#f5f5f5'); g.rect(18, 26, 18, 29, '#f5f5f5')
      g.rect(10, 29, 21, 31, dark)
      break
    case 'Tee':
      g.rows(BODY, c)
      g.rect(12, 25, 19, 25, f.base); g.rect(13, 26, 18, 26, f.base)
      // tiny Q
      g.rows([[28, 15, 16], [29, 14, 14], [29, 17, 17], [30, 14, 14], [30, 17, 17], [31, 15, 17]], c === '#ececec' ? '#1b1b1b' : '#f5f5f5')
      break
    case 'Suit':
      g.rows(BODY, '#1f2430')
      g.rows([[25, 12, 19], [26, 13, 18], [27, 14, 17], [28, 14, 17], [29, 15, 16], [30, 15, 16]], '#f5f5f5')
      g.rect(15, 26, 16, 30, '#c0392b'); g.rect(15, 25, 16, 25, '#8e2a1f')
      g.rows([[27, 11, 12], [28, 12, 13], [27, 19, 20], [28, 18, 19]], '#2d3444')
      break
    case 'Puffer':
      g.rows(BODY, c)
      for (const y of [27, 29, 31]) g.rows([[y, 4, 27]], dark)
      g.rect(11, 24, 20, 25, c); g.rect(13, 24, 18, 24, f.base)
      g.rect(15, 26, 16, 31, '#d9d9d9')
      break
    case 'Lab Coat':
      g.rows(BODY, '#f1f1ef')
      g.rows([[25, 12, 19], [26, 13, 18], [27, 14, 17]], '#1b1b1b')
      g.rows([[26, 11, 12], [27, 12, 13], [28, 13, 14], [26, 19, 20], [27, 18, 19], [28, 17, 18]], '#c9c9c4')
      g.px(22, 28, '#2e86de'); g.px(22, 29, '#2e86de')
      break
    case 'Gold Chain':
      for (const [x, y] of [[10, 25], [11, 26], [12, 27], [13, 27], [14, 28], [15, 28], [16, 28], [17, 28], [18, 27], [19, 27], [20, 26], [21, 25]]) g.px(x, y, '#f0c040')
      g.rect(15, 29, 16, 30, '#f0c040'); g.px(15, 29, '#fff2b0')
      break
  }
}

function drawHead(g, t, fx) {
  const c = t.hatColor
  const dark = shade(c, 0.75)
  switch (t.head) {
    case 'Beanie':
      g.rows([[3, 11, 20], [4, 9, 22], ...span(5, 7, 8, 23)], c)
      g.rows([[8, 8, 23]], dark)
      g.rect(15, 1, 16, 2, dark)
      break
    case 'Cap':
      g.rows([[4, 10, 21], [5, 9, 22], [6, 8, 23], [7, 8, 23]], c)
      g.rows([[8, 3, 23]], dark)
      g.rect(14, 5, 15, 5, '#f5f5f5')
      break
    case 'Crown':
      g.rows([[5, 9, 22], [6, 9, 22]], '#e6b422')
      g.rows([[7, 9, 22]], '#b8860b')
      g.rect(9, 3, 10, 4, '#e6b422'); g.rect(15, 2, 16, 4, '#e6b422'); g.rect(21, 3, 22, 4, '#e6b422')
      g.px(12, 6, '#d7263d'); g.px(19, 6, '#d7263d'); g.px(15, 5, '#2e86de'); g.px(16, 5, '#2e86de')
      break
    case 'Mohawk':
      g.rows([[1, 15, 16], ...span(2, 5, 14, 17)], c)
      g.rows([[2, 17, 17], [3, 17, 17]], dark)
      break
    case 'Headphones':
      g.rows([[3, 11, 20]], '#222222')
      for (let y = 4; y <= 9; y++) { g.px(y < 6 ? 9 : 8, y, '#222222'); g.px(y < 6 ? 22 : 23, y, '#222222') }
      g.rect(4, 10, 7, 16, '#222222'); g.rect(24, 10, 27, 16, '#222222')
      g.rect(5, 12, 6, 14, c); g.rect(25, 12, 26, 14, c)
      break
    case 'Antenna':
      g.rect(15, 2, 16, 4, '#555b63')
      fx.push(blinker([[14, 0, 17, 1]], ['#ff3b3b', '#5a1515'], 1.2, t.phase))
      break
    case 'Halo':
      fx.push(pulse([[11, 0, 20, 0], [10, 1, 10, 1], [21, 1, 21, 1], [11, 2, 20, 2]], '#ffe27a', 2.4, t.phase, '0.55;1;0.55'))
      break
  }
}

function drawEyes(g, t, f, fx) {
  switch (t.eyes) {
    case 'Normal':
    case 'Sleepy':
      g.rect(11, 12, 13, 13, '#ffffff'); g.rect(18, 12, 20, 13, '#ffffff')
      g.rect(12, 12, 12, 13, OUT); g.rect(19, 12, 19, 13, OUT)
      if (t.eyes === 'Sleepy') { g.rows([[12, 11, 13], [12, 18, 20]], f.shade) }
      // blink: lids drop for a moment every ~4s
      fx.push(blink([[11, 12, 13, 13], [18, 12, 20, 13]], f.shade, 4.2, t.phase))
      break
    case 'Shades':
      g.rows([[12, 10, 21], [13, 10, 14], [13, 17, 21]], OUT)
      g.px(11, 12, '#ffffff'); g.px(18, 12, '#ffffff')
      break
    case '3D Glasses':
      g.rect(10, 11, 21, 14, '#f5f5f5')
      g.rect(11, 12, 14, 13, '#ff4d4d'); g.rect(17, 12, 20, 13, '#4da3ff')
      break
    case 'Visor': {
      g.rect(9, 11, 22, 13, '#151515'); g.px(8, 12, '#151515'); g.px(23, 12, '#151515')
      fx.push(scanner(t.phase))
      break
    }
    case 'Diamond':
      g.rect(11, 12, 13, 13, '#bff4ff'); g.rect(18, 12, 20, 13, '#bff4ff')
      g.px(12, 12, '#ffffff'); g.px(19, 12, '#ffffff')
      fx.push(pulse([[13, 11, 13, 11], [20, 11, 20, 11]], '#ffffff', 1.6, t.phase, '0;1;0'))
      break
    case 'Void':
      g.rect(11, 12, 13, 13, OUT); g.rect(18, 12, 20, 13, OUT)
      g.px(12, 12, '#ffffff'); g.px(19, 12, '#ffffff')
      break
    case 'Laser':
      g.rect(11, 12, 13, 13, '#ff2a2a'); g.rect(18, 12, 20, 13, '#ff2a2a')
      g.px(12, 12, '#ffd0d0'); g.px(19, 12, '#ffd0d0')
      fx.push(pulse([[14, 12, 17, 13], [21, 12, 31, 13]], '#ff3030', 0.5, t.phase, '0.95;0.55;0.85;0.65', 'laser'))
      break
  }
}

function drawMouth(g, t, fx) {
  const D = '#3a2a20'
  switch (t.mouth) {
    case 'Neutral': g.rows([[19, 13, 18]], D); break
    case 'Smirk': g.rows([[19, 13, 17]], D); g.px(18, 18, D); break
    case 'Frown': g.rows([[19, 14, 17]], D); g.px(13, 20, D); g.px(18, 20, D); break
    case 'Grin':
      g.rows([[18, 12, 19], [20, 13, 18]], D); g.rows([[19, 13, 18]], '#ffffff'); g.px(12, 19, D); g.px(19, 19, D)
      break
    case 'Gold Grill':
      g.rows([[18, 12, 19], [20, 13, 18]], D); g.rows([[19, 13, 18]], '#f0c040'); g.px(14, 19, '#fff2b0'); g.px(12, 19, D); g.px(19, 19, D)
      break
    case 'Cigar':
      g.rows([[19, 13, 16]], D)
      g.rect(17, 19, 23, 19, '#6b4226'); g.px(19, 19, '#c0392b'); g.px(24, 19, '#9a9a9a')
      fx.push(blinker([[25, 19, 25, 19]], ['#ff7b1c', '#ffd23f'], 0.9, t.phase))
      fx.push(smoke(t.phase))
      break
    case 'Bubblegum':
      g.rows([[19, 14, 17]], D)
      fx.push(bubble(t.phase))
      break
  }
}

function drawEarring(g, t) {
  if (t.earring === 'None') return
  const c = t.earring === 'Gold' ? '#f0c040' : '#bff4ff'
  g.px(6, 16, c); g.px(6, 17, c)
}

function drawBackground(t) {
  const bg = BGS[t.background]
  const g = new Grid()
  g.rect(0, 0, 31, 31, bg)
  const line = shade(bg, t.background === 'Ink' ? 1.9 : 0.93)
  if (t.pattern === 'Grid') {
    for (let i = 0; i < SIZE; i += 4) { g.rect(i, 0, i, 31, line); g.rect(0, i, 31, i, line) }
  } else if (t.pattern === 'Halftone') {
    for (let y = 1; y < SIZE; y += 3) for (let x = (y % 2) * 2; x < SIZE; x += 4) g.px(x, y, line)
  }
  return g
}

// ---------------------------------------------------------------- motion (SMIL)

const begin = (phase, dur) => `-${(phase * dur).toFixed(2)}s`
const rects = (list, c) => list.map(([x0, y0, x1, y1]) =>
  `<rect x="${x0}" y="${y0}" width="${x1 - x0 + 1}" height="${y1 - y0 + 1}"${c ? ` fill="${c}"` : ''}/>`).join('')

function blink(list, c, dur, phase) {
  return `<g opacity="0">${rects(list, c)}<animate attributeName="opacity" values="0;1;0" keyTimes="0;0.94;0.975" dur="${dur}s" begin="${begin(phase, dur)}" calcMode="discrete" repeatCount="indefinite"/></g>`
}

function pulse(list, c, dur, phase, values, cls = '') {
  return `<g${cls ? ` class="${cls}"` : ''}>${rects(list, c)}<animate attributeName="opacity" values="${values}" dur="${dur}s" begin="${begin(phase, dur)}" calcMode="discrete" repeatCount="indefinite"/></g>`
}

function blinker(list, [a, b], dur, phase) {
  return `<g fill="${a}">${rects(list, '')}<animate attributeName="fill" values="${a};${b}" dur="${dur}s" begin="${begin(phase, dur)}" calcMode="discrete" repeatCount="indefinite"/></g>`
}

function scanner(phase) {
  const dur = 1.6
  const xs = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11]
  const move = (off) => `<animate attributeName="x" values="${xs.map((x) => x + off).join(';')}" dur="${dur}s" begin="${begin(phase, dur)}" calcMode="discrete" repeatCount="indefinite"/>`
  return `<g><rect x="9" y="12" width="3" height="1" fill="#4dfcff" opacity="0.35">${move(-1)}</rect><rect x="10" y="12" width="1" height="1" fill="#4dfcff">${move(0)}</rect></g>`
}

function smoke(phase) {
  const dur = 2.4
  const puff = (dx, delay) => `<rect x="${25 + dx}" y="17" width="1" height="1" fill="#d9d9d9" opacity="0"><animate attributeName="y" values="17;15;13;11;9;7" dur="${dur}s" begin="${begin((phase + delay) % 1, dur)}" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="opacity" values="0.9;0.8;0.6;0.45;0.25;0" dur="${dur}s" begin="${begin((phase + delay) % 1, dur)}" calcMode="discrete" repeatCount="indefinite"/></rect>`
  return `<g>${puff(0, 0)}${puff(1, 0.33)}${puff(0, 0.66)}</g>`
}

function bubble(phase) {
  const dur = 3
  const frames = [
    [[15, 19, 16, 20]],
    [[14, 18, 17, 21], [15, 17, 16, 17], [15, 22, 16, 22]],
    [[13, 17, 18, 22], [14, 16, 17, 16], [14, 23, 17, 23]],
  ]
  const show = (i) => {
    const v = [0, 0, 0, 0]
    v[i] = 1
    if (i === 2) v[3] = 0
    return v.join(';')
  }
  return frames.map((f, i) =>
    `<g opacity="0">${rects(f, '#ff8fc7')}${i ? `<rect x="${f[0][0] + 1}" y="${f[0][1] + 1}" width="1" height="1" fill="#ffd1e8"/>` : ''}<animate attributeName="opacity" values="${show(i)}" dur="${dur}s" begin="${begin(phase, dur)}" calcMode="discrete" repeatCount="indefinite"/></g>`
  ).join('')
}

function stars(t) {
  const r = rng(hash32(`${COLLECTION_SEED}/stars/${t.phase}`))
  let s = ''
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(r() * 32), y = Math.floor(r() * 12)
    const dur = (1.5 + r() * 2).toFixed(2)
    s += `<rect x="${x}" y="${y}" width="1" height="1" fill="#ffffff"><animate attributeName="opacity" values="1;0.2;1;0.6" dur="${dur}s" calcMode="discrete" repeatCount="indefinite"/></rect>`
  }
  return s
}

// ---------------------------------------------------------------- render

/** Animated SVG for traits `t`. `size` sets width/height attributes (omit for 100%). */
export function renderSvg(t, { size, title } = {}) {
  const f = FURS[t.fur]
  const ape = new Grid()
  const fx = []
  drawBase(ape, f, t)
  drawOutfit(ape, t, f)
  drawHead(ape, t, fx)
  drawEarring(ape, t)
  ape.outline()
  drawEyes(ape, t, f, fx)
  drawMouth(ape, t, fx)

  const bob = 1.6
  const glitch = t.fur === 'Quantum'
    ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 0;0 0;1 0;-1 0;0 0;0 0" dur="2.8s" begin="${begin(t.phase, 2.8)}" calcMode="discrete" repeatCount="indefinite" additive="sum"/>`
    : ''
  const dim = size ? ` width="${size}" height="${size}"` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"${dim} shape-rendering="crispEdges">${title ? `<title>${title}</title>` : ''}`
    + drawBackground(t).svg()
    + (t.pattern === 'Stars' ? stars(t) : '')
    + `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 1" dur="${bob}s" begin="${begin(t.phase, bob)}" calcMode="discrete" repeatCount="indefinite"/>${glitch}`
    + ape.svg() + fx.join('')
    + `</g></svg>`
}

export const apeSvg = (id, opts) => renderSvg(traitsOf(id), { title: `Quantum Ape #${id}`, ...opts })

/** Pre-reveal image: a dark silhouette with a scanning "?" */
export function hiddenSvg({ size } = {}) {
  const g = new Grid()
  g.rows(BODY, '#2a2a2a'); g.rect(12, 22, 19, 24, '#2a2a2a')
  g.rect(5, 11, 7, 15, '#2a2a2a'); g.rect(24, 11, 26, 15, '#2a2a2a')
  g.rows(HEAD, '#2a2a2a')
  g.outline('#000000')
  const q = new Grid()
  q.rows([[9, 14, 17], [10, 13, 13], [10, 18, 18], [11, 18, 18], [12, 17, 17], [13, 16, 16], [14, 15, 16], [15, 15, 16], [17, 15, 16], [18, 15, 16]], '#f3f0e8')
  const dim = size ? ` width="${size}" height="${size}"` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"${dim} shape-rendering="crispEdges"><title>Quantum Ape: unrevealed</title>`
    + `<rect width="32" height="32" fill="#f3f0e8"/>`
    + `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 1" dur="1.6s" calcMode="discrete" repeatCount="indefinite"/>${g.svg()}`
    + `<g>${q.svg()}<animate attributeName="opacity" values="1;0.3;1;1" dur="1.2s" calcMode="discrete" repeatCount="indefinite"/></g></g>`
    + `<rect x="0" y="0" width="32" height="1" fill="#111" opacity="0.18"><animate attributeName="y" values="${Array.from({ length: 16 }, (_, i) => i * 2).join(';')}" dur="1.6s" calcMode="discrete" repeatCount="indefinite"/></rect>`
    + `</svg>`
}
