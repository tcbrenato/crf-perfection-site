import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Search, X, CalendarDays, List, ArrowRight } from 'lucide-react';
import { Seo } from '@/lib/head';
import { useSelection } from '@/lib/selection';
import { FormationCard, inscriptionHref } from '@/components/FormationCard';
import { CHIFFRES, AXES, type Famille, type Formation, type Profil, type Format } from '@content/catalogue';
import { useI18n } from '@/i18n';
const PDF = '/catalogue/CRF_Perfection_Catalogue_Formation_2027.pdf';
const BROCHURE = { fr: '/catalogue/CRF_Perfection_Formations_phares_2027.pdf', en: '/catalogue/CRF_Perfection_Flagship_courses_2027.pdf' };
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function filtrer(list: Formation[], p: URLSearchParams) {
  const q = norm(p.get('q') ?? '');
  const profil = p.get('profil') as Profil | null;
  const lieu = p.get('lieu');
  const mois = p.get('mois');
  const duree = p.get('duree');
  const format = p.get('format') as Format | null;
  return list.filter((f) => {
    if (q && !norm([f.code, f.reference, f.intitule, f.cible, f.objectif ?? '', f.public ?? '', f.contenu.join(' ')].join(' ')).includes(q)) return false;
    if (profil && !f.profils.includes(profil)) return false;
    if (lieu && !f.sessions.some((s) => s.ville === lieu)) return false;
    if (mois && !f.sessions.some((s) => Number(s.debut.slice(5, 7)) === Number(mois) || Number(s.fin.slice(5, 7)) === Number(mois))) return false;
    if (duree && f.jours !== Number(duree)) return false;
    if (format && f.formatType !== format) return false;
    return true;
  });
}

