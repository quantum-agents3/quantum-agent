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
  pattern: [['Plain', 36], ['Orbits', 13], ['Wavefunction', 12], ['Grid', 12], ['Halftone', 10], ['Stars', 10], ['Bloch Sphere', 7]],
  fur: [['Classic', 20], ['Midnight', 15], ['Golden', 14], ['Silver', 13], ['Cream', 12], ['Zombie', 10], ['Robot', 8], ['Quantum', 8]],
  eyes: [['Normal', 26], ['Sleepy', 14], ['Shades', 13], ['3D Glasses', 11], ['Visor', 10], ['Diamond', 9], ['Void', 9], ['Laser', 8]],
  mouth: [['Neutral', 24], ['Smirk', 18], ['Grin', 16], ['Frown', 12], ['Cigar', 11], ['Gold Grill', 10], ['Bubblegum', 9]],
  head: [['None', 18], ['Beanie', 15], ['Cap', 15], ['Headphones', 13], ['Mohawk', 11], ['Antenna', 10], ['Crown', 9], ['Halo', 9]],
  outfit: [['None', 14], ['Hoodie', 19], ['Tee', 18], ['Suit', 14], ['Puffer', 13], ['Lab Coat', 11], ['Gold Chain', 11]],
  earring: [['None', 88], ['Gold', 9], ['Diamond', 3]],
  particle: [['None', 70], ['Qubit Orb', 13], ['Electron', 11], ['Photon', 6]],
  // every ape is in one quantum state; Collapsed (perfectly still) is the rarest
  state: [['Superposition', 32], ['Entangled', 32], ['Tunneling', 30], ['Collapsed', 6]],
}
export const TRAIT_ORDER = ['state', 'background', 'pattern', 'fur', 'eyes', 'mouth', 'head', 'outfit', 'earring', 'particle']
export const TRAIT_LABEL = {
  state: 'Quantum State', background: 'Background', pattern: 'Pattern', fur: 'Fur', eyes: 'Eyes',
  mouth: 'Mouth', head: 'Head', outfit: 'Outfit', earring: 'Earring', particle: 'Particle',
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
  if (t.background === 'Ink' && t.pattern === 'Plain' && r() < 0.7) t.pattern = 'Stars'
  // the Bloch sphere sits top-left, where a cap brim would cover it
  if (t.pattern === 'Bloch Sphere' && t.head === 'Cap') t.pattern = 'Orbits'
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
//
// Mixed pixel sizes. Coordinates are in art pixels (0..32); every pixel is split
// into Q×Q sub-cells, so shapes can be drawn at 1, ½ or ¼ pixel:
//   1 px   silhouette, fur, hats, clothes (chunky)
//   ½ px   outline, eyes, mouths, seams, strings, chains, rim light, smoke
//   ¼ px   catchlights, sparkles, stitches, engraving, grid lines

const Q = 4
const N = SIZE * Q

class Grid {
  constructor() { this.m = new Map() }
  box(x, y, w, h, c) {
    const X = Math.round(x * Q), Y = Math.round(y * Q)
    const W = Math.round(w * Q), H = Math.round(h * Q)
    for (let j = Math.max(0, Y); j < Math.min(N, Y + H); j++) {
      for (let i = Math.max(0, X); i < Math.min(N, X + W); i++) this.m.set(j * N + i, c)
    }
  }
  px(x, y, c) { this.box(x, y, 1, 1, c) }
  dot(x, y, c, s = 0.5) { this.box(x, y, s, s, c) }
  rect(x0, y0, x1, y1, c) { this.box(x0, y0, x1 - x0 + 1, y1 - y0 + 1, c) }
  rows(spec, c) { for (const [y, x0, x1] of spec) this.box(x0, y, x1 - x0 + 1, 1, c) }
  // ellipse outline `th` px thick, rotated `ang` radians; `dash` > 0 breaks it into that many dashes
  ring(cx, cy, rx, ry, ang, th, c, dash = 0) {
    const ca = Math.cos(-ang), sa = Math.sin(-ang), R = Math.max(rx, ry) + th
    for (let j = Math.floor((cy - R) * Q); j < Math.ceil((cy + R) * Q); j++) {
      for (let i = Math.floor((cx - R) * Q); i < Math.ceil((cx + R) * Q); i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue
        const x = (i + 0.5) / Q - cx, y = (j + 0.5) / Q - cy
        const u = x * ca - y * sa, v = x * sa + y * ca
        const d = Math.hypot(u / rx, v / ry)
        if (d === 0) continue
        const grad = Math.hypot(u / (rx * rx), v / (ry * ry)) / d
        if (Math.abs(d - 1) / grad > th / 2) continue
        if (dash && Math.floor(((Math.atan2(v / ry, u / rx) + Math.PI) / (2 * Math.PI)) * dash * 2) % 2) continue
        this.m.set(j * N + i, c)
      }
    }
  }
  disc(cx, cy, r, c) {
    for (let j = Math.floor((cy - r) * Q); j < Math.ceil((cy + r) * Q); j++) {
      for (let i = Math.floor((cx - r) * Q); i < Math.ceil((cx + r) * Q); i++) {
        if (i >= 0 && j >= 0 && i < N && j < N && Math.hypot((i + 0.5) / Q - cx, (j + 0.5) / Q - cy) <= r) this.m.set(j * N + i, c)
      }
    }
  }
  del(x, y) {
    for (let j = y * Q; j < (y + 1) * Q; j++) for (let i = x * Q; i < (x + 1) * Q; i++) this.m.delete(j * N + i)
  }
  // outline `t` sub-cells thick (2 = ½ px) around everything drawn so far
  outline(c = OUT, t = 2) {
    for (let pass = 0; pass < t; pass++) {
      const add = []
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = j * N + i
        if (this.m.has(k)) continue
        if ((i > 0 && this.m.has(k - 1)) || (i < N - 1 && this.m.has(k + 1)) || (j > 0 && this.m.has(k - N)) || (j < N - 1 && this.m.has(k + N))) add.push(k)
      }
      for (const k of add) this.m.set(k, c)
    }
  }
  // merge into rects: horizontal runs, then stack identical runs vertically
  svg() {
    const done = []
    let open = new Map()
    for (let j = 0; j <= N; j++) {
      const next = new Map()
      let i = 0
      while (j < N && i < N) {
        const c = this.m.get(j * N + i)
        if (!c) { i++; continue }
        let w = 1
        while (i + w < N && this.m.get(j * N + i + w) === c) w++
        const key = `${i},${w},${c}`
        const r = open.get(key)
        if (r) { r.h++; next.set(key, r); open.delete(key) } else next.set(key, { i, j, w, h: 1, c })
        i += w
      }
      for (const r of open.values()) done.push(r)
      open = next
    }
    done.sort((a, b) => a.j - b.j || a.i - b.i)
    const n = (v) => +(v / Q).toFixed(2)
    return done.map((r) => `<rect x="${n(r.i)}" y="${n(r.j)}" width="${n(r.w)}" height="${n(r.h)}" fill="${r.c}"/>`).join('')
  }
}

