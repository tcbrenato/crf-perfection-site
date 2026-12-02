/** Les 4 pages d'offre (sous-rubriques en sections avec ancres) et la page d'ensemble « Nos offres ». */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Briefcase, Search, Users, Send, CalendarDays, MapPin, Clock } from 'lucide-react';
import { Seo } from '@/lib/head';
import { Picture } from '@/components/Picture';
import { PageHero, Cta } from '@/pages/Content';
import { inscriptionHref, lieuFormation, periodeFormation, EtatFormation, fermee } from '@/components/FormationCard';
import { OFFRES, THEMES, METHODOLOGIE_ETUDES, sectionsPubliees, type Offre, type Section, type Bloc } from '@content/offres';
import { FORMATIONS, parCode, type Formation } from '@content/catalogue';
import { RUBRIQUES } from '@content/site';
import { COPAF_2026, COPAF_2027 } from '@content/copaf';

const ICONES = { formations: BookOpen, conseil: Briefcase, etudes: Search, evenements: Users } as const;
export const propositionHref = (offre: string) => `/inscription?formule=conseil&offre=${encodeURIComponent(offre)}`;
const offre = (cle: Offre['cle']) => OFFRES.find((o) => o.cle === cle)!;

function Blocs({ blocs }: { blocs?: Bloc[] }) {
  if (!blocs?.length) return null;
  return (
    <div className="offre-blocs">
      {blocs.map((b, i) => (
        <div key={i} className="offre-bloc">
          {b.titre && <h3 className="offre-bloc__t">{b.titre}</h3>}
          {b.texte && <p>{b.texte}</p>}
          {b.points && <ul className="offre-points">{b.points.map((p) => <li key={p}>{p}</li>)}</ul>}
        </div>
      ))}
    </div>
  );
}

/** Sommaire des sections (ancres). */
function Sommaire({ sections, label }: { sections: Section[]; label: string }) {
  return (
    <nav className="offre-sommaire" aria-label={label}>
      <ul>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.titre.split(' : ')[0]}</a></li>)}</ul>
    </nav>
  );
}

/** Carte compacte d'une formation du catalogue, avec le bon bouton (S'inscrire ou Demander une proposition). */
function MiniFormation({ f, secondaire }: { f: Formation; secondaire?: boolean }) {
  return (
    <li className={`card mini-f${secondaire ? ' mini-f--sec' : ''}`}>
      <div className="mini-f__tete"><span className="code code--navy">{f.code}</span>{secondaire && <span className="mini-f__aussi">Aussi dans ce thème</span>}</div>
      <h4 className="mini-f__t">{f.intitule}</h4>
      <EtatFormation f={f} />
      <ul className="mini-f__infos">
        <li><Clock aria-hidden="true" />{f.duree}</li>
        <li><MapPin aria-hidden="true" />{lieuFormation(f)}</li>
        <li><CalendarDays aria-hidden="true" />{periodeFormation(f)}</li>
      </ul>
      <div className="card__foot btn-row">
        {f.surDevis
          ? <Link to={inscriptionHref([f.code])} className="btn btn--primary btn--sm">Demander une proposition</Link>
          : fermee(f)
            ? <Link to="/inscription?formule=conseil" className="btn btn--outline btn--sm">Être informé des prochaines dates</Link>
            : <Link to={inscriptionHref([f.code])} className="btn btn--primary btn--sm">S’inscrire</Link>}
        <Link to={`/formations/${f.slug}`} className="link-arrow">Fiche <span className="sr-only">{f.reference}</span><ArrowRight aria-hidden="true" /></Link>
      </div>
    </li>
  );
}

function BoutonProposition({ id, titre }: { id: string; titre: string }) {
  return <Link to={propositionHref(id)} className="btn btn--primary"><Send aria-hidden="true" /> Demander une proposition <span className="sr-only">: {titre}</span></Link>;
}

