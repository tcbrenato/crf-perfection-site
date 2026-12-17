// Brochure A4 portrait « Formations phares 2027 » pour les ports, sur le modèle du PowerPoint « Formations phares 2027 » :
// couverture, frise des 5 formations, une fiche par formation (Réf., dates, lieu, durée, public, coût, objectif, contenu)
// avec bouton d'inscription cliquable, autres formations des axes 2 et 3 en bref, dernière page de contact.
// Toile de 1080 × 1527 px par page, imprimée en A4 (échelle 0,7349).
import { createRequire } from 'node:module';
import { writeFile, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const ICI = new URL('.', import.meta.url).pathname;
const NM = `${ICI}../node_modules`;
const IMG = '/tmp/claude-0/-home-user/12c23447-a3e1-57fd-8fc0-65db17e13c20/images';
const CAT = '/home/user/crf-perfection/images/catalogue-pdf';
const f = (p) => pathToFileURL(p).href;
const NB = ' ';
const SITE = 'https://crfperfection.pro';
const LOGO_B = '/home/user/crf-perfection/public/logos/crf-perfection-blanc.png';
const LOGO_C = '/home/user/crf-perfection/public/logos/crf-perfection-couleur.png';
const DRAP = (c) => `${NM}/flag-icons/flags/4x3/${c}.svg`;
const SORTIE = process.argv[2] ?? `${ICI}CRF_Perfection_Flagship_courses_2027_A4_EN.pdf`;
const ap = (t) => t.replace(/'/g, '’');

const IC = {
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z"/>',
  valide: '<path d="M7 12.5l3.2 3.2L17 9"/>',
  fleche: '<path d="M5 12h13"/><path d="M13 6.5l5.5 5.5-5.5 5.5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  lieu: '<path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/>',
  duree: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  public: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6"/><path d="M15.8 4.8a3.4 3.4 0 0 1 0 6.5M17.8 14.6c2 .8 3.3 2.6 3.7 5.4"/>',
  cout: '<path d="M17.5 6.5A6.5 6.5 0 1 0 17.5 17.5"/><path d="M4.5 10.5h9M4.5 13.5h9"/>',
  cible: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  liste: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
};
const svg = (k) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

// Données : fiches du PowerPoint (axe1.json, issues du catalogue publié) et catalogue du site pour les liens.
const EN_ = JSON.parse(await readFile(`${ICI}../site_en.json`, 'utf8')).formations;
const AX = Object.fromEntries(EN_.filter((x) => x.famille === 'T').map((x) => [x.code, x]));
const site = EN_.map((x) => ({ ...x, titre: x.titre ?? x.intitule, sessions: (x.sessionsEn || []).map((s) => ({ ...s, ville: s.villeEn })) }));
const SITEC = Object.fromEntries(site.map((x) => [x.code, x]));
const ORDRE = ['T1', 'T3', 'T2', 'T4', 'T6'];
const PHOTO = { T1: [`${ICI}opt/t1_maquette.jpg`, '50% 50%'], T3: [`${ICI}opt/img-023.jpg`, '50% 50%'], T2: [`${ICI}opt/img-149.jpg`, '50% 50%'], T4: [`${ICI}opt/img-045.jpg`, '50% 38%'], T6: [`${ICI}opt/img-233.jpg`, '50% 50%'] };
const DR = { T1: ['ae', 'United Arab Emirates'], T3: ['sn', 'Senegal'], T2: ['ma', 'Morocco'], T4: ['ma', 'Morocco'], T6: ['tg', 'Togo'] };
const MOIS_T = { T1: 'April', T3: 'May', T2: 'July', T4: 'September', T6: 'October' };
/** Titre de la page 2 = intitulé officiel avant « : », identique au début du titre de la fiche. */
const COURT = Object.fromEntries(ORDRE.map((c) => [c, AX[c].intitule.split(': ')[0].replace(/'/g, '’')]));
const lieu = (x) => x.lieu;
const F = ORDRE.map((c, i) => ({ ...AX[c], n: i, page: i + 3, slug: SITEC[c].slug, photo: PHOTO[c], drap: DR[c] }));

const MOIS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const plage = (s) => { const [a, b] = [new Date(s.debut), new Date(s.fin)]; return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MOIS[a.getMonth()]}` : `${a.getDate()} ${MOIS[a.getMonth()]} – ${b.getDate()} ${MOIS[b.getMonth()]}`; };
const court = (t) => { const c = t.split(': ')[0]; return ap(c.length < 20 ? t : c); };
const B = site.filter((x) => x.famille === 'B');
const C = site.filter((x) => x.famille === 'C');

const fontes = [500, 600, 700, 800].map((w) => `@font-face{font-family:"Inter Tight";font-weight:${w};src:url("${f(`${NM}/@fontsource/inter-tight/files/inter-tight-latin-${w}-normal.woff2`)}")}`).join('');
const villes = [['ae', 'Dubai', 'United Arab Emirates'], ['sn', 'Dakar', 'Senegal'], ['ma', 'Casablanca', 'Morocco'], ['tg', 'Lomé.', 'Togo']];
const entete = (eye) => `<p class="eye2">${eye}</p><img class="logo-c" src="${f(LOGO_C)}" alt="CRF Perfection">`;
const pied = (n) => `<p class="pied">CRF Perfection · Flagship courses 2027</p><p class="pnum">${n}</p>`;

/* 1 · Couverture (modèle validé) */
const couverture = `<section class="page couv" id="p1">
  <div class="rond r1"></div><div class="rond r2"></div><div class="cadre"></div>
  <img class="logo-b" src="${f(LOGO_B)}" alt="CRF Perfection">
  <a class="site" href="${SITE}/en/registration/">${svg('globe')}crfperfection.pro/en/registration</a>
  <div class="contenu">
    <img class="groupe" src="${f(`${ICI}opt/cover.jpg`)}" alt="Port decision-makers">
    <p class="pastille">2027 Training programme<span class="pv">${svg('valide')}</span></p>
    <h1><span class="r">5 key events</span><br>for port<br>decision-makers in 2027</h1>
    <p class="sout">Directors general, port marketing, IT, HR, finance:<br>one course for each key function of the port.</p>
    <p class="villes">${villes.map(([c, v, p]) => `<span class="v"><img src="${f(DRAP(c))}" alt="Flag: ${p}">${v}</span>`).join('<span class="pt">·</span>')}</p>
    <a class="bouton" href="#p2">See the calendar →</a>
  </div>
  <p class="sl-b">Train. Advise. Make an impact.</p><p class="nom">CRF Perfection</p>
</section>`;

/* 2 · Frise (diapositive 3 du PowerPoint, en vertical) */
const calendrier = `<section class="page clair" id="p2">
  ${entete('Track 1 · 2027 Courses')}
  <h2 class="h2">Five flagship courses, from April to October 2027</h2>
  <div class="frise">
    ${F.map((x) => `<a class="jalon" href="#p${x.page}">
      <p class="mois">${MOIS_T[x.code]}</p>
      <span class="rondt">${x.n + 1}</span>
      <div class="carte"><p class="cn">Course ${x.n + 1}</p><p class="ct">${COURT[x.code]}</p>
        <p class="cl"><img src="${f(DRAP(x.drap[0]))}" alt="Flag: ${x.drap[1]}"><b>${lieu(x).replace(/ \(.*\)$/, '')}</b> · ${x.periode} · ${x.duree}</p>
        <p class="cp">${x.cible}</p><span class="voir">See the course →</span></div></a>`).join('')}
  </div>
  ${pied(2)}
</section>`;

/* 3–7 · Fiches (diapositives 4 à 8 du PowerPoint) */
const fiche = (x) => `<section class="page clair fiche" id="p${x.page}">
  ${entete(`Track 1 · ${['First', 'Second', 'Third', 'Fourth', 'Fifth'][x.n]} course`)}
  <h2 class="titre">${ap(x.intitule)}</h2>
  <img class="bandeau" src="${f(x.photo[0])}" style="object-position:${x.photo[1]}" alt="">
  <div class="grille">
    <div class="bloc objectif-l"><p class="bt">${svg('cible')}Objective</p><p class="obj">${ap(x.objectif)}</p></div>
    <aside class="pratique">
      <div class="code"><span class="badge-t">Course ${x.n + 1}</span><span class="ref">Ref. ${x.reference}</span></div>
      ${[['cal', 'Dates', x.periode], ['lieu', 'Venue', lieu(x)], ['duree', 'Duration', x.duree], ['public', 'Audience', x.cible], ['cout', 'Cost', x.cout]].map(([i, l, v]) => `<div class="info">${svg(i)}<div><p class="il">${l}</p><p class="iv">${v}</p></div></div>`).join('')}
    </aside>
    <div class="droite">
      <div class="bloc carte-c"><p class="bt">${svg('liste')}Content</p><ul>${x.contenu.map((c) => `<li>${ap(c)}</li>`).join('')}</ul></div>
    </div>
  </div>
  <div class="actions">
    <a class="cta" href="${SITE}/en/registration/?code=${x.code}">${svg('fleche')}<span>Register for this course</span></a>
    <a class="lien" href="${SITE}/en/courses/${x.slug}/">See the full course online →</a>
  </div>
  ${pied(x.page)}
</section>`;

/* 8 · Autres formations */
const autres = `<section class="page clair autres" id="p8">
  ${entete('2027 Training programme')}
  <h2 class="h2">Our other 2027 courses</h2>
  <p class="chapo">In brief, the other two tracks of the catalogue.</p>
  <div class="axes">
    <div class="axe">
      <div class="axe-t"><span class="badge">Track 2</span><h3>Targeted courses</h3></div>
      <p class="intro">Ports and companies contact us to choose their programme. CRF Perfection travels to the organisation, including in another country.</p>
      <ul>${B.map((x) => `<li><span class="lt">${court(x.titre)}</span><span class="ld">${x.duree}</span></li>`).join('')}</ul>
      <a class="cta2" href="${SITE}/en/catalogue-2027/#axe-2-formations-ciblees">See the targeted courses →</a>
    </div>
    <div class="axe">
      <div class="axe-t"><span class="badge">Track 3</span><h3>Other courses</h3></div>
      <p class="intro">The other courses of the 2027 catalogue, drawn from COPAF 2026.</p>
      <ul>${C.map((x) => `<li><span class="lt">${court(x.titre)}</span><span class="ld">${x.sessions[0].ville} · ${plage(x.sessions[0])}</span></li>`).join('')}</ul>
      <a class="cta2" href="${SITE}/en/catalogue-2027/#axe-3-autres-formations">See the other courses →</a>
    </div>
  </div>
  ${pied(8)}
</section>`;

/* 9 · Dernière page (diapositive 11 du PowerPoint) */
const fin = `<section class="page fin" id="p9">
  <img class="fphoto" src="${f(`${ICI}opt/img-233.jpg`)}" alt="">
  <div class="fbas">
    <img class="logo-f" src="${f(LOGO_B)}" alt="CRF Perfection">
    <h2>Train. Advise.<br><span class="r">Make an impact.</span></h2>
    <p class="fsous">Registration and detailed descriptions of the flagship courses</p>
    <div class="fco">
      <a href="${SITE}/en/registration/">${svg('globe')}crfperfection.pro/en/registration</a>
      <a href="mailto:contact@crfperfection.pro">${svg('mail')}contact@crfperfection.pro</a>
      <p>${svg('tel')}<a href="tel:+2290169303019">+229 01 69 30 30 19</a>${NB}·${NB}<a href="tel:+12409784155">+1 (240) 978-4155</a></p>
    </div>
    <div class="fbtn">
      <a class="cta" href="${SITE}/en/registration/">${svg('fleche')}<span>Register online</span></a>
      <a class="bouton" href="${SITE}/en/registration/?formule=conseil">Request a proposal →</a>
    </div>
  </div>
</section>`;

const css = `${fontes}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
:root{--n:#1b2a41;--n3:#22344f;--b:#96111c;--b2:#e0525c;--g:#5d6a7e;--l:#dfe3ea;--c:#aeb8c8;--f:#f5f6f8}
html,body{background:#fff}
body{width:1080px;font-family:"Inter Tight",sans-serif;-webkit-font-smoothing:antialiased;-webkit-print-color-adjust:exact;print-color-adjust:exact}
a{color:inherit;text-decoration:none}
.ico{fill:none;stroke-linecap:round;stroke-linejoin:round}
.page{position:relative;width:1080px;height:1527px;overflow:hidden;break-after:page}
.page:last-child{break-after:auto}
.r{color:var(--b2)}

/* Couverture */
.couv,.fin{background:var(--n);color:#fff}
.rond{position:absolute;border-radius:50%;background:var(--n3)}
.r1{width:520px;height:520px;right:-300px;top:-330px}.r2{width:460px;height:460px;left:-300px;bottom:-140px}
.cadre{position:absolute;left:46px;right:46px;top:148px;bottom:112px;border-radius:34px;border:2px solid rgba(224,82,92,.85)}
.logo-b{position:absolute;left:56px;top:52px;height:52px}
.site{position:absolute;right:56px;top:58px;display:flex;align-items:center;gap:10px;font-size:24px;font-weight:600}
.site .ico{width:28px;height:28px;stroke:#fff;stroke-width:1.7}
.couv .contenu{position:absolute;left:88px;right:88px;top:176px;bottom:150px;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between}
.groupe{width:904px;height:610px;object-fit:cover;object-position:50% 52%;border-radius:26px;box-shadow:0 14px 30px rgba(0,0,0,.35)}
.pastille{display:inline-flex;align-items:center;gap:14px;background:var(--b);border-radius:32px;padding:12px 12px 12px 28px;font-size:28px;font-weight:700}
.pv{display:inline-flex;width:42px;height:42px;border-radius:50%;background:#fff;align-items:center;justify-content:center}
.pv .ico{width:30px;height:30px;stroke:var(--b);stroke-width:3}
.couv h1{font-size:82px;font-weight:800;line-height:1.02;letter-spacing:-.015em}
.sout{font-size:28px;font-weight:500;line-height:1.3}
.villes{display:flex;align-items:center;gap:12px;font-size:28px;font-weight:500}
.v{display:inline-flex;align-items:center;gap:12px}
.v img{height:28px;border-radius:3px;box-shadow:0 0 0 1px rgba(255,255,255,.35)}
.bouton{display:inline-block;border:2px solid #fff;border-radius:30px;padding:10px 26px;font-size:26px;font-weight:700;color:#fff}
.sl-b{position:absolute;left:56px;bottom:44px;font-size:26px;font-weight:600;color:#e6ebf2}
.nom{position:absolute;right:56px;bottom:44px;font-size:26px;font-weight:800;letter-spacing:.02em}

/* Pages claires (masque « Contenu » du PowerPoint) */
.clair{background:var(--f);color:var(--n)}
.eye2{position:absolute;left:64px;top:66px;font-size:24px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--b)}
.logo-c{position:absolute;right:64px;top:56px;height:46px}
.pied{position:absolute;left:64px;bottom:40px;font-size:24px;font-weight:500;color:var(--g)}
.pnum{position:absolute;right:64px;bottom:40px;font-size:24px;font-weight:700;color:var(--g)}
.h2{position:absolute;left:64px;right:64px;top:116px;font-size:50px;font-weight:800;line-height:1.08;letter-spacing:-.015em}

/* Frise */
.frise{position:absolute;left:64px;right:64px;top:262px;bottom:92px;display:flex;flex-direction:column;justify-content:space-between}
.frise::before{content:"";position:absolute;left:239px;top:40px;bottom:40px;width:3px;background:var(--c)}
.jalon{position:relative;display:grid;grid-template-columns:190px 100px 1fr;align-items:center;column-gap:0}
.mois{font-size:26px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--b);text-align:right;padding-right:22px}
.rondt{position:relative;z-index:1;width:96px;height:96px;border-radius:50%;background:var(--n);border:5px solid #fff;color:#fff;font-size:40px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(27,42,65,.18)}
.carte{margin-left:26px;background:#fff;border:2px solid var(--l);border-radius:22px;padding:13px 26px 13px}
.ct{font-size:29px;font-weight:800;line-height:1.12}
.cl{margin-top:8px;display:flex;align-items:center;gap:10px;font-size:25px;font-weight:500;white-space:nowrap}
.cl img{height:24px;border-radius:3px;box-shadow:0 0 0 1px rgba(0,0,0,.12)}
.cp{margin-top:4px;font-size:24px;font-weight:500;color:var(--g)}
.voir{display:inline-block;margin-top:6px;font-size:24px;font-weight:800;color:var(--b)}

/* Fiches */
.titre{position:absolute;left:64px;right:64px;top:116px;font-size:48px;font-weight:800;line-height:1.1;letter-spacing:-.015em;text-wrap:balance}
.bandeau{position:absolute;left:64px;width:952px;height:250px;object-fit:cover;border-radius:24px}
.grille{position:absolute;left:64px;width:952px;display:grid;grid-template-columns:300px 1fr;grid-template-rows:auto minmax(0,1fr);column-gap:24px;row-gap:22px}
.objectif-l{grid-column:1/-1}
.pratique{background:var(--n);color:#fff;border-radius:24px;padding:24px 20px 22px;display:flex;flex-direction:column;gap:16px}
.code{display:flex;align-items:center;gap:18px}
.badge-t{background:var(--b);border-radius:12px;padding:8px 20px;font-size:34px;font-weight:800;white-space:nowrap}
.code{flex-direction:column;align-items:flex-start!important;gap:10px!important}
.cn{font-size:24px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--b);margin-bottom:4px}
.ref{font-size:24px;font-weight:500;color:var(--c)}
.info{display:flex;gap:12px;align-items:flex-start}
.info .ico{width:30px;height:30px;flex:none;stroke:#fff;stroke-width:1.8;margin-top:2px}
.il{font-size:24px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--c)}
.iv{margin-top:2px;font-size:24px;font-weight:700;line-height:1.22}
.droite{display:flex;flex-direction:column;gap:24px}
.bt{display:flex;align-items:center;gap:12px;font-size:30px;font-weight:800}
.bt .ico{width:34px;height:34px;stroke:var(--b);stroke-width:2}
.obj{margin-top:12px;font-size:26px;font-weight:500;line-height:1.4}
.carte-c{flex:1;background:#fff;border:2px solid var(--l);border-radius:24px;padding:26px 28px}
.carte-c ul{margin-top:16px;list-style:none;display:flex;flex-direction:column;gap:14px}
.carte-c li{position:relative;padding-left:26px;font-size:25px;font-weight:500;line-height:1.35}
.carte-c li::before{content:"";position:absolute;left:2px;top:13px;width:9px;height:9px;border-radius:50%;background:var(--b)}
.actions{position:absolute;left:64px;right:64px;display:flex;align-items:center;justify-content:space-between}
.cta{display:inline-flex;align-items:center;gap:14px;background:var(--b);border-radius:999px;padding:18px 34px 19px 26px;box-shadow:0 8px 20px rgba(150,17,28,.25);white-space:nowrap;color:#fff}
.cta .ico{width:32px;height:32px;stroke:#fff;stroke-width:2.2}
.cta span{font-size:28px;font-weight:800}
.lien{font-size:26px;font-weight:700;color:var(--n);border-bottom:2px solid var(--b);padding-bottom:2px}

/* Autres formations */
.chapo{position:absolute;left:64px;top:190px;font-size:28px;font-weight:500;color:var(--g)}
.axes{position:absolute;left:64px;right:64px;top:256px;bottom:100px;display:flex;flex-direction:column;justify-content:space-between}
.axe{background:#fff;border:2px solid var(--n);border-radius:26px;padding:20px 30px 22px}
.axe:nth-child(2){border-color:var(--b)}
.axe-t{display:flex;align-items:center;gap:16px}
.badge{background:var(--n);color:#fff;font-size:24px;font-weight:800;border-radius:999px;padding:5px 16px;letter-spacing:.04em;text-transform:uppercase}
.axe:nth-child(2) .badge{background:var(--b)}
.axe h3{font-size:38px;font-weight:800;letter-spacing:-.01em}
.intro{margin-top:10px;font-size:24px;font-weight:500;line-height:1.32;color:#3b4a60}
.axe ul{list-style:none;margin-top:12px}
.axe li{display:flex;justify-content:space-between;align-items:baseline;gap:20px;padding:4px 0;border-bottom:1px solid #d9dee6;font-size:24px;line-height:1.25}
.axe li:last-child{border-bottom:0}
.lt{font-weight:700}
.ld{flex:none;font-weight:600;color:var(--b);white-space:nowrap}
.cta2{display:inline-block;margin-top:14px;background:var(--n);color:#fff;border-radius:999px;padding:11px 26px;font-size:24px;font-weight:800}
.axe:nth-child(2) .cta2{background:var(--b)}

/* Dernière page */
.fphoto{position:absolute;left:0;top:0;width:1080px;height:640px;object-fit:cover;object-position:50% 50%}
.fbas{position:absolute;left:0;right:0;top:640px;bottom:0;padding:70px 96px 80px;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between}
.logo-f{height:64px}
.fin h2{font-size:76px;font-weight:800;line-height:1.05;letter-spacing:-.015em}
.fsous{font-size:28px;font-weight:500;color:var(--c)}
.fco{display:flex;flex-direction:column;gap:16px;font-size:30px;font-weight:600}
.fco a,.fco p{display:flex;align-items:center;gap:14px}
.fco .ico{width:32px;height:32px;stroke:#fff;stroke-width:1.7}
.fbtn{display:flex;align-items:center;gap:22px}
`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>CRF Perfection · Flagship courses 2027</title><style>${css}</style></head><body>
${couverture}
${calendrier}
${F.map(fiche).join('\n')}
${autres}
${fin}
</body></html>`;

// Mise en place des fiches : titre → bandeau → grille → boutons, espacés selon la hauteur du titre.
const place = () => {
  document.querySelectorAll('.fiche').forEach((pg) => {
    const t = pg.querySelector('.titre'); const bas = t.offsetTop + t.offsetHeight;
    const band = pg.querySelector('.bandeau'); band.style.top = `${bas + 32}px`;
    const g = pg.querySelector('.grille'); const act = pg.querySelector('.actions'); act.style.bottom = '110px';
    const pose = (h) => { band.style.height = `${h}px`; g.style.top = `${bas + 32 + h + 30}px`; g.style.height = `${1527 - 110 - act.offsetHeight - 36 - (bas + 62 + h)}px`; };
    let h = 250; pose(h);
    const c = pg.querySelector('.carte-c'); const pr = pg.querySelector('.pratique');
    const trop = () => Math.max(g.scrollHeight - g.clientHeight, c.scrollHeight - c.clientHeight, pr.scrollHeight - pr.clientHeight, pg.querySelector('.droite').scrollHeight - g.clientHeight);
    const ul = c.querySelector('ul');
    if (trop() > 0) { ul.style.gap = '8px'; }
    while (trop() > 0 && h > 140) { h -= 10; pose(h); }
    if (trop() > 0) { ul.querySelectorAll('li').forEach((l) => { l.style.fontSize = '24px'; l.style.lineHeight = '1.3'; }); }
    if (trop() > 0) { pg.querySelector('.obj').style.fontSize = '24px'; ul.style.marginTop = '10px'; }
    if (trop() > 0) { h = 120; pose(h); ul.style.gap = '6px'; ul.querySelectorAll('li').forEach((l) => { l.style.lineHeight = '1.24'; }); pg.querySelector('.obj').style.lineHeight = '1.3'; }
    while (trop() > 0 && h > 120) { h -= 10; pose(h); }
    // Fiche très longue : marges resserrées (le texte garde sa taille), bandeau gardé à 80 px au moins.
    if (trop() > 0) { g.style.rowGap = '14px'; c.style.padding = '20px 24px'; ul.style.marginTop = '8px'; const z = (hh) => { band.style.top = `${bas + 22}px`; band.style.height = `${hh}px`; g.style.top = `${bas + 22 + hh + 20}px`; g.style.height = `${1527 - 96 - act.offsetHeight - 24 - (bas + 42 + hh)}px`; }; act.style.bottom = '96px'; h = 120; z(h); while (trop() > 0 && h > 80) { h -= 10; z(h); } }
    // Dernier recours (contenus longs) : le bandeau photo se réduit encore, jusqu'à disparaître.
    while (trop() > 0 && h > 0) { h = Math.max(0, h - 10); pose(h); band.style.display = h < 60 ? 'none' : ''; if (h < 60) { g.style.top = `${bas + 32}px`; g.style.height = `${1527 - 110 - act.offsetHeight - 36 - (bas + 32)}px`; } }
    pg.dataset.bandeau = h; pg.dataset.reste = trop();
  });
};
const controle = () => {
  const pb = [];
  document.querySelectorAll('.page').forEach((pg, n) => {
    const P = pg.getBoundingClientRect();
    pg.querySelectorAll('h1,h2,h3,p,span,a,li,b').forEach((e) => {
      if (![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) return;
      const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 24) pb.push(`p${n + 1} petit ${fs} ${e.textContent.slice(0, 30)}`);
      const r = e.getBoundingClientRect();
      if (r.right > P.right - 40 || r.left < P.left + 40 || r.bottom > P.bottom - 20) pb.push(`p${n + 1} hors marge ${e.textContent.slice(0, 30)}`);
    });
    pg.querySelectorAll('.axes,.contenu,.frise,.grille,.pratique,.carte-c,.carte,.axe').forEach((e) => { if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) pb.push(`p${n + 1} déborde ${e.className}`); });
    const g = pg.querySelector('.grille');
    if (g) { const gp = [...g.children].map((c) => c.scrollHeight - c.clientHeight); if (g.getBoundingClientRect().height < 600) pb.push(`p${n + 1} grille trop basse`); }
    const axes = pg.querySelector('.axes');
    if (axes) { const a = [...axes.children].map((c) => c.getBoundingClientRect()); if (a[1].top - a[0].bottom < 16) pb.push(`p${n + 1} axes collés`); }
  });
  const vide = [...document.querySelectorAll('.fiche')].map((pg) => { const c = pg.querySelector('.carte-c'); const ul = c.querySelector('ul'); const pr = pg.querySelector('.pratique'); const last = pr.lastElementChild; return { contenuLibre: Math.round(c.getBoundingClientRect().bottom - ul.getBoundingClientRect().bottom), pratiqueLibre: Math.round(pr.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom) }; });
  return { pb, vide, bandeaux: [...document.querySelectorAll('.fiche')].map((x) => [x.dataset.bandeau, x.dataset.reste]) };
};

const fic = `${ICI}brochure-en.html`; await writeFile(fic, html);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1527 }, deviceScaleFactor: 1 });
await p.goto(f(fic), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
await p.evaluate(place);
console.log(JSON.stringify(await p.evaluate(controle)));
const pages = await p.$$('.page');
for (const [i, e] of pages.entries()) await e.screenshot({ path: `${ICI}en_${i + 1}.png` });
await p.emulateMedia({ media: 'print' });
await p.pdf({ path: SORTIE, format: 'A4', scale: 793.7 / 1080, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
await b.close();
console.log('ok', SORTIE);