const span = (y0, y1, x0, x1) => Array.from({ length: y1 - y0 + 1 }, (_, i) => [y0 + i, x0, x1])

const HEAD = [[5, 12, 19], [6, 10, 21], [7, 9, 22], ...span(8, 19, 8, 23), [20, 9, 22], [21, 10, 21], [22, 12, 19]]
const FACE = [[9, 11, 14], [9, 17, 20], ...span(10, 14, 10, 21), ...span(15, 20, 11, 20), [21, 12, 19]]
const BODY = [[25, 8, 23], [26, 6, 25], ...span(27, 31, 4, 27)]

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
const hex = (r, g, b) => '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)))
function shade(c, f) { const [r, g, b] = rgb(c); return hex(clamp(r * f), clamp(g * f), clamp(b * f)) }
function mix(a, b, t) { const A = rgb(a), B = rgb(b); return hex(...A.map((v, i) => clamp(v + (B[i] - v) * t))) }

// ---------------------------------------------------------------- drawing

function drawBase(g, f, t) {
  const mid = mix(f.base, f.shade, 0.5)
  const skinMid = mix(f.skin, f.skinShade, 0.5)
  // body + neck
  g.rows(BODY, f.base)
  g.rect(12, 22, 19, 24, f.base)
  g.box(26, 27, 2, 5, f.shade); g.box(25.5, 27, 0.5, 5, mid)
  g.box(17.5, 22, 0.5, 3, mid)
  for (const [x, y] of [[7, 28], [9.5, 29.5], [21, 28.5], [23.5, 29.5], [12, 30]]) g.box(x, y, 0.5, 1, f.shade)
  // ears with soft inner shading
  g.rect(5, 11, 7, 15, f.base); g.del(5, 11); g.del(5, 15)
  g.rect(24, 11, 26, 15, f.base); g.del(26, 11); g.del(26, 15)
  g.box(5.75, 11.75, 1.25, 3.5, f.skin); g.box(5.75, 11.75, 0.5, 3.5, f.skinShade)
  g.box(25, 11.75, 1.25, 3.5, f.skinShade); g.box(25.75, 11.75, 0.5, 3.5, shade(f.skinShade, 0.9))
  // head, shaded to the right with a ½ px blend
  g.rows(HEAD, f.base)
  g.box(22, 9, 2, 11, f.shade); g.box(21.5, 8, 0.5, 13, mid); g.box(21, 20, 2, 1, f.shade)
  // tuft of hair on top
  g.box(15, 4, 0.5, 1, f.base); g.box(15.5, 3.25, 0.5, 1.75, f.base); g.box(16, 4.25, 0.5, 0.75, f.base)
  // rim light + fur strands
  for (const [x, y, w, h] of [[12.5, 5.25, 3, 0.5], [10.5, 6.25, 1.5, 0.5], [9.5, 7.25, 1, 0.5], [8.5, 8.5, 0.5, 3], [10, 7, 1, 1]]) g.box(x, y, w, h, f.light)
  for (const [x, y] of [[11, 6.75], [18, 6], [20, 7.5], [9.5, 15], [10, 17.5], [19.5, 5.5]]) g.box(x, y, 0.5, 0.75, f.shade)
  // face
  g.rows(FACE, f.skin)
  g.box(21, 10, 1, 5, f.skinShade); g.box(20.5, 10, 0.5, 5, skinMid)
  g.box(20, 15, 1, 6, f.skinShade); g.box(19.5, 15, 0.5, 6, skinMid)
  g.rows([[21, 12, 19]], f.skinShade); g.box(12, 20.75, 8, 0.25, skinMid)
  // brows, nose, philtrum
  g.box(11, 11, 3, 0.75, f.shade); g.box(18, 11, 3, 0.75, f.shade)
  g.box(10.5, 11.25, 0.5, 0.5, f.shade); g.box(21, 11.25, 0.5, 0.5, f.shade)
  g.box(15.5, 14.25, 0.5, 1.25, mix(f.skin, '#ffffff', 0.35))
  g.box(13.75, 16, 1, 0.75, '#2b1d14'); g.box(17.25, 16, 1, 0.75, '#2b1d14')
  g.box(15.75, 17, 0.5, 1.25, f.skinShade)
  if (t.fur === 'Robot') {
    for (const [x, y] of [[9, 10], [22, 10], [9, 18], [22, 18], [6, 28], [25, 28]]) {
      g.box(x, y, 0.75, 0.75, '#e8edf3'); g.dot(x, y, '#ffffff', 0.25)
    }
    g.box(12, 22.5, 8, 0.25, f.shade); g.box(10, 9.25, 0.25, 3, '#d0dae6')
  }
  if (t.fur === 'Zombie') {
    g.box(17, 8.25, 3, 0.25, '#3b4a30')
    for (const x of [17.25, 18.25, 19.25]) g.box(x, 7.75, 0.25, 1.25, '#3b4a30')
    g.box(19, 15, 0.75, 0.75, '#8a3b3b'); g.box(12, 19.75, 0.5, 0.5, '#8a3b3b')
  }
  if (t.fur === 'Quantum') {
    const glow = '#9ff3ff'
    g.box(9.5, 13, 0.25, 4, glow); g.box(9.5, 13, 1.5, 0.25, glow); g.dot(10.75, 12.75, glow, 0.5)
    g.box(22.5, 15, 0.25, 3, glow); g.dot(22.25, 14.75, glow, 0.5)
  }
}

