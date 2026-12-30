import { useEffect } from 'react';
import { Routes, Route, useLocation, matchRoutes } from 'react-router';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@/styles/global.css';
import '@/styles/layout.css';
import '@/styles/v3.css';
import '@/styles/motion.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { NotFound } from '@/pages/NotFound';
import { ROUTES } from '@/routes';
import { AdminApp } from '@/admin/AdminApp';
import { SecretariatApp } from '@/secretariat/SecretariatApp';
import { PortailApp } from '@/portail/PortailApp';
import { useReveal } from '@/lib/reveal';
import { CartePage } from '@/cartes/CartePage';
import { LogoDefilement } from '@/components/LogoDefilement';
import { estSlugCarte } from '@/cartes/membres';
import { compterPage } from '@/lib/audience';

const TOUTES = ROUTES.map((r) => ({ path: r.path }));

function ScrollReset() {
  const { pathname, hash } = useLocation();
  // Les liens d'authentification Supabase arrivent sur l'accueil : on les envoie vers l'administration.
  useEffect(() => { if (hash.includes('access_token=') && !pathname.startsWith('/admin')) window.location.replace('/admin/' + hash); }, [pathname, hash]);
  useReveal();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, hash]);
  useEffect(() => { document.documentElement.lang = pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'fr'; }, [pathname]);
  return null;
}

/** Mesure d'audience du site public (pages et cartes de visite ; jamais les espaces internes). */
function Audience() {
  const { pathname } = useLocation();
  useEffect(() => { compterPage(pathname); }, [pathname]);
  return null;
}

export function App() {
  const { pathname } = useLocation();
  // L'administration occupe tout l'écran (sans en-tête ni pied de page du site).
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return <><ScrollReset /><AdminApp /></>;
  if (pathname === '/secretariat' || pathname.startsWith('/secretariat/')) return <><ScrollReset /><SecretariatApp /></>;
  if (pathname === '/espace' || pathname.startsWith('/espace/')) return <><ScrollReset /><PortailApp /></>;
  // Cartes de visite digitales : /:slug, seulement si aucune page du site ne correspond (les pages restent prioritaires).
  const seg = pathname.replace(/^\/+|\/+$/g, '');
  if (estSlugCarte(seg) && !matchRoutes(TOUTES, pathname)) return <><ScrollReset /><Audience /><CartePage slug={seg} /></>;
  return (
    <>
      <ScrollReset />
      <Audience />
      <Header />
      <main id="contenu" tabIndex={-1}>
        <Routes>
          {ROUTES.map((r) => <Route key={r.path} path={r.path} element={r.element} />)}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <LogoDefilement />
    </>
  );
}
