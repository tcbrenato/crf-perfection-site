import type { ReactElement } from 'react';
import { Home } from '@/pages/Home';
import { Catalogue } from '@/pages/Catalogue';
import { FormationPage } from '@/pages/Formation';
import { Inscription } from '@/pages/Inscription';
import { Contact } from '@/pages/Contact';
import { AdminApp } from '@/admin/AdminApp';
import { SecretariatApp } from '@/secretariat/SecretariatApp';
import { About, SurMesure, Copaf, Legal } from '@/pages/Content';
import { NosOffres, FormationsPage, ConseilPage, EtudesPage, EvenementsPage } from '@/pages/Offres';
import { FORMATIONS } from '@content/catalogue';
import { EnAttente } from '@/pages/EnAttente';
import { Desinscription, Sondage } from '@/pages/Publiques';
import { PAGES } from '@/i18n/routes';

export interface RouteDef { path: string; element: ReactElement }

export const ROUTES: RouteDef[] = [
  { path: '/', element: <Home /> },
  { path: '/qui-sommes-nous', element: <About /> },
  { path: '/nos-activites', element: <NosOffres /> },
  { path: '/formations', element: <FormationsPage /> },
  { path: '/conseil-accompagnement', element: <ConseilPage /> },
  { path: '/etudes-recherche', element: <EtudesPage /> },
  { path: '/conferences-evenements', element: <EvenementsPage /> },
  { path: '/formations-sur-mesure', element: <SurMesure /> },
  { path: '/catalogue-2027', element: <Catalogue /> },
  { path: '/copaf', element: <Copaf /> },
  { path: '/inscription', element: <Inscription /> },
  { path: '/contact', element: <Contact /> },
  { path: '/mentions-legales', element: <Legal kind="mentions" /> },
  { path: '/confidentialite', element: <Legal kind="confidentialite" /> },
  { path: '/conditions-inscription', element: <Legal kind="conditions" /> },
  { path: '/admin', element: <AdminApp /> },
  { path: '/secretariat', element: <SecretariatApp /> },
  { path: '/newsletter/desinscription', element: <Desinscription /> },
  { path: '/sondage', element: <Sondage /> },
  ...FORMATIONS.map((f) => ({ path: `/formations/${f.slug}`, element: <FormationPage slug={f.slug} /> })),
  // Versions anglaises : traduites (pret) ou page d'attente
  { path: '/en/', element: <Home /> },
  { path: '/en/registration', element: <Inscription /> },
  ...PAGES.filter((p) => !p.pret).map((p) => ({ path: p.en, element: <EnAttente fr={p.fr} en={p.en} /> })),
];
