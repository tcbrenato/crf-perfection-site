import { useCallback, useEffect, useMemo, useState } from 'react';
import { Users, Briefcase, Trophy, AlertTriangle, Clock, Plus, Search, FileDown, Phone, MessageCircle, Mail, Trash2, X, Save, History, Building2 } from 'lucide-react';
import { db, telechargerCsv } from '@/admin/session';
import { dateCourte } from '@/admin/donnees';
import {
  charger, echanges, alerte, ALERTES, BADGE_STATUT, STATUTS, PRIORITES, CANAUX, delai, nomLigne, chiffres, aujourdhui,
  type Suivi, type Organisation, type Echange, type Alerte,
} from './modele';
import './commercial.css';

export type VueCommerciale = 'tableau' | 'suivi';
export const VUES_COMMERCIAL: { k: VueCommerciale; label: string }[] = [{ k: 'tableau', label: 'Tableau de bord' }, { k: 'suivi', label: 'Suivi des contacts' }];

const ORDRE_ALERTE: Record<string, number> = { retard: 0, semaine: 1, planifie: 2, aucune: 3 };

/** Suivi commercial des ports et partenaires : espace secrétariat (service commercial) et onglet de l'administration. */
export function EspaceCommercial({ vue, aller }: { vue: VueCommerciale; aller: (v: VueCommerciale) => void }) {
  const [suivis, setSuivis] = useState<Suivi[]>([]);
  const [orgs, setOrgs] = useState<Organisation[]>([]);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState('');
  const [ouverte, setOuverte] = useState<number | 'nouveau' | null>(null);
  const [filtreInitial, setFiltreInitial] = useState<Partial<Filtres>>({});

  const recharger = useCallback(async () => {
    try { const d = await charger(); setSuivis(d.suivis); setOrgs(d.orgs); setErreur(''); } catch (e) { setErreur((e as Error).message); } finally { setCharge(true); }
  }, []);
  useEffect(() => { recharger(); }, [recharger]);

  const voir = (f: Partial<Filtres>) => { setFiltreInitial(f); aller('suivi'); };
  const fiche = ouverte === 'nouveau' ? null : suivis.find((s) => s.id === ouverte) ?? null;

  return (
    <>
      {erreur && <p className="adm-erreur" role="alert">{erreur}</p>}
      {vue === 'tableau' && <Tableau suivis={suivis} charge={charge} voir={voir} ouvrir={setOuverte} />}
      {vue === 'suivi' && <Liste key={JSON.stringify(filtreInitial)} suivis={suivis} charge={charge} initial={filtreInitial} ouvrir={setOuverte} />}
      {ouverte !== null && (
        <Fiche key={String(ouverte)} suivi={fiche} orgs={orgs} suivis={suivis} fermer={() => setOuverte(null)} ouvrir={setOuverte}
          apres={async (id) => { await recharger(); if (id !== undefined) setOuverte(id); }} />
      )}
    </>
  );
}

