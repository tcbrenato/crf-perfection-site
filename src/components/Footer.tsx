import { Link } from 'react-router-dom';
import { Mail, Phone, Globe } from 'lucide-react';
import { SITE } from '@content/site';
import { POSITIONNEMENT } from '@content/offres';
import { useI18n } from '@/i18n';
import { NewsletterForm } from '@/components/NewsletterForm';

export function Footer() {
  const { lang, t, l, L } = useI18n();
  const annee = new Date().getFullYear();
  const slogan = lang === 'en' ? POSITIONNEMENT.accrocheEn : POSITIONNEMENT.accroche;
  const sousTitre = lang === 'en' ? POSITIONNEMENT.sousTitreEn : POSITIONNEMENT.sousTitre;
  return (
    <footer className="site-footer section--dark on-dark">
      <div className="container site-footer__nl"><NewsletterForm /></div>
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <img src="/logos/crf-perfection-blanc.png" alt={SITE.nomLong} width="574" height="87" loading="lazy" />
          <p className="site-footer__slogan">{slogan}</p>
          <p className="site-footer__text">{sousTitre}</p>
        </div>

        <div>
          <h2 className="site-footer__title">{t.pied.contact}</h2>
          <ul className="site-footer__list">
            {SITE.contact.telephones.map((tel) => (
              <li key={tel.tel}><Phone aria-hidden="true" /><a href={`tel:${tel.tel}`}>{tel.affiche}</a></li>
            ))}
            <li><Mail aria-hidden="true" /><a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a></li>
            <li><Globe aria-hidden="true" /><a href={SITE.url}>{SITE.domaine}</a></li>
          </ul>
        </div>

        <div>
          <h2 className="site-footer__title">{t.pied.plan}</h2>
          <ul className="site-footer__links">
            {(['accueil', 'apropos', 'activites', 'formations', 'conseil', 'etudes', 'evenements', 'catalogue', 'contact', 'inscription', 'devenirFormateur'] as const).map((k) => (
              <li key={k}><Link to={l(k)}>{k === 'activites' ? t.nav.offres : t.nav[k]}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="site-footer__title">{t.pied.implantation}</h2>
          <p className="site-footer__text">
            {t.pied.siege}{lang === 'en' ? ': ' : ' : '}{t.pays[SITE.implantation.siege]}.<br />
            {t.pied.agences}{lang === 'en' ? ': ' : ' : '}{SITE.implantation.agences.map((a) => t.pays[a] ?? a).join(', ')}.
          </p>
          {SITE.reseaux.length > 0 && (
            <ul className="site-footer__links">
              {SITE.reseaux.map((r) => <li key={r.url}><a href={r.url} rel="noopener">{r.nom}</a></li>)}
            </ul>
          )}
        </div>
      </div>

      <div className="container site-footer__bottom">
        <p>© {annee} {SITE.nom}. {t.pied.droits}</p>
        <ul className="site-footer__legal">
          <li><Link to={l('mentions')}>{t.pied.mentions}</Link></li>
          <li><Link to={l('confidentialite')}>{t.pied.confidentialite}</Link></li>
          <li><Link to={L("/confidentialite#cookies")}>Cookies</Link></li>
        </ul>
      </div>
    </footer>
  );
}