/* — /formations — */
export function FormationsPage() {
  const o = offre('formations');
  const [filtre, setFiltre] = useState<string | null>(null);
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (THEMES.some((t) => t.id === h)) setFiltre(h);
  }, []);
  const choisir = (id: string | null) => {
    setFiltre(id);
    history.replaceState(null, '', id ? `#${id}` : window.location.pathname);
  };
  const visibles = THEMES.filter((t) => !filtre || t.id === filtre);
  return (
    <>
      <Seo path="/formations" title="Formations : sûreté, cybersécurité, IA, management, projets, opérations portuaires"
        description="Les 22 formations du catalogue 2027 de CRF Perfection, classées en 7 thèmes : sûreté portuaire, cybersécurité, IA et numérique, marketing, management et RH, gestion de projets, opérations et logistique portuaires." />
      <PageHero id="fo-t" eyebrow="Nos offres · Formations" lead={o.resume}>Des formations pour chaque <span className="accent">enjeu</span></PageHero>
      <section className="section section--light offre-sommaire-zone" aria-labelledby="fo-themes">
        <div className="container">
          <h2 id="fo-themes" className="sr-only">Filtrer par thème</h2>
          <div className="theme-filtres" role="group" aria-label="Filtrer les formations par thème">
            <button type="button" className="theme-filtre" aria-pressed={!filtre} onClick={() => choisir(null)}>Tous les thèmes</button>
            {THEMES.map((t) => (
              <button key={t.id} type="button" className="theme-filtre" aria-pressed={filtre === t.id} onClick={() => choisir(t.id)}>
                {t.court} <span className="theme-filtre__n">{t.codes.length}</span>
              </button>
            ))}
          </div>
          <div className="offre-liens">
            <Link to="/catalogue-2027" className="link-arrow">Catalogue 2027 complet : calendrier et PDF <ArrowRight aria-hidden="true" /></Link>
            <Link to="/formations-sur-mesure" className="link-arrow">Formations sur mesure (in-house) <ArrowRight aria-hidden="true" /></Link>
            <Link to="/conferences-evenements#webinaires" className="link-arrow">Webinaires W1 et W2 <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
      {visibles.map((t, i) => (
        <section key={t.id} id={t.id} className={`section offre-section ${i % 2 ? 'section--light' : 'section--white'}`} aria-labelledby={`${t.id}-t`}>
          <div className="container offre-grille">
            <div className="offre-texte">
              <span className="eyebrow">Thème {THEMES.indexOf(t) + 1}</span>
              <h2 id={`${t.id}-t`} className="h2">{t.titre}</h2>
              <p className="lead">{t.intro}</p>
              <Blocs blocs={t.blocs} />
              <Link to={propositionHref(t.id)} className="btn btn--outline"><Send aria-hidden="true" /> Demander une formation sur mesure</Link>
            </div>
            <ul className="mini-f-liste" role="list" aria-label={`Formations du thème ${t.titre}`}>
              {t.codes.map((c) => parCode(c)).filter(Boolean).map((f) => <MiniFormation key={f!.code} f={f!} />)}
              {t.secondaires.map((c) => parCode(c)).filter(Boolean).map((f) => <MiniFormation key={`s-${f!.code}`} f={f!} secondaire />)}
            </ul>
          </div>
        </section>
      ))}
      <Cta />
    </>
  );
}

/** Page d'offre à sections (Conseil, Études). */
function PageSections({ cle, eyebrow, titre, seoTitre, seoDesc, apres }: { cle: Offre['cle']; eyebrow: string; titre: React.ReactNode; seoTitre: string; seoDesc: string; apres?: (s: Section) => React.ReactNode }) {
  const o = offre(cle);
  const sections = sectionsPubliees(o);
  return (
    <>
      <Seo path={o.chemin} title={seoTitre} description={seoDesc} />
      <PageHero id={`${o.slug}-t`} eyebrow={eyebrow} lead={o.resume}>{titre}</PageHero>
      <section className="section section--light offre-sommaire-zone"><div className="container"><Sommaire sections={sections} label={`Sections de la page ${o.titre}`} /></div></section>
      {sections.map((s, i) => (
        <section key={s.id} id={s.id} className={`section offre-section ${i % 2 ? 'section--light' : 'section--white'}`} aria-labelledby={`${s.id}-t`}>
          <div className="container box--narrow offre-texte">
            <h2 id={`${s.id}-t`} className="h2">{s.titre}</h2>
            <p className="lead">{s.intro}</p>
            <Blocs blocs={s.blocs} />
            {apres?.(s)}
            <div className="btn-row"><BoutonProposition id={s.id} titre={s.titre} /></div>
          </div>
        </section>
      ))}
    </>
  );
}