/* — Tableau de bord — */
function Tableau({ suivis, charge, voir, ouvrir }: { suivis: Suivi[]; charge: boolean; voir: (f: Partial<Filtres>) => void; ouvrir: (id: number) => void }) {
  const n = (f: (s: Suivi) => boolean) => suivis.filter(f).length;
  const retard = n((s) => alerte(s) === 'retard');
  const kpis = [
    { label: 'Contacts suivis', v: suivis.length, sous: 'ports et partenaires', ton: 'navy', icon: Users, f: {} },
    { label: 'Offres en cours', v: n((s) => s.statut === 'Offre en cours' || s.statut === 'Négociation'), sous: 'offres et négociations', ton: 'navy', icon: Briefcase, f: { statut: 'offres' } },
    { label: 'Gagnés', v: n((s) => s.statut === 'Gagné'), sous: 'partenariats conclus', ton: 'succes', icon: Trophy, f: { statut: 'Gagné' } },
    { label: 'Relances en retard', v: retard, sous: 'date dépassée', ton: retard ? 'alerte' : 'gris', icon: AlertTriangle, f: { alerte: 'retard' } },
    { label: 'Relances cette semaine', v: n((s) => alerte(s) === 'semaine'), sous: 'dans les 7 jours', ton: 'bordeaux', icon: Clock, f: { alerte: 'semaine' } },
  ];
  const aRelancer = suivis.filter((s) => alerte(s) === 'retard' || alerte(s) === 'semaine').sort((a, b) => a.date_relance!.localeCompare(b.date_relance!));
  const sansRelance = suivis.filter((s) => !s.date_relance && s.statut !== 'Gagné' && s.statut !== 'Perdu');
  const max = Math.max(1, ...STATUTS.map((st) => n((s) => s.statut === st)));
  return (
    <div className="adm-pile">
      <div className="adm-kpis com-kpis">
        {kpis.map(({ label, v, sous, ton, icon: Icon, f }) => (
          <button key={label} type="button" className={`adm-kpi adm-kpi--${ton}`} onClick={() => voir(f as Partial<Filtres>)}>
            <span className="adm-kpi__icon"><Icon aria-hidden="true" /></span><strong>{charge ? v : '…'}</strong><span className="adm-kpi__label">{label}</span><small>{sous}</small>
          </button>
        ))}
      </div>
      <div className="adm-grille-2">
        <section className={`adm-carte com-relances${retard ? ' adm-carte--alerte' : ''}`}>
          <h2><AlertTriangle aria-hidden="true" /> Relances à traiter</h2>
          <p className="adm-sous">En retard ou prévues dans les 7 jours</p>
          {aRelancer.length ? (
            <ul className="adm-liste">{aRelancer.map((s) => (
              <li key={s.id}><button type="button" onClick={() => ouvrir(s.id)}>
                <strong>{nomLigne(s)}</strong>{s.contact_nom && s.organisation && <small className="com-gris"> · {s.contact_nom}</small>}
                <span className={`adm-badge ${ALERTES[alerte(s)!].cls}`}>{delai(s.date_relance!)}</span>
              </button></li>
            ))}</ul>
          ) : <p className="adm-vide">{charge ? 'Aucune relance en retard ni cette semaine.' : 'Chargement…'}</p>}
          {sansRelance.length > 0 && <button type="button" className="adm-btn adm-btn--clair" onClick={() => voir({ alerte: 'aucune' })}>{sansRelance.length} contact{sansRelance.length > 1 ? 's' : ''} sans date de relance</button>}
        </section>
        <section className="adm-carte">
          <h2>Répartition par statut</h2>
          <ul className="com-barres">{STATUTS.map((st) => {
            const v = n((s) => s.statut === st);
            return (
              <li key={st}><button type="button" onClick={() => voir({ statut: st })}>
                <span>{st}</span><span className="com-barre"><span style={{ width: `${(v / max) * 100}%` }} className={`com-barre--${st === 'Gagné' ? 'ok' : st === 'Perdu' ? 'ko' : 'n'}`} /></span><strong>{v}</strong>
              </button></li>
            );
          })}</ul>
          <h2>Par priorité</h2>
          <div className="adm-boutons">{PRIORITES.map((p) => <button key={p} type="button" className="adm-btn adm-btn--clair" onClick={() => voir({ priorite: p })}>{p} <strong>{n((s) => s.priorite === p)}</strong></button>)}</div>
        </section>
      </div>
    </div>
  );
}

