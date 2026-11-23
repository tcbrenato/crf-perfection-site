import { Link } from 'react-router-dom';
import { Seo } from '@/lib/head';
import { UI } from '@/i18n/ui';

/** Page anglaise pas encore traduite : message clair + lien vers la version française (non indexée). */
export function EnAttente({ fr, en }: { fr: string; en: string }) {
  const t = UI.en.attente;
  return (
    <section className="section section--dark on-dark cover" style={{ minHeight: '60vh' }}>
      <Seo path={en} lang="en" title={t.titre} description={t.texte} noindex />
      <div className="container cover__inner">
        <span className="eyebrow">CRF Perfection</span>
        <h1 className="h2">{t.titre}</h1>
        <p className="cover__lead">{t.texte}</p>
        <div className="btn-row">
          <Link to={fr} className="btn btn--white" hrefLang="fr">{t.voirFr}</Link>
          <Link to="/en/" className="btn btn--outline">{t.accueil}</Link>
        </div>
      </div>
    </section>
  );
}
