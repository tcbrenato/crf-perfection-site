import { Link } from 'react-router-dom';
import { ArrowRight, Download, Globe2, LineChart, CheckCircle2 } from 'lucide-react';
import { Seo } from '@/lib/head';
import { Picture } from '@/components/Picture';
import { SITE } from '@content/site';
import { ACCUEIL } from '@content/accueil';
import { FORMATIONS_EN } from '@content/en/formations';
import { FORMATIONS, CHIFFRES, type Formation } from '@content/catalogue';
import { organisationJsonLd } from '@/lib/jsonld';
import { useI18n, type Lang } from '@/i18n';

const ICONES_BREF = [Globe2, LineChart, CheckCircle2];
const RECAP = FORMATIONS.filter((f) => f.famille === 'T' || f.famille === 'W');
const T = ({ t }: { t: readonly string[] }) => <>{t[0]}<span className="accent">{t[1]}</span>{t[2]}</>;

/** Champs courts d'une formation dans la langue demandée. */
export const court = (f: Formation, lang: Lang) => (lang === 'en' ? FORMATIONS_EN[f.code] : { intitule: f.intitule, cible: f.cible, duree: f.duree ?? '', lieu: f.lieu ?? '', periode: f.periode ?? '', cout: f.cout ?? 'Sur demande' });