/* — Liste filtrable — */
interface Filtres { q: string; statut: string; priorite: string; pays: string; alerte: string }
function Liste({ suivis, charge, initial, ouvrir }: { suivis: Suivi[]; charge: boolean; initial: Partial<Filtres>; ouvrir: (id: number | 'nouveau') => void }) {
  const [f, setF] = useState<Filtres>({ q: '', statut: '', priorite: '', pays: '', alerte: '', ...initial });
  const pays = useMemo(() => [...new Set(suivis.map((s) => s.organisation?.pays).filter(Boolean) as string[])].sort(), [suivis]);
  const liste = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return suivis.filter((s) => {
      const a = alerte(s) ?? 'aucune';
      if (f.statut === 'offres' ? !(s.statut === 'Offre en cours' || s.statut === 'Négociation') : f.statut && s.statut !== f.statut) return false;
      if (f.priorite && s.priorite !== f.priorite) return false;
      if (f.pays && s.organisation?.pays !== f.pays) return false;
      if (f.alerte === 'aucune' ? !(a === 'aucune' && s.statut !== 'Gagné' && s.statut !== 'Perdu') : f.alerte && a !== f.alerte) return false;
      if (q && ![s.organisation?.nom, s.organisation?.pays, s.contact_nom, s.contact_fonction, s.prochaine_action, s.observations, s.email].some((x) => x?.toLowerCase().includes(q))) return false;
      return true;
    }).sort((a, b) => ORDRE_ALERTE[alerte(a) ?? 'aucune'] - ORDRE_ALERTE[alerte(b) ?? 'aucune'] || (a.date_relance ?? '9').localeCompare(b.date_relance ?? '9') || nomLigne(a).localeCompare(nomLigne(b)));
  }, [suivis, f]);
  const exporter = () => telechargerCsv([
    ['Organisation', 'Pays', 'Contact', 'Fonction', 'Téléphone', 'WhatsApp', 'E-mail', 'Statut', 'Priorité', 'Canal', 'Dernier contact', 'Prochaine action', 'Date de relance', 'Alerte', 'Observations', 'Responsable'],
    ...liste.map((s) => [s.organisation?.nom, s.organisation?.pays, s.contact_nom, s.contact_fonction, s.telephone, s.whatsapp, s.email, s.statut, s.priorite, s.canal,
      s.dernier_contact && dateCourte(s.dernier_contact), s.prochaine_action, s.date_relance && dateCourte(s.date_relance), alerte(s) ? ALERTES[alerte(s)!].label : '', s.observations, s.responsable]),
  ], `suivi-commercial-${aujourdhui()}.csv`);
  const actif = f.q || f.statut || f.priorite || f.pays || f.alerte;
  return (
    <div className="adm-pile">
      <div className="adm-filtres">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => ouvrir('nouveau')}><Plus aria-hidden="true" /> Nouveau contact</button>
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="Rechercher un port, un contact, une action…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Rechercher" /></label>
        <select value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value })} aria-label="Statut"><option value="">Tous les statuts</option><option value="offres">Offres et négociations</option>{STATUTS.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.priorite} onChange={(e) => setF({ ...f, priorite: e.target.value })} aria-label="Priorité"><option value="">Toutes priorités</option>{PRIORITES.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.pays} onChange={(e) => setF({ ...f, pays: e.target.value })} aria-label="Pays"><option value="">Tous les pays</option>{pays.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.alerte} onChange={(e) => setF({ ...f, alerte: e.target.value })} aria-label="Alerte"><option value="">Toutes les relances</option><option value="retard">En retard</option><option value="semaine">Cette semaine</option><option value="planifie">Planifiées</option><option value="aucune">Sans date de relance</option></select>
        {actif && <button type="button" className="adm-btn adm-btn--clair" onClick={() => setF({ q: '', statut: '', priorite: '', pays: '', alerte: '' })}><X aria-hidden="true" /> Effacer</button>}
        <button type="button" className="adm-btn adm-btn--clair" onClick={exporter}><FileDown aria-hidden="true" /> Export Excel</button>
      </div>
      <p className="adm-sous">{liste.length} ligne{liste.length > 1 ? 's' : ''}{actif ? ` sur ${suivis.length}` : ''}</p>
      <div className="adm-table">
        <table>
          <thead><tr><th>Organisation</th><th>Contact</th><th>Statut</th><th>Priorité</th><th>Prochaine action</th><th>Relance</th></tr></thead>
          <tbody>{liste.map((s) => {
            const a = alerte(s);
            return (
              <tr key={s.id} tabIndex={0} onClick={() => ouvrir(s.id)} onKeyDown={(e) => e.key === 'Enter' && ouvrir(s.id)}>
                <td><strong>{nomLigne(s)}</strong><small>{s.organisation ? [s.organisation.pays, s.contact_nom].filter(Boolean).join(' · ') : 'Contact individuel'}</small>
                  {s.date_relance && <small className="com-mobile">Relance {dateCourte(s.date_relance)} {a && <span className={`adm-badge ${ALERTES[a].cls}`}>{ALERTES[a].label}</span>}</small>}</td>
                <td>{s.contact_nom ?? <span className="com-gris">À identifier</span>}<small>{s.contact_fonction ?? ''}</small></td>
                <td><span className={`adm-badge ${BADGE_STATUT[s.statut]}`}>{s.statut}</span></td>
                <td><span className={`com-prio com-prio--${s.priorite.toLowerCase()}`}>{s.priorite}</span></td>
                <td className="com-action">{s.prochaine_action ?? <span className="com-gris">—</span>}</td>
                <td>{s.date_relance ? <>{dateCourte(s.date_relance)}{a && <small><span className={`adm-badge ${ALERTES[a].cls}`}>{ALERTES[a].label}</span></small>}</> : <span className="com-gris">—</span>}</td>
              </tr>
            );
          })}</tbody>
        </table>
        {!charge && <p className="adm-vide">Chargement…</p>}
        {charge && !liste.length && <p className="adm-vide">Aucune ligne ne correspond.</p>}
      </div>
    </div>
  );
}

