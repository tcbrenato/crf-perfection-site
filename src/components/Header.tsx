import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { NAV } from '@/lib/nav';
import { EXPERTS_VISIBLES } from '@content/formateurs';

/** « Nos experts » n'apparaît sous « Qui sommes-nous » qu'à partir du seuil de profils publiés. */
const MENU = NAV.map((n) => (n.label === 'apropos' && EXPERTS_VISIBLES && n.children ? { ...n, children: [n.children[0], { label: 'experts', cle: 'formateurs' }, ...n.children.slice(1)] } : n));
import { SITE } from '@content/site';
import { useI18n, equivalent, localiser } from '@/i18n';

export function Header() {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<string | null>(null);
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const { lang, t, l } = useI18n();
  const autre = lang === 'fr' ? 'en' : 'fr';
  const actif = (k: string) => pathname.replace(/\/$/, '') === l(k).replace(/\/$/, '');

  useEffect(() => { setOpen(false); setSub(null); }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); setSub(null); } };
    const onClick = (e: MouseEvent) => { if (!navRef.current?.contains(e.target as Node)) setSub(null); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); };
  }, []);

  return (
    <header className="site-header">
      <a className="skip-link" href="#contenu">{t.allerContenu}</a>
      <div className="container site-header__inner">
        <Link to={l('accueil')} className="site-header__logo" aria-label={`${SITE.nom}, ${t.accueilLogo}`}>
          <img src="/logos/crf-perfection-couleur.png" alt={SITE.nomLong} width="560" height="93" />
        </Link>

        <nav ref={navRef} className={`site-nav${open ? ' is-open' : ''}`} aria-label={t.navPrincipale} id="menu-principal">
          <ul className="site-nav__list">
            {MENU.map((item) =>
              item.children ? (
                <li key={item.label} className="site-nav__item has-sub">
                  <button
                    type="button"
                    className={`site-nav__link${item.children.some((c) => actif(c.cle)) ? ' is-active' : ''}`}
                    aria-expanded={sub === item.label}
                    aria-controls={`sous-menu-${item.label}`}
                    onClick={() => setSub(sub === item.label ? null : item.label)}
                  >
                    {t.nav[item.label as keyof typeof t.nav]} <ChevronDown aria-hidden="true" />
                  </button>
                  <ul id={`sous-menu-${item.label}`} className="site-nav__sub" hidden={sub !== item.label}>
                    {item.children.map((c) => (
                      <li key={c.label}><NavLink end to={l(c.cle)} className="site-nav__sublink">{t.nav[c.label as keyof typeof t.nav]}</NavLink></li>
                    ))}
                  </ul>
                </li>
              ) : (
                <li key={item.label} className="site-nav__item">
                  <NavLink end={item.cle === 'accueil'} to={l(item.cle)} className={({ isActive }) => `site-nav__link${isActive ? ' is-active' : ''}`}>{t.nav[item.label as keyof typeof t.nav]}</NavLink>
                </li>
              ),
            )}
          </ul>
          <div className="site-nav__extra">
            <div className="lang" role="group" aria-label={t.langue}>
              {(['fr', 'en'] as const).map((x, i) => (
                <span key={x} className="lang__item">
                  {i > 0 && <span aria-hidden="true" className="lang__sep">|</span>}
                  {x === lang
                    ? <span className="lang__current" aria-current="true" lang={x}>{x.toUpperCase()}</span>
                    : <Link to={equivalent(pathname, autre)} className="lang__link" hrefLang={x} lang={x}
                        aria-label={x === 'en' ? 'English version' : 'Version française'}>{x.toUpperCase()}</Link>}
                </span>
              ))}
            </div>
            <Link to={localiser("/inscription?formule=conseil", lang)} className="btn btn--primary site-header__cta">{t.cta}</Link>
          </div>
        </nav>

        <button
          type="button"
          className="site-header__burger"
          aria-expanded={open}
          aria-controls="menu-principal"
          onClick={() => setOpen(!open)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          <span className="sr-only">{open ? t.fermerMenu : t.ouvrirMenu}</span>
        </button>
      </div>
    </header>
  );
}
