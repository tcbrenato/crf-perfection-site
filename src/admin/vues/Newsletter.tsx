import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Plus, Send, Save, Trash2, Download, UserMinus, UserPlus, ChevronLeft, Newspaper, FlaskConical } from 'lucide-react';
import { db, action, telechargerCsv, sessionCourante } from '../session';
import { dateCourte, dateHeure } from '../donnees';

export interface Abonne { id: number; email: string; nom: string | null; organisation: string | null; langue: 'fr' | 'en'; source: string; statut: 'actif' | 'desinscrit'; created_at: string; desinscrit_le: string | null }
export interface Campagne { id: number; sujet: string; contenu: string; langue: 'fr' | 'en'; cible: 'tous' | 'fr' | 'en'; statut: 'brouillon' | 'envoyee'; nb_destinataires: number | null; nb_echecs: number | null; envoyee_le: string | null; auteur: string | null; created_at: string }

const CIBLES = { tous: 'Tous les abonnés', fr: 'Abonnés francophones', en: 'Abonnés anglophones' };

export function Newsletter({ campagneInitiale }: { campagneInitiale?: number | null }) {
  const [onglet, setOnglet] = useState<'campagnes' | 'abonnes'>('campagnes');
  const [abonnes, setAbonnes] = useState<Abonne[]>([]);
  const [campagnes, setCampagnes] = useState<Campagne[]>([]);
  const [edition, setEdition] = useState<Campagne | null>(null);
  const [msg, setMsg] = useState('');

  const charger = useCallback(async () => {
    try {
      const [a, c] = await Promise.all([db.get<Abonne[]>('abonnes?select=*&order=created_at.desc'), db.get<Campagne[]>('campagnes?select=*&order=created_at.desc')]);
      setAbonnes(a); setCampagnes(c); return c;
    } catch (e) { setMsg((e as Error).message); return []; }
  }, []);
  useEffect(() => { charger().then((c) => { if (campagneInitiale) { const x = c.find((y) => y.id === campagneInitiale); if (x) setEdition(x); } }); }, [charger, campagneInitiale]);

  const actifs = abonnes.filter((a) => a.statut === 'actif');
  const nouvelle = async () => {
    try { const c = await db.insert<Campagne>('campagnes', { sujet: '', contenu: '', auteur: sessionCourante()?.email ?? null }); await charger(); setEdition(c); }
    catch (e) { setMsg((e as Error).message); }
  };

  if (edition) return <Editeur c={edition} abonnes={actifs} fermer={() => { setEdition(null); charger(); }} />;

  return (
    <div className="adm-pile">
      <div className="adm-kpis adm-kpis--petits">
        <div className="adm-kpi adm-kpi--navy"><strong>{actifs.length}</strong><span className="adm-kpi__label">Abonnés actifs</span><small>{actifs.filter((a) => a.langue === 'fr').length} FR · {actifs.filter((a) => a.langue === 'en').length} EN</small></div>
        <div className="adm-kpi adm-kpi--gris"><strong>{abonnes.length - actifs.length}</strong><span className="adm-kpi__label">Désinscrits</span></div>
        <div className="adm-kpi adm-kpi--succes"><strong>{campagnes.filter((c) => c.statut === 'envoyee').length}</strong><span className="adm-kpi__label">Lettres envoyées</span></div>
        <div className="adm-kpi adm-kpi--bordeaux"><strong>{campagnes.filter((c) => c.statut === 'brouillon').length}</strong><span className="adm-kpi__label">Brouillons</span></div>
      </div>
      <div className="adm-filtres adm-filtres--bas">
        <div className="adm-onglets" role="tablist" aria-label="Newsletter">
          <button type="button" role="tab" aria-selected={onglet === 'campagnes'} aria-pressed={onglet === 'campagnes'} onClick={() => setOnglet('campagnes')}>Lettres</button>
          <button type="button" role="tab" aria-selected={onglet === 'abonnes'} aria-pressed={onglet === 'abonnes'} onClick={() => setOnglet('abonnes')}>Abonnés ({abonnes.length})</button>
        </div>
        {onglet === 'campagnes' && <button type="button" className="adm-btn adm-btn--primaire" onClick={nouvelle}><Plus aria-hidden="true" /> Nouvelle lettre</button>}
      </div>
      {msg && <p className="adm-erreur" role="alert">{msg}</p>}

      {onglet === 'campagnes' ? (
        <div className="adm-table">
          <table>
            <thead><tr><th>Objet</th><th>Destinataires</th><th>Statut</th><th>Date</th></tr></thead>
            <tbody>{campagnes.map((c) => (
              <tr key={c.id} onClick={() => setEdition(c)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setEdition(c)}>
                <td><strong>{c.sujet || 'Sans objet'}</strong><small>{c.contenu.slice(0, 90)}</small></td>
                <td>{c.statut === 'envoyee' ? `${c.nb_destinataires ?? 0} envoyés${c.nb_echecs ? ` · ${c.nb_echecs} échecs` : ''}` : CIBLES[c.cible]}</td>
                <td><span className={`adm-badge adm-badge--${c.statut === 'envoyee' ? 'succes' : 'neutre'}`}>{c.statut === 'envoyee' ? 'Envoyée' : 'Brouillon'}</span></td>
                <td>{dateCourte(c.envoyee_le ?? c.created_at)}</td>
              </tr>
            ))}</tbody>
          </table>
          {!campagnes.length && <div className="adm-vide adm-vide--grand"><Newspaper aria-hidden="true" /><p>Aucune lettre. Les personnes s’inscrivent depuis le pied de page du site ; créez ici votre première lettre.</p></div>}
        </div>
      ) : <Abonnes abonnes={abonnes} actualiser={charger} />}
    </div>
  );
}