/* — /conseil-accompagnement — */
export function ConseilPage() {
  return (
    <>
      <PageSections cle="conseil" eyebrow="Nos offres · Conseil et accompagnement" titre={<>Des décisions éclairées, une transformation <span className="accent">maîtrisée</span></>}
        seoTitre="Conseil et accompagnement : stratégie, transformation, gouvernance, diagnostic"
        seoDesc="Conseil stratégique et accompagnement de CRF Perfection : stratégie et développement, transformation organisationnelle et numérique, gouvernance et risques, accompagnement institutionnel, diagnostic de maturité, Business Thérapie."
        apres={(s) => s.codes?.length ? (
          <div className="offre-associees">
            <h3 className="offre-bloc__t">Formations associées</h3>
            <ul className="mini-f-liste mini-f-liste--3" role="list">{s.codes.map((c) => parCode(c)).filter(Boolean).map((f) => <MiniFormation key={f!.code} f={f!} />)}</ul>
          </div>
        ) : null} />
      <section className="section section--white">
        <div className="container split">
          <div className="prose">
            <span className="eyebrow">Notre approche</span>
            <h2 className="h2">Une collaboration étroite avec vos <span className="accent">équipes</span></h2>
            <p>Une vision macro des tendances du marché et une expertise de terrain, pour des solutions concrètes et durables.</p>
            <ul className="offre-points">
              <li><strong>Diagnostic approfondi :</strong> analyse complète de votre situation et identification des leviers de croissance.</li>
              <li><strong>Accompagnement opérationnel :</strong> appui dans la mise en œuvre pour atteindre vos objectifs.</li>
            </ul>
          </div>
          <div className="photo"><Picture name="copaf26-jour3-immersion-244" alt="Lecture de la maquette du port de Casablanca lors de la COPAF 2026" sizes="(max-width: 900px) 90vw, 45vw" /></div>
        </div>
      </section>
      <Cta />
    </>
  );
}

/* — /etudes-recherche — */
export function EtudesPage() {
  return (
    <>
      <PageSections cle="etudes" eyebrow="Nos offres · Études et recherche" titre={<>Des données fiables pour <span className="accent">décider</span></>}
        seoTitre="Études et recherche : études de marché, enquêtes, analyses socio-économiques, veille"
        seoDesc="Études de marché, enquêtes sectorielles, analyses socio-économiques et veille stratégique pour éclairer les décisions des entreprises, des institutions et des autorités portuaires." />
      <section className="section section--white" aria-labelledby="meth-t">
        <div className="container box--narrow">
          <div className="section-head"><span className="eyebrow">Méthode</span><h2 id="meth-t" className="h2">Notre <span className="accent">méthodologie</span></h2></div>
          <ol className="npanel-list">{METHODOLOGIE_ETUDES.map((m, n) => <li key={m.titre} className="npanel"><span className="npanel__icon" aria-hidden="true">{n + 1}</span><div><strong className="npanel__title">{m.titre}</strong><p className="npanel__text">{m.texte}</p></div></li>)}</ol>
        </div>
      </section>
      <Cta />
    </>
  );
}