function drawOutfit(g, t, f) {
  const c = t.clothColor
  const dark = shade(c, 0.78)
  const light = mix(c, '#ffffff', 0.25)
  switch (t.outfit) {
    case 'Hoodie':
      g.rows(BODY, c)
      g.rows([[25, 8, 11], [25, 20, 23], [26, 6, 9], [26, 22, 25]], dark)
      g.rect(12, 24, 19, 25, f.base)
      g.box(13, 26, 0.5, 3, '#f5f5f5'); g.box(18.5, 26, 0.5, 3, '#f5f5f5')
      g.box(13, 29, 0.5, 0.5, '#9e9e9e'); g.box(18.5, 29, 0.5, 0.5, '#9e9e9e')
      g.rect(10, 30, 21, 31, dark); g.box(10, 30, 12, 0.25, light)
      g.box(26, 27, 1.5, 5, dark)
      break
    case 'Tee': {
      g.rows(BODY, c)
      g.rect(12, 25, 19, 25, f.base); g.rect(13, 26, 18, 26, f.base)
      g.box(12, 26, 1, 0.5, dark); g.box(19, 26, 1, 0.5, dark); g.box(13, 27, 6, 0.5, dark)
      const ink = c === '#ececec' ? '#1b1b1b' : '#f5f5f5'
      g.box(14.5, 28, 2, 0.5, ink); g.box(14.5, 30, 2, 0.5, ink)
      g.box(14.5, 28, 0.5, 2.5, ink); g.box(16, 28, 0.5, 2.5, ink); g.box(16, 30, 0.75, 0.5, ink); g.box(16.5, 30.5, 0.75, 0.5, ink)
      g.box(26, 27, 1.5, 5, dark)
      break
    }
    case 'Suit':
      g.rows(BODY, '#1f2430')
      g.rows([[25, 12, 19], [26, 13, 18], [27, 14, 17], [28, 14, 17], [29, 15, 16], [30, 15, 16]], '#f5f5f5')
      g.box(15, 25.5, 2, 1, '#8e2a1f'); g.box(15.25, 26.5, 1.5, 4.5, '#c0392b')
      for (const y of [27.25, 28.5, 29.75]) g.box(15.25, y, 1.5, 0.25, '#e05a4b')
      for (const [x, y] of [[11, 27], [11.5, 27.5], [12, 28], [12.5, 28.5], [20.5, 27], [20, 27.5], [19.5, 28], [19, 28.5]]) g.box(x, y, 0.5, 0.5, '#3a4254')
      g.dot(13, 30, '#0f1218'); g.dot(13, 31, '#0f1218')
      g.box(21.5, 28, 1.25, 0.5, '#f5f5f5'); g.box(21.75, 27.75, 0.5, 0.25, '#f5f5f5')
      g.box(26, 27, 1.5, 5, '#161a23')
      break
    case 'Puffer':
      g.rows(BODY, c)
      g.rect(11, 24, 20, 25, c); g.rect(13, 24, 18, 24, f.base)
      for (const y of [27, 29, 31]) { g.box(4, y, 24, 0.5, dark); g.box(4, y - 0.25, 24, 0.25, light) }
      g.box(15.75, 25.5, 0.5, 6.5, '#d9d9d9'); g.box(15.5, 26, 1, 0.75, '#bdbdbd')
      g.box(26, 27, 1.5, 5, dark)
      break
    case 'Lab Coat':
      g.rows(BODY, '#f1f1ef')
      g.rows([[25, 12, 19], [26, 13, 18], [27, 14, 17]], '#1b1b1b')
      for (const [x, y] of [[11, 26], [11.5, 26.5], [12, 27], [12.5, 27.5], [13, 28], [20.5, 26], [20, 26.5], [19.5, 27], [19, 27.5], [18.5, 28]]) g.box(x, y, 0.5, 0.5, '#c9c9c4')
      g.box(21, 29, 2.5, 0.25, '#c9c9c4')
      g.box(22, 27.5, 0.5, 1.75, '#2e86de'); g.dot(22, 27.5, '#d0d0d0', 0.25)
      g.dot(15.75, 29.5, '#bdbdb8'); g.dot(15.75, 31, '#bdbdb8')
      g.box(26, 27, 1.5, 5, '#d8d8d4')
      break
    case 'Gold Chain': {
      const pts = [[10, 25], [10.75, 25.75], [11.5, 26.5], [12.25, 27], [13, 27.5], [13.75, 27.75], [14.5, 28], [15.25, 28], [16, 28], [16.75, 28], [17.5, 27.75], [18.25, 27.5], [19, 27], [19.75, 26.5], [20.5, 25.75], [21.25, 25]]
      pts.forEach(([x, y], i) => g.box(x, y, 0.75, 0.75, i % 2 ? '#b8860b' : '#f0c040'))
      g.box(15, 28.75, 1.75, 1.75, '#f0c040'); g.box(15.5, 29.25, 0.75, 0.75, '#b8860b')
      g.dot(15, 28.75, '#fff2b0', 0.25)
      break
    }
  }
}

