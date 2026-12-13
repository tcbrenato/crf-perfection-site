import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, CalendarDays, Wallet } from 'lucide-react';
import { Seo } from '@/lib/head';
import { courseJsonLd } from '@/lib/jsonld';
import { useSelection } from '@/lib/selection';
import { FicheDetail, coutFormation, lieuFormation, periodeFormation, inscriptionHref, EtatFormation, fermee } from '@/components/FormationCard';
import { useI18n } from '@/i18n';
import { NotFound } from './NotFound';

export function FormationPage({ slug: slugProp }: { slug?: string }) {
  const params = useParams();
  const { tr, L, lang, c } = useI18n();
  const f = c.parSlug(slugProp ?? params.slug ?? '');
  const sel = useSelection();
  if (!f) return <NotFound />;
  const fam = c.familles[f.famille];
  const chemin = L(`/formations/${f.slug}`);
  const infos = [
    { icon: Clock, t: tr('Durée', 'Duration'), v: f.duree },
    { icon: MapPin, t: tr('Lieu', 'Venue'), v: lieuFormation(f) },
    { icon: CalendarDays, t: tr('Période', 'Dates'), v: periodeFormation(f) },
    { icon: Wallet, t: tr('Coût de participation', 'Participation fee'), v: coutFormation(f) },
  ];
  return (
    <>
      <Seo
        path={chemin}
        lang={lang}
        title={`${f.reference} · ${f.intitule}`}
        description={`${f.reference}${tr(' : ', ': ')}${f.objectif ?? f.intitule} ${f.duree ?? ''}, ${lieuFormation(f)}, ${periodeFormation(f)}.`.slice(0, 300)}
        jsonLd={[courseJsonLd(f, chemin)]}
      />
      <section className="section section--light">
        <div className="container">
          <Link to={L(`/catalogue-2027#${fam.ancre}`)} className="link-arrow"><ArrowLeft aria-hidden="true" /> {fam.nom}</Link>
          <div className="fiche-head">
            <div className="fiche-head__tag"><span className="code code--navy">{f.code}</span><span className="eyebrow">{fam.nom} · {f.cible}</span></div>
            <h1 id="fiche-t">{f.intitule}</h1>
            {f.cadre && <p className="fcard__cadre fcard__cadre--centre">{f.cadre}</p>}
            <EtatFormation f={f} lang={lang} />
            <ul className="pills pills--center" aria-label={tr('Informations clés', 'Key information')}>
              {infos.map(({ icon: Icon, t, v }) => <li key={t}><Icon aria-hidden="true" /><span className="sr-only">{t}{tr(' : ', ': ')}</span>{v}</li>)}
              {f.hebergement && <li>{tr('Hébergement : ', 'Accommodation: ')}{f.hebergement.toLowerCase()}</li>}
            </ul>
          </div>
          <div className="box box--narrow"><FicheDetail f={f} /></div>
          <div className="box--narrow" style={{ marginTop: 'var(--s-4)' }}>
          <div className="btn-row">
            {fermee(f)
              ? <Link to={L('/inscription?formule=conseil')} className="btn btn--primary">{tr('Être informé·e des prochaines dates', 'Be notified of the next dates')}</Link>
              : f.surDevis
              ? <Link to={L(inscriptionHref([f.code]))} className="btn btn--primary">{tr(`Demander une proposition pour ${f.code}`, `Request a proposal for ${f.code}`)}</Link>
              : <Link to={L(inscriptionHref([f.code]))} className="btn btn--primary">{tr('Demander cette formation', 'Request this course')}</Link>}
            <button type="button" className="btn btn--outline" aria-pressed={sel.has(f.code)} onClick={() => sel.toggle(f.code)}>
              {sel.has(f.code) ? tr('Retirer de ma sélection', 'Remove from my selection') : tr('Ajouter à ma sélection', 'Add to my selection')}
            </button>
            <Link to={L('/catalogue-2027')} className="btn btn--outline">{tr('Tout le catalogue', 'Full catalogue')}</Link>
          </div>
          </div>
          <p className="muted" style={{ textAlign: 'center', marginTop: 'var(--s-3)' }}>{tr('Réf.', 'Ref.')} {f.reference}</p>
        </div>
      </section>
    </>
  );
}
