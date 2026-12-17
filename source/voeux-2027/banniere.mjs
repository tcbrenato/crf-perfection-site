// Bannière de signature e-mail « Meilleurs vœux 2027 » — 600 × 180 affichée, rendue en 2x.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ICI = new URL('.', import.meta.url).pathname;
const NM = `${ICI}../node_modules/@fontsource`;
const f = (p) => pathToFileURL(p).href;
const LOGO = `data:image/png;base64,${readFileSync('/home/user/crf-perfection/public/logos/crf-perfection-blanc.png').toString('base64')}`;
const FOND = `data:image/webp;base64,${readFileSync(`${ICI}fond-rouge.webp`).toString('base64')}`;
const fontes = [600, 700, 800].map((w) => `@font-face{font-family:"Inter Tight";font-weight:${w};src:url("${f(`${NM}/inter-tight/files/inter-tight-latin-${w}-normal.woff2`)}")}`).join('')
  + `@font-face{font-family:"Great Vibes";src:url("${f(`${NM}/great-vibes/files/great-vibes-latin-400-normal.woff2`)}")}`;
const T = {
  FR: { s: 'Meilleurs vœux', l1: 'Nos 5 rendez-vous de 2027', l2: 'Dubaï · Dakar · Casablanca · Lomé', lien: 'crfperfection.pro/inscription' },
  EN: { s: 'Season’s Greetings', l1: 'Our 5 flagship events in 2027', l2: 'Dubai · Dakar · Casablanca · Lomé', lien: 'crfperfection.pro/inscription' },
};
const html = (t) => `<!doctype html><html><head><meta charset="utf-8"><style>${fontes}
*{margin:0;padding:0;box-sizing:border-box}
body{width:600px;height:180px;font-family:"Inter Tight",sans-serif;-webkit-font-smoothing:antialiased}
.b{position:relative;width:600px;height:180px;overflow:hidden;border-radius:10px;background:url("${FOND}") center 12%/cover no-repeat;color:#fff}
.b::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(45,0,6,.55),rgba(45,0,6,.25) 45%,rgba(45,0,6,.7) 62%)}
.g{position:absolute;left:24px;top:18px}
.logo{height:30px;display:block;margin-bottom:14px;filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}
.s{font-family:"Great Vibes";font-size:40px;line-height:1;text-shadow:0 2px 4px rgba(0,0,0,.7)}
.an{font-size:54px;font-weight:800;line-height:1;margin-top:2px;background:linear-gradient(180deg,#fbe7b5,#f1cf86 45%,#d9a948);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
.d{position:absolute;right:22px;top:42px;width:262px;text-align:right}
.l1{font-size:17px;font-weight:800;line-height:1.2}
.l2{font-size:13.5px;font-weight:600;color:#f6dc9f;margin-top:5px}
.lien{display:inline-block;margin-top:12px;background:#fff;color:#96111c;font-size:14px;font-weight:800;padding:7px 12px;border-radius:6px}
</style></head><body><div class="b"><div class="g"><img class="logo" src="${LOGO}" alt="CRF Perfection"><p class="s">${t.s}</p><p class="an">2027</p></div>
<div class="d"><p class="l1">${t.l1}</p><p class="l2">${t.l2}</p><span class="lien">${t.lien} →</span></div></div></body></html>`;
const b = await chromium.launch();
for (const k of ['FR', 'EN']) {
  const p = await b.newPage({ viewport: { width: 600, height: 180 }, deviceScaleFactor: 2 });
  await p.setContent(html(T[k]), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `${ICI}CRF_Perfection_Signature_Voeux_2027_${k}.png`, omitBackground: true });
  await p.close();
}
await b.close();