function drawHead(g, t, fx) {
  const c = t.hatColor
  const dark = shade(c, 0.75)
  const light = mix(c, '#ffffff', 0.3)
  switch (t.head) {
    case 'Beanie':
      g.rows([[3, 11, 20], [4, 9, 22], ...span(5, 7, 8, 23)], c)
      g.rows([[8, 8, 23]], dark)
      for (let x = 8.5; x < 23.5; x += 1) g.box(x, 8, 0.25, 1, shade(c, 0.6))
      for (let y = 4.5; y < 7.5; y += 1) for (let x = 10 + (y % 2); x < 22; x += 2) g.dot(x, y, dark, 0.25)
      g.box(11.5, 3.25, 3, 0.5, light)
      g.rect(15, 1, 16, 2, dark)
      for (const [x, y] of [[14.5, 1.25], [16.75, 0.75], [15.25, 0.5], [17, 2]]) g.dot(x, y, dark)
      break
    case 'Cap':
      g.rows([[4, 10, 21], [5, 9, 22], [6, 8, 23], [7, 8, 23]], c)
      g.box(15.75, 4, 0.25, 4, dark); g.box(12, 4.5, 0.25, 3.5, dark); g.box(19.5, 4.5, 0.25, 3.5, dark)
      g.box(15.5, 3.5, 0.75, 0.5, dark)
      g.rows([[8, 3, 23]], dark); g.box(3, 8, 20, 0.25, light)
      g.box(13.5, 5, 1.5, 1.5, '#f5f5f5'); g.dot(14, 5.5, c); g.box(14.75, 6.25, 0.5, 0.5, '#f5f5f5')
      break
    case 'Crown':
      g.rows([[5, 9, 22], [6, 9, 22]], '#e6b422')
      g.rows([[7, 9, 22]], '#b8860b'); g.box(9, 6.5, 14, 0.25, '#b8860b')
      g.rect(9, 3, 10, 4, '#e6b422'); g.rect(15, 2, 16, 4, '#e6b422'); g.rect(21, 3, 22, 4, '#e6b422')
      g.box(9.5, 2.25, 1, 0.75, '#fff2b0'); g.box(15.5, 1.25, 1, 0.75, '#fff2b0'); g.box(21.5, 2.25, 1, 0.75, '#fff2b0')
      for (const [x, gem] of [[12, '#d7263d'], [15.25, '#2e86de'], [19, '#d7263d']]) {
        g.box(x, 5.25, gem === '#2e86de' ? 1.5 : 1, 1, gem); g.dot(x, 5.25, '#ffffff', 0.25)
      }
      g.box(9, 5, 14, 0.25, '#f6d77a')
      break
    case 'Mohawk':
      g.rows([[1, 15, 16], ...span(2, 5, 14, 17)], c)
      g.rows([[2, 17, 17], [3, 17, 17]], dark)
      g.box(14, 0.5, 0.5, 1.5, c); g.box(16.5, 0, 0.5, 1, c); g.box(17.5, 1, 0.5, 1, dark)
      g.box(14.75, 1.5, 0.25, 3.5, light); g.box(15.75, 0.75, 0.25, 4, light)
      break
    case 'Headphones':
      g.rows([[3, 11, 20]], '#222222'); g.box(11, 3, 10, 0.25, '#4a4a4a')
      for (let y = 4; y <= 9; y++) { g.px(y < 6 ? 9 : 8, y, '#222222'); g.px(y < 6 ? 22 : 23, y, '#222222') }
      g.rect(4, 10, 7, 16, '#222222'); g.rect(24, 10, 27, 16, '#222222')
      g.box(4.25, 10.25, 0.25, 6.5, '#444444'); g.box(27.5, 10.25, 0.25, 6.5, '#111111')
      g.box(5, 12, 2, 3, c); g.box(5.5, 12.5, 1, 2, dark); g.dot(5, 12, light, 0.25)
      g.box(25, 12, 2, 3, c); g.box(25.5, 12.5, 1, 2, dark); g.dot(25, 12, light, 0.25)
      break
    case 'Antenna':
      g.box(15.75, 2, 0.5, 3, '#555b63'); g.box(15.25, 4.5, 1.5, 0.5, '#555b63')
      fx.push(blinker([[15, 0.25, 2, 2]], ['#ff3b3b', '#5a1515'], 1.2, t.phase))
      fx.push(boxes([[15.25, 0.5, 0.5, 0.5]], '#ffd0d0'))
      break
    case 'Halo':
      fx.push(pulse([[11, 0.25, 10, 0.5], [10.5, 0.75, 0.5, 1], [21, 0.75, 0.5, 1], [11, 1.75, 10, 0.5], [12, 0.25, 2, 0.25]], '#ffe27a', 2.4, t.phase, '0.55;1;0.55'))
      break
  }
}

function drawEyes(g, t, f, fx) {
  const L = 11, R = 18
  switch (t.eyes) {
    case 'Normal':
    case 'Sleepy':
      for (const x of [L, R]) {
        g.box(x, 12, 3, 2, '#ffffff')
        g.box(x + 1, 12.25, 1, 1.5, OUT)
        g.dot(x + 1.25, 12.5, '#ffffff', 0.25)
        g.box(x + 0.25, 14, 2.5, 0.25, f.skinShade)
        if (t.eyes === 'Sleepy') { g.box(x, 12, 3, 1, f.shade); g.box(x, 13, 3, 0.25, OUT) }
      }
      // blink: lids drop for a moment every ~4s
      fx.push(blink([[L, 12, 3, 2], [R, 12, 3, 2]], [[L, 13.75, 3, 0.25], [R, 13.75, 3, 0.25]], f.shade, 4.2, t.phase))
      break
    case 'Shades':
      g.rows([[12, 10, 21], [13, 10, 14], [13, 17, 21]], OUT)
      g.box(8, 12, 2, 0.5, OUT); g.box(22, 12, 2, 0.5, OUT)
      for (const x of [L, R]) {
        g.box(x, 12.25, 0.75, 0.5, '#ffffff'); g.dot(x + 0.75, 12.75, '#ffffff', 0.25); g.box(x + 1.25, 13.25, 1, 0.25, '#3a3a3a')
      }
      break
    case '3D Glasses':
      g.box(10, 11.5, 12, 3, '#f5f5f5'); g.box(8, 12.25, 2, 0.5, '#f5f5f5'); g.box(22, 12.25, 2, 0.5, '#f5f5f5')
      g.box(10.5, 12, 3.5, 2, '#ff4d4d'); g.box(18, 12, 3.5, 2, '#4da3ff')
      g.dot(10.75, 12.25, '#ffd3d3', 0.25); g.dot(18.25, 12.25, '#d6ebff', 0.25)
      g.box(14, 12.75, 4, 0.25, '#d0d0d0')
      break
    case 'Visor':
      g.box(9, 11, 14, 3, '#151515'); g.box(8, 11.75, 1, 1.5, '#151515'); g.box(23, 11.75, 1, 1.5, '#151515')
      g.box(9.5, 11.25, 13, 0.25, '#3a3a3a'); g.box(9.5, 13.5, 13, 0.25, '#0a0a0a')
      fx.push(scanner(t.phase))
      break
    case 'Diamond':
      for (const x of [L, R]) {
        g.box(x, 12, 3, 2, '#bff4ff')
        g.box(x, 12, 1.5, 1, '#e8fdff'); g.box(x + 1.5, 13, 1.5, 1, '#7fdcef'); g.box(x + 1, 12.5, 1, 1, '#ffffff')
      }
      fx.push(pulse([[13.5, 10.5, 0.25, 1], [13.125, 10.875, 1, 0.25], [20.5, 10.5, 0.25, 1], [20.125, 10.875, 1, 0.25]], '#ffffff', 1.6, t.phase, '0;1;0'))
      break
    case 'Void':
      for (const x of [L, R]) { g.box(x, 12, 3, 2, OUT); g.dot(x + 1, 12.25, '#ffffff'); g.dot(x + 2, 13.25, '#7a7a7a', 0.25) }
      break
    case 'Laser':
      for (const x of [L, R]) { g.box(x, 12, 3, 2, '#ff2a2a'); g.box(x + 1, 12.5, 1, 1, '#ffd0d0'); g.dot(x + 1.25, 12.75, '#ffffff') }
      fx.push(pulse([[14, 12.25, 4, 1.5], [21, 12, 11, 2]], '#ff3030', 0.5, t.phase, '0.85;0.45;0.75;0.55'))
      fx.push(pulse([[14, 12.75, 4, 0.5], [21, 12.75, 11, 0.5]], '#fff0f0', 0.5, t.phase, '1;0.7;1;0.8'))
      break
  }
}

