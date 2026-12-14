/**
 * Pages « formations » du catalogue PDF 2027, rendues depuis les données du site (même source que le catalogue en ligne).
 * Style aligné sur la maquette V3 : en-tête logo, contenant blanc, panneaux bleu nuit, pastilles d'informations.
 * Utilisé par scripts/catalogue-pdf.mjs (rendu Chromium + assemblage avec les pages fixes de la V3).
 */
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BookOpen, CalendarDays, Check, Info, Mic, Clock, Compass, Euro, FileCheck, Landmark, Link2, List, MapPin, Scale, Ship, Target, Users } from 'lucide-react';
import { AXES, FAMILLES, FORMATIONS, SESSIONS, formatSession, type Famille, type Formation } from '@content/catalogue';
import { ENJEUX_2027, PROJETS_PUBLICS, DEMARCHE } from '@content/catalogue/contexte';
import { SITE } from '@content/site';

export interface Chemins { logo: string; logoBlanc: string; fonds: { partie2: string; partie3: string }; photos: string[]; fontes: Record<number, string> }

type Partie = 2 | 3;
const TITRE_PARTIE: Record<Partie, string> = { 2: 'Partie 2 · Catalogue de formation 2027', 3: 'Partie 3 · Formations portuaires spécialisées' };
const PARTIE_AXE: Record<Famille, Partie> = { T: 2, B: 3, C: 3, W: 2 };
const EYEBROW_AXE: Record<Famille, string> = { T: 'Axe 1 · Formations phares', B: 'Axe 2 · Formations ciblées', C: 'Axe 3 · Autres formations', W: '' };

/** Mot mis en valeur dans le titre d'une fiche (premier mot par défaut). */
const ACCENT: Record<string, string> = { T1: 'technologique', T6: 'investissement', C1: 'maturité digitale', C3: 'Gouvernance', C9: 'Coopération' };
function titreAccent(t: string, code?: string): ReactNode {
  const mot = (code && ACCENT[code] && t.includes(ACCENT[code])) ? ACCENT[code] : t.split(/[\s:]/)[0];
  const i = t.indexOf(mot);
  return <>{t.slice(0, i)}<em>{mot}</em>{t.slice(i + mot.length)}</>;
}

const parAxe = (k: Famille) => FORMATIONS.filter((f) => f.famille === k);
const visible = (code: string) => FORMATIONS.some((f) => f.code === code);
const coutAffiche = (f: Formation) => f.cout ? `${f.cout}${/non inclus/i.test(f.hebergement ?? '') && !/hébergement/i.test(f.cout) ? ' · hébergement non inclus' : ''}` : null;

/* ---------- Gabarits communs ---------- */

function Page({ n, partie, pied, children, classe = '' }: { n: number; partie: Partie | 0; pied?: string; children: ReactNode; classe?: string }) {
  return (
    <section className={`page ${classe}`}>
      <header className="tete">
        <img src="LOGO" alt="CRF Perfection" className="tete__logo" />
        <span className="tete__trait" />
        <span className="tete__partie">{partie ? TITRE_PARTIE[partie] : 'CRF Perfection · Catalogue de formation'}</span>
      </header>
      <div className="corps">{children}</div>
      <footer className="pied">
        <b>{String(n).padStart(2, '0')}</b>
        <span>{pied ?? SITE.slogan}</span>
        {partie ? <span className="pastille-noire">Partie {partie}</span> : <span className="pastille-noire">Catalogue</span>}
      </footer>
    </section>
  );
}

const Titre = ({ eyebrow, children, sous }: { eyebrow?: string; children: ReactNode; sous?: string }) => (
  <div className="titre">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h1>{children}</h1>
    {sous && <p className="sous">{sous}</p>}
  </div>
);

