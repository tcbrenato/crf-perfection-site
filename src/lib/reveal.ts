/**
 * Apparitions au défilement : tout élément [data-reveal] apparaît (fondu + léger glissement) quand il entre à l'écran.
 * Sans JavaScript ou avec « réduire les animations », tout reste visible.
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

let observer: IntersectionObserver | null = null;

function obs() {
  if (!observer && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); observer!.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  }
  return observer;
}

/** À appeler une fois, avant le premier rendu : marque d'emblée ce qui est déjà visible (pas de clignotement). */
export function initReveal() {
  const html = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  html.classList.add('js-reveal');
  const h = window.innerHeight;
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    if (el.getBoundingClientRect().top < h) el.classList.add('is-in', 'no-anim');
  });
}

/** Observe les éléments de la page courante (et après chaque navigation). */
export function useReveal() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!document.documentElement.classList.contains('js-reveal')) return;
    const o = obs();
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)');
    if (!o) { els.forEach((el) => el.classList.add('is-in')); return; }
    els.forEach((el) => o.observe(el));
    const t = window.setTimeout(() => document.querySelectorAll('.no-anim').forEach((el) => el.classList.remove('no-anim')), 600);
    return () => window.clearTimeout(t);
  }, [pathname]);
}