function drawMouth(g, t, f, fx) {
  const D = '#3a2a20'
  switch (t.mouth) {
    case 'Neutral':
      g.box(13, 19, 6, 0.5, D); g.box(14, 19.75, 4, 0.25, f.skinShade)
      break
    case 'Smirk':
      g.box(13, 19.25, 4.5, 0.5, D); g.box(17.5, 18.75, 0.5, 0.5, D); g.box(18, 18.25, 0.5, 0.5, D)
      g.dot(18.5, 18.5, f.skinShade, 0.25)
      break
    case 'Frown':
      g.box(14, 19, 4, 0.5, D); g.dot(13.5, 19.5, D); g.dot(13, 20, D); g.dot(18, 19.5, D); g.dot(18.5, 20, D)
      break
    case 'Grin':
    case 'Gold Grill': {
      const gold = t.mouth === 'Gold Grill'
      g.box(12.5, 18.5, 7, 2, D)
      g.box(13, 18.75, 6, 1, gold ? '#f0c040' : '#ffffff')
      for (const x of [14.5, 16, 17.5]) g.box(x, 18.75, 0.25, 1, gold ? '#b8860b' : '#d6d6d6')
      g.box(14.5, 19.75, 3, 0.5, '#c75a65')
      if (gold) { g.dot(13.25, 18.75, '#fff2b0', 0.25); g.dot(16.25, 18.75, '#fff2b0', 0.25) }
      break
    }
    case 'Cigar':
      g.box(13, 19, 3.5, 0.5, D)
      g.box(16.5, 18.75, 6.5, 1, '#6b4226'); g.box(16.5, 18.75, 6.5, 0.25, '#8a5a36')
      g.box(18.5, 18.75, 0.75, 1, '#c0392b'); g.dot(18.75, 19, '#f0c040', 0.25)
      g.box(23, 18.75, 1, 1, '#9a9a9a'); g.dot(23.25, 19, '#c4c4c4', 0.25)
      fx.push(blinker([[24, 18.75, 0.5, 1]], ['#ff7b1c', '#ffd23f'], 0.9, t.phase))
      fx.push(smoke(t.phase))
      break
    case 'Bubblegum':
      g.box(14, 19, 4, 0.5, D)
      fx.push(bubble(t.phase))
      break
  }
}

function drawEarring(g, t) {
  if (t.earring === 'Gold') {
    for (const [x, y, w, h] of [[5.75, 15.75, 1, 0.25], [5.75, 16.75, 1, 0.25], [5.75, 15.75, 0.25, 1.25], [6.5, 15.75, 0.25, 1.25]]) g.box(x, y, w, h, '#f0c040')
    g.dot(5.75, 15.75, '#fff2b0', 0.25)
  } else if (t.earring === 'Diamond') {
    g.box(5.75, 15.75, 0.75, 0.75, '#bff4ff'); g.dot(5.75, 15.75, '#ffffff', 0.25)
  }
}

