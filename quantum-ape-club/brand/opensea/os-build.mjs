import { writeFileSync } from 'fs'
import { apeSvg, traitsOf, collection, SUPPLY } from '../../web/src/art/ape.js'
const svg = (id) => apeSvg(id).replace('<svg ', '<svg class="ape" preserveAspectRatio="xMidYMid slice" ')
const strip = [7, 58, 18, 110, 777, 25, 8, 64, 120, 6, 42]
const all = collection()
const pick = (f, skip = []) => { for (let i = 1; i <= SUPPLY; i++) if (!skip.includes(i) && f(all[i])) return i }
const s1 = pick((t) => t.state === 'Superposition' && t.fur === 'Quantum')
const t1 = pick((t) => t.state === 'Tunneling' && t.particle === 'Photon')
const s2 = pick((t) => t.state === 'Superposition' && t.pattern === 'Bloch Sphere', [s1])
const t2 = pick((t) => t.state === 'Tunneling' && t.pattern === 'Wavefunction', [t1])
const feat = [s1, 777, t1, 58, s2, t2]
console.log('featured', feat.join(','), feat.map((i) => all[i].state).join(','))
const state = (id) => traitsOf(id).state.toUpperCase()
const css = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=JetBrains+Mono:wght@400;600;800&display=swap');
*{box-sizing:border-box;margin:0}
body{background:#ddd;font-family:Archivo,sans-serif;color:#0a0a0a;padding:20px;display:flex;flex-direction:column;gap:20px;align-items:flex-start}
.ape{display:block;width:100%;height:100%;image-rendering:pixelated}
.mono{font-family:'JetBrains Mono',monospace}
.dots{background-color:#fff;background-image:radial-gradient(#0a0a0a22 1.2px,transparent 1.2px);background-size:14px 14px}
/* profile */
#pfp{width:1000px;height:1000px;position:relative;display:grid;place-items:center;background:#0a0a0a;overflow:hidden}
#pfp .ring{position:absolute;inset:0}
#pfp .ring ellipse{fill:none;stroke:#fff;stroke-width:7;opacity:.55}
#pfp .core{width:560px;height:560px;border:14px solid #fff;border-radius:60px;overflow:hidden;position:relative;z-index:2;box-shadow:0 0 0 14px #0a0a0a}
#pfp .e{fill:#4fd8ff}
/* banner */
#banner{width:1400px;height:350px;position:relative;overflow:hidden;border-bottom:4px solid #0a0a0a}
#banner .row{position:absolute;left:-40px;right:-40px;top:34px;display:flex;gap:18px;justify-content:center}
#banner .card{flex:none;width:150px;height:150px;border:3px solid #0a0a0a;border-radius:16px;overflow:hidden;box-shadow:5px 5px 0 #0a0a0a;background:#fff}
#banner .card:nth-child(odd){transform:translateY(22px)}
#banner .plate{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);background:#0a0a0a;color:#fff;border-radius:18px;padding:16px 34px 14px;text-align:center;box-shadow:6px 6px 0 #4fd8ff}
#banner .plate h1{font-size:58px;line-height:.95;font-weight:900;font-variation-settings:'wdth' 125;letter-spacing:-.02em;text-transform:uppercase;white-space:nowrap}
#banner .plate p{font-size:14px;letter-spacing:.18em;margin-top:8px;color:#a9a9a6;white-space:nowrap}
#banner .plate p b{color:#4fd8ff;font-weight:800}
/* featured */
#feat{width:600px;height:400px;position:relative;overflow:hidden;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;gap:14px;padding:22px 22px 70px}
#feat .card{border:3px solid #0a0a0a;border-radius:14px;overflow:hidden;box-shadow:4px 4px 0 #0a0a0a;position:relative}
#feat .card span{position:absolute;left:6px;bottom:6px;background:#0a0a0a;color:#fff;font:800 9px 'JetBrains Mono';letter-spacing:.08em;padding:3px 6px;border-radius:5px}
#feat .bar{position:absolute;left:0;right:0;bottom:0;height:54px;background:#0a0a0a;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 22px}
#feat .bar h2{font-size:22px;font-weight:900;font-variation-settings:'wdth' 120;text-transform:uppercase}
#feat .bar p{font:600 11px 'JetBrains Mono';color:#a9a9a6;letter-spacing:.1em}
`
const orbit = `<svg class="ring" viewBox="0 0 1000 1000">
<ellipse cx="500" cy="500" rx="455" ry="160"/><ellipse cx="500" cy="500" rx="455" ry="160" transform="rotate(60 500 500)"/><ellipse cx="500" cy="500" rx="455" ry="160" transform="rotate(-60 500 500)"/>
<rect class="e" x="935" y="480" width="40" height="40"/><rect class="e" x="250" y="88" width="34" height="34" transform="rotate(60 500 500)"/><rect class="e" x="120" y="610" width="30" height="30"/></svg>`
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div id="pfp">${orbit}<div class="core">${svg(777)}</div></div>
<div id="banner" class="dots"><div class="row">${strip.map((id) => `<div class="card">${svg(id)}</div>`).join('')}</div>
<div class="plate"><h1>Quantum Ape Club</h1><p class="mono">1997 ANIMATED PIXEL APES · ROBINHOOD CHAIN · STAKE → <b>$QAPE</b></p></div></div>
<div id="feat" class="dots">${feat.map((id) => `<div class="card">${svg(id)}<span>|ψ⟩ ${state(id)}</span></div>`).join('')}
<div class="bar"><h2>Quantum Ape Club</h2><p class="mono">1997 · ROBINHOOD CHAIN</p></div></div>
</body></html>`
writeFileSync('sheet.html', html)
console.log('ok')
