/** Les 4 pages d'offre (sous-rubriques en sections avec ancres) et la page d'ensemble « Nos offres ». */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Briefcase, Search, Users, Send, CalendarDays, MapPin, Clock } from 'lucide-react';
import { Seo } from '@/lib/head';
import { Picture } from '@/components/Picture';
import { PageHero, Cta } from '@/pages/Content';
import { inscriptionHref, lieuFormation, periodeFormation, EtatFormation, fermee } from '@/components/FormationCard';
import type { Offre, Section, Bloc } from '@content/offres';
import { AXES, type Formation } from '@content/catalogue';
import { useI18n } from '@/i18n';

const ICONES = { formations: BookOpen, conseil: Briefcase, etudes: Search, evenements: Users } as const;
export const propositionHref = (offre: string) => `/inscription?formule=conseil&offre=${encodeURIComponent(offre)}`;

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
      <ul>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.titre.split(/\s?: /)[0]}</a></li>)}</ul>
    </nav>
  );
}

/** Carte compacte d'une formation du catalogue, avec le bon bouton (S'inscrire ou Demander une proposition). */
function MiniFormation({ f, secondaire }: { f: Formation; secondaire?: boolean }) {
  const { tr, L, lang } = useI18n();
  return (
    <li className={`card mini-f${secondaire ? ' mini-f--sec' : ''}`}>
      <div className="mini-f__tete"><span className="code code--navy">{f.code}</span>{secondaire && <span className="mini-f__aussi">{tr('Aussi dans ce thème', 'Also in this theme')}</span>}</div>
      <h4 className="mini-f__t">{f.intitule}</h4>
      <EtatFormation f={f} lang={lang} />
      <ul className="mini-f__infos">
        <li><Clock aria-hidden="true" />{f.duree}</li>
        <li><MapPin aria-hidden="true" />{lieuFormation(f)}</li>
        <li><CalendarDays aria-hidden="true" />{periodeFormation(f)}</li>
      </ul>
      <div className="card__foot btn-row">
        {f.surDevis
          ? <Link to={L(inscriptionHref([f.code]))} className="btn btn--primary btn--sm">{tr('Demander une proposition', 'Request a proposal')}</Link>
          : fermee(f)
            ? <Link to={L('/inscription?formule=conseil')} className="btn btn--outline btn--sm">{tr('Être informé des prochaines dates', 'Be notified of the next dates')}</Link>
            : <Link to={L(inscriptionHref([f.code]))} className="btn btn--primary btn--sm">{tr('S’inscrire', 'Register')}</Link>}
        <Link to={L(`/formations/${f.slug}`)} className="link-arrow">{tr('Fiche', 'Course sheet')} <span className="sr-only">{f.reference}</span><ArrowRight aria-hidden="true" /></Link>
      </div>
    </li>
  );
}

function BoutonProposition({ id, titre }: { id: string; titre: string }) {
  const { tr, L } = useI18n();
  return <Link to={L(propositionHref(id))} className="btn btn--primary"><Send aria-hidden="true" /> {tr('Demander une proposition', 'Request a proposal')} <span className="sr-only">: {titre}</span></Link>;
}