export function Home() {
  const { lang, l } = useI18n();
  const x = ACCUEIL[lang];
  return (
    <>
      <Seo path={l('accueil')} lang={lang} title={x.seo.title} description={x.seo.description} jsonLd={[organisationJsonLd()]} />

      {/* Couverture */}
      <section className="section section--dark on-dark cover" aria-labelledby="hero-titre">
        <div className="container cover__inner">
          <span className="eyebrow">{x.metiers}</span>
          <h1 id="hero-titre" className="cover__title"><T t={x.titre} /></h1>
          <p className="cover__lead">{x.chapo}</p>
          <div className="btn-row">
            <Link to={l('catalogue')} className="btn btn--primary">{x.ctaCatalogue} <ArrowRight aria-hidden="true" /></Link>
            <Link to={l('contact')} className="btn btn--white">{x.ctaProjet}</Link>
          </div>
          <ul className="cover__themes" aria-label={x.themesLabel}>{x.themes.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="cover__slogan">{x.slogan}</p>
        </div>
      </section>

      {/* En bref */}
      <section className="section section--light" aria-labelledby="bref-t">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{x.bref.eyebrow}</span>
            <h2 id="bref-t" className="h2"><T t={x.bref.titre} /></h2>
          </div>
          <div className="box box--narrow">
            <ul className="npanel-list">
              {x.bref.items.map((b, i) => {
                const Icon = ICONES_BREF[i];
                return (
                  <li key={b.titre} className="npanel">
                    <span className="npanel__icon"><Icon aria-hidden="true" /></span>
                    <div><h3 className="npanel__title">{b.titre}</h3><p className="npanel__text">{b.texte}</p></div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="wide-photo box--narrow" style={{ marginTop: 'var(--s-3)' }}>
            <Picture name="copaf26-jour3-immersion-097" alt={x.bref.photoAlt} sizes="(max-width: 960px) 100vw, 56rem" priority />
          </div>
        </div>
      </section>

      {/* Quatre rubriques */}
      <section className="section section--white" aria-labelledby="rub-t">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{x.rubriques.eyebrow}</span>
            <h2 id="rub-t" className="h2"><T t={x.rubriques.titre} /></h2>
          </div>
          <ul className="npanel-list box--narrow">
            {x.rubriques.items.map((r, i) => (
              <li key={r.titre}>
                <Link to={l(r.cle)} className="npanel">
                  <span className="npanel__icon" aria-hidden="true">{i + 1}</span>
                  <span><span className="npanel__title">{r.titre}</span><span className="npanel__text" style={{ display: 'block' }}>{r.texte}</span></span>
                  <ArrowRight aria-hidden="true" style={{ width: 20, height: 20 }} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Vue d'ensemble du catalogue */}
      <section className="section section--light" aria-labelledby="cat-t">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{x.recap.eyebrow}</span>
            <h2 id="cat-t" className="h2"><T t={x.recap.titre} /></h2>
            <p className="lead">{x.recap.lead(CHIFFRES.formations)}</p>
          </div>
          <div className="table-wrap box--narrow">
            <table className="table table--stack">
              <thead><tr>{x.recap.colonnes.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                <tr className="t-group"><td colSpan={5}>{x.recap.groupeT}</td></tr>
                {RECAP.filter((f) => f.famille === 'T').map((f) => <Ligne key={f.code} f={f} lang={lang} />)}
                <tr className="t-group"><td colSpan={5}>{x.recap.groupeW}</td></tr>
                {RECAP.filter((f) => f.famille === 'W').map((f) => <Ligne key={f.code} f={f} lang={lang} />)}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ textAlign: 'center', marginTop: 'var(--s-2)' }}>{x.recap.note}</p>
          <div className="btn-row" style={{ justifyContent: 'center', marginTop: 'var(--s-4)' }}>
            <Link to={l('catalogue')} className="btn btn--primary">{x.recap.voirTout} <ArrowRight aria-hidden="true" /></Link>
            <a href="/catalogue/CRF_Perfection_Catalogue_Formation_2027.pdf" className="btn btn--outline" download><Download aria-hidden="true" /> {x.recap.pdf}</a>
          </div>
        </div>
      </section>

      {/* COPAF */}
      <section className="section section--dark on-dark" aria-labelledby="copaf-t">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{x.copaf.eyebrow}</span>
            <h2 id="copaf-t" className="h2"><T t={x.copaf.titre} /></h2>
            <ul className="pill-list" style={{ justifyContent: 'center' }} role="list">{x.copaf.points.map((p) => <li key={p} className="chip">{p}</li>)}</ul>
          </div>
          <div className="wide-photo box--narrow">
            <Picture name="copaf26-jour3-immersion-142" alt={x.copaf.photoAlt} sizes="(max-width: 960px) 100vw, 56rem" />
          </div>
          <ul className="countries box--narrow" style={{ marginTop: 'var(--s-3)' }} aria-label={x.copaf.paysLabel}>
            {x.copaf.pays.map((p) => <li key={p.pays}><strong>{p.pays}</strong><span>{p.detail}</span></li>)}
          </ul>
          <div className="cta" style={{ marginTop: 'var(--s-4)' }}>
            <span className="pill-solid">{x.copaf.bilan}</span>
            <p className="lead">{x.copaf.annonce}</p>
            <div className="btn-row">
              <Link to={l('copaf')} className="btn btn--white">{x.copaf.decouvrir}</Link>
              <a href={SITE.copafUrl} className="btn btn--outline" rel="noopener" target="_blank">copaf-ports.com<span className="sr-only"> {x.copaf.nouvelOnglet}</span></a>
            </div>
          </div>
        </div>
      </section>

      {/* Éditorial, sans photo */}
      <section className="section section--light" aria-labelledby="edito-t">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{x.edito.eyebrow}</span>
            <h2 id="edito-t" className="h2"><T t={x.edito.titre} /></h2>
          </div>
          <div className="box box--narrow">
            <div className="edito">
              <blockquote><p>{x.edito.citation}</p></blockquote>
              <div className="quote__sign"><strong>{x.edito.signature}</strong><span>{x.edito.fonction}</span></div>
              <Link to={`${l('apropos')}#editorial`} className="link-arrow">{x.edito.lire} <ArrowRight aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* Appel à l'action */}
      <section className="section section--dark on-dark" aria-labelledby="cta-t">
        <div className="container cta">
          <h2 id="cta-t" className="h2"><T t={x.final.titre} /></h2>
          <p className="lead">{x.final.lead}</p>
          <div className="btn-row">
            <Link to={l('contact')} className="btn btn--white">{x.final.projet}</Link>
            <Link to={l('inscription')} className="btn btn--primary">{x.final.inscription} <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Ligne({ f, lang }: { f: Formation; lang: Lang }) {
  const c = court(f, lang);
  const href = lang === 'en' ? `/en/courses/${f.slug}` : `/formations/${f.slug}`;
  return (
    <tr>
      <td><Link to={href} className="code code--navy" aria-label={`${ACCUEIL[lang].recap.fiche} ${f.reference}`}>{f.code}</Link></td>
      <td><Link to={href} className="t-title" style={{ textDecoration: 'none' }}>{c.intitule}</Link><span className="t-sub">{c.cible}</span></td>
      <td>{c.duree}</td>
      <td><span className="t-title">{c.lieu}</span><span className="t-sub">{c.periode}</span></td>
      <td><strong>{c.cout}</strong></td>
    </tr>
  );
}