/* — Fiche d'un contact suivi (création ou modification) et journal des échanges — */
type Brouillon = Omit<Suivi, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'organisation'> & { org_choix: string; org_nom: string; org_pays: string };
const vide = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);

function Fiche({ suivi, orgs, suivis, fermer, ouvrir, apres }: {
  suivi: Suivi | null; orgs: Organisation[]; suivis: Suivi[]; fermer: () => void; ouvrir: (id: number) => void; apres: (id?: number) => Promise<void>;
}) {
  const [b, setB] = useState<Brouillon>(() => ({
    organisation_id: suivi?.organisation_id ?? null, contact_nom: suivi?.contact_nom ?? '', contact_fonction: suivi?.contact_fonction ?? '',
    telephone: suivi?.telephone ?? '', whatsapp: suivi?.whatsapp ?? '', email: suivi?.email ?? '',
    statut: suivi?.statut ?? 'Prospect', priorite: suivi?.priorite ?? 'Moyenne', canal: suivi?.canal ?? '', dernier_contact: suivi?.dernier_contact ?? '',
    prochaine_action: suivi?.prochaine_action ?? '', date_relance: suivi?.date_relance ?? '', observations: suivi?.observations ?? '', responsable: suivi?.responsable ?? '',
    org_choix: suivi?.organisation_id ? String(suivi.organisation_id) : suivi ? '' : '', org_nom: '', org_pays: '',
  }));
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [journal, setJournal] = useState<Echange[] | null>(null);
  const [ech, setEch] = useState({ date: aujourdhui(), canal: '', note: '' });

  const chargerJournal = useCallback(async () => { if (suivi) try { setJournal(await echanges(suivi.id)); } catch { setJournal([]); } }, [suivi]);
  useEffect(() => { chargerJournal(); }, [chargerJournal]);

  const champ = (k: keyof Brouillon) => ({ value: (b[k] as string | null) ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setB({ ...b, [k]: e.target.value }) });

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    let orgId: number | null = b.org_choix && b.org_choix !== 'nouvelle' ? Number(b.org_choix) : null;
    if (b.org_choix === 'nouvelle') {
      const nom = b.org_nom.trim();
      if (!nom) return setMsg('Saisissez le nom de la nouvelle organisation.');
      const existe = orgs.find((o) => o.nom.toLowerCase() === nom.toLowerCase());
      if (existe) orgId = existe.id;
    }
    if (!orgId && b.org_choix !== 'nouvelle' && !vide(b.contact_nom)) return setMsg('Indiquez au moins une organisation ou le nom du contact.');
    if (b.email && !/^\S+@\S+\.\S+$/.test(b.email.trim())) return setMsg('Adresse e-mail invalide.');
    setOccupe(true);
    try {
      if (b.org_choix === 'nouvelle' && !orgId) orgId = (await db.insert<Organisation>('com_organisations', { nom: b.org_nom.trim(), pays: vide(b.org_pays) })).id;
      const corps = {
        organisation_id: orgId, contact_nom: vide(b.contact_nom), contact_fonction: vide(b.contact_fonction), telephone: vide(b.telephone), whatsapp: vide(b.whatsapp), email: vide(b.email),
        statut: b.statut, priorite: b.priorite, canal: vide(b.canal), dernier_contact: vide(b.dernier_contact), prochaine_action: vide(b.prochaine_action),
        date_relance: vide(b.date_relance), observations: vide(b.observations), responsable: vide(b.responsable),
      };
      if (suivi) { await db.patch(`com_suivis?id=eq.${suivi.id}`, corps); await apres(suivi.id); setMsg('Enregistré.'); }
      else { const n = await db.insert<Suivi>('com_suivis', corps); await apres(n.id); }
    } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };

  const supprimer = async () => {
    if (!suivi || !window.confirm(`Supprimer définitivement « ${nomLigne(suivi)}${suivi.contact_nom && suivi.organisation ? ` · ${suivi.contact_nom}` : ''} » et son historique d’échanges ?`)) return;
    setOccupe(true);
    try { await db.del(`com_suivis?id=eq.${suivi.id}`); fermer(); await apres(); } catch (x) { setMsg((x as Error).message); setOccupe(false); }
  };

  const ajouterEchange = async () => {
    if (!suivi || !ech.note.trim()) return setMsg('Décrivez l’échange avant de l’ajouter.');
    setOccupe(true); setMsg('');
    try {
      await db.post('com_echanges', { suivi_id: suivi.id, date: ech.date || aujourdhui(), canal: vide(ech.canal), note: ech.note.trim() });
      setEch({ date: aujourdhui(), canal: '', note: '' });
      await Promise.all([chargerJournal(), apres(suivi.id)]);
      setB((x) => ({ ...x, dernier_contact: x.dernier_contact && x.dernier_contact > ech.date ? x.dernier_contact : ech.date, canal: ech.canal || x.canal }));
    } catch (x) { setMsg((x as Error).message); } finally { setOccupe(false); }
  };

  const tel = vide(b.telephone); const wa = vide(b.whatsapp) ?? tel; const mail = vide(b.email);
  const voisins = suivi?.organisation_id ? suivis.filter((s) => s.organisation_id === suivi.organisation_id && s.id !== suivi.id) : [];
  const titre = suivi ? `${nomLigne(suivi)}${suivi.contact_nom && suivi.organisation ? ` · ${suivi.contact_nom}` : ''}` : 'Nouveau contact à suivre';

  return (
    <div className="adm-modal com-modal" role="dialog" aria-modal="true" aria-labelledby="com-t" onKeyDown={(e) => e.key === 'Escape' && fermer()}>
      <form className="adm-modal__carte com-fiche" onSubmit={enregistrer} noValidate>
        <div className="adm-modal__tete"><h2 id="com-t">{titre}</h2><button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button></div>

        {(tel || wa || mail) && (
          <div className="adm-boutons">
            {tel && <a className="adm-btn adm-btn--clair" href={`tel:${chiffres(tel)}`}><Phone aria-hidden="true" /> Appeler</a>}
            {wa && <a className="adm-btn adm-btn--clair" href={`https://wa.me/${chiffres(wa).replace('+', '')}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" /> WhatsApp</a>}
            {mail && <a className="adm-btn adm-btn--clair" href={`mailto:${mail}`}><Mail aria-hidden="true" /> E-mail</a>}
          </div>
        )}

        <fieldset className="com-bloc"><legend><Building2 aria-hidden="true" /> Organisation</legend>
          <div className="adm-grille-champs">
            <label className="adm-champ"><span>Organisation</span>
              <select {...champ('org_choix')}><option value="">— Aucune (contact individuel) —</option>{orgs.map((o) => <option key={o.id} value={o.id}>{o.nom}{o.pays ? ` (${o.pays})` : ''}</option>)}<option value="nouvelle">+ Nouvelle organisation…</option></select></label>
            {b.org_choix === 'nouvelle' && <>
              <label className="adm-champ"><span>Nom de l’organisation *</span><input {...champ('org_nom')} placeholder="Port Autonome de …" /></label>
              <label className="adm-champ"><span>Pays</span><input {...champ('org_pays')} /></label>
            </>}
          </div>
        </fieldset>

        <fieldset className="com-bloc"><legend>Contact</legend>
          <div className="adm-grille-champs">
            <label className="adm-champ"><span>Nom</span><input {...champ('contact_nom')} /></label>
            <label className="adm-champ"><span>Fonction</span><input {...champ('contact_fonction')} /></label>
            <label className="adm-champ"><span>Téléphone</span><input {...champ('telephone')} type="tel" placeholder="+229 …" /></label>
            <label className="adm-champ"><span>WhatsApp (si différent)</span><input {...champ('whatsapp')} type="tel" /></label>
            <label className="adm-champ"><span>E-mail</span><input {...champ('email')} type="email" /></label>
          </div>
        </fieldset>

        <fieldset className="com-bloc"><legend>Suivi</legend>
          <div className="adm-grille-champs">
            <label className="adm-champ"><span>Statut</span><select {...champ('statut')}>{STATUTS.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="adm-champ"><span>Priorité</span><select {...champ('priorite')}>{PRIORITES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="adm-champ"><span>Canal</span><select {...champ('canal')}><option value="">—</option>{CANAUX.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="adm-champ"><span>Dernier contact</span><input {...champ('dernier_contact')} type="date" /></label>
            <label className="adm-champ"><span>Date de relance</span><input {...champ('date_relance')} type="date" />
              {b.date_relance && <small>{delai(b.date_relance)}</small>}</label>
            <label className="adm-champ"><span>Responsable du suivi</span><input {...champ('responsable')} placeholder="Nom de la personne" /></label>
          </div>
          <label className="adm-champ"><span>Prochaine action</span><input {...champ('prochaine_action')} /></label>
          <label className="adm-champ"><span>Observations</span><textarea rows={3} {...champ('observations')} /></label>
        </fieldset>

        {msg && <p className={msg === 'Enregistré.' ? 'adm-info' : 'adm-erreur'} role="status">{msg}</p>}
        <div className="adm-boutons com-pied">
          {suivi && <button type="button" className="adm-btn adm-btn--danger" onClick={supprimer} disabled={occupe}><Trash2 aria-hidden="true" /> Supprimer</button>}
          <span className="com-espace" />
          <button type="button" className="adm-btn adm-btn--clair" onClick={fermer}>Fermer</button>
          <button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Save aria-hidden="true" /> {suivi ? 'Enregistrer' : 'Créer'}</button>
        </div>

        {suivi && (
          <section className="com-bloc com-journal">
            <h3><History aria-hidden="true" /> Historique des échanges</h3>
            <div className="com-ajout">
              <input type="date" value={ech.date} onChange={(e) => setEch({ ...ech, date: e.target.value })} aria-label="Date de l’échange" />
              <select value={ech.canal} onChange={(e) => setEch({ ...ech, canal: e.target.value })} aria-label="Canal"><option value="">Canal…</option>{CANAUX.map((s) => <option key={s}>{s}</option>)}</select>
              <textarea rows={2} value={ech.note} onChange={(e) => setEch({ ...ech, note: e.target.value })} placeholder="Ce qui a été dit ou fait (ex. appel au DG, catalogue envoyé, RDV fixé…)" aria-label="Note" />
              <button type="button" className="adm-btn adm-btn--primaire" onClick={ajouterEchange} disabled={occupe}><Plus aria-hidden="true" /> Ajouter</button>
            </div>
            <p className="adm-sous">Chaque échange ajouté met à jour « Dernier contact ».</p>
            {journal === null ? <p className="adm-vide">Chargement…</p> : journal.length === 0 ? <p className="adm-vide">Aucun échange enregistré pour l’instant.</p> : (
              <ol className="com-timeline">{journal.map((x) => (
                <li key={x.id}><strong>{dateCourte(x.date)}</strong>{x.canal && <span className="adm-badge adm-badge--neutre">{x.canal}</span>}
                  <p>{x.note}</p>{x.auteur && <small>{x.auteur}</small>}</li>
              ))}</ol>
            )}
          </section>
        )}

        {voisins.length > 0 && (
          <section className="com-bloc">
            <h3>Autres contacts · {suivi!.organisation!.nom}</h3>
            <ul className="adm-liste">{voisins.map((s) => <li key={s.id}><button type="button" onClick={() => ouvrir(s.id)}>{s.contact_nom ?? 'Contact à identifier'}<small className="com-gris"> · {s.contact_fonction ?? s.statut}</small><span className={`adm-badge ${BADGE_STATUT[s.statut]}`}>{s.statut}</span></button></li>)}</ul>
          </section>
        )}
      </form>
    </div>
  );
}

export type { Alerte };