/* — /conferences-evenements — */
export function EvenementsPage() {
  const o = offre('evenements');
  const w = FORMATIONS.filter((f) => f.famille === 'W');
  return (
    <>
      <Seo path={o.chemin} title="Conférences et événements : COPAF et webinaires"
        description="La Conférence des Ports Africains (COPAF), organisée par CRF Perfection, et les webinaires d’une journée sur les routes maritimes et la décarbonation." />
      <PageHero id="ev-t" eyebrow="Nos offres · Conférences et événements" lead={o.resume}>Réunir les acteurs des <span className="accent">ports africains</span></PageHero>
      <section className="section section--light offre-sommaire-zone"><div className="container"><Sommaire sections={sectionsPubliees(o)} label="Sections de la page Conférences et événements" /></div></section>
      <section id="copaf" className="section section--dark on-dark offre-section" aria-labelledby="copaf-t">
        <div className="container split">
          <div className="prose">
            <span className="eyebrow">{COPAF_2026.surtitre}</span>
            <h2 id="copaf-t" className="h2">COPAF, la Conférence des Ports <span className="accent">Africains</span></h2>
            <p className="lead">{COPAF_2026.titre.join('')}</p>
            <ul className="offre-points">{COPAF_2026.points.map((p) => <li key={p}>{p}</li>)}</ul>
            <p><strong>Bilan :</strong> {COPAF_2026.bilan}.</p>
            <p>{COPAF_2027.annonce}</p>
            <div className="btn-row">
              <Link to="/copaf" className="btn btn--white">Découvrir la COPAF <ArrowRight aria-hidden="true" /></Link>
              <Link to="/inscription?formule=copaf" className="btn btn--primary">S’inscrire à la COPAF 2027</Link>
            </div>
          </div>
          <div className="photo"><Picture name="copaf26-jour3-immersion-049" alt="Les participants de la COPAF 2026 sur la terrasse surplombant le port de Casablanca" sizes="(max-width: 900px) 90vw, 45vw" /></div>
        </div>
      </section>
      <section id="webinaires" className="section section--white offre-section" aria-labelledby="web-t">
        <div className="container">
          <div className="section-head"><span className="eyebrow">Webinaires</span><h2 id="web-t" className="h2">Une journée en ligne sur un <span className="accent">sujet précis</span></h2>
            <p className="lead">{o.sections.find((s) => s.id === 'webinaires')!.intro}</p></div>
          <ul className="mini-f-liste mini-f-liste--3" role="list">{w.map((f) => <MiniFormation key={f.code} f={f} />)}</ul>
        </div>
      </section>
      <Cta />
    </>
  );
}

/* — /nos-activites : page d'ensemble « Nos offres » — */
export function NosOffres() {
  return (
    <>
      <Seo path="/nos-activites" title="Nos offres : formations, conseil, études et conférences"
        description="Formations, conseil et accompagnement, études et recherche, conférences et événements : tout ce que propose CRF Perfection aux ports, aux institutions et aux entreprises." />
      <PageHero id="no-t" eyebrow="Nos offres" lead="Formation, conseil, études et conférences : quatre manières d’accompagner les ports et les institutions dans leur montée en compétences et leur transformation.">Tout ce que nous <span className="accent">proposons</span></PageHero>
      <section className="section section--light" aria-label="Les quatre offres">
        <div className="container">
          <ul className="offres-cartes" role="list">
            {OFFRES.map((o) => {
              const Icon = ICONES[o.cle];
              return (
                <li key={o.cle} className="card offre-carte">
                  <span className="offre-carte__icone"><Icon aria-hidden="true" /></span>
                  <span className="eyebrow">{o.verbe}</span>
                  <h2 className="h3"><Link to={o.chemin}>{o.titre}</Link></h2>
                  <p className="card__text">{o.resume}</p>
                  <Link to={o.chemin} className="card__foot link-arrow">Voir l’offre <ArrowRight aria-hidden="true" /></Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <section className="section section--white" aria-labelledby="axes-t">
        <div className="container">
          <div className="section-head"><span className="eyebrow">Plan d’action 2027</span><h2 id="axes-t" className="h2">Nos quatre axes pour <span className="accent">2027</span></h2></div>
        </div>
        <div className="container">
          <ol className="axes" role="list">
            {RUBRIQUES.map((r) => (
              <li key={r.num} className="axe">
                <div className="axe__tete">
                  <span className="axe__num" aria-hidden="true">{String(r.num).padStart(2, '0')}</span>
                  <h3 className="axe__titre"><span className="sr-only">Axe {r.num} : </span>{r.titre}</h3>
                </div>
                <p className="axe__intitule">{r.intitule}</p>
                <p className="axe__objectif"><span>Objectif</span>{r.objectif}</p>
                <details className="axe__detail">
                  <summary>Lire le détail</summary>
                  <p>{r.description}</p>
                </details>
                <Link to={r.lien} className="link-arrow axe__lien">En savoir plus <ArrowRight aria-hidden="true" /></Link>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <Cta />
    </>
  );
}
