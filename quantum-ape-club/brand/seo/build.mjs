// Builds sheet.html with the site icon and the social share card; shot.cjs renders them.
import { writeFileSync } from 'fs'
import { apeSvg } from '../../web/src/art/ape.js'
const ape = (id) => apeSvg(id).replace('<svg ', '<svg class="ape" preserveAspectRatio="xMidYMid slice" ')
// icon: crop to the head so it still reads at 16px
const head = (id) => ape(id).replace('viewBox="0 0 32 32"', 'viewBox="5.5 3 21 21"')
const grid = [777, 58, 7, 110]
const css = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=JetBrains+Mono:wght@400;600;800&display=swap');
*{box-sizing:border-box;margin:0}
body{background:#ddd;font-family:Archivo,sans-serif;color:#0a0a0a;padding:20px;display:flex;flex-direction:column;gap:20px;align-items:flex-start}
.ape{display:block;width:100%;height:100%;image-rendering:pixelated}
.mono{font-family:'JetBrains Mono',monospace}
#icon{width:512px;height:512px;background:transparent}
#icon .tile{width:100%;height:100%;border-radius:112px;background:#0a0a0a;padding:34px;position:relative}
#icon .in{width:100%;height:100%;border-radius:80px;overflow:hidden;background:#f3f0e8}
#icon .q{position:absolute;right:22px;top:22px;width:62px;height:62px;background:#4fd8ff;border:10px solid #0a0a0a}
#og{width:1200px;height:630px;position:relative;overflow:hidden;background-color:#fff;background-image:radial-gradient(#0a0a0a1f 1.4px,transparent 1.4px);background-size:18px 18px;border:0}
#og .l{position:absolute;left:64px;top:60px;width:600px}
#og .eb{font:800 17px 'JetBrains Mono';letter-spacing:.16em;color:#555}
#og h1{margin-top:18px;font-size:86px;line-height:.92;font-weight:900;font-variation-settings:'wdth' 125;letter-spacing:-.03em;text-transform:uppercase}
#og h1 span{display:inline-block;background:#0a0a0a;color:#fff;padding:2px 12px 6px;margin-top:6px}
#og p.s{margin-top:24px;font-size:23px;line-height:1.35;color:#222;width:560px}
#og p.s b{font-weight:800}
#og .chips{position:absolute;left:64px;bottom:58px;display:flex;gap:12px}
#og .chip{border:3px solid #0a0a0a;border-radius:12px;padding:10px 16px;font:800 18px 'JetBrains Mono';background:#fff;box-shadow:4px 4px 0 #0a0a0a}
#og .chip.k{background:#0a0a0a;color:#fff;box-shadow:4px 4px 0 #4fd8ff}
#og .g{position:absolute;right:56px;top:66px;display:grid;grid-template-columns:1fr 1fr;gap:20px;width:420px}
#og .card{aspect-ratio:1;border:4px solid #0a0a0a;border-radius:20px;overflow:hidden;box-shadow:6px 6px 0 #0a0a0a;position:relative;background:#fff}

#og .card span{position:absolute;left:8px;bottom:8px;background:#0a0a0a;color:#fff;font:800 13px 'JetBrains Mono';padding:4px 8px;border-radius:6px}
#og .url{position:absolute;right:58px;bottom:20px;font:600 15px 'JetBrains Mono';color:#555}
`
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div id="icon"><div class="tile"><div class="in">${head(777)}</div><div class="q"></div></div></div>
<div id="og">
 <div class="l"><p class="eb">GENESIS · 1,997 APES · ROBINHOOD CHAIN</p>
 <h1>Quantum<br>Ape <span>Club</span></h1>
 <p class="s">Animated pixel apes in superposition. Mint one, entangle it in the vault and <b>farm $QAPE</b> every second.</p></div>
 <div class="chips"><span class="chip">$0.10 MINT</span><span class="chip">1ST FREE*</span><span class="chip k">STAKE → $QAPE</span></div>
 <div class="g">${grid.map((id) => `<div class="card">${ape(id)}<span>#${id}</span></div>`).join('')}</div>
 <p class="url">quantum-ape-club.vercel.app</p>
</div></body></html>`
writeFileSync(new URL('./sheet.html', import.meta.url), html)
console.log('ok')
