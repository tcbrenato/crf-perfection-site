// Visuel « Bonne année 2027 » CRF Perfection, 1080 × 1350 (FR et EN).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ICI = new URL('.', import.meta.url).pathname;
const b64 = (p) => readFileSync(p).toString('base64');
const NM = `${ICI}node_modules/@fontsource`;
const fontes = [500, 600, 700, 800, 900].map((w) => `@font-face{font-family:"Inter Tight";font-weight:${w};src:url(data:font/woff2;base64,${b64(`${NM}/inter-tight/files/inter-tight-latin-${w}-normal.woff2`)})}`).join('')
  + `@font-face{font-family:"Great Vibes";src:url(data:font/woff2;base64,${b64(`${NM}/great-vibes/files/great-vibes-latin-400-normal.woff2`)})}`;
const LOGO = `data:image/png;base64,${b64(`${ICI}../../../public/logos/crf-perfection-couleur.png`)}`;

const T = {
  fr: { script: 'Bonne année', titre: '2027', msg: 'Que cette nouvelle année apporte <b>santé</b>, <b>paix</b> et <b>réussite</b> à vous, à vos équipes et à vos ports.', sign: 'La Direction Générale et toute l’équipe de CRF Perfection' },
  en: { script: 'Happy New Year', titre: '2027', msg: 'May the new year bring <b>health</b>, <b>peace</b> and <b>success</b> to you, your teams and your ports.', sign: 'The Director General and the whole CRF Perfection team' },
};

// Boule rayée (coin)
const boule = (id, c1, c2) => `<svg viewBox="0 0 200 200" width="100%" height="100%"><defs>
<radialGradient id="g${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>
<clipPath id="k${id}"><circle cx="100" cy="100" r="98"/></clipPath></defs>
<circle cx="100" cy="100" r="98" fill="url(#g${id})"/>
<g clip-path="url(#k${id})" stroke="#000" stroke-opacity=".16" stroke-width="5" fill="none">
${Array.from({ length: 12 }, (_, i) => `<path d="M${-60 + i * 22} -10 Q ${40 + i * 22} 100 ${-60 + i * 22} 210"/>`).join('')}</g>
<ellipse cx="68" cy="58" rx="30" ry="18" fill="#fff" opacity=".35" transform="rotate(-30 68 58)"/></svg>`;