export function Catalogue() {
  const { tr, L, lang, c } = useI18n();
  const { formations: FORMATIONS, familles: FAMILLES, profils: PROFILS, formats: FORMATS, mois: MOIS, sessions: SESSIONS } = c;
  const LIEUX = [...new Set(SESSIONS.map((x) => x.session.ville))];
  const [params, setParams] = useSearchParams();
  const sel = useSelection();
  const vue = params.get('vue') === 'calendrier' ? 'calendrier' : 'liste';
  const resultats = useMemo(() => filtrer(FORMATIONS, params), [FORMATIONS, params]);
  const actifs = ['q', 'profil', 'lieu', 'mois', 'duree', 'format'].filter((k) => params.get(k));

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const reset = () => setParams(vue === 'calendrier' ? { vue } : {}, { replace: true, preventScrollReset: true });
  const moisDispos = [...new Set(SESSIONS.flatMap((x) => [Number(x.session.debut.slice(5, 7))]))].sort((a, b) => a - b);
  const durees = [...new Set(FORMATIONS.map((f) => f.jours))].sort();

  return (
    <>
      <Seo
        path={L('/catalogue-2027')}
        lang={lang}
        title={tr('Catalogue de formation 2027 : management portuaire, IA, cybersécurité', '2027 training catalogue: port management, AI, cybersecurity')}
        description={tr(`Les ${CHIFFRES.formations} formations 2027 de CRF Perfection pour les autorités portuaires africaines : formations phares (mini-conférences), formations ciblées et autres formations. Dates, lieux, coûts, inscription.`,
          `CRF Perfection's ${CHIFFRES.formations} courses for 2027 for African port authorities: flagship courses (mini-conferences), targeted courses and other courses. Dates, venues, costs, registration.`)}
      />

      <section className="section section--dark on-dark cat-hero" aria-labelledby="cat-titre">
        <div className="container cat-hero__grid">
          <div className="hero__copy">
            <span className="eyebrow">{tr('Formation · Conseil stratégique · Recherche appliquée', 'Training · Strategic advisory · Applied research')}</span>
            <h1 id="cat-titre" className="h1">{tr(<>Catalogue de formation <span className="accent">2027</span></>, <><span className="accent">2027</span> training catalogue</>)}</h1>
            <p className="hero__lead">{tr('Management portuaire, intelligence artificielle, cybersécurité & digitalisation', 'Port management, artificial intelligence, cybersecurity & digitalisation')}</p>
            <div className="btn-row">
              <Link to={L('/inscription')} className="btn btn--white">{tr('S’inscrire', 'Register')}</Link>
              <a href={PDF} download className="btn btn--outline"><Download aria-hidden="true" /> {tr('Télécharger le PDF', 'Download the PDF (French)')}</a>
              <a href={lang === 'en' ? BROCHURE.en : BROCHURE.fr} download className="btn btn--outline"><Download aria-hidden="true" /> {tr('Brochure des formations phares (PDF)', 'Flagship courses brochure (PDF)')}</a>
            </div>
          </div>
          <dl className="kpis">
            <div><dt>{tr('Formations', 'Courses')}</dt><dd>{CHIFFRES.formations}</dd></div>
            <div><dt>{tr('Villes', 'Cities')}</dt><dd>{CHIFFRES.lieux}</dd></div>
            <div><dt>{tr('Axes', 'Tracks')}</dt><dd>{CHIFFRES.familles}</dd></div>
          </dl>
        </div>
      </section>

      <div className="catbar" role="search" aria-label={tr('Rechercher et filtrer le catalogue', 'Search and filter the catalogue')}>
        <div className="container catbar__inner">
          <nav className="catbar__anchors" aria-label={tr('Axes de formation', 'Training tracks')}>
            {(AXES as Famille[]).map((k) => <a key={k} href={`#${FAMILLES[k].ancre}`}>{FAMILLES[k].court}</a>)}
            <a href="#calendrier">{tr('Calendrier', 'Calendar')}</a>
          </nav>
          <div className="catbar__filters">
            <label className="field field--search">
              <span className="sr-only">{tr('Rechercher par code ou mot-clé', 'Search by code or keyword')}</span>
              <Search aria-hidden="true" />
              <input type="search" placeholder={tr('Code (T2, C6…) ou mot-clé', 'Code (T2, C6…) or keyword')} value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} />
            </label>
            <Select tous={tr(' : tous', ': all')} label={tr('Profil', 'Profile')} value={params.get('profil')} onChange={(v) => set('profil', v)} options={Object.entries(PROFILS)} />
            <Select tous={tr(' : tous', ': all')} label={tr('Lieu', 'Venue')} value={params.get('lieu')} onChange={(v) => set('lieu', v)} options={LIEUX.map((l) => [l, l])} />
            <Select tous={tr(' : tous', ': all')} label={tr('Mois', 'Month')} value={params.get('mois')} onChange={(v) => set('mois', v)} options={moisDispos.map((m) => [String(m), MOIS[m - 1]])} />
            <Select tous={tr(' : tous', ': all')} label={tr('Durée', 'Duration')} value={params.get('duree')} onChange={(v) => set('duree', v)} options={durees.map((d) => [String(d), tr(`${d} jour${d > 1 ? 's' : ''}`, `${d} day${d > 1 ? 's' : ''}`)])} />
            <Select tous={tr(' : tous', ': all')} label="Format" value={params.get('format')} onChange={(v) => set('format', v)} options={Object.entries(FORMATS)} />
          </div>
          <div className="catbar__status">
            <p aria-live="polite"><strong>{resultats.length}</strong> {tr(`formation${resultats.length > 1 ? 's' : ''} sur`, `course${resultats.length > 1 ? 's' : ''} out of`)} {FORMATIONS.length}</p>
            {actifs.length > 0 && <button type="button" className="btn-text" onClick={reset}><X aria-hidden="true" /> {tr('Réinitialiser', 'Reset')}</button>}
            <div className="seg" role="group" aria-label={tr('Affichage', 'View')}>
              <button type="button" aria-pressed={vue === 'liste'} onClick={() => set('vue', '')}><List aria-hidden="true" /> {tr('Liste', 'List')}</button>
              <button type="button" aria-pressed={vue === 'calendrier'} onClick={() => set('vue', 'calendrier')}><CalendarDays aria-hidden="true" /> {tr('Calendrier', 'Calendar')}</button>
            </div>
          </div>
        </div>
      </div>

      {sel.codes.length > 0 && (
        <aside className="selection" aria-label={tr('Ma sélection', 'My selection')}>
          <div className="container selection__inner">
            <p><strong>{tr('Ma sélection', 'My selection')}</strong>{tr(' : ', ': ')}{sel.codes.join(', ')}</p>
            <div className="btn-row">
              <Link to={L(inscriptionHref(sel.codes.filter((x) => !x.startsWith('B'))))} className="btn btn--primary">{tr('S’inscrire à la sélection', 'Register for the selection')}</Link>
              <button type="button" className="btn btn--outline" onClick={sel.clear}>{tr('Vider', 'Clear')}</button>
            </div>
          </div>
        </aside>
      )}

      {vue === 'calendrier' ? <Calendrier list={resultats} sessions={SESSIONS} mois={MOIS} /> : (
        <>
          <section className="section section--light" aria-labelledby="enjeux-titre">
            <div className="container">
              <div className="section-head">
                <span className="eyebrow">{tr('Contexte', 'Context')}</span>
                <h2 id="enjeux-titre" className="h2">{tr(<>Enjeux 2027 pour les <span className="accent">ports africains</span></>, <>2027 challenges for <span className="accent">African ports</span></>)}</h2>
              </div>
              <ul className="npanel-list box box--narrow" role="list">
                {c.enjeux.map((e, i) => (
                  <li key={e.titre} className="npanel">
                    <span className="npanel__icon" aria-hidden="true">{i + 1}</span>
                    <div><h3 className="npanel__title">{e.titre}</h3><p className="npanel__text">{e.texte}</p></div>
                    <p className="npanel__aside">{e.codes.map((x) => <a key={x} href={`#${x.toLowerCase()}`} className="code">{x}</a>)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {(AXES as Famille[]).map((k, i) => {
            const fam = FAMILLES[k];
            const items = resultats.filter((f) => f.famille === k);
            return (
              <section key={k} id={fam.ancre} className={`section ${i % 2 ? 'section--light' : 'section--white'}`} aria-labelledby={`${fam.ancre}-t`}>
                <div className="container">
                  <div className="section-head">
                    <span className="eyebrow">{fam.court}</span>
                    <h2 id={`${fam.ancre}-t`} className="h2">{fam.nom}</h2>
                    <p className="lead">{fam.intro} {fam.detail}</p>
                    {k === 'B' && <p className="lead">{c.partie3.difference} {c.partie3.livraison}</p>}
                  </div>
                  {items.length === 0
                    ? <p className="empty">{tr('Aucune formation de cet axe ne correspond aux filtres.', 'No course in this track matches the filters.')}</p>
                    : <div className="fgrid">{items.map((f) => <FormationCard key={f.code} f={f} selected={sel.has(f.code)} onToggle={() => sel.toggle(f.code)} />)}</div>}

                  {k === 'B' && (
                    <div className="sur-mesure">
                      <h3 className="h3">{tr('Projets publics et programmes recommandés', 'Public projects and recommended programmes')}</h3>
                      <div className="table-wrap">
                        <table className="table">
                          <thead><tr><th scope="col">{tr('Projet public cité', 'Public project cited')}</th><th scope="col">{tr('Pays', 'Country')}</th><th scope="col">Programmes</th></tr></thead>
                          <tbody>{c.projetsPublics.map((p) => (
                            <tr key={p.projet}><td>{p.projet}</td><td>{p.pays}</td><td><span className="pills">{p.codes.map((x) => <span key={x} className="code code--navy">{x}</span>)}</span></td></tr>
                          ))}</tbody>
                        </table>
                      </div>
                      <h3 className="h3">{tr('Comment nous construisons un programme pour un port', 'How we build a programme for a port')}</h3>
                      <ol className="npanel-list" style={{ width: '100%' }}>{c.demarche.map((d, n) => <li key={d.titre} className="npanel"><span className="npanel__icon" aria-hidden="true">{n + 1}</span><div><strong className="npanel__title">{d.titre}</strong><p className="npanel__text">{d.texte}</p></div></li>)}</ol>
                      <Link to={L('/inscription?formule=sur_mesure')} className="btn btn--primary">{tr('Demander une proposition', 'Request a proposal')} <ArrowRight aria-hidden="true" /></Link>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
          <Calendrier list={resultats} sessions={SESSIONS} mois={MOIS} />
        </>
      )}
    </>
  );
}

function Select({ label, tous, value, onChange, options }: { label: string; tous: string; value: string | null; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="field">
      <span className="sr-only">{label}</span>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">{label}{tous}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

function Calendrier({ list, sessions: toutes, mois: MOIS }: { list: Formation[]; sessions: { formation: Formation; session: Formation['sessions'][number] }[]; mois: string[] }) {
  const { tr, L, c } = useI18n();
  const codes = new Set(list.map((f) => f.code));
  const sessions = toutes.filter((x) => codes.has(x.formation.code));
  const parMois = new Map<number, typeof sessions>();
  for (const s of sessions) {
    const m = Number(s.session.debut.slice(5, 7));
    parMois.set(m, [...(parMois.get(m) ?? []), s]);
  }
  const chevauche = (a: (typeof sessions)[number]) =>
    sessions.some((b) => b !== a && b.session.debut <= a.session.fin && a.session.debut <= b.session.fin && !a.session.moisSeulement && !b.session.moisSeulement);

  return (
    <section id="calendrier" className="section section--white" aria-labelledby="cal-t">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">{tr('Calendrier prévisionnel', 'Provisional calendar')}</span>
          <h2 id="cal-t" className="h2">{tr(<>Les sessions <span className="accent">2027</span>, mois par mois</>, <>The <span className="accent">2027</span> sessions, month by month</>)}</h2>
          <p className="lead">{tr('Les sessions qui se tiennent en même temps sont signalées « en parallèle ». Les programmes sur mesure (B) sont planifiés après le diagnostic préalable.', 'Sessions held at the same time are marked “in parallel”. Tailor-made programmes (B) are scheduled after the preliminary assessment.')}</p>
        </div>
        {sessions.length === 0 && <p className="empty">{tr('Aucune session datée ne correspond aux filtres.', 'No scheduled session matches the filters.')}</p>}
        <ol className="cal" role="list">
          {[...parMois.entries()].sort(([a], [b]) => a - b).map(([m, items]) => (
            <li key={m} className="cal__month">
              <h3 className="cal__title">{MOIS[m - 1]} 2027</h3>
              <ul role="list" className="cal__list">
                {items.map((x) => (
                  <li key={x.formation.code}>
                    <a href={L(`/formations/${x.formation.slug}`)} className="cal__item">
                      <span className="badge">{x.formation.code}</span>
                      <span className="cal__body">
                        <span className="cal__date">{c.formatSession(x.session)} · {x.session.ville}</span>
                        <span className="cal__name">{x.formation.intitule}</span>
                        {chevauche(x) && <span className="tag">{tr('En parallèle', 'In parallel')}</span>}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <details className="cal__why">
          <summary>{tr('Pourquoi ces dates et ces lieux ?', 'Why these dates and venues?')}</summary>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">{tr('Période', 'Period')}</th><th scope="col">{tr('Lieu', 'Venue')}</th><th scope="col">Sessions</th><th scope="col">{tr('Pourquoi ce choix', 'Why this choice')}</th></tr></thead>
              <tbody>{c.calendrierRaisons.map((r) => <tr key={r.periode}><td>{r.periode}</td><td>{r.lieu}</td><td>{r.sessions}</td><td>{r.raison}</td></tr>)}</tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  );
}
