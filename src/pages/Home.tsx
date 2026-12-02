import { Link } from 'react-router-dom';
import { ArrowRight, Download, Globe2, Target, LineChart, GraduationCap, Compass, Mic2, FlaskConical } from 'lucide-react';
import { MotDuDg } from '@/components/MotDuDg';
import { Drapeau, logoPort } from '@/components/Drapeau';
import { Seo } from '@/lib/head';
import { Picture } from '@/components/Picture';
import { SITE } from '@content/site';
import { ACCUEIL } from '@content/accueil';
import { FORMATIONS_EN } from '@content/en/formations';
import { FORMATIONS, CHIFFRES, type Formation } from '@content/catalogue';
import { organisationJsonLd } from '@/lib/jsonld';
import { useI18n, type Lang } from '@/i18n';

const ICONES_BREF = [Globe2, Target, LineChart];
const ICONES_OFFRES: Record<string, typeof Globe2> = { formations: GraduationCap, conseil: Compass, evenements: Mic2, etudes: FlaskConical };
/** Ordre d'apparition en cascade. */
const rv = (i: number) => ({ 'data-reveal': '', style: { '--i': i } as React.CSSProperties });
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

      {/* Couverture : texte à gauche, image à droite */}
      <section className="section section--dark on-dark cover cover--split" aria-labelledby="hero-titre">
        <div className="container cover__grid">
          <div className="cover__inner">
            <h1 id="hero-titre" className="cover__title"><T t={x.titre} /></h1>
            <p className="cover__lead">{x.chapo}</p>
            <div className="btn-row cover__boutons">
              <Link to={l('activites')} className="btn btn--white">{x.ctaServices} <ArrowRight aria-hidden="true" /></Link>
              <Link to={`${l('inscription')}?formule=conseil`} className="btn btn--primary">{x.ctaProjet}</Link>
              <MotDuDg lang={lang} libelles={x.motDg} variante="bouton" />
            </div>
          </div>
          <figure className="cover__media">
            <div className="cover__frame">
              <Picture name="copaf26-jour3-immersion-049" alt={x.heroAlt} priority sizes="(max-width: 960px) 92vw, 44vw" position="50% 40%" />
            </div>
          </figure>
        </div>
      </section>

      {/* En bref */}
      <section className="section section--light" aria-labelledby="bref-t">
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="eyebrow">{x.bref.eyebrow}</span>
            <h2 id="bref-t" className="h2"><T t={x.bref.titre} /></h2>
          </div>
          <div className="box box--narrow">
            <ul className="npanel-list">
              {x.bref.items.map((b, i) => {
                const Icon = ICONES_BREF[i];
                return (
                  <li key={b.titre} className="npanel" {...rv(i)}>
                    <span className="npanel__icon"><Icon aria-hidden="true" /></span>
                    <div><h3 className="npanel__title">{b.titre}</h3><p className="npanel__text">{b.texte}</p></div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* Ce que nous faisons réellement */}
      <section id="offres" className="section section--white" aria-labelledby="faisons-t">
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="eyebrow">{x.faisons.eyebrow}</span>
            <h2 id="faisons-t" className="h2"><T t={x.faisons.titre} /></h2>
          </div>
          <ul className="sgrid" role="list">
            {x.faisons.items.map((o, i) => {
              const Icon = ICONES_OFFRES[o.cle];
              return (
                <li key={o.cle} {...rv(i)}>
                  <Link to={l(o.cle)} className="scard">
                    <span className="scard__icon"><Icon aria-hidden="true" /></span>
                    <span className="eyebrow">{o.verbe}</span>
                    <h3 className="scard__title">{o.titre}</h3>
                    <p className="scard__text">{o.texte}</p>
                    <span className="link-arrow">{x.faisons.lien} <ArrowRight aria-hidden="true" /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Pourquoi CRF Perfection + public */}
      <section className="section section--light" aria-labelledby="pq-t">
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="eyebrow">{x.pourquoi.eyebrow}</span>
            <h2 id="pq-t" className="h2"><T t={x.pourquoi.titre} /></h2>
          </div>
          <div className="box box--narrow">
            <ul className="npanel-list">
              {x.pourquoi.items.map((q, i) => (
                <li key={q.titre} className="npanel" {...rv(i)}>
                  <span className="npanel__icon" aria-hidden="true">{i + 1}</span>
                  <div><h3 className="npanel__title">{q.titre}</h3><p className="npanel__text">{q.texte}</p></div>
                </li>
              ))}
            </ul>
          </div>
          <h3 className="public__titre" data-reveal>{x.pourquoi.publicTitre}</h3>
          <ul className="public box--narrow" role="list">
            {x.pourquoi.public.map((p, i) => <li key={p.titre} {...rv(i)}><strong>{p.titre}</strong><span>{p.texte}</span></li>)}
          </ul>
        </div>
      </section>

      {/* Pôle portuaire : catalogue 2027 */}
      <section className="section section--white" aria-labelledby="cat-t">
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="eyebrow">{x.ports.eyebrow}</span>
            <h2 id="cat-t" className="h2"><T t={x.ports.titre} /></h2>
            <p className="lead">{x.ports.lead(CHIFFRES.formations)}</p>
          </div>
          <div className="wide-photo box--narrow" data-reveal style={{ marginBottom: 'var(--s-3)' }}>
            <Picture name="copaf26-jour3-immersion-097" alt={x.bref.photoAlt} sizes="(max-width: 960px) 100vw, 56rem" />
          </div>
          <div className="table-wrap box--narrow" data-reveal>
            <table className="table table--stack">
              <thead><tr>{x.ports.colonnes.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                <tr className="t-group"><td colSpan={5}>{x.ports.groupeT}</td></tr>
                {RECAP.filter((f) => f.famille === 'T').map((f) => <Ligne key={f.code} f={f} lang={lang} />)}
                <tr className="t-group"><td colSpan={5}>{x.ports.groupeW}</td></tr>
                {RECAP.filter((f) => f.famille === 'W').map((f) => <Ligne key={f.code} f={f} lang={lang} />)}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ textAlign: 'center', marginTop: 'var(--s-2)' }}>{x.ports.note}</p>
          <div className="btn-row" style={{ justifyContent: 'center', marginTop: 'var(--s-4)' }} data-reveal>
            <Link to={l('catalogue')} className="btn btn--primary">{x.ports.voirTout} <ArrowRight aria-hidden="true" /></Link>
            <a href="/catalogue/CRF_Perfection_Catalogue_Formation_2027.pdf" className="btn btn--outline" download><Download aria-hidden="true" /> {x.ports.pdf}</a>
          </div>
        </div>
      </section>

      {/* COPAF */}
      <section className="section section--dark on-dark" aria-labelledby="copaf-t">
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="eyebrow">{x.copaf.eyebrow}</span>
            <h2 id="copaf-t" className="h2"><T t={x.copaf.titre} /></h2>
            <ul className="pill-list" style={{ justifyContent: 'center' }} role="list">{x.copaf.points.map((p) => <li key={p} className="chip">{p}</li>)}</ul>
          </div>
          <div className="wide-photo box--narrow" data-reveal>
            <Picture name="copaf26-jour3-immersion-142" alt={x.copaf.photoAlt} sizes="(max-width: 960px) 100vw, 56rem" />
          </div>
          <ul className="countries box--narrow" style={{ marginTop: 'var(--s-3)' }} aria-label={x.copaf.paysLabel}>
            {x.copaf.pays.map((p, i) => {
              const logos = p.ports.map(logoPort).filter(Boolean) as string[];
              return (
                <li key={p.pays} {...rv(i)}>
                  <Drapeau code={p.code} nom={p.pays} />
                  <strong>{p.pays}</strong><span>{p.detail}</span>
                  {logos.length > 0 && <span className="countries__logos">{logos.map((src) => <img key={src} src={src} alt="" loading="lazy" />)}</span>}
                </li>
              );
            })}
          </ul>
          <div className="cta" style={{ marginTop: 'var(--s-4)' }} data-reveal>
            <span className="pill-solid">{x.copaf.bilan}</span>
            <p className="lead">{x.copaf.annonce}</p>
            <div className="btn-row">
              <Link to={l('copaf')} className="btn btn--white">{x.copaf.decouvrir}</Link>
              <a href={SITE.copafUrl} className="btn btn--outline" rel="noopener" target="_blank">copaf-ports.com<span className="sr-only"> {x.copaf.nouvelOnglet}</span></a>
            </div>
          </div>
        </div>
      </section>

      {/* Appel à l'action */}
      <section className="section section--dark on-dark" aria-labelledby="cta-t">
        <div className="container cta" data-reveal>
          <h2 id="cta-t" className="h2"><T t={x.final.titre} /></h2>
          <p className="lead">{x.final.lead}</p>
          <div className="btn-row">
            <Link to={`${l('inscription')}?formule=conseil`} className="btn btn--primary">{x.final.devis} <ArrowRight aria-hidden="true" /></Link>
            <Link to={l('contact')} className="btn btn--white">{x.final.projet}</Link>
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
      <td><Link to={href} className="code code--navy" aria-label={`${ACCUEIL[lang].ports.fiche} ${f.reference}`}>{f.code}</Link></td>
      <td><Link to={href} className="t-title" style={{ textDecoration: 'none' }}>{c.intitule}</Link><span className="t-sub">{c.cible}</span></td>
      <td>{c.duree}</td>
      <td><span className="t-title">{c.lieu}</span><span className="t-sub">{c.periode}</span></td>
      <td><strong>{c.cout}</strong></td>
    </tr>
  );
}