// Étoile à 5 branches
const etoile = (x, y, r, fill = '#E7B84A') => {
  const p = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`; }).join(' ');
  return `<polygon points="${p}" fill="${fill}" stroke="#b8862a" stroke-width="${Math.max(1, r / 10)}"/>`;
};

// Sapin bleu nuit, étoiles dorées, boules bordeaux et or, guirlande lumineuse
function sapin() {
  const W = 520, cx = W / 2;
  const etages = [[110, 40, 230], [190, 30, 300], [275, 25, 380], [365, 18, 460]]; // [base y, top offset, largeur]
  let s = `<svg viewBox="0 0 ${W} 520" width="${W}" height="520"><defs>
  <linearGradient id="br" x1="0" x2="1"><stop offset="0" stop-color="#22385a"/><stop offset=".5" stop-color="#1B2A41"/><stop offset="1" stop-color="#121d2e"/></linearGradient>
  <radialGradient id="or" cx="35%" cy="30%"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#E7B84A"/><stop offset="1" stop-color="#9c6b12"/></radialGradient>
  <radialGradient id="bx" cx="35%" cy="30%"><stop offset="0" stop-color="#ff8a8f"/><stop offset=".45" stop-color="#b0141f"/><stop offset="1" stop-color="#5e0810"/></radialGradient>
  <filter id="lu"><feGaussianBlur stdDeviation="3"/></filter></defs>
  <rect x="${cx - 22}" y="440" width="44" height="50" fill="#5a3a22"/>`;
  let top = 60;
  for (const [base, , larg] of etages) {
    const n = 9, l = cx - larg / 2, r = cx + larg / 2;
    let d = `M${cx} ${top} L${r} ${base}`;
    for (let i = n; i > 0; i--) { const x1 = l + (larg * i) / n, x0 = l + (larg * (i - 1)) / n; d += ` Q ${(x0 + x1) / 2} ${base + 22} ${x0} ${base}`; }
    s += `<path d="${d} Z" fill="url(#br)" stroke="#2c4570" stroke-width="2"/>`;
    // aiguilles
    for (let i = 0; i < 26; i++) { const t = i / 25, x = cx + (Math.random() - .5) * larg * (0.25 + 0.7 * t), y = top + (base - top) * (0.35 + 0.6 * t); s += `<path d="M${x} ${y} l${(Math.random() - .5) * 26} 14" stroke="#3a5a8c" stroke-opacity=".55" stroke-width="2"/>`; }
    top = base - 70;
  }
  // guirlandes
  const guir = [[150, 175, 0.6], [235, 265, 0.75], [320, 355, 0.85], [405, 440, 0.95]];
  for (const [y0, y1, k] of guir) {
    const a = cx - 120 * k * 1.7, bx = cx + 120 * k * 1.7;
    s += `<path d="M${a} ${y0} Q ${cx} ${y1 + 25} ${bx} ${y0 + 15}" stroke="#E7B84A" stroke-width="2" fill="none" opacity=".8"/>`;
    for (let i = 1; i < 12; i++) { const t = i / 12, x = (1 - t) ** 2 * a + 2 * (1 - t) * t * cx + t * t * bx, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * (y1 + 25) + t * t * (y0 + 15); s += `<circle cx="${x}" cy="${y}" r="7" fill="#ffd877" filter="url(#lu)" opacity=".9"/><circle cx="${x}" cy="${y}" r="2.5" fill="#fffbe6"/>`; }
  }
  // étoiles et boules
  const pts = [[cx - 40, 140], [cx + 45, 130], [cx, 205], [cx - 95, 215], [cx + 100, 222], [cx - 55, 290], [cx + 60, 296], [cx - 140, 315], [cx + 150, 318], [cx, 330], [cx - 100, 390], [cx + 105, 395], [cx - 175, 410], [cx + 180, 412], [cx - 20, 420]];
  pts.forEach(([x, y], i) => { s += i % 3 === 0 ? `<circle cx="${x}" cy="${y}" r="15" fill="url(#bx)"/><rect x="${x - 4}" y="${y - 19}" width="8" height="6" fill="#c9a24a"/>` : i % 3 === 1 ? etoile(x, y, 17) : `<circle cx="${x}" cy="${y}" r="14" fill="url(#or)"/><rect x="${x - 4}" y="${y - 18}" width="8" height="6" fill="#c9a24a"/>`; });
  s += `<g filter="drop-shadow(0 0 12px rgba(255,210,100,.9))">${etoile(cx, 50, 46)}</g>`;
  return s + '</svg>';
}

// Cadeaux
const cadeau = (x, w, h, fond) => `<g transform="translate(${x} ${120 - h})">
<rect width="${w}" height="${h}" rx="4" fill="${fond}"/><rect x="${w / 2 - 7}" width="14" height="${h}" fill="#E7B84A"/>
<rect y="${h * 0.32}" width="${w}" height="12" fill="#E7B84A" opacity=".9"/>
<path d="M${w / 2} 2 C ${w / 2 - 40} -30 ${w / 2 - 50} 10 ${w / 2} 4 C ${w / 2 + 50} 10 ${w / 2 + 40} -30 ${w / 2} 2 Z" fill="#E7B84A" stroke="#b8862a" stroke-width="2"/></g>`;

// Branches de sapin (bas)
function branches() {
  let s = '<svg viewBox="0 0 1080 260" width="1080" height="260" preserveAspectRatio="none">';
  const rng = (a, b) => a + Math.random() * (b - a);
  for (let k = 0; k < 2; k++) {
    const x0 = k ? 1080 : 0, dir = k ? -1 : 1;
    for (let j = 0; j < 7; j++) {
      const bx = x0 + dir * rng(0, 260), by = rng(120, 250), ang = rng(-1.2, -0.3);
      const len = rng(120, 220), ex = bx + dir * Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
      s += `<path d="M${bx} ${by} L${ex} ${ey}" stroke="#3b5d2e" stroke-width="3"/>`;
      for (let i = 0; i < 48; i++) { const t = i / 48, x = bx + (ex - bx) * t, y = by + (ey - by) * t; s += `<path d="M${x} ${y} l${rng(-22, 22)} ${rng(-20, 8)}" stroke="${['#2f6b3a', '#3f8a49', '#24552d'][i % 3]}" stroke-width="3" stroke-linecap="round"/>`; }
    }
    s += `<circle cx="${x0 + dir * 150}" cy="170" r="26" fill="#b0141f"/><ellipse cx="${x0 + dir * 150 - 9}" cy="160" rx="8" ry="5" fill="#fff" opacity=".45"/>`;
  }
  for (let i = 0; i < 18; i++) { const x = i < 9 ? rng(10, 300) : rng(780, 1070), y = rng(110, 240); s += `<circle cx="${x}" cy="${y}" r="9" fill="#ffd877" opacity=".5" filter="blur(3px)"/><circle cx="${x}" cy="${y}" r="3" fill="#fff8d8"/>`; }
  return s + '</svg>';
}


// Feux d'artifice et confettis
function feux() {
  const rng = (a, b) => a + Math.random() * (b - a);
  let s = '<svg viewBox="0 0 1080 430" width="1080" height="430"><defs><filter id="fl"><feGaussianBlur stdDeviation="2.2"/></filter></defs>';
  const gerbes = [[250, 150, 120, '#E7B84A'], [540, 110, 150, '#96111C'], [830, 160, 120, '#1B2A41'], [395, 290, 80, '#2d4775'], [700, 300, 85, '#E7B84A'], [130, 320, 60, '#96111C'], [960, 330, 60, '#E7B84A']];
  for (const [x, y, r, c] of gerbes) {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, r1 = r * 0.25, r2 = r * rng(0.85, 1.05);
      s += `<path d="M${x + r1 * Math.cos(a)} ${y + r1 * Math.sin(a)} L${x + r2 * Math.cos(a)} ${y + r2 * Math.sin(a)}" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;
      s += `<circle cx="${x + (r2 + 8) * Math.cos(a)}" cy="${y + (r2 + 8) * Math.sin(a)}" r="3.5" fill="${c}"/>`;
    }
    s += `<circle cx="${x}" cy="${y}" r="${r * 0.12}" fill="#ffd877" filter="url(#fl)"/>`;
    s += `<path d="M${x} ${y + r * 0.3} L${x + rng(-20, 20)} 430" stroke="${c}" stroke-width="2" stroke-dasharray="2 9" opacity=".5"/>`;
  }
  const cols = ['#E7B84A', '#96111C', '#1B2A41', '#c0c6d0'];
  for (let i = 0; i < 70; i++) { const x = rng(0, 1080), y = rng(0, 420), w = rng(6, 14); s += `<rect x="${x}" y="${y}" width="${w}" height="${w * 0.45}" rx="1.5" fill="${cols[i % 4]}" transform="rotate(${rng(0, 180)} ${x} ${y})" opacity=".85"/>`; }
  for (let i = 0; i < 28; i++) { const x = rng(0, 1080), y = rng(0, 420); s += `<circle cx="${x}" cy="${y}" r="8" fill="#ffd877" opacity=".45" filter="url(#fl)"/><circle cx="${x}" cy="${y}" r="2.5" fill="#fff8d8"/>`; }
  return s + '</svg>';
}

