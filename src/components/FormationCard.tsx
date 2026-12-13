import { useId, useState } from 'react';
import { Clock, MapPin, CalendarDays, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChevronDown, Plus, Check, ArrowRight } from 'lucide-react';
import { formatSession, type Formation } from '@content/catalogue';
import { useI18n } from '@/i18n';

export const lieuFormation = (f: Formation) => f.lieu ?? '—';
export const periodeFormation = (f: Formation) => f.periode ?? (f.sessions[0] ? formatSession(f.sessions[0]) : '—');
export const coutFormation = (f: Formation) => f.cout ?? 'Sur demande';

/** Libellés de l'état d'inscription réglé dans le panneau d'administration. */
export const ETATS = {
  complet: { fr: 'Complet', en: 'Fully booked' },
  reportee: { fr: 'Session reportée', en: 'Postponed' },
  annulee: { fr: 'Session annulée', en: 'Cancelled' },
} as const;
export const fermee = (f: Formation) => f.etat === 'complet' || f.etat === 'annulee';

/** Pastille d'état + annonce courte (rien n'est affiché pour une formation ouverte sans annonce). */
export function EtatFormation({ f, lang = 'fr', annonce }: { f: Formation; lang?: 'fr' | 'en'; annonce?: string | null }) {
  const a = annonce === undefined ? f.annonce : annonce;
  if (f.etat === 'ouverte' && !a) return null;
  return (
    <p className="etat-formation">
      {f.etat !== 'ouverte' && <span className={`etat-formation__badge etat-formation__badge--${f.etat}`}>{ETATS[f.etat][lang]}</span>}
      {a && <span className="etat-formation__txt">{a}</span>}
    </p>
  );
}

export function inscriptionHref(codes: string[]) {
  return `/inscription?code=${codes.join(',')}`;
}

/** Carte du catalogue : visible tout de suite, la fiche complète se déplie sur place. */
export function FormationCard({ f, selected, onToggle }: { f: Formation; selected: boolean; onToggle: () => void }) {
  const { tr, L, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <article className={`fcard${open ? ' is-open' : ''}`} id={f.code.toLowerCase()} aria-labelledby={`${id}-t`}>
      <div className="fcard__head">
        <span className="badge">{f.reference}</span>
        <span className="fcard__cible">{f.cible}</span>
      </div>
      <h3 className="fcard__title" id={`${id}-t`}>{f.intitule}</h3>
      {f.cadre && <p className="fcard__cadre">{f.cadre}</p>}
      <EtatFormation f={f} lang={lang} />
      <ul className="pills" aria-label={tr('Informations clés', 'Key information')}>
        <li><Clock aria-hidden="true" />{f.duree}</li>
        <li><MapPin aria-hidden="true" />{lieuFormation(f)}</li>
        <li><CalendarDays aria-hidden="true" />{periodeFormation(f)}</li>
        <li><Wallet aria-hidden="true" />{coutFormation(f)}</li>
      </ul>
      <dl className="facts facts--4">
        <div><dt>{tr('Durée', 'Duration')}</dt><dd>{f.duree}</dd></div>
        <div><dt>{tr('Lieu', 'Venue')}</dt><dd>{lieuFormation(f)}</dd></div>
        <div><dt>{tr('Dates', 'Dates')}</dt><dd>{periodeFormation(f)}</dd></div>
        <div><dt>{tr('Coût', 'Cost')}</dt><dd>{coutFormation(f)}</dd></div>
      </dl>
      {f.objectif && <p className="fcard__obj"><strong>{tr('Objectif.', 'Objective.')}</strong> {f.objectif}</p>}

      <button type="button" className="fcard__toggle" aria-expanded={open} aria-controls={`${id}-d`} onClick={() => setOpen(!open)}>
        {open ? tr('Masquer la fiche', 'Hide the course sheet') : tr('Afficher la fiche complète', 'Show the full course sheet')} <ChevronDown aria-hidden="true" />
      </button>

      <div id={`${id}-d`} className="fcard__detail" hidden={!open}>
        <FicheDetail f={f} />
      </div>

      <div className="fcard__actions">
        {fermee(f)
          ? <Link to={L('/inscription?formule=conseil')} className="btn btn--outline">{tr('Être informé·e des prochaines dates', 'Be notified of the next dates')}</Link>
          : f.surDevis
          ? <Link to={L(inscriptionHref([f.code]))} className="btn btn--primary">{tr('Demander une proposition', 'Request a proposal')}</Link>
          : <Link to={L(inscriptionHref([f.code]))} className="btn btn--primary">{tr('S’inscrire', 'Register')}</Link>}
        <button type="button" className="btn btn--outline" aria-pressed={selected} onClick={onToggle}>
          {selected ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {selected ? tr('Dans ma sélection', 'In my selection') : tr('Ajouter à ma sélection', 'Add to my selection')}
        </button>
        <Link to={L(`/formations/${f.slug}`)} className="link-arrow">{tr('Voir la fiche', 'View course sheet')} <span className="sr-only">{f.reference}</span><ArrowRight aria-hidden="true" /></Link>
      </div>
    </article>
  );
}

/** Contenu complet d'une fiche (textes du Word), présenté en panneaux bleu nuit comme le catalogue PDF. */
export function FicheDetail({ f }: { f: Formation }) {
  const { tr } = useI18n();
  const blocs: [string, React.ReactNode | undefined | null][] = [
    [tr('Objectif', 'Objective'), f.objectif],
    [tr('Problématique & enjeux', 'Issues & challenges'), f.problematique],
    [tr('Prolonge la COPAF 2026', 'Follows on from COPAF 2026'), f.prolonge],
    [tr('Ports concernés (projets publics)', 'Ports concerned (public projects)'), f.portsConcernes],
    [tr('Compétences visées', 'Target skills'), f.competences],
    [tr('Différence avec T2', 'Difference from T2'), f.differenceT2],
    [tr('Précision', 'Note'), f.note],
    [tr('Contenu', 'Content'), f.contenu.length ? <ul>{f.contenu.map((c) => <li key={c}>{c}</li>)}</ul> : null],
    [tr('Livrable', 'Deliverable'), f.livrable],
  ];
  const meta = ([['Format', f.format], [tr('Public', 'Audience'), f.public], [tr('Prérequis', 'Prerequisites'), f.prerequis], [tr('Hébergement', 'Accommodation'), f.hebergement ?? (f.famille === 'C' ? tr('Sur demande', 'On request') : null)]] as const).filter(([, v]) => v);
  return (
    <ul className="npanel-list">
      {blocs.filter(([, v]) => v).map(([t, v], i) => (
        <li key={t} className="npanel">
          <span className="npanel__icon" aria-hidden="true">{i + 1}</span>
          <div><h4 className="npanel__title">{t}</h4><div className="npanel__text">{v}</div></div>
        </li>
      ))}
      <li className="npanel npanel--meta">
        <span className="npanel__icon" aria-hidden="true">i</span>
        <dl className="meta-grid">{meta.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>
      </li>
    </ul>
  );
}