const Panneau = ({ icone, titre, children }: { icone: ReactNode; titre?: string; children: ReactNode }) => (
  <div className="panneau">
    <span className="panneau__ic">{icone}</span>
    <div className="panneau__txt">{titre && <h3>{titre}</h3>}{children}</div>
  </div>
);

/* ---------- Pages ---------- */

function Separateur({ partie, titre, sous, fond }: { partie: Partie; titre: ReactNode; sous: string; fond: string }) {
  return (
    <section className="page sep" style={{ backgroundImage: `url("${fond}")` }}>
      <img src="LOGOBLANC" alt="CRF Perfection" className="sep__logo" />
      <div className="sep__bloc">
        <p className="eyebrow eyebrow--clair">Partie {partie}</p>
        <h1>{titre}</h1>
        <p className="sep__sous">{sous}</p>
      </div>
      <div className="sep__pied">
        <p className="sep__slogan">{SITE.slogan.split('. ').map((s, i, a) => <span key={i}>{s}{i < a.length - 1 ? '.' : ''}<br /></span>)}</p>
        <p className="sep__contact">{SITE.contact.telephones[0].affiche}<br />{SITE.domaine}</p>
        <span className="sep__btn">Parlons de votre projet</span>
      </div>
    </section>
  );
}

function Sommaire({ n, pages }: { n: number; pages: Record<string, number> }) {
  const p = (k: string) => String(pages[k]).padStart(2, '0');
  const lignes: { num?: ReactNode; titre: string; sous: string; detail?: string; page: string }[] = [
    { num: <BookOpen />, titre: 'Éditorial', sous: 'Le mot du Directeur Général', page: '02' },
    { num: <Mic />, titre: 'COPAF 2026', sous: 'Smart Port africain : IA et cybersécurité, Casablanca', page: '03' },
    { num: <Info />, titre: 'CRF Perfection en bref', sous: 'Qui nous sommes, notre expérience, notre promesse', page: '05' },
    { num: 1, titre: 'Structuration de nos activités', sous: 'Les quatre rubriques du plan d’action 2027', detail: 'Conférence internationale et diagnostic 07 · Formation sur-mesure et catalogue à la carte 08', page: '06' },
    { num: 2, titre: 'Catalogue de formation 2027', sous: 'Trois axes de formation, calendrier, enjeux et formations phares',
      detail: `Trois axes ${p('axes')} · Calendrier ${p('calendrier')} · Enjeux 2027 ${p('enjeux')} · Axe 1, formations phares ${p('axe-T')} · ${parAxe('T').map((f) => `${f.code} ${p(f.code)}`).join(' · ')}`, page: p('partie2') },
    { num: 3, titre: 'Formations portuaires spécialisées', sous: 'Axe 2, formations ciblées · Axe 3, autres formations',
      detail: `Axe 2 ${p('axe-B')} · Projets publics ${p('projets')} · Fiches B ${p('B1')} · Méthode ${p('demarche')} · Axe 3 ${p('axe-C')} · Fiches C ${p(parAxe('C')[0].code)}`, page: p('partie3') },
  ];
  return (
    <Page n={n} partie={0}>
      <Titre>Ce que contient ce <em>catalogue</em></Titre>
      <div className="conteneur">
        {lignes.map((l) => (
          <div key={l.titre} className="panneau panneau--som">
            <span className="panneau__ic">{l.num}</span>
            <div className="panneau__txt"><h3>{l.titre}</h3><p>{l.sous}</p>{l.detail && <p className="som__det">{l.detail}</p>}</div>
            <span className="som__page">{l.page}</span>
          </div>
        ))}
      </div>
      <img className="photo-bas" src="PHOTO0" alt="" />
    </Page>
  );
}