const html = (t, lang) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>${fontes}
*{margin:0;padding:0;box-sizing:border-box}
:root{--nuit:#1B2A41;--bx:#96111C;--or:#E7B84A}
body{width:1080px;height:1350px;font-family:"Inter Tight",sans-serif;-webkit-font-smoothing:antialiased}
.v{position:relative;width:1080px;height:1350px;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#ffffff 0%,#f1f3f7 55%,#e3e7ee 100%)}
.forme{position:absolute;border-radius:50%;background:#e9edf3}
.b1{position:absolute;left:-90px;top:-110px;width:330px;height:330px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.25))}
.b2{position:absolute;right:-70px;top:-60px;width:300px;height:300px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.25))}
.fil{position:absolute;width:3px;background:#c9a24a}
.logo{position:absolute;left:50%;top:70px;transform:translateX(-50%);background:#fff;border-radius:22px;padding:24px 36px;box-shadow:0 8px 26px rgba(27,42,65,.15)}
.logo img{display:block;width:380px}
.script{position:absolute;left:0;right:0;top:250px;text-align:center;font-family:"Great Vibes";font-size:${lang === 'fr' ? 120 : 105}px;line-height:1;color:var(--nuit)}
.titre{position:absolute;left:0;right:0;top:335px;text-align:center;font-size:230px;font-weight:900;line-height:1;letter-spacing:-.03em;
 background:linear-gradient(90deg,#1B2A41 0%,#2a4572 55%,#96111C 100%);-webkit-background-clip:text;color:transparent}
.sparkle{position:absolute;top:${lang === 'fr' ? 300 : 225}px;right:${lang === 'fr' ? 190 : 120}px;width:60px}
.msg{position:absolute;left:150px;right:150px;top:600px;text-align:center;font-size:30px;font-weight:500;line-height:1.42;color:#2b3950}
.msg b{font-weight:800;color:var(--bx)}
.sign{position:absolute;left:150px;right:150px;top:734px;text-align:center;font-size:23px;font-weight:700;color:var(--nuit)}
.trait{position:absolute;left:50%;top:712px;width:90px;height:3px;margin-left:-45px;background:var(--bx)}
.sapin{position:absolute;left:50%;top:765px;transform:translateX(-50%)}
.cadeaux{position:absolute;left:50%;top:1100px;transform:translateX(-50%)}
.branches{position:absolute;left:0;bottom:160px}
.bande{position:absolute;left:0;right:0;bottom:0;height:175px;background:linear-gradient(90deg,#1B2A41 0%,#24395b 60%,#2d4775 100%);border-top:6px solid var(--bx);display:flex;align-items:center;justify-content:space-between;padding:0 60px}
.tels{display:flex;align-items:center;gap:20px;color:#fff}
.ico{width:58px;height:58px;border-radius:50%;background:#fff;display:grid;place-items:center;flex:none}
.tels p{font-size:31px;font-weight:700;line-height:1.3}
.site{display:flex;align-items:center;gap:16px;background:#fff;border-radius:50px;padding:18px 36px;font-size:30px;font-weight:800;color:var(--nuit)}
</style></head><body><div class="v">
<div class="forme" style="left:-260px;top:420px;width:700px;height:700px;opacity:.6"></div>
<div class="forme" style="right:-300px;top:120px;width:760px;height:760px;opacity:.5"></div>
<div class="fil" style="left:75px;top:-10px;height:20px"></div>
<div class="b1">${boule(1, '#c0232f', '#5e0810')}</div>
<div class="b2">${boule(2, '#e9ecf1', '#7b8494')}</div>
<div class="logo"><img src="${LOGO}" alt="CRF Perfection"></div>
<p class="script">${t.script}</p>
<p class="titre">${t.titre}</p>
<svg class="sparkle" viewBox="0 0 60 60"><path d="M10 40 Q 8 20 22 8" stroke="#96111C" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M28 46 Q 30 30 46 22" stroke="#96111C" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="50" cy="44" r="5" fill="#96111C"/></svg>
<p class="msg">${t.msg}</p>
<div class="trait"></div>
<p class="sign">${t.sign}</p>
<div style="position:absolute;left:0;top:780px">${feux()}</div>
<div class="bande">
 <div class="tels"><span class="ico"><svg width="30" height="30" viewBox="0 0 24 24"><path fill="#1B2A41" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg></span>
 <div><p>+229 01 69 30 30 19</p><p>+1 (240) 978-4155</p></div></div>
 <div class="site"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1B2A41" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg>www.crfperfection.pro</div>
</div>
</div></body></html>`;

const b = await chromium.launch();
for (const lang of ['fr', 'en']) {
  for (const s of [1, 2]) {
    const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: s });
    // graine fixe pour un rendu identique FR/EN
    await p.addInitScript(() => {});
    let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    await p.setContent(html(T[lang], lang));
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${ICI}CRF_Perfection_Bonne_Annee_2027_${lang.toUpperCase()}${s === 2 ? '_HD' : ''}.png` });
    await p.close();
  }
}
await b.close();
