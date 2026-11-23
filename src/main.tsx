import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { initReveal } from './lib/reveal';

initReveal();

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </StrictMode>
);
// On n'hydrate que si le HTML pré-rendu correspond à l'URL (sinon, ex. page 404 servie pour /en/xxx, on rend à neuf).
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
if (root.hasChildNodes() && norm(root.dataset.path ?? '') === norm(window.location.pathname)) hydrateRoot(root, app);
else { root.innerHTML = ''; createRoot(root).render(app); }