/* — /formations — */
export function FormationsPage() {
  const { tr, L, lang, c } = useI18n();
  const o = c.offre('formations');
  const THEMES = c.themes;
  const [filtre, setFiltre] = useState<string | null>(null);
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (THEMES.some((t) => t.id === h)) setFiltre(h);
  }, [THEMES]);
  const choisir = (id: string | null) => {
    setFiltre(id);
    history.replaceState(null, '', id ? `#${id}` : window.location.pathname);
  };
  const visibles = THEMES.filter((t) => !filtre || t.id === filtre);
  return (
    <>
      <Seo path={L('/formations')} lang={lang} title={tr('Formations : sûreté, cybersécurité, IA, management, projets, opérations portuaires', 'Training: port security, cybersecurity, AI, management, projects, port operations')}
        description={tr('Les 22 formations du catalogue 2027 de CRF Perfection, classées en 7 thèmes : sûreté portuaire, cybersécurité, IA et numérique, marketing, management et RH, gestion de projets, opérations et logistique portuaires.',
          'The 22 courses in CRF Perfection’s 2027 catalogue, grouped into 7 themes: port security, cybersecurity, AI and digital, marketing, management and HR, project management, port operations and logistics.')} />
      <PageHero id="fo-t" eyebrow={tr('Nos offres · Formations', 'What we offer · Training')} lead={o.resume}>{tr(<>Des formations pour chaque <span className="accent">enjeu</span></>, <>Training for every <span className="accent">challenge</span></>)}</PageHero>
      <section className="section section--light offre-sommaire-zone" aria-labelledby="fo-themes">
        <div className="container">
          <h2 id="fo-themes" className="sr-only">{tr('Filtrer par thème', 'Filter by theme')}</h2>
          <div className="theme-filtres" role="group" aria-label={tr('Filtrer les formations par thème', 'Filter courses by theme')}>
            <button type="button" className="theme-filtre" aria-pressed={!filtre} onClick={() => choisir(null)}>{tr('Tous les thèmes', 'All themes')}</button>
            {THEMES.map((t) => (
              <button key={t.id} type="button" className="theme-filtre" aria-pressed={filtre === t.id} onClick={() => choisir(t.id)}>
                {t.court} <span className="theme-filtre__n">{t.codes.length}</span>
              </button>
            ))}
          </div>
          <div className="offre-liens">
            <Link to={L('/catalogue-2027')} className="link-arrow">{tr('Catalogue 2027 complet : calendrier et PDF', 'Full 2027 catalogue: calendar and PDF')} <ArrowRight aria-hidden="true" /></Link>
            <Link to={L('/formations-sur-mesure')} className="link-arrow">{tr('Formations sur mesure (in-house)', 'Tailor-made (in-house) training')} <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
      {visibles.map((t, i) => (
        <section key={t.id} id={t.id} className={`section offre-section ${i % 2 ? 'section--light' : 'section--white'}`} aria-labelledby={`${t.id}-t`}>
          <div className="container offre-grille">
            <div className="offre-texte">
              <span className="eyebrow">{tr('Thème', 'Theme')} {THEMES.indexOf(t) + 1}</span>
              <h2 id={`${t.id}-t`} className="h2">{t.titre}</h2>
              <p className="lead">{t.intro}</p>
              <Blocs blocs={t.blocs} />
              <Link to={L(propositionHref(t.id))} className="btn btn--outline"><Send aria-hidden="true" /> {tr('Demander une formation sur mesure', 'Request tailor-made training')}</Link>
            </div>
            <ul className="mini-f-liste" role="list" aria-label={`${tr('Formations du thème', 'Courses in the theme')} ${t.titre}`}>
              {t.codes.map((x) => c.parCode(x)).filter(Boolean).map((f) => <MiniFormation key={f!.code} f={f!} />)}
              {t.secondaires.map((x) => c.parCode(x)).filter(Boolean).map((f) => <MiniFormation key={`s-${f!.code}`} f={f!} secondaire />)}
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
  const { tr, L, lang, c } = useI18n();
  const o = c.offre(cle);
  const sections = c.sectionsPubliees(o);
  return (
    <>
      <Seo path={L(o.chemin)} lang={lang} title={seoTitre} description={seoDesc} />
      <PageHero id={`${o.slug}-t`} eyebrow={eyebrow} lead={o.resume}>{titre}</PageHero>
      <section className="section section--light offre-sommaire-zone"><div className="container"><Sommaire sections={sections} label={`${tr('Sections de la page', 'Sections of the page')} ${o.titre}`} /></div></section>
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
  const { tr, c } = useI18n();
  return (
    <>
      <PageSections cle="conseil" eyebrow={tr('Nos offres · Conseil et accompagnement', 'What we offer · Advisory and support')}
        titre={tr(<>Des décisions éclairées, une transformation <span className="accent">maîtrisée</span></>, <>Informed decisions, a <span className="accent">well-managed</span> transformation</>)}
        seoTitre={tr('Conseil et accompagnement : stratégie, transformation, gouvernance, diagnostic', 'Advisory and support: strategy, transformation, governance, assessment')}
        seoDesc={tr('Conseil stratégique et accompagnement de CRF Perfection : stratégie et développement, transformation organisationnelle et numérique, gouvernance et risques, accompagnement institutionnel, diagnostic de maturité, Business Thérapie.',
          'CRF Perfection strategic advisory and support: strategy and development, organisational and digital transformation, governance and risk, institutional support, maturity assessment, Business Therapy.')}
        apres={(s) => s.codes?.length ? (
          <div className="offre-associees">
            <h3 className="offre-bloc__t">{tr('Formations associées', 'Related courses')}</h3>
            <ul className="mini-f-liste mini-f-liste--3" role="list">{s.codes.map((x) => c.parCode(x)).filter(Boolean).map((f) => <MiniFormation key={f!.code} f={f!} />)}</ul>
          </div>
        ) : null} />
      <section className="section section--white">
        <div className="container split">
          <div className="prose">
            <span className="eyebrow">{tr('Notre approche', 'Our approach')}</span>
            <h2 className="h2">{tr(<>Une collaboration étroite avec vos <span className="accent">équipes</span></>, <>Working closely with your <span className="accent">teams</span></>)}</h2>
            <p>{tr('Une vision macro des tendances du marché et une expertise de terrain, pour des solutions concrètes et durables.', 'A big-picture view of market trends and hands-on expertise, for practical and lasting solutions.')}</p>
            <ul className="offre-points">
              <li><strong>{tr('Diagnostic approfondi :', 'In-depth assessment:')}</strong> {tr('analyse complète de votre situation et identification des leviers de croissance.', 'a full analysis of your situation and identification of growth drivers.')}</li>
              <li><strong>{tr('Accompagnement opérationnel :', 'Operational support:')}</strong> {tr('appui dans la mise en œuvre pour atteindre vos objectifs.', 'help with implementation to achieve your objectives.')}</li>
            </ul>
          </div>
          <div className="photo"><Picture name="copaf26-jour3-immersion-244" alt={tr('Lecture de la maquette du port de Casablanca lors de la COPAF 2026', 'Studying the model of the Port of Casablanca during COPAF 2026')} sizes="(max-width: 900px) 90vw, 45vw" /></div>
        </div>
      </section>
      <Cta />
    </>
  );
}

/* — /etudes-recherche — */
export function EtudesPage() {
  const { tr, c } = useI18n();
  return (
    <>
      <PageSections cle="etudes" eyebrow={tr('Nos offres · Études et recherche', 'What we offer · Studies and research')}
        titre={tr(<>Des données fiables pour <span className="accent">décider</span></>, <>Reliable data to <span className="accent">decide</span></>)}
        seoTitre={tr('Études et recherche : études de marché, enquêtes, analyses socio-économiques, veille', 'Studies and research: market studies, surveys, socio-economic analyses, strategic intelligence')}
        seoDesc={tr('Études de marché, enquêtes sectorielles, analyses socio-économiques et veille stratégique pour éclairer les décisions des entreprises, des institutions et des autorités portuaires.',
          'Market studies, sector surveys, socio-economic analyses and strategic intelligence to inform the decisions of companies, institutions and port authorities.')} />
      <section className="section section--white" aria-labelledby="meth-t">
        <div className="container box--narrow">
          <div className="section-head"><span className="eyebrow">{tr('Méthode', 'Method')}</span><h2 id="meth-t" className="h2">{tr(<>Notre <span className="accent">méthodologie</span></>, <>Our <span className="accent">methodology</span></>)}</h2></div>
          <ol className="npanel-list">{c.methodologieEtudes.map((m, n) => <li key={m.titre} className="npanel"><span className="npanel__icon" aria-hidden="true">{n + 1}</span><div><strong className="npanel__title">{m.titre}</strong><p className="npanel__text">{m.texte}</p></div></li>)}</ol>
        </div>
      </section>
      <Cta />
    </>
  );
}

/* — /conferences-evenements — */
export function EvenementsPage() {
  const { tr, L, lang, c } = useI18n();
  const o = c.offre('evenements');
  const w = c.formations.filter((f) => f.famille === 'W');
  const c26 = c.copaf2026;
  return (
    <>
      <Seo path={L(o.chemin)} lang={lang} title={tr('Conférences et événements : la COPAF', 'Conferences and events: COPAF')}
        description={tr('La Conférence des Ports Africains (COPAF), organisée par CRF Perfection : décideurs et experts des ports africains réunis.',
          'The Conference of African Ports (COPAF), organised by CRF Perfection: decision-makers and experts from African ports brought together.')} />
      <PageHero id="ev-t" eyebrow={tr('Nos offres · Conférences et événements', 'What we offer · Conferences and events')} lead={o.resume}>{tr(<>Réunir les acteurs des <span className="accent">ports africains</span></>, <>Bringing together <span className="accent">Africa’s port</span> stakeholders</>)}</PageHero>
      <section className="section section--light offre-sommaire-zone"><div className="container"><Sommaire sections={c.sectionsPubliees(o)} label={tr('Sections de la page Conférences et événements', 'Sections of the Conferences and events page')} /></div></section>
      <section id="copaf" className="section section--dark on-dark offre-section" aria-labelledby="copaf-t">
        <div className="container split">
          <div className="prose">
            <span className="eyebrow">{c26.surtitre}</span>
            <h2 id="copaf-t" className="h2">{tr(<>COPAF, la Conférence des Ports <span className="accent">Africains</span></>, <>COPAF, the Conference of <span className="accent">African Ports</span></>)}</h2>
            <p className="lead">{c26.titre.join('')}</p>
            <ul className="offre-points">{c26.points.map((p) => <li key={p}>{p}</li>)}</ul>
            <p><strong>{tr('Bilan :', 'Outcome:')}</strong> {c26.bilan}.</p>
            <p>{c.copaf2027.annonce}</p>
            <div className="btn-row">
              <Link to={L('/copaf')} className="btn btn--white">{tr('Découvrir la COPAF', 'Discover COPAF')} <ArrowRight aria-hidden="true" /></Link>
              <Link to={L('/inscription?formule=copaf')} className="btn btn--primary">{tr('S’inscrire à la COPAF 2027', 'Register for COPAF 2027')}</Link>
            </div>
          </div>
          <div className="photo"><Picture name="copaf26-jour3-immersion-049" alt={tr('Les participants de la COPAF 2026 sur la terrasse surplombant le port de Casablanca', 'COPAF 2026 participants on the terrace overlooking the Port of Casablanca')} sizes="(max-width: 900px) 90vw, 45vw" /></div>
        </div>
      </section>
      {w.length > 0 && <section id="webinaires" className="section section--white offre-section" aria-labelledby="web-t">
        <div className="container">
          <div className="section-head"><span className="eyebrow">{tr('Webinaires', 'Webinars')}</span><h2 id="web-t" className="h2">{tr(<>Une journée en ligne sur un <span className="accent">sujet précis</span></>, <>One day online on a <span className="accent">specific topic</span></>)}</h2>
            <p className="lead">{o.sections.find((s) => s.id === 'webinaires')!.intro}</p></div>
          <ul className="mini-f-liste mini-f-liste--3" role="list">{w.map((f) => <MiniFormation key={f.code} f={f} />)}</ul>
        </div>
      </section>}
      <Cta />
    </>
  );
}

/* — /nos-activites : page d'ensemble « Nos offres » — */
export function NosOffres() {
  const { tr, L, lang, c } = useI18n();
  return (
    <>
      <Seo path={L('/nos-activites')} lang={lang} title={tr('Nos offres : formations, conseil, études et conférences', 'What we offer: training, advisory, studies and conferences')}
        description={tr('Formations, conseil et accompagnement, études et recherche, conférences et événements : tout ce que propose CRF Perfection aux ports, aux institutions et aux entreprises.',
          'Training, advisory and support, studies and research, conferences and events: everything CRF Perfection offers ports, institutions and companies.')} />
      <PageHero id="no-t" eyebrow={tr('Nos offres', 'What we offer')}
        lead={tr('Formation, conseil, études et conférences : quatre manières d’accompagner les ports et les institutions dans leur montée en compétences et leur transformation.',
          'Training, advisory, studies and conferences: four ways to support ports and institutions in building skills and driving transformation.')}>
        {tr(<>Tout ce que nous <span className="accent">proposons</span></>, <>Everything we <span className="accent">offer</span></>)}
      </PageHero>
      <section className="section section--light" aria-label={tr('Les quatre offres', 'Our four offers')}>
        <div className="container">
          <ul className="offres-cartes" role="list">
            {c.offres.map((o) => {
              const Icon = ICONES[o.cle];
              return (
                <li key={o.cle} className="card offre-carte">
                  <span className="offre-carte__icone"><Icon aria-hidden="true" /></span>
                  <span className="eyebrow">{o.verbe}</span>
                  <h2 className="h3"><Link to={L(o.chemin)}>{o.titre}</Link></h2>
                  <p className="card__text">{o.resume}</p>
                  <Link to={L(o.chemin)} className="card__foot link-arrow">{tr('Voir l’offre', 'See the offer')} <ArrowRight aria-hidden="true" /></Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <section className="section section--white" aria-labelledby="axes-t">
        <div className="container">
          <div className="section-head"><span className="eyebrow">{tr('Formation · 2027', 'Training · 2027')}</span><h2 id="axes-t" className="h2">{tr(<>Nos trois axes de formation pour <span className="accent">2027</span></>, <>Our three training tracks for <span className="accent">2027</span></>)}</h2></div>
        </div>
        <div className="container">
          <ol className="axes axes--3" role="list">
            {AXES.map((k, i) => {
              const fam = c.familles[k];
              const items = c.formations.filter((f) => f.famille === k);
              return (
                <li key={k} className="axe">
                  <div className="axe__tete">
                    <span className="axe__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <h3 className="axe__titre"><span className="sr-only">{tr(`Axe ${i + 1} : `, `Track ${i + 1}: `)}</span>{fam.nom.split(' · ').pop()}</h3>
                  </div>
                  <p className="axe__intitule">{fam.intro}</p>
                  {fam.detail && <p>{fam.detail}</p>}
                  <p className="pills" aria-label={tr('Formations de cet axe', 'Courses in this track')}>{items.map((f) => <span key={f.code} className="code code--navy">{f.code}</span>)}</p>
                  <Link to={L(`/catalogue-2027#${fam.ancre}`)} className="link-arrow axe__lien">{tr(`Voir les ${items.length} formations`, `See the ${items.length} courses`)} <ArrowRight aria-hidden="true" /></Link>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      <Cta />
    </>
  );
}
