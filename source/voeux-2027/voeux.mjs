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

const FOND = `data:image/webp;base64,${readFileSync(`${ICI}fond-rouge.webp`).toString('base64')}`;
const html = (t, lang) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>${fontes}
*{box-sizing:border-box;margin:0;padding:0}
:root{--or:#f1cf86;--or2:#d9a948;--n:#1b2a41;--b:#96111c}
body{width:1080px;height:1350px;font-family:"Inter Tight",sans-serif;-webkit-font-smoothing:antialiased}
.v{position:relative;width:1080px;height:1350px;overflow:hidden;color:#fff;text-align:center;
  background:url("${FOND}") center 40%/cover no-repeat}
.voile{position:absolute;inset:0;background:linear-gradient(rgba(35,0,4,.30),rgba(35,0,4,.30)),radial-gradient(ellipse 460px 600px at 50% 42%,rgba(60,0,6,.65),rgba(60,0,6,0) 80%)}
.bloc{position:absolute;left:250px;right:250px;top:536px;height:236px;border-radius:20px;background:rgba(55,2,8,.72);backdrop-filter:blur(6px);border:1px solid rgba(241,207,134,.45)}
.logo{position:absolute;left:50%;transform:translateX(-50%);top:64px;height:58px;filter:drop-shadow(0 2px 6px rgba(0,0,0,.35))}
.script{position:absolute;left:0;right:0;top:200px;-webkit-text-stroke:.6px rgba(255,255,255,.6);font-family:"Great Vibes";font-size:${lang==='fr'?110:96}px;line-height:1;color:#fff;text-shadow:0 2px 4px rgba(0,0,0,.7),0 4px 18px rgba(0,0,0,.55)}
.an{position:absolute;left:0;right:0;top:300px;font-size:190px;font-weight:800;line-height:1;letter-spacing:-.02em;
  background:linear-gradient(180deg,#fbe7b5 0%,var(--or) 45%,var(--or2) 100%);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6)) drop-shadow(0 6px 16px rgba(0,0,0,.45))}
.trait{position:absolute;left:50%;top:520px;width:120px;height:3px;margin-left:-60px;background:var(--or)}
.msg{position:absolute;left:285px;right:285px;top:562px;font-size:30px;font-weight:700;line-height:1.32;text-shadow:0 2px 6px rgba(0,0,0,.6)}
.sign{position:absolute;left:270px;right:270px;top:722px;font-size:21px;font-weight:600;color:#f6dc9f;text-shadow:0 2px 6px rgba(0,0,0,.6)}
.carte{position:absolute;left:225px;right:225px;top:820px;background:rgba(255,255,255,.94);border-radius:18px;padding:22px 30px 18px;color:var(--n);text-align:left;box-shadow:0 14px 40px rgba(40,0,0,.35)}
.carte h2{font-size:15px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;color:var(--b);text-align:center;margin-bottom:10px}
.carte ul{list-style:none}
.carte li{display:grid;grid-template-columns:150px 1fr;gap:12px;padding:7px 0;border-top:1px solid #e6dede;font-size:17px;line-height:1.25}
.d{font-weight:800}.d small{display:block;font-weight:700;color:var(--b);font-size:15px}
.ti{font-weight:500;color:#3d4b63;align-self:center}
.lien{margin-top:10px;padding-top:10px;border-top:2px solid var(--b);text-align:center;font-size:20px;font-weight:800}
.pied{position:absolute;left:50%;transform:translateX(-50%);bottom:30px;white-space:nowrap;padding:12px 28px;border-radius:40px;background:rgba(55,2,8,.82);font-size:20px;font-weight:700;color:#fff}
</style></head><body><div class="v"><div class="voile"></div>
<img class="logo" src="data:image/png;base64,${readFileSync(LOGO).toString('base64')}" alt="CRF Perfection">
<p class="script">${t.script}</p>
<p class="an">2027</p>
<div class="bloc"></div>
<p class="msg">${t.msg}</p>
<p class="sign">${t.sign}</p>
<div class="carte"><h2>${t.rdv}</h2><ul>${t.l.map(([d,v,ti])=>`<li><span class="d">${d}<small>${v}</small></span><span class="ti">${ti}</span></li>`).join('')}</ul>
<p class="lien">${t.lien}</p></div>
<p class="pied">contact@crfperfection.pro · +229 01 69 30 30 19 · +1 (240) 978-4155</p>
</div></body></html>`;

const b = await chromium.launch();
for (const lang of ['fr', 'en']) {
  for (const s of [1, 2]) {
    const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: s });
    await p.setContent(html(T[lang], lang), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const deb = await p.evaluate(() => { const r=[]; const q=(s)=>document.querySelector(s).getBoundingClientRect(); if (q('.sign').bottom>q('.carte').top-14) r.push('sign/carte'); if (q('.msg').bottom>q('.sign').top-8) r.push('msg/sign'); if (q('.sign').bottom>q('.bloc').bottom-10) r.push('sign/bloc'); if (q('.carte').bottom>q('.pied').top-14) r.push('carte/pied'); return r; });
    if (deb.length) console.log(lang, 'CHEVAUCHEMENT', deb);
    await p.screenshot({ path: `${ICI}CRF_Perfection_Voeux_2027_v2_${lang.toUpperCase()}${s === 2 ? '_HD' : ''}.png` });
    if (s === 1) await p.pdf({ path: `${ICI}CRF_Perfection_Voeux_2027_v2_${lang.toUpperCase()}.pdf`, width: '1080px', height: '1350px', printBackground: true });
    await p.close();
  }
}
await b.close();
