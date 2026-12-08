import type { ReactElement } from 'react';
import { Home } from '@/pages/Home';
import { Catalogue } from '@/pages/Catalogue';
import { FormationPage } from '@/pages/Formation';
import { Inscription } from '@/pages/Inscription';
import { Contact } from '@/pages/Contact';
import { AdminApp } from '@/admin/AdminApp';
import { SecretariatApp } from '@/secretariat/SecretariatApp';
import { PortailApp } from '@/portail/PortailApp';
import { About, SurMesure, Copaf } from '@/pages/Content';
import { Legal } from '@/pages/Legal';
import { NosOffres, FormationsPage, ConseilPage, EtudesPage, EvenementsPage } from '@/pages/Offres';
import { DevenirFormateur, FormateursPage, FormateurFiche } from '@/pages/Formateurs';
import { PROFILS, EXPERTS_VISIBLES } from '@content/formateurs';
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
  { path: '/devenir-formateur', element: <DevenirFormateur /> },
  // Page « Nos experts » et fiches : seulement à partir du seuil de profils publiés
  ...(EXPERTS_VISIBLES ? [{ path: '/formateurs', element: <FormateursPage /> }, ...PROFILS.map((p) => ({ path: `/formateurs/${p.slug}`, element: <FormateurFiche slug={p.slug} /> }))] : []),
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
  { path: '/espace', element: <PortailApp /> },
  { path: '/newsletter/desinscription', element: <Desinscription /> },
  { path: '/sondage', element: <Sondage /> },
  ...FORMATIONS.map((f) => ({ path: `/formations/${f.slug}`, element: <FormationPage slug={f.slug} /> })),
];

// Versions anglaises : mêmes composants (la langue est lue dans l'URL) ; page d'attente si une page n'est pas encore traduite.
ROUTES.push(...PAGES.map((p) => {
  const fr = ROUTES.find((r) => r.path === p.fr);
  return { path: p.en, element: p.pret && fr ? fr.element : <EnAttente fr={p.fr} en={p.en} /> };
}));
