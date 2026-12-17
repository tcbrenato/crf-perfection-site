// Flyer de vœux 2027 — 1080 × 1350 (e-mail et LinkedIn), FR et EN, PNG 1x/2x + PDF.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ICI = new URL('.', import.meta.url).pathname;
const NM = `${ICI}../node_modules/@fontsource`;
const LOGO = '/home/user/crf-perfection/public/logos/crf-perfection-blanc.png';
const f = (p) => pathToFileURL(p).href;

const T = {
  fr: {
    script: 'Meilleurs vœux', an: '2027',
    msg: 'Que cette nouvelle année apporte santé, paix et réussite à vous, à vos équipes et à vos ports.',
    sign: 'La Direction Générale et toute l’équipe de CRF Perfection',
    rdv: 'Nos 5 rendez-vous de 2027',
    l: [['12–14 avril', 'Dubaï', 'Piloter un port technologique'], ['24–27 mai', 'Dakar', 'Marketing portuaire et attractivité à l’ère de l’IA'],
      ['27–29 juillet', 'Casablanca', 'Cyber-résilience portuaire'], ['20–23 septembre', 'Casablanca', 'Talents et métiers portuaires face à l’IA'],
      ['20–22 octobre', 'Lomé', 'Dossier d’investissement et ROI d’un projet technologique']],
    cat: 'Catalogue et inscriptions', lien: 'crfperfection.pro/inscription',
  },
  en: {
    script: 'Season’s Greetings', an: '2027',
    msg: 'May the new year bring health, peace and success to you, your teams and your ports.',
    sign: 'The Director General and the whole CRF Perfection team',
    rdv: 'Our 5 flagship events in 2027',
    l: [['12–14 April', 'Dubai', 'Steering a technology-driven port'], ['24–27 May', 'Dakar', 'Port marketing and attractiveness in the age of AI'],
      ['27–29 July', 'Casablanca', 'Port cyber-resilience'], ['20–23 September', 'Casablanca', 'Port talent and jobs in the face of AI'],
      ['20–22 October', 'Lomé', 'Investment case and ROI of a technology project']],
    cat: 'Catalogue and registration', lien: 'crfperfection.pro/inscription',
  },
};

const fontes = [500, 600, 700, 800].map((w) => `@font-face{font-family:"Inter Tight";font-weight:${w};src:url("${f(`${NM}/inter-tight/files/inter-tight-latin-${w}-normal.woff2`)}")}`).join('')
  + `@font-face{font-family:"Great Vibes";src:url("${f(`${NM}/great-vibes/files/great-vibes-latin-400-normal.woff2`)}")}`;

const html = (t, lang) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>${fontes}
*{box-sizing:border-box;margin:0;padding:0}
:root{--n:#1b2a41;--n2:#24375a;--b:#96111c;--b2:#e0525c;--or:#d8b46a}
body{width:1080px;height:1350px;font-family:"Inter Tight",sans-serif;-webkit-font-smoothing:antialiased}
.v{position:relative;width:1080px;height:1350px;background:var(--n);overflow:hidden;color:#fff}
.c{position:absolute;border-radius:50%}
.c1{width:620px;height:620px;right:-300px;top:-300px;background:var(--n2)}
.c2{width:620px;height:620px;right:-318px;top:-282px;border:3px solid var(--b)}
.c3{width:380px;height:380px;left:-200px;top:560px;background:var(--n2)}
.etoiles i{position:absolute;width:6px;height:6px;border-radius:50%;background:var(--or);opacity:.8}
.logo{position:absolute;left:70px;top:64px;height:62px}
.script{position:absolute;left:66px;top:190px;font-family:"Great Vibes";font-size:120px;line-height:1;color:#fff}
.an{position:absolute;left:62px;top:300px;font-size:250px;font-weight:800;line-height:1;letter-spacing:-.03em;color:#fff}
.an span{color:var(--b2)}
.trait{position:absolute;left:70px;top:578px;width:140px;height:5px;background:var(--b2)}
.msg{position:absolute;left:70px;right:110px;top:612px;font-size:36px;font-weight:600;line-height:1.3}
.sign{position:absolute;left:70px;right:110px;top:752px;font-size:24px;font-weight:500;color:#c6cfdd;font-style:italic}
.bas{position:absolute;left:0;right:0;bottom:0;height:500px;background:#fff;color:var(--n);padding:44px 70px 0}
.bas h2{font-size:20px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--b);margin-bottom:18px}
.bas ul{list-style:none}
.bas li{display:grid;grid-template-columns:205px 150px 1fr;gap:14px;align-items:baseline;padding:12px 0;border-top:1px solid #dfe4ec;font-size:21px}
.bas li:last-child{border-bottom:1px solid #dfe4ec}
.d{font-weight:800;color:var(--n)}.ville{font-weight:700;color:var(--b)}.ti{font-weight:500;color:#3d4b63;line-height:1.25}
.pied{position:absolute;left:70px;right:70px;bottom:40px;display:flex;justify-content:space-between;align-items:center;font-size:21px}
.pied b{display:block;font-size:15px;letter-spacing:.1em;text-transform:uppercase;color:#6b778c;font-weight:700;margin-bottom:4px}
.lien{font-size:27px;font-weight:800;color:var(--n)}
.ct{text-align:right;font-weight:600;color:#3d4b63;line-height:1.4}
</style></head><body><div class="v">
<div class="c c1"></div><div class="c c2"></div><div class="c c3"></div>
<div class="etoiles">${[[880,330],[960,420],[820,470],[990,250],[760,380],[930,540],[700,520]].map(([x,y])=>`<i style="left:${x}px;top:${y}px"></i>`).join('')}</div>
<img class="logo" src="data:image/png;base64,${readFileSync(LOGO).toString('base64')}" alt="CRF Perfection">
<p class="script">${t.script}</p>
<p class="an">20<span>27</span></p>
<div class="trait"></div>
<p class="msg">${t.msg}</p>
<p class="sign">${t.sign}</p>
<div class="bas"><h2>${t.rdv}</h2><ul>${t.l.map(([d,v,ti])=>`<li><span class="d">${d}</span><span class="ville">${v}</span><span class="ti">${ti}</span></li>`).join('')}</ul>
<div class="pied"><div><b>${t.cat}</b><span class="lien">${t.lien}</span></div><div class="ct">contact@crfperfection.pro<br>+229 01 69 30 30 19 · +1 (240) 978-4155</div></div></div>
</div></body></html>`;

const b = await chromium.launch();
for (const lang of ['fr', 'en']) {
  for (const s of [1, 2]) {
    const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: s });
    await p.setContent(html(T[lang], lang), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const deb = await p.evaluate(() => { const r=[]; const bas=document.querySelector('.bas').getBoundingClientRect(); const sg=document.querySelector('.sign').getBoundingClientRect(); if (sg.bottom>bas.top-20) r.push('sign/bas'); const ul=document.querySelector('.bas ul').getBoundingClientRect(); const pd=document.querySelector('.pied').getBoundingClientRect(); if (ul.bottom>pd.top-16) r.push('liste/pied'); return r; });
    if (deb.length) console.log(lang, 'CHEVAUCHEMENT', deb);
    await p.screenshot({ path: `${ICI}CRF_Perfection_Voeux_2027_${lang.toUpperCase()}${s === 2 ? '_HD' : ''}.png` });
    if (s === 1) await p.pdf({ path: `${ICI}CRF_Perfection_Voeux_2027_${lang.toUpperCase()}.pdf`, width: '1080px', height: '1350px', printBackground: true });
    await p.close();
  }
}
await b.close();