function Axes({ n, pages }: { n: number; pages: Record<string, number> }) {
  return (
    <Page n={n} partie={2}>
      <Titre eyebrow="Plan d’action 2027 · Formation">Nos <em>trois axes</em> de formation</Titre>
      <div className="conteneur">
        {AXES.map((k, i) => {
          const fam = FAMILLES[k];
          return (
            <div key={k} className="panneau panneau--axe">
              <span className="panneau__ic">{i + 1}</span>
              <div className="panneau__txt">
                <h3>{fam.nom.split(' · ').pop()}</h3>
                <p>{fam.intro}</p>
                {fam.detail && <p className="pale">{fam.detail}</p>}
                <p className="codes">{parAxe(k).map((f) => <span key={f.code} className="code code--clair">{f.code}</span>)}<span className="renvoi">page {pages[`axe-${k}`]}</span></p>
              </div>
            </div>
          );
        })}
      </div>
      <p className="note">Les formations de l’axe 1 et de l’axe 3 ont lieu à dates fixes ; celles de l’axe 2 sont organisées à la demande, sur site, après un diagnostic préalable.</p>
    </Page>
  );
}

function Calendrier({ n }: { n: number }) {
  return (
    <Page n={n} partie={2}>
      <Titre>Calendrier <em>prévisionnel</em> 2027</Titre>
      <div className="conteneur">
        <table className="tab tab--cal">
          <thead><tr><th>Dates</th><th>Code</th><th>Formation</th><th>Lieu</th></tr></thead>
          <tbody>
            {SESSIONS.map(({ formation: f, session: s }) => (
              <tr key={`${f.code}-${s.debut}`}>
                <td className="nowrap"><b>{formatSession(s).replace(/ 2027$/, '')}</b></td>
                <td><span className="code">{f.code}</span></td>
                <td>{f.intitule}<span className="pale"> · {EYEBROW_AXE[f.famille].split(' · ')[0]}</span></td>
                <td>{s.ville} ({s.pays})</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note">Axe 2 (B1 à B6) : dates et lieux convenus avec chaque port ou entreprise, après le diagnostic préalable.</p>
      </div>
    </Page>
  );
}

function Enjeux({ n }: { n: number }) {
  return (
    <Page n={n} partie={2}>
      <Titre>Enjeux 2027 pour les <em>ports africains</em></Titre>
      <div className="conteneur">
        {ENJEUX_2027.map((e) => (
          <div key={e.titre} className="panneau">
            <span className="panneau__ic"><Compass /></span>
            <div className="panneau__txt"><h3>{e.titre}</h3><p>{e.texte}</p></div>
            <span className="panneau__codes">{e.codes.filter(visible).map((c) => <span key={c} className="code code--clair">{c}</span>)}</span>
          </div>
        ))}
      </div>
    </Page>
  );
}

function OuvertureAxe({ n, k, pages }: { n: number; k: Famille; pages: Record<string, number> }) {
  const fam = FAMILLES[k];
  const items = parAxe(k);
  const sous = (f: Formation) => k === 'C' && f.prolonge ? `Prolonge : ${f.prolonge}` : k === 'B' && f.livrable ? `Livrable : ${f.livrable}` : f.cible;
  return (
    <Page n={n} partie={PARTIE_AXE[k]}>
      <Titre eyebrow={`${fam.court} · ${items.length} formations (${items[0].code} à ${items[items.length - 1].code})`} sous={`${fam.intro} ${fam.detail ?? ''}`}>
        {titreAccent(fam.nom.split(' · ').pop()!.replace(/^Formations /, 'Formations '), undefined)}
      </Titre>
      <div className="conteneur conteneur--tab">
        <table className="tab">
          <thead><tr><th>Code</th><th>Intitulé</th><th>Durée</th><th>Lieu et dates</th><th>Coût</th><th>Page</th></tr></thead>
          <tbody>
            {items.map((f) => (
              <tr key={f.code}>
                <td><span className="code">{f.code}</span></td>
                <td><b>{f.intitule}</b><span className="pale bloc">{sous(f)}</span></td>
                <td className="nowrap">{f.duree ?? `${f.jours} j`}</td>
                <td><b>{k === 'B' ? 'Sur site' : f.lieu}</b><span className="pale bloc">{k === 'B' ? 'À convenir après diagnostic' : f.periode}</span></td>
                <td><b>{k === 'B' ? 'Sur devis' : f.tarifs.length ? f.tarifs.map((t) => `${f.tarifs.length > 1 ? `${t.libelle} : ` : ''}${t.montant.toLocaleString('fr-FR').replace(/ | /g, ' ')} €`).join(' · ') : (f.cout ?? 'Sur demande')}</b></td>
                <td><span className="rond">{pages[f.code]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note">{k === 'B' ? 'Sur devis, après diagnostic préalable · hébergement non inclus.' : 'Coûts par participant, hébergement non inclus sauf mention contraire. Chaque numéro de page renvoie à la fiche.'}</p>
      </div>
    </Page>
  );
}

function ProjetsPublics({ n }: { n: number }) {
  return (
    <Page n={n} partie={3}>
      <Titre eyebrow="Axe 2 · Formations ciblées">Projets publics et <em>programmes recommandés</em></Titre>
      <div className="conteneur conteneur--tab">
        <table className="tab">
          <thead><tr><th>Projet public</th><th>Pays</th><th>Programmes recommandés</th></tr></thead>
          <tbody>{PROJETS_PUBLICS.map((p) => (
            <tr key={p.projet}><td><b>{p.projet}</b></td><td>{p.pays}</td><td>{p.codes.map((c) => <span key={c} className="code">{c}</span>)}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <img className="photo-bas" src="PHOTO1" alt="" />
    </Page>
  );
}

function Demarche({ n }: { n: number }) {
  return (
    <Page n={n} partie={3}>
      <Titre eyebrow="Axe 2 · Formations ciblées">Comment nous construisons <em>un programme</em> pour un port</Titre>
      <div className="conteneur">
        {DEMARCHE.map((d, i) => <Panneau key={d.titre} icone={i + 1} titre={d.titre}><p>{d.texte}</p></Panneau>)}
      </div>
      <img className="photo-bas" src="PHOTO2" alt="" />
    </Page>
  );
}

function Fiche({ n, f }: { n: number; f: Formation }) {
  const k = f.famille;
  const pastilles = [
    f.duree && { ic: <Clock />, t: f.duree },
    f.lieu && { ic: <MapPin />, t: f.lieu },
    f.periode && { ic: <CalendarDays />, t: f.periode },
  ].filter(Boolean) as { ic: ReactNode; t: string }[];
  const cout = coutAffiche(f);
  return (
    <Page n={n} partie={PARTIE_AXE[k]} pied={`Réf. ${f.reference}`} classe="fiche">
      <p className="fiche__code"><span className="code code--grand">{f.code}</span><span className="eyebrow">{EYEBROW_AXE[k]}</span></p>
      <h1 className="fiche__titre">{titreAccent(f.intitule, f.code)}</h1>
      <div className="pastilles">{pastilles.map((x) => <span key={x.t} className="pastille">{x.ic}{x.t}</span>)}</div>
      {cout && <div className="pastilles"><span className="pastille"><Euro />{cout}</span></div>}
      <div className="conteneur">
        {f.cadre && <Panneau icone={<Landmark />} titre="Cadre"><p>{f.cadre}</p></Panneau>}
        {f.objectif && <Panneau icone={<Target />} titre="Objectif"><p>{f.objectif}</p></Panneau>}
        {f.problematique && <Panneau icone={<Compass />} titre="Problématique & enjeux"><p>{f.problematique}</p></Panneau>}
        {f.prolonge && <Panneau icone={<Link2 />} titre="Prolonge la COPAF 2026"><p>{f.prolonge}</p></Panneau>}
        {f.portsConcernes && <Panneau icone={<Ship />} titre="Ports concernés (projets publics)"><p>{f.portsConcernes}</p></Panneau>}
        {f.competences && <Panneau icone={<Check />} titre="Compétences visées"><p>{f.competences}</p></Panneau>}
        {f.contenu.length > 0 && <Panneau icone={<List />} titre="Contenu"><ul className="liste">{f.contenu.map((c) => <li key={c}>{c}</li>)}</ul></Panneau>}
        {f.livrable && <Panneau icone={<FileCheck />} titre="Livrable"><p>{f.livrable}</p></Panneau>}
        {f.differenceT2 && <Panneau icone={<Scale />} titre="Différence avec T2"><p>{f.differenceT2.replace(/\bThème 2\b/g, 'T2')}</p></Panneau>}
        <Panneau icone={<Users />}>
          <div className="trio">
            <div><h4>Format</h4><p>{f.format ?? '—'}</p></div>
            <div><h4>Public</h4><p>{f.public ?? f.cible}</p></div>
            <div><h4>Prérequis</h4><p>{f.prerequis ?? '—'}</p></div>
          </div>
        </Panneau>
      </div>
    </Page>
  );
}

/* ---------- Assemblage ---------- */

type Item = { cle: string; rendu: (n: number, pages: Record<string, number>) => ReactNode };

/** Pages générées, dans l'ordre. `debut` = numéro de la première page (après les pages fixes de la partie 1). */
export function construire(debut: number, sommaireN: number, ch: Chemins) {
  const items: Item[] = [];
  const ajoute = (cle: string, rendu: Item['rendu']) => items.push({ cle, rendu });
  ajoute('partie2', () => <Separateur partie={2} fond={ch.fonds.partie2} titre={<>Catalogue de<br /><em>formation</em> 2027</>} sous="Trois axes de formation : formations phares, formations ciblées et autres formations" />);
  ajoute('axes', (n, p) => <Axes n={n} pages={p} />);
  ajoute('calendrier', (n) => <Calendrier n={n} />);
  ajoute('enjeux', (n) => <Enjeux n={n} />);
  ajoute('axe-T', (n, p) => <OuvertureAxe n={n} k="T" pages={p} />);
  parAxe('T').forEach((f) => ajoute(f.code, (n) => <Fiche n={n} f={f} />));
  ajoute('partie3', () => <Separateur partie={3} fond={ch.fonds.partie3} titre={<>Formations<br />portuaires<br /><em>spécialisées</em></>} sous={`Axe 2, formations ciblées (${parAxe('B').length} programmes sur demande) · Axe 3, autres formations (${parAxe('C').length} programmes)`} />);
  ajoute('axe-B', (n, p) => <OuvertureAxe n={n} k="B" pages={p} />);
  ajoute('projets', (n) => <ProjetsPublics n={n} />);
  parAxe('B').forEach((f) => ajoute(f.code, (n) => <Fiche n={n} f={f} />));
  ajoute('demarche', (n) => <Demarche n={n} />);
  ajoute('axe-C', (n, p) => <OuvertureAxe n={n} k="C" pages={p} />);
  parAxe('C').forEach((f) => ajoute(f.code, (n) => <Fiche n={n} f={f} />));

  const pages: Record<string, number> = {};
  items.forEach((it, i) => { pages[it.cle] = debut + i; });
  const corps = [<Sommaire key="som" n={sommaireN} pages={pages} />, ...items.map((it, i) => <div key={it.cle}>{it.rendu(debut + i, pages)}</div>)];
  let html = renderToStaticMarkup(<>{corps}</>);
  html = html.replaceAll('"LOGOBLANC"', `"${ch.logoBlanc}"`).replaceAll('"LOGO"', `"${ch.logo}"`);
  ch.photos.forEach((p, i) => { html = html.replaceAll(`"PHOTO${i}"`, `"${p}"`); });
  return { html: document(html, ch), nbGenerees: items.length };
}

function document(corps: string, ch: Chemins) {
  const fontes = Object.entries(ch.fontes).map(([w, u]) => `@font-face{font-family:Inter;font-weight:${w};src:url("${u}") format("woff2")}`).join('');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Catalogue</title><style>${fontes}${CSS}</style></head><body>${corps}</body></html>`;
}

const CSS = `
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
:root{--navy:#1b2a41;--bdx:#96111c;--fond:#f5f6f8;--ligne:#dfe3ea;--pale:#5d6a7e}
body{font-family:Inter,sans-serif;color:var(--navy);-webkit-print-color-adjust:exact;print-color-adjust:exact}
em{font-style:normal;color:var(--bdx)}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;background:var(--fond);page-break-after:always;display:flex;flex-direction:column;padding:11mm 14mm 9mm}
.tete{display:flex;align-items:center;gap:7mm}
.tete__logo{height:8.5mm}
.tete__trait{height:1px;width:22mm;background:#9aa6b8}
.tete__partie{margin-left:auto;white-space:nowrap;font-size:7.4pt;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
.corps{flex:1;display:flex;flex-direction:column;min-height:0;padding-top:7mm}
.pied{display:flex;align-items:center;justify-content:space-between;font-size:7.4pt;color:var(--pale)}
.pied b{font-size:10pt;color:var(--navy)}
.pastille-noire{background:var(--navy);color:#fff;border-radius:99px;padding:1.6mm 4.5mm;font-weight:700;letter-spacing:.14em;text-transform:uppercase;font-size:7pt}
.titre{text-align:center;margin-bottom:6mm}
.titre h1{font-size:21pt;line-height:1.15;font-weight:800;letter-spacing:-.02em}
.eyebrow{font-size:7.2pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--bdx);margin-bottom:2.5mm}
.eyebrow--clair{color:#e0525c}
.sous{font-size:8.6pt;color:var(--pale);margin:3mm auto 0;max-width:165mm;line-height:1.45}
.conteneur{background:#fff;border:1px solid var(--ligne);border-radius:6mm;padding:5mm;display:flex;flex-direction:column;gap:3mm}
.conteneur--tab{padding:0;overflow:hidden}
.panneau{background:var(--navy);color:#fff;border-radius:3.5mm;padding:3.6mm 4.5mm;display:flex;gap:4.5mm;align-items:center}
.panneau__ic{flex:none;width:11mm;height:11mm;border:1.2px solid rgba(255,255,255,.85);border-radius:2.5mm;display:grid;place-items:center;font-weight:800;font-size:11pt}
.panneau__ic svg{width:5.2mm;height:5.2mm;stroke-width:1.8}
.panneau__txt{flex:1;min-width:0}
.panneau h3{font-size:9.6pt;font-weight:700;margin-bottom:.8mm}
.panneau p,.panneau li{font-size:8.3pt;line-height:1.42;color:#e8ecf2}
.panneau .pale{color:#aeb8c8;margin-top:1mm}
.panneau__codes{display:flex;gap:1.2mm;flex:none}
.liste{list-style:none;columns:2;column-gap:7mm}
.liste li{break-inside:avoid;position:relative;padding-left:4mm;margin-bottom:1.2mm}
.liste li::before{content:"";position:absolute;left:0;top:1.6mm;width:1.6mm;height:1.6mm;background:#fff}
.trio{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5mm}
.trio h4{font-size:6.8pt;letter-spacing:.18em;text-transform:uppercase;color:#aeb8c8;margin-bottom:1mm}
.code{display:inline-block;background:var(--navy);color:#fff;font-weight:800;font-size:8pt;border-radius:2mm;padding:1.2mm 2.4mm;margin-right:1mm}
.code--clair{background:#fff;color:var(--navy)}
.code--grand{font-size:12pt;padding:1.8mm 3.6mm;border-radius:2.4mm}
.fiche__code{display:flex;align-items:center;justify-content:center;gap:4mm;margin-bottom:3.5mm}
.fiche__code .eyebrow{margin:0}
.fiche__titre{text-align:center;font-size:19pt;line-height:1.18;font-weight:800;letter-spacing:-.02em;max-width:165mm;margin:0 auto 4.5mm}
.pastilles{display:flex;justify-content:center;flex-wrap:wrap;gap:2.5mm;margin-bottom:2.5mm}
.pastille{display:inline-flex;align-items:center;gap:2mm;background:#fff;border:1px solid #c9d0db;box-shadow:0 1px 0 #c9d0db;border-radius:99px;padding:1.6mm 4mm;font-size:8.2pt;font-weight:700}
.pastille svg{width:3.6mm;height:3.6mm;stroke-width:2}
.fiche .conteneur{margin-top:3mm}
.fiche.dense .panneau{padding:2.6mm 4mm}.fiche.dense .panneau p,.fiche.dense .panneau li{font-size:7.7pt;line-height:1.36}.fiche.dense .conteneur{gap:2.2mm;padding:4mm}.fiche.dense .fiche__titre{font-size:17pt}
.fiche.dense2 .panneau p,.fiche.dense2 .panneau li{font-size:7.2pt}.fiche.dense2 .panneau h3{font-size:8.8pt}
.tab{width:100%;border-collapse:collapse;font-size:8pt}
.tab thead th{background:var(--navy);color:#fff;text-align:left;font-size:6.8pt;letter-spacing:.16em;text-transform:uppercase;padding:3.2mm 3mm}
.tab td{padding:2.6mm 3mm;border-bottom:1px solid var(--ligne);vertical-align:middle;line-height:1.35}
.tab tbody tr:nth-child(even) td{background:#f8f9fb}
.tab .pale{color:var(--pale);font-size:7.4pt}
.bloc{display:block;margin-top:.6mm}
.nowrap{white-space:nowrap}
.rond{display:inline-grid;place-items:center;min-width:7mm;height:7mm;border-radius:99px;background:var(--navy);color:#fff;font-weight:800;font-size:7.6pt;padding:0 1.5mm}
.tab--cal td{padding:2.3mm 3mm}
.note{font-size:7.6pt;color:var(--pale);padding:3mm 4mm;line-height:1.45;text-align:center}
.conteneur .note{text-align:left}
.panneau--som{padding:3mm 4.5mm}
.som__det{color:#aeb8c8!important;font-size:7.6pt!important;margin-top:.8mm}
.som__page{flex:none;background:#fff;color:var(--navy);border-radius:99px;font-weight:800;font-size:8pt;padding:1.2mm 3mm}
.panneau--axe{align-items:flex-start;padding:5mm}
.codes{margin-top:2.5mm!important;display:flex;flex-wrap:wrap;gap:1.2mm;align-items:center}
.renvoi{margin-left:auto;font-size:7.4pt;color:#aeb8c8}
.photo-bas{margin-top:auto;width:100%;height:42mm;object-fit:cover;border-radius:4mm}
.sep{padding:0;background-size:cover;background-position:center;color:#fff;display:block}
.sep__logo{position:absolute;top:11mm;left:14mm;height:8.5mm}
.sep__bloc{position:absolute;left:14mm;top:118mm;width:150mm}
.sep h1{font-size:34pt;line-height:1.05;font-weight:800;letter-spacing:-.02em}
.sep__sous{margin-top:5mm;font-size:9.6pt;line-height:1.45;color:#d9dfe8;max-width:120mm}
.sep__pied{position:absolute;left:14mm;right:14mm;bottom:10mm;display:flex;align-items:flex-end;gap:10mm;font-size:7.6pt}
.sep__slogan{font-weight:700;line-height:1.3}
.sep__contact{line-height:1.5;color:#d9dfe8}
.sep__btn{margin-left:auto;background:#fff;color:var(--navy);border-radius:99px;padding:2.4mm 5mm;font-weight:700}
`;