function drawBackground(t) {
  const bg = BGS[t.background]
  const g = new Grid()
  const fx = []
  const dark = t.background === 'Ink'
  g.box(0, 0, 32, 32, bg)
  const line = shade(bg, dark ? 1.9 : 0.92)
  const ink = shade(bg, dark ? 2.6 : 0.7)
  const wave = shade(bg, dark ? 2.1 : 0.86)
  const accent = dark ? '#4dfcff' : '#1d6fd1'
  switch (t.pattern) {
    case 'Grid':
      for (let i = 0; i < SIZE; i += 4) { g.box(i, 0, 0.25, 32, line); g.box(0, i, 32, 0.25, line) }
      break
    case 'Halftone':
      // dots grow toward the bottom: ¼ → ½ → 1 px
      for (let y = 1; y < SIZE; y += 3) {
        const s = y > 21 ? 1 : y > 10 ? 0.5 : 0.25
        for (let x = (y % 2) * 2; x < SIZE; x += 4) g.box(x, y, s, s, line)
      }
      break
    case 'Wavefunction': {
      // ψ: a wave packet across the top in ½ px, fainter ¼ px echoes down the sides
      const packet = (y0, amp, k, width, th, c, x0 = 0, x1 = SIZE) => {
        const at = (x) => Math.round((y0 + amp * Math.exp(-(((x - 16) / width) ** 2)) * Math.sin(k * (x - 16))) * 4) / 4
        for (let x = x0; x < x1; x += 0.25) {
          const y = at(x), prev = at(x - 0.25)
          // join steep steps so the line stays unbroken
          const top = Math.min(y, prev + (prev < y ? 0.25 : 0)), bottom = Math.max(y, prev - (prev > y ? 0.25 : 0))
          g.box(x, top, 0.25, bottom - top + th, c)
        }
      }
      packet(3.5, 2.6, 1.3, 9, 0.5, ink)
      for (const [y, a] of [[11, 1.2], [17, 1], [23, 0.8]]) {
        packet(y, a * 3, 1.1, 30, 0.25, wave, 0, 7)
        packet(y, a * 3, 1.1, 30, 0.25, wave, 25, 32)
      }
      fx.push(`<rect x="0" y="0" width="0.5" height="0.5" fill="${accent}">${anim('x', Array.from({ length: 32 }, (_, i) => i).join(';'), 2.4, t.phase)}${anim('y', Array.from({ length: 32 }, (_, i) => +(Math.round((3.5 + 2.6 * Math.exp(-(((i - 16) / 9) ** 2)) * Math.sin(1.3 * (i - 16))) * 4) / 4 - 0.25).toFixed(2)).join(';'), 2.4, t.phase)}</rect>`)
      break
    }
    case 'Orbits': {
      const orbits = [[0, 13.5, 4.2], [Math.PI / 3, 13.5, 4.2], [-Math.PI / 3, 13.5, 4.2]]
      for (const [ang, rx, ry] of orbits) g.ring(16, 14, rx, ry, ang, 0.25, ink)
      orbits.forEach(([ang, rx, ry], i) => fx.push(orbiter(16, 14, rx, ry, ang, 0.5, accent, 3.6 + i, (t.phase + i * 0.37) % 1)))
      break
    }
    case 'Bloch Sphere': {
      const cx = 5, cy = 5, r = 3.5
      g.ring(cx, cy, r, r, 0, 0.25, ink)
      g.ring(cx, cy, r, 1, 0, 0.25, ink, 6)
      g.box(cx - 0.125, cy - r - 0.75, 0.25, 2 * r + 1.5, line)
      g.dot(cx - 0.25, cy - r - 0.25, ink); g.dot(cx - 0.25, cy + r - 0.25, ink)
      fx.push(blochVector(cx, cy, accent, t.phase))
      break
    }
  }
  return { g, fx }
}

// a dot travelling round an ellipse
function orbitPoints(cx, cy, rx, ry, ang, n) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const u = Math.cos(a) * rx, v = Math.sin(a) * ry
    pts.push([cx + u * Math.cos(ang) - v * Math.sin(ang), cy + u * Math.sin(ang) + v * Math.cos(ang)])
  }
  return pts
}

function orbiter(cx, cy, rx, ry, ang, size, c, dur, phase) {
  const pts = orbitPoints(cx, cy, rx, ry, ang, 36)
  const q = (v) => Math.round(v * 4) / 4 - size / 2
  return `<rect x="${q(pts[0][0])}" y="${q(pts[0][1])}" width="${size}" height="${size}" fill="${c}">`
    + anim('x', pts.map((p) => q(p[0])).join(';'), dur, phase)
    + anim('y', pts.map((p) => q(p[1])).join(';'), dur, phase)
    + `</rect>`
}

// state vector precessing around the Bloch sphere's z axis
function blochVector(cx, cy, c, phase) {
  const pts = orbitPoints(cx, cy - 2.2, 2.4, 0.7, 0, 24)
  const q = (v) => Math.round(v * 4) / 4
  const dur = 3
  return `<g><line x1="${cx}" y1="${cy}" x2="${q(pts[0][0])}" y2="${q(pts[0][1])}" stroke="${c}" stroke-width="0.25">`
    + anim('x2', pts.map((p) => q(p[0])).join(';'), dur, phase) + anim('y2', pts.map((p) => q(p[1])).join(';'), dur, phase)
    + `</line><rect x="${q(pts[0][0]) - 0.25}" y="${q(pts[0][1]) - 0.25}" width="0.5" height="0.5" fill="${c}">`
    + anim('x', pts.map((p) => q(p[0]) - 0.25).join(';'), dur, phase) + anim('y', pts.map((p) => q(p[1]) - 0.25).join(';'), dur, phase)
    + `</rect></g>`
}

function drawParticle(t, fx) {
  switch (t.particle) {
    case 'Qubit Orb': {
      const g = new Grid()
      g.ring(27.5, 5, 2.4, 0.8, -0.35, 0.25, '#9ad7ff')
      g.disc(27.5, 5, 1.25, '#4dfcff'); g.disc(27.5, 5, 0.75, '#b9fdff')
      g.dot(27, 4.25, '#ffffff', 0.25)
      fx.push(`<g>${g.svg()}<animateTransform attributeName="transform" type="translate" values="0 0;0 -0.5;0 -0.75;0 -0.5" dur="2s" begin="${begin(t.phase, 2)}" calcMode="discrete" repeatCount="indefinite"/>${anim('opacity', '1;0.85;1;0.9', 1.2, t.phase)}</g>`)
      break
    }
    case 'Electron': {
      const g = new Grid()
      g.ring(16, 9.5, 11, 2.6, -0.2, 0.25, '#7fd8ff', 18)
      fx.push(`<g opacity="0.55">${g.svg()}</g>`)
      fx.push(orbiter(16, 9.5, 11, 2.6, -0.2, 0.75, '#4dfcff', 2.2, t.phase))
      break
    }
    case 'Photon': {
      const dur = 2.6, p = begin(t.phase, dur)
      const xs = Array.from({ length: 20 }, (_, i) => -3 + i * 2)
      const ys = xs.map((x) => +(1 + x * 0.12).toFixed(2))
      fx.push(`<g><rect x="-3" y="1" width="1.5" height="0.25" fill="#fff3a6"><animate attributeName="x" values="${xs.join(';')}" dur="${dur}s" begin="${p}" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="y" values="${ys.join(';')}" dur="${dur}s" begin="${p}" calcMode="discrete" repeatCount="indefinite"/></rect>`
        + `<rect x="-1.5" y="0.875" width="0.5" height="0.5" fill="#ffffff"><animate attributeName="x" values="${xs.map((x) => x + 1.5).join(';')}" dur="${dur}s" begin="${p}" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="y" values="${ys.map((y) => +(y - 0.125).toFixed(3)).join(';')}" dur="${dur}s" begin="${p}" calcMode="discrete" repeatCount="indefinite"/></rect></g>`)
      break
    }
  }
}

