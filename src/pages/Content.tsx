import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Seo } from '@/lib/head';
import { Picture } from '@/components/Picture';
import { SITE } from '@content/site';
import { organisationJsonLd } from '@/lib/jsonld';
import { EXPERTS_VISIBLES } from '@content/formateurs';
import { useI18n } from '@/i18n';

export function PageHero({ eyebrow, children, lead, id }: { eyebrow: string; children: React.ReactNode; lead?: string; id: string }) {
  return (
    <section className="section section--dark on-dark page-hero" aria-labelledby={id}>
      <div className="container hero__copy">
        <span className="eyebrow">{eyebrow}</span>
        <h1 id={id} className="h1">{children}</h1>
        {lead && <p className="hero__lead">{lead}</p>}
      </div>
    </section>
  );
}

export function Cta() {
  const { tr, L } = useI18n();
  return (
    <section className="section section--dark on-dark">
      <div className="container cta">
        <h2 className="h2">{tr(<>Former. Conseiller. Faire <span className="accent">rayonner.</span></>, <>Train. Advise. Make an <span className="accent">impact.</span></>)}</h2>
        <div className="btn-row">
          <Link to={L('/contact')} className="btn btn--white">{tr('Parlons de votre projet', 'Let’s discuss your project')}</Link>
          <Link to={L('/catalogue-2027')} className="btn btn--primary">{tr('Catalogue 2027', '2027 Catalogue')} <ArrowRight aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}

/* — Qui sommes-nous — */
export function About() {
  const { tr, L, lang, c } = useI18n();
  const ed = c.editorial;
  const valeurs = tr(
    [['Passion', 'Dévouement total à l’excellence'], ['Collaboration', 'Travail d’équipe et synergie'], ['Innovation', 'Créativité et amélioration continue'], ['Intégrité', 'Éthique et transparence']],
    [['Passion', 'Total commitment to excellence'], ['Collaboration', 'Teamwork and synergy'], ['Innovation', 'Creativity and continuous improvement'], ['Integrity', 'Ethics and transparency']],
  );
  return (
    <>
      <Seo path={L('/qui-sommes-nous')} lang={lang} title={tr('Qui sommes-nous', 'About us')}
        description={tr("CRF Perfection, Centre de Recherche et de Formation : cabinet international de formation, de conseil stratégique et de recherche appliquée, basé aux États-Unis, avec des agences au Bénin, en Côte d'Ivoire, au Maroc et au Togo.",
          "CRF Perfection, Research and Training Centre: an international training, strategic advisory and applied research firm, headquartered in the United States, with offices in Benin, Côte d'Ivoire, Morocco and Togo.")}
        jsonLd={[organisationJsonLd()]} />
      <PageHero id="ab-t" eyebrow={tr('Qui sommes-nous', 'About us')} lead={c.enBref[0].texte}>{tr(<>CRF Perfection en <span className="accent">bref</span></>, <>CRF Perfection <span className="accent">at a glance</span></>)}</PageHero>
      <section className="section section--light">
        <div className="container">
          <ul className="npanel-list box box--narrow">
            {c.enBref.map((b, i) => <li key={b.titre} className="npanel"><span className="npanel__icon" aria-hidden="true">{i + 1}</span><div><h2 className="npanel__title">{b.titre}</h2><p className="npanel__text">{b.texte}</p></div></li>)}
          </ul>
        </div>
      </section>
      <section id="editorial" className="section section--white" aria-labelledby="ed-t">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{ed.surtitre}</span>
            <h2 id="ed-t" className="h2">{ed.titre[0]}<span className="accent">{ed.titre[1]}</span>{ed.titre[2]}</h2>
          </div>
          <div className="box box--narrow">
            <div className="edito">
              <p><strong>{ed.salutation}</strong></p>
              {ed.paragraphes.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
              <div className="quote__sign"><strong>{ed.signature}</strong><span>{ed.fonction}</span></div>
            </div>
          </div>
        </div>
      </section>
      <section className="section section--light" aria-labelledby="val-t">
        <div className="container">
          <div className="section-head"><span className="eyebrow">{tr('Nos valeurs', 'Our values')}</span><h2 id="val-t" className="h2">{tr(<>Ce qui guide notre <span className="accent">action</span></>, <>What guides our <span className="accent">work</span></>)}</h2></div>
          <ul className="npanel-list box box--narrow" role="list">
            {valeurs.map(([t, d]) => (
              <li key={t} className="npanel"><span className="npanel__icon" aria-hidden="true">{t[0]}</span><div><h3 className="npanel__title">{t}</h3><p className="npanel__text">{d}</p></div></li>
            ))}
          </ul>
        </div>
      </section>
      <section id="experts" className="section section--white" aria-labelledby="exp-t">
        <div className="container cta">
          <span className="eyebrow">{tr('Notre réseau d’experts', 'Our network of experts')}</span>
          <h2 id="exp-t" className="h2">{tr(<>Des formateurs et consultants de <span className="accent">terrain</span></>, <>Trainers and consultants with <span className="accent">field</span> experience</>)}</h2>
          <p className="lead">{tr('Nos formations et nos missions s’appuient sur des consultants actifs, confrontés aux réalités du terrain. Vous êtes expert dans l’un de nos domaines ? Rejoignez notre réseau.',
            'Our courses and missions rely on practising consultants who face real-world conditions. Are you an expert in one of our fields? Join our network.')}</p>
          <div className="btn-row">
            {EXPERTS_VISIBLES && <Link to={L('/formateurs')} className="btn btn--primary">{tr('Nos experts', 'Our experts')} <ArrowRight aria-hidden="true" /></Link>}
            <Link to={L('/devenir-formateur')} className="btn btn--outline">{tr('Devenir formateur', 'Become a trainer')}</Link>
          </div>
        </div>
      </section>
      <Cta />
    </>
  );
}

/* — Formations sur mesure — */
export function SurMesure() {
  const { tr, L, lang, c } = useI18n();
  const b = c.formations.filter((f) => f.famille === 'B');
  const r = c.rubriques[2];
  return (
    <>
      <Seo path={L('/formations-sur-mesure')} lang={lang} title={tr('Formations sur mesure (in-house) pour les ports', 'Tailor-made (in-house) training for ports')}
        description={tr('Six programmes sur mesure B1 à B6 pour les projets des ports africains : mise en service, concessions, modernisation, ports secs, flux numériques, port vert. Sur devis, après diagnostic.',
          'Six tailor-made programmes, B1 to B6, for African port projects: commissioning, concessions, modernisation, dry ports, digital flows, green port. Quotation after assessment.')} />
      <PageHero id="sm-t" eyebrow={tr('Rubrique 3 · In-house', 'Activity 3 · In-house')} lead={r.intitule}>{tr(<>Formations <span className="accent">sur mesure</span> pour les ports</>, <><span className="accent">Tailor-made</span> training for ports</>)}</PageHero>
      <section className="section section--light">
        <div className="container prose">
          <p className="lead">{r.description}</p>
          <p>{c.partie3.difference} {c.partie3.livraison}</p>
        </div>
      </section>
      <section className="section section--white" aria-labelledby="dm-t">
        <div className="container">
          <div className="section-head"><span className="eyebrow">{tr('Méthode', 'Method')}</span><h2 id="dm-t" className="h2">{tr(<>Comment nous construisons un programme pour un <span className="accent">port</span></>, <>How we build a programme for a <span className="accent">port</span></>)}</h2></div>
          <ol className="npanel-list box box--narrow">{c.demarche.map((d, n) => <li key={d.titre} className="npanel"><span className="npanel__icon" aria-hidden="true">{n + 1}</span><div><strong className="npanel__title">{d.titre}</strong><p className="npanel__text">{d.texte}</p></div></li>)}</ol>
        </div>
      </section>
      <section className="section section--light">
        <div className="container">
          <div className="section-head"><span className="eyebrow">{tr('Séries par projet de port', 'Port project series')}</span><h2 className="h2">{tr(<>Six programmes sur <span className="accent">devis</span></>, <>Six programmes on <span className="accent">quotation</span></>)}</h2></div>
          <ul className="grid grid--3" role="list">
            {b.map((f) => <li key={f.code} className="card"><span className="badge">{f.reference}</span><h3 className="h3">{f.intitule}</h3><p className="card__text">{f.objectif}</p><p className="muted"><strong>{tr('Livrable :', 'Deliverable:')}</strong> {f.livrable}</p>
              <div className="card__foot btn-row"><Link to={L(`/inscription?code=${f.code}`)} className="btn btn--primary">{tr('Demander une proposition', 'Request a proposal')}</Link><Link to={L(`/formations/${f.slug}`)} className="link-arrow">{tr('Fiche', 'Course sheet')} <ArrowRight aria-hidden="true" /></Link></div></li>)}
          </ul>
          <h3 className="h3" style={{ marginTop: 'var(--s-6)' }}>{tr('Projets publics concernés', 'Public projects concerned')}</h3>
          <div className="table-wrap"><table className="table">
            <thead><tr><th scope="col">{tr('Projet public cité', 'Public project cited')}</th><th scope="col">{tr('Pays', 'Country')}</th><th scope="col">{tr('Programmes', 'Programmes')}</th></tr></thead>
            <tbody>{c.projetsPublics.map((p) => <tr key={p.projet}><td>{p.projet}</td><td>{p.pays}</td><td><span className="pills">{p.codes.map((x) => <span key={x} className="code code--navy">{x}</span>)}</span></td></tr>)}</tbody>
          </table></div>
        </div>
      </section>
      <Cta />
    </>
  );
}

/* — COPAF — */
export function Copaf() {
  const { tr, L, lang, c } = useI18n();
  const c26 = c.copaf2026;
  const galerie = tr(
    [['copaf26-jour1-003', 'Photo de groupe, jour 1'], ['copaf26-jour3-immersion-095', 'Le port de Casablanca'], ['copaf26-jour2-003', 'Chevalets des délégations'], ['copaf26-jour3-immersion-244', 'Visite de la maquette du port'], ['copaf26-jour3-immersion-097', 'Le port de Casablanca vu de la tour'], ['copaf26-jour3-immersion-222', 'Présentation de la maquette du port']],
    [['copaf26-jour1-003', 'Group photo, day 1'], ['copaf26-jour3-immersion-095', 'The Port of Casablanca'], ['copaf26-jour2-003', 'Delegation name cards'], ['copaf26-jour3-immersion-244', 'Visit to the port model'], ['copaf26-jour3-immersion-097', 'The Port of Casablanca seen from the tower'], ['copaf26-jour3-immersion-222', 'Presentation of the port model']],
  );
  return (
    <>
      <Seo path={L('/copaf')} lang={lang} title={tr('COPAF : Conférence des Ports Africains', 'COPAF: Conference of African Ports')}
        description={tr("COPAF 2026 à Casablanca (19–21 octobre) : Smart Port africain, IA et cybersécurité, sous l'égide de l'AGPAOC. COPAF 2027 : 2e édition en partenariat avec la PMAESA.",
          'COPAF 2026 in Casablanca (19–21 October): African Smart Port, AI and cybersecurity, under the aegis of PMAWCA (AGPAOC). COPAF 2027: 2nd edition in partnership with PMAESA.')} />
      <section className="section section--dark on-dark hero" aria-labelledby="cp-t">
        <div className="hero__media"><Picture name="copaf26-jour3-immersion-142" alt={tr('Participants de la COPAF 2026 sur la terrasse surplombant le port de Casablanca', 'COPAF 2026 participants on the terrace overlooking the Port of Casablanca')} priority sizes="(max-width: 960px) 100vw, 62vw" /></div>
        <div className="container hero__grid">
          <div className="hero__copy">
            <span className="eyebrow">{c26.surtitre}</span>
            <h1 id="cp-t" className="h1">{c26.titre[0]}<span className="accent">{c26.titre[1]}</span>{c26.titre[2]}</h1>
            <ul className="pill-list" role="list">{c26.points.map((p) => <li key={p} className="chip">{p}</li>)}</ul>
            <div className="btn-row">
              <a href={SITE.copafUrl} target="_blank" rel="noopener" className="btn btn--white">copaf-ports.com<span className="sr-only"> {tr('(nouvel onglet)', '(new tab)')}</span></a>
              <Link to={L('/inscription')} className="btn btn--primary">{tr('Pré-inscription COPAF 2027', 'COPAF 2027 pre-registration')}</Link>
            </div>
          </div>
        </div>
      </section>
      <section className="section section--light" aria-labelledby="cp-p">
        <div className="container">
          <div className="section-head"><span className="eyebrow">COPAF 2026</span><h2 id="cp-p" className="h2">{c26.bilan}</h2></div>
          <ul className="grid grid--4" role="list">{c26.participants.map((p) => <li key={p.pays} className="card"><h3 className="h3">{p.pays}</h3><p className="card__text">{p.detail}</p></li>)}</ul>
        </div>
      </section>
      <section className="section section--white">
        <div className="container gallery">
          {galerie.map(([n, a]) => (
            <figure key={n} className="photo"><Picture name={n} alt={`COPAF 2026${tr(' : ', ': ')}${a}`} sizes="(max-width: 700px) 90vw, 30vw" /></figure>
          ))}
        </div>
      </section>
      <section className="section section--dark on-dark">
        <div className="container cta">
          <span className="eyebrow">{tr('COPAF 2027 · 2ᵉ édition', 'COPAF 2027 · 2nd edition')}</span>
          <h2 className="h2">{tr(<>En partenariat avec la <span className="accent">PMAESA</span></>, <>In partnership with <span className="accent">PMAESA</span></>)}</h2>
          <p className="lead">{c.copaf2027.annonce} {c.rubriques[0].description}</p>
          <div className="btn-row"><Link to={L('/inscription')} className="btn btn--white">{tr('Manifester mon intérêt', 'Register my interest')}</Link><a href={`mailto:${SITE.contact.emailCopaf}`} className="btn btn--outline">{SITE.contact.emailCopaf}</a></div>
        </div>
      </section>
    </>
  );
}
