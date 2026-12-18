import { SITE } from '@content/site';
import type { Formation } from '@content/catalogue';
import { urlPage } from '@/lib/head';

export const organisationJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE.nom,
  alternateName: SITE.nomLong,
  url: urlPage('/'),
  logo: `${SITE.url}/logos/crf-perfection-couleur.png`,
  slogan: SITE.slogan,
  email: SITE.contact.email,
  telephone: SITE.contact.telephones.map((t) => t.tel),
  areaServed: 'Africa',
  ...(SITE.reseaux.length ? { sameAs: SITE.reseaux.map((r) => r.url) } : {}),
});

export const courseJsonLd = (f: Formation, chemin = `/formations/${f.slug}`) => ({
  '@context': 'https://schema.org',
  '@type': 'Course',
  name: f.intitule,
  courseCode: f.reference,
  description: f.objectif ?? f.intitule,
  url: urlPage(chemin),
  provider: { '@type': 'Organization', name: SITE.nom, url: urlPage('/') },
  inLanguage: 'fr',
  ...(f.jours > 0 ? { timeRequired: `P${f.jours}D` } : {}),
  ...(f.sessions.length ? {
    hasCourseInstance: f.sessions.map((s) => ({
      '@type': 'CourseInstance',
      courseMode: f.formatType === 'en-ligne' ? 'online' : 'onsite',
      startDate: s.debut,
      endDate: s.fin,
      location: f.formatType === 'en-ligne' ? undefined : { '@type': 'Place', name: s.ville, address: { '@type': 'PostalAddress', addressLocality: s.ville, addressCountry: s.pays } },
    })),
  } : {}),
  ...(f.tarifs.length ? { offers: f.tarifs.map((t) => ({ '@type': 'Offer', name: t.libelle, category: 'Paid', price: t.montant, priceCurrency: 'EUR', url: urlPage(chemin) })) } : {}),
});