// Quantum State: drawn around the finished ape (referenced as #id)
function stateLayers(t, id) {
  const ref = `<use href="#${id}"/>`
  switch (t.state) {
    case 'Superposition':
      // a faint second copy flickers left/right, then collapses back
      return {
        under: `<g opacity="0">${ref}<animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 0;-1.5 0;-1.5 0;1.5 0;1.5 0;-0.5 0;0 0;0 0" dur="3.6s" begin="${begin(t.phase, 3.6)}" calcMode="discrete" repeatCount="indefinite"/>${anim('opacity', '0;0;0;0.32;0.22;0.32;0.22;0.12;0;0', 3.6, t.phase)}</g>`,
        over: '',
      }
    case 'Entangled': {
      // eyes and two particles change colour together
      const cols = '#4dfcff;#ff4dd8;#ffe27a;#4dfcff'
      const eyes = `<g opacity="0.38" fill="#4dfcff">${rects([[11, 12, 3, 2], [18, 12, 3, 2]], '')}${anim('fill', cols, 2.4, t.phase)}</g>`
      const pair = (x, y) => `<rect x="${x}" y="${y}" width="0.75" height="0.75"/><rect x="${x + 0.25}" y="${y - 0.5}" width="0.25" height="1.75"/><rect x="${x - 0.5}" y="${y + 0.25}" width="1.75" height="0.25"/>`
      return { under: '', over: `${eyes}<g fill="#4dfcff">${pair(2.5, 9)}${pair(28.75, 9)}${anim('fill', cols, 2.4, t.phase)}${anim('opacity', '1;0.5;1;0.7', 0.6, t.phase)}</g>` }
    }
    case 'Tunneling': {
      // slices of the ape blink out of existence for an instant
      const bg = BGS[t.background]
      const band = (y, h, delay) => `<g opacity="0"><rect x="3" y="${y}" width="26" height="${h}" fill="${bg}"/>${anim('opacity', '0;0;0;0;1;0;1;0;0;0;0;0', 3, (t.phase + delay) % 1)}</g>`
      return { under: '', over: band(9, 1, 0) + band(17.5, 0.5, 0.31) + band(27, 1, 0.63) }
    }
    default:
      return { under: '', over: '' }
  }
}

// ---------------------------------------------------------------- motion (SMIL)

const begin = (phase, dur) => `-${(phase * dur).toFixed(2)}s`
const n2 = (v) => +v.toFixed(3)
// list of [x, y, w, h] in art pixels
const rects = (list, c) => list.map(([x, y, w, h]) =>
  `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}"${c ? ` fill="${c}"` : ''}/>`).join('')
const boxes = (list, c) => `<g>${rects(list, c)}</g>`
const anim = (attr, values, dur, phase, extra = '') =>
  `<animate attributeName="${attr}" values="${values}" dur="${dur}s" begin="${begin(phase, dur)}" calcMode="discrete" repeatCount="indefinite"${extra}/>`

function blink(lids, lashes, c, dur, phase) {
  return `<g opacity="0">${rects(lids, c)}${rects(lashes, OUT)}${anim('opacity', '0;1;0', dur, phase, ' keyTimes="0;0.94;0.975"')}</g>`
}

function pulse(list, c, dur, phase, values) {
  return `<g>${rects(list, c)}${anim('opacity', values, dur, phase)}</g>`
}

function blinker(list, [a, b], dur, phase) {
  return `<g fill="${a}">${rects(list, '')}${anim('fill', `${a};${b}`, dur, phase)}</g>`
}

function scanner(phase) {
  const dur = 1.6
  const xs = []
  for (let x = 10; x <= 21; x += 0.5) xs.push(x)
  for (let x = 20.5; x > 10; x -= 0.5) xs.push(x)
  const move = (off) => anim('x', xs.map((x) => x + off).join(';'), dur, phase)
  return `<g><rect x="9" y="12" width="2.5" height="1" fill="#4dfcff" opacity="0.3">${move(-1)}</rect>`
    + `<rect x="10" y="12.25" width="0.5" height="0.5" fill="#d9feff">${move(0)}</rect></g>`
}

// smoke puffs rise and shrink: 1 px → ½ px → ¼ px
function smoke(phase) {
  const dur = 2.4
  const puff = (dx, delay) => {
    const p = (phase + delay) % 1
    return `<rect x="${24 + dx}" y="17.5" width="1" height="1" fill="#d9d9d9" opacity="0">`
      + anim('y', '17.5;16;14.5;13;11.75;10.5', dur, p)
      + anim('x', [0, 0.25, 0, 0.5, 0.25, 0.75].map((v) => 24 + dx + v).join(';'), dur, p)
      + anim('width', '1;1;0.75;0.5;0.5;0.25', dur, p)
      + anim('height', '1;1;0.75;0.5;0.5;0.25', dur, p)
      + anim('opacity', '0.9;0.8;0.65;0.5;0.3;0', dur, p)
      + `</rect>`
  }
  return `<g>${puff(0, 0)}${puff(0.5, 0.33)}${puff(-0.25, 0.66)}</g>`
}