function Abonnes({ abonnes, actualiser }: { abonnes: Abonne[]; actualiser: () => Promise<unknown> }) {
  const [q, setQ] = useState('');
  const [statut, setStatut] = useState('actif');
  const [ajout, setAjout] = useState(false);
  const [f, setF] = useState({ email: '', nom: '', organisation: '', langue: 'fr' });
  const [accord, setAccord] = useState(false);
  const [msg, setMsg] = useState('');
  const liste = useMemo(() => abonnes.filter((a) => (!statut || a.statut === statut) && (!q || `${a.email} ${a.nom ?? ''} ${a.organisation ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [abonnes, q, statut]);

  const ajouter = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setMsg('Adresse e-mail invalide.');
    if (!accord) return setMsg('Cochez la case : la personne doit avoir donné son accord.');
    try {
      await db.post('abonnes', { email: f.email.trim().toLowerCase(), nom: f.nom.trim() || null, organisation: f.organisation.trim() || null, langue: f.langue, source: 'administration', consentement_at: new Date().toISOString() });
      setF({ email: '', nom: '', organisation: '', langue: 'fr' }); setAccord(false); setAjout(false); await actualiser(); setMsg('Abonné ajouté.');
    } catch { setMsg('Ajout impossible (adresse déjà présente ?).'); }
  };
  const basculer = async (a: Abonne) => {
    await db.patch(`abonnes?id=eq.${a.id}`, a.statut === 'actif' ? { statut: 'desinscrit', desinscrit_le: new Date().toISOString() } : { statut: 'actif', desinscrit_le: null });
    await actualiser();
  };
  const supprimer = async (a: Abonne) => { if (window.confirm(`Supprimer définitivement ${a.email} de la liste ?`)) { await db.del(`abonnes?id=eq.${a.id}`); await actualiser(); } };

  return (
    <div className="adm-pile">
      <div className="adm-filtres">
        <label className="adm-recherche"><Search aria-hidden="true" /><input type="search" placeholder="E-mail, nom, organisation…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
        <select aria-label="Statut" value={statut} onChange={(e) => setStatut(e.target.value)}><option value="actif">Actifs</option><option value="desinscrit">Désinscrits</option><option value="">Tous</option></select>
        <button type="button" className="adm-btn adm-btn--clair" onClick={() => setAjout(!ajout)}><UserPlus aria-hidden="true" /> Ajouter</button>
        <button type="button" className="adm-btn adm-btn--clair" disabled={!liste.length} onClick={() => telechargerCsv([['E-mail', 'Nom', 'Organisation', 'Langue', 'Statut', 'Source', 'Inscrit le'], ...liste.map((a) => [a.email, a.nom, a.organisation, a.langue.toUpperCase(), a.statut, a.source, dateCourte(a.created_at)])], `abonnes-${new Date().toISOString().slice(0, 10)}.csv`)}><Download aria-hidden="true" /> Exporter</button>
      </div>
      {ajout && (
        <form className="adm-sousform" onSubmit={ajouter} noValidate>
          <div className="adm-grille-champs">
            <label className="adm-champ"><span>E-mail *</span><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
            <label className="adm-champ"><span>Nom</span><input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} /></label>
            <label className="adm-champ"><span>Organisation</span><input value={f.organisation} onChange={(e) => setF({ ...f, organisation: e.target.value })} /></label>
            <label className="adm-champ"><span>Langue</span><select value={f.langue} onChange={(e) => setF({ ...f, langue: e.target.value })}><option value="fr">Français</option><option value="en">Anglais</option></select></label>
          </div>
          <label className="adm-case"><input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} /> Cette personne a accepté de recevoir la lettre d’information (obligatoire).</label>
          <div className="adm-boutons adm-boutons--fin"><button type="button" className="adm-btn adm-btn--clair" onClick={() => setAjout(false)}>Annuler</button><button type="submit" className="adm-btn adm-btn--primaire">Ajouter l’abonné</button></div>
        </form>
      )}
      {msg && <p className="adm-info" role="status">{msg}</p>}
      <div className="adm-table">
        <table>
          <thead><tr><th>Abonné</th><th>Langue</th><th>Inscrit le</th><th>Statut</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{liste.map((a) => (
            <tr key={a.id} className="sans-lien">
              <td><strong>{a.email}</strong><small>{[a.nom, a.organisation].filter(Boolean).join(' · ') || (a.source === 'site' ? 'Inscrit depuis le site' : 'Ajouté par l’équipe')}</small></td>
              <td>{a.langue.toUpperCase()}</td>
              <td>{dateCourte(a.created_at)}</td>
              <td><span className={`adm-badge adm-badge--${a.statut === 'actif' ? 'succes' : 'neutre'}`}>{a.statut === 'actif' ? 'Actif' : `Désinscrit${a.desinscrit_le ? ` le ${dateCourte(a.desinscrit_le)}` : ''}`}</span></td>
              <td><div className="adm-cellule-actions">
                <button type="button" className="adm-icone" title={a.statut === 'actif' ? 'Désinscrire' : 'Réactiver'} aria-label={a.statut === 'actif' ? `Désinscrire ${a.email}` : `Réactiver ${a.email}`} onClick={() => basculer(a)}>{a.statut === 'actif' ? <UserMinus /> : <UserPlus />}</button>
                <button type="button" className="adm-icone" aria-label={`Supprimer ${a.email}`} onClick={() => supprimer(a)}><Trash2 /></button>
              </div></td>
            </tr>
          ))}</tbody>
        </table>
        {!liste.length && <p className="adm-vide">Aucun abonné{statut === 'actif' ? ' actif' : ''} pour l’instant.</p>}
      </div>
    </div>
  );
}

function Editeur({ c, abonnes, fermer }: { c: Campagne; abonnes: Abonne[]; fermer: () => void }) {
  const [f, setF] = useState(c);
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const envoyee = f.statut === 'envoyee';
  const dest = abonnes.filter((a) => f.cible === 'tous' || a.langue === f.cible).length;
  const moi = sessionCourante()?.email ?? '';

  const faire = async (fn: () => Promise<unknown>, ok: string) => { setOccupe(true); setMsg(''); try { await fn(); setMsg(ok); } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); } };
  const sauver = () => db.patch(`campagnes?id=eq.${f.id}`, { sujet: f.sujet.trim(), contenu: f.contenu, langue: f.langue, cible: f.cible, updated_at: new Date().toISOString() });
  const envoyer = () => {
    if (!f.sujet.trim() || !f.contenu.trim()) return setMsg('L’objet et le texte sont obligatoires.');
    if (!window.confirm(`Envoyer « ${f.sujet} » à ${dest} abonné(s) ? L’envoi est définitif.`)) return;
    faire(async () => { await sauver(); const r = await action<{ envoyes: number; echecs: number }>({ action: 'newsletter_envoyer', id: f.id }); setF({ ...f, statut: 'envoyee', nb_destinataires: r.envoyes, nb_echecs: r.echecs, envoyee_le: new Date().toISOString() }); },
      'Lettre envoyée.');
  };

  return (
    <div className="adm-pile adm-editeur">
      <div className="adm-carte adm-editeur__tete">
        <button type="button" className="adm-btn adm-btn--clair" onClick={fermer}><ChevronLeft aria-hidden="true" /> Toutes les lettres</button>
        <div><h2>{f.sujet || 'Nouvelle lettre'}</h2><p className="adm-sous">{envoyee ? `Envoyée le ${dateHeure(f.envoyee_le!)} à ${f.nb_destinataires} abonné(s)` : `Brouillon · ${dest} destinataire(s) actuellement`}</p></div>
        <span className={`adm-badge adm-badge--${envoyee ? 'succes' : 'neutre'}`}>{envoyee ? 'Envoyée' : 'Brouillon'}</span>
      </div>
      <div className="adm-grille-edit">
        <section className="adm-carte">
          <label className="adm-champ"><span>Objet</span><input value={f.sujet} disabled={envoyee} onChange={(e) => setF({ ...f, sujet: e.target.value })} maxLength={200} /></label>
          <label className="adm-champ"><span>Texte de la lettre</span>
            <textarea rows={16} value={f.contenu} disabled={envoyee} onChange={(e) => setF({ ...f, contenu: e.target.value })} placeholder={'Bonjour,\n\nNous avons le plaisir de vous annoncer…\n\nLes adresses web (https://…) deviennent des liens cliquables.'} /></label>
          <p className="adm-sous">L’e-mail reprend l’en-tête et le pied CRF Perfection, un bouton vers le catalogue et un lien de désinscription personnel.</p>
        </section>
        <aside className="adm-pile adm-editeur__cote">
          <section className="adm-carte">
            <h2>Envoi</h2>
            <label className="adm-champ"><span>Destinataires</span><select value={f.cible} disabled={envoyee} onChange={(e) => setF({ ...f, cible: e.target.value as Campagne['cible'] })}>{Object.entries(CIBLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="adm-champ"><span>Langue du gabarit</span><select value={f.langue} disabled={envoyee} onChange={(e) => setF({ ...f, langue: e.target.value as 'fr' | 'en' })}><option value="fr">Français</option><option value="en">Anglais</option></select></label>
            {!envoyee && <div className="adm-boutons adm-boutons--col">
              <button type="button" className="adm-btn adm-btn--clair" disabled={occupe} onClick={() => faire(sauver, 'Brouillon enregistré.')}><Save aria-hidden="true" /> Enregistrer</button>
              <button type="button" className="adm-btn adm-btn--clair" disabled={occupe || !moi} onClick={() => faire(async () => { await sauver(); await action({ action: 'newsletter_envoyer', id: f.id, test: moi }); }, `Test envoyé à ${moi}.`)}><FlaskConical aria-hidden="true" /> M’envoyer un test</button>
              <button type="button" className="adm-btn adm-btn--primaire" disabled={occupe || !dest} onClick={envoyer}><Send aria-hidden="true" /> Envoyer à {dest} abonné(s)</button>
              <button type="button" className="adm-btn adm-btn--danger" disabled={occupe} onClick={() => window.confirm('Supprimer ce brouillon ?') && faire(async () => { await db.del(`campagnes?id=eq.${f.id}`); fermer(); }, '')}><Trash2 aria-hidden="true" /> Supprimer</button>
            </div>}
            {msg && <p className="adm-info" role="status">{msg}</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
