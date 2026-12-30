import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useI18n } from '@/i18n';

/**
 * Badge latéral, sur toutes les pages du site public : le symbole CRF fait un tour complet, à plat, au fil du défilement
 * et l’anneau bordeaux indique la progression dans la page. Le logo n'est pas redessiné,
 * seulement animé. Affiché sur grand écran uniquement ; sans rotation si l'utilisateur
 * a demandé de réduire les animations. Un clic ramène en haut de la page.
 */
export function LogoDefilement() {
  const { tr } = useI18n();
  const ref = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let image = 0;
    const maj = () => {
      image = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.setProperty('--p', p.toFixed(4));
      el.classList.toggle('logo-defil--visible', window.scrollY > 120);
    };
    const surDefilement = () => { if (!image) image = requestAnimationFrame(maj); };
    maj();
    window.addEventListener('scroll', surDefilement, { passive: true });
    window.addEventListener('resize', surDefilement);
    // La hauteur de la page change (images, changement de page) : on recalcule la progression.
    const obs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(surDefilement) : null;
    obs?.observe(document.body);
    return () => {
      obs?.disconnect();
      window.removeEventListener('scroll', surDefilement);
      window.removeEventListener('resize', surDefilement);
      if (image) cancelAnimationFrame(image);
    };
  }, [pathname]);

  const haut = () => {
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduit ? 'auto' : 'smooth' });
  };

  return (
    <button ref={ref} type="button" className="logo-defil" onClick={haut} aria-label={tr('Revenir en haut de la page', 'Back to top')} title={tr('Revenir en haut', 'Back to top')}>
      <svg className="logo-defil__anneau" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="logo-defil__fond" cx="50" cy="50" r="46" pathLength="100" />
        <circle className="logo-defil__progres" cx="50" cy="50" r="46" pathLength="100" />
      </svg>
      <span className="logo-defil__pastille" aria-hidden="true">
        <picture>
          <source srcSet="/logos/crf-symbole-240.webp" type="image/webp" />
          <img src="/logos/crf-symbole-240.png" alt="" width="240" height="99" decoding="async" />
        </picture>
      </span>
    </button>
  );
}