function bubble(phase) {
  const dur = 3
  const pink = '#ff8fc7', rim = '#e0609e', hi = '#ffe3f1'
  // rounded blobs out of ½ px rows
  const disc = (cx, cy, r) => {
    const out = []
    for (let y = -r; y < r; y += 0.5) {
      const yy = y + 0.25
      const w = Math.sqrt(Math.max(0, r * r - yy * yy))
      const half = Math.round(w * 2) / 2
      if (half > 0) out.push([cx - half, cy + y, half * 2, 0.5])
    }
    return out
  }
  const frames = [
    [disc(16, 19.5, 0.75), []],
    [disc(16, 19.5, 1.75), [[15, 18.25, 0.5, 0.5]]],
    [disc(16, 19.5, 2.75), [[14.5, 17.5, 0.75, 0.5], [14.25, 18, 0.25, 0.5]]],
  ]
  return frames.map(([d, shine], i) => {
    const v = [0, 0, 0, 0]
    v[i] = 1
    const ring = d.map(([x, y, w, h]) => [x - 0.25, y, w + 0.5, h])
    return `<g opacity="0">${rects(ring, rim)}${rects(d, pink)}${rects(shine, hi)}${anim('opacity', v.join(';'), dur, phase)}</g>`
  }).join('')
}

// twinkling stars in three sizes, the big ones with a ¼ px cross flare
function stars(t) {
  const r = rng(hash32(`${COLLECTION_SEED}/stars/${t.phase}`))
  let s = ''
  for (let i = 0; i < 11; i++) {
    const x = Math.floor(r() * 62) / 2, y = Math.floor(r() * 26) / 2
    const size = [0.25, 0.25, 0.5, 0.5, 1][Math.floor(r() * 5)]
    const dur = (1.5 + r() * 2).toFixed(2)
    const flare = size === 1
      ? rects([[x + 0.375, y - 0.75, 0.25, 0.75], [x + 0.375, y + 1, 0.25, 0.75], [x - 0.75, y + 0.375, 0.75, 0.25], [x + 1, y + 0.375, 0.75, 0.25]], '#cfd6ff')
      : ''
    s += `<g>${rects([[x, y, size, size]], '#ffffff')}${flare}<animate attributeName="opacity" values="1;0.2;1;0.6" dur="${dur}s" calcMode="discrete" repeatCount="indefinite"/></g>`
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
  drawMouth(ape, t, f, fx)
  drawParticle(t, fx)

  const id = 'q' + hash32(dna(t)).toString(36)
  const back = drawBackground(t)
  const state = stateLayers(t, id)
  const still = t.state === 'Collapsed'

  // Quantum fur: cyan/magenta split copies flash during the glitch
  const split = t.fur === 'Quantum'
    ? `<filter id="${id}c"><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter><filter id="${id}m"><feColorMatrix values="0 0 0 0 1  0 0 0 0 0.3  0 0 0 0 0.85  0 0 0 1 0"/></filter>`
    : ''
  const splitUse = t.fur === 'Quantum'
    ? [['c', '-0.75 0'], ['m', '0.75 0']].map(([k, d]) => `<g opacity="0" transform="translate(${d})"><use href="#${id}" filter="url(#${id}${k})"/>${anim('opacity', '0;0;0;0;0.55;0.4;0;0', 2.8, t.phase)}</g>`).join('')
    : ''
  const glitch = t.fur === 'Quantum'
    ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 0;0 0;0.5 0;-0.5 0;0.25 0;0 0" dur="2.8s" begin="${begin(t.phase, 2.8)}" calcMode="discrete" repeatCount="indefinite" additive="sum"/>`
    : ''
  const bob = still ? '' : `<animateTransform attributeName="transform" type="translate" values="0 0;0 0.5" dur="1.6s" begin="${begin(t.phase, 1.6)}" calcMode="discrete" repeatCount="indefinite"/>`
  const dim = size ? ` width="${size}" height="${size}"` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"${dim} shape-rendering="crispEdges">${title ? `<title>${title}</title>` : ''}`
    + `<defs>${split}<g id="${id}">${ape.svg()}${fx.join('')}</g></defs>`
    + back.g.svg() + back.fx.join('')
    + (t.pattern === 'Stars' ? stars(t) : '')
    + `<g>${bob}${state.under}${splitUse}<g>${glitch}<use href="#${id}"/></g>${state.over}</g>`
    + `</svg>`
}

export const apeSvg = (id, opts) => renderSvg(traitsOf(id), { title: `Quantum Ape #${id}`, ...opts })

/** Pre-reveal image: a dark silhouette with a flickering "?" */
export function hiddenSvg({ size } = {}) {
  const g = new Grid()
  const S = '#2a2a2a'
  g.rows(BODY, S); g.rect(12, 22, 19, 24, S)
  g.rect(5, 11, 7, 15, S); g.del(5, 11); g.del(5, 15)
  g.rect(24, 11, 26, 15, S); g.del(26, 11); g.del(26, 15)
  g.rows(HEAD, S)
  g.box(15, 4, 0.5, 1, S); g.box(15.5, 3.25, 0.5, 1.75, S); g.box(16, 4.25, 0.5, 0.75, S)
  g.box(12.5, 5.25, 3, 0.5, '#3a3a3a'); g.box(8.5, 8.5, 0.5, 3, '#3a3a3a')
  g.outline('#000000')
  const q = new Grid()
  q.rows([[9, 14, 17], [10, 13, 13], [10, 18, 18], [11, 18, 18], [12, 17, 17], [13, 16, 16], [14, 15, 16], [15, 15, 16], [17, 15, 16], [18, 15, 16]], '#f3f0e8')
  const dim = size ? ` width="${size}" height="${size}"` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"${dim} shape-rendering="crispEdges"><title>Quantum Ape: unrevealed</title>`
    + `<rect width="32" height="32" fill="#f3f0e8"/>`
    + `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 0.5" dur="1.6s" calcMode="discrete" repeatCount="indefinite"/>${g.svg()}`
    + `<g>${q.svg()}<animate attributeName="opacity" values="1;0.3;1;1" dur="1.2s" calcMode="discrete" repeatCount="indefinite"/></g></g>`
    + `<rect x="0" y="0" width="32" height="0.5" fill="#111" opacity="0.15"><animate attributeName="y" values="${Array.from({ length: 32 }, (_, i) => i).join(';')}" dur="1.6s" calcMode="discrete" repeatCount="indefinite"/></rect>`
    + `</svg>`
}
