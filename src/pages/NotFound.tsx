import { Link } from 'react-router-dom';
import { Seo } from '@/lib/head';
import { useI18n } from '@/i18n';

export function NotFound() {
  const { lang, t, l } = useI18n();
  const e = t.erreur404;
  return (
    <section className="section section--dark on-dark" style={{ minHeight: '70vh', display: 'flex', alignItems: 'center' }}>
      <Seo path="/404" lang={lang} title={lang === 'en' ? 'Page not found' : 'Page introuvable'} description={e.texte} noindex />
      <div className="container cta">
        <span className="eyebrow">{e.eyebrow}</span>
        <h1 className="h1">{e.titre1}<span className="accent">{e.titre2}</span></h1>
        <p className="lead">{e.texte}</p>
        <div className="btn-row">
          <Link to={l('accueil')} className="btn btn--white">{t.nav.accueil}</Link>
          <Link to={l('catalogue')} className="btn btn--primary">{t.nav.catalogue}</Link>
          <Link to={l('contact')} className="btn btn--outline">{t.nav.contact}</Link>
        </div>
      </div>
    </section>
  );
}
