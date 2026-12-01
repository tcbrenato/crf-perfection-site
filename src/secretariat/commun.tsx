/** Outils communs de l'espace secrétariat (courrier départ et arrivée). */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Paperclip, Upload, Eye, Download, Trash2, MessageSquarePlus } from 'lucide-react';
import { db, fichiers, sessionCourante } from '@/admin/session';
import { dateHeure } from '@/admin/donnees';
import type { Courrier } from '@/admin/courrier/modele';

export type Sens = 'depart' | 'arrivee';
export type Ligne = Courrier & { id: number; annee: number; statut: NonNullable<Courrier['statut']>; sens: Sens; created_at: string; updated_at: string };

export const STATUTS_DEPART = {
  brouillon: { label: 'Brouillon', ton: 'neutre' }, finalise: { label: 'Finalisé', ton: 'info' },
  envoye: { label: 'Envoyé', ton: 'succes' }, archive: { label: 'Archivé', ton: 'attente' },
} as const;
export const STATUTS_ARRIVEE = {
  a_traiter: { label: 'À traiter', ton: 'alerte' }, en_cours: { label: 'En cours', ton: 'info' },
  traite: { label: 'Traité', ton: 'succes' }, classe: { label: 'Classé', ton: 'attente' },
} as const;
export const statutCourrier = (s: string) =>
  (STATUTS_DEPART as Record<string, { label: string; ton: string }>)[s] ?? (STATUTS_ARRIVEE as Record<string, { label: string; ton: string }>)[s] ?? { label: s, ton: 'neutre' };

export const aujourdhui = () => new Date().toISOString().slice(0, 10);
/** Courrier arrivée non traité dont l'échéance de réponse est dépassée. */
export const enRetard = (c: Ligne) => c.sens === 'arrivee' && !!c.echeance && c.echeance < aujourdhui() && (c.statut === 'a_traiter' || c.statut === 'en_cours');
export const echeanceProche = (c: Ligne) => c.sens === 'arrivee' && !!c.echeance && c.echeance >= aujourdhui() && (Date.parse(c.echeance) - Date.now()) / 86_400_000 <= 3 && (c.statut === 'a_traiter' || c.statut === 'en_cours');

export const chargerCourriers = () => db.get<Ligne[]>('courriers?select=*&order=created_at.desc');

export function telecharger(blob: Blob, nom: string) {
  const u = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: u, download: nom }).click();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
}

/** Liste des dossiers déjà utilisés (pour la saisie assistée). */
export function Dossiers({ id, liste }: { id: string; liste: Ligne[] }) {
  const d = [...new Set(liste.map((c) => c.dossier?.trim()).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'fr'));
  return <datalist id={id}>{d.map((x) => <option key={x} value={x} />)}</datalist>;
}

/** Pièce scannée jointe à un courrier (original reçu, copie signée…). */
export function PieceJointe({ c, apres, libelle }: { c: Ligne; apres: (x: Partial<Courrier>) => Promise<void> | void; libelle: string }) {
  const entree = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);
  const envoyer = async (f: File | undefined) => {
    if (!f) return;
    setOccupe(true); setMsg('');
    try {
      const ext = (f.name.split('.').pop() ?? 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
      const chemin = `${c.annee}/${c.sens}/${c.id}-${Date.now()}.${ext}`;
      await fichiers.envoyer(chemin, f);
      if (c.fichier_path) await fichiers.supprimer(c.fichier_path);
      await db.patch(`courriers?id=eq.${c.id}`, { fichier_path: chemin, fichier_nom: f.name.slice(0, 160), updated_at: new Date().toISOString() });
      await apres({ fichier_path: chemin, fichier_nom: f.name });
      setMsg('Fichier joint.');
    } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); if (entree.current) entree.current.value = ''; }
  };
  const ouvrir = async (dl: boolean) => {
    try {
      const b = await fichiers.lire(c.fichier_path!);
      if (dl) telecharger(b, c.fichier_nom || 'piece');
      else { const u = URL.createObjectURL(b); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60_000); }
    } catch (e) { setMsg((e as Error).message); }
  };
  const retirer = async () => {
    if (!window.confirm('Retirer le fichier joint ?')) return;
    await fichiers.supprimer(c.fichier_path!);
    await db.patch(`courriers?id=eq.${c.id}`, { fichier_path: null, fichier_nom: null, updated_at: new Date().toISOString() });
    await apres({ fichier_path: null, fichier_nom: null });
  };
  return (
    <div className="sec-piece">
      <p className="sec-piece__titre"><Paperclip aria-hidden="true" /> {libelle}</p>
      {c.fichier_path ? (
        <div className="adm-boutons">
          <span className="sec-piece__nom" title={c.fichier_nom ?? ''}>{c.fichier_nom}</span>
          <button type="button" className="adm-btn adm-btn--clair" onClick={() => ouvrir(false)}><Eye aria-hidden="true" /> Voir</button>
          <button type="button" className="adm-icone" aria-label="Télécharger" onClick={() => ouvrir(true)}><Download /></button>
          <button type="button" className="adm-icone" aria-label="Retirer le fichier" onClick={retirer}><Trash2 /></button>
        </div>
      ) : <p className="adm-sous">Aucun fichier. PDF, image ou Word, 15 Mo maximum.</p>}
      <input ref={entree} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" hidden onChange={(e) => envoyer(e.target.files?.[0])} />
      <button type="button" className="adm-btn adm-btn--clair" disabled={occupe} onClick={() => entree.current?.click()}><Upload aria-hidden="true" /> {occupe ? 'Envoi…' : c.fichier_path ? 'Remplacer le fichier' : 'Joindre un fichier scanné'}</button>
      {msg && <p className="adm-info" role="status">{msg}</p>}
    </div>
  );
}

/** Historique et notes de suivi d'un courrier. */
export function Suivi({ id, version }: { id: number; version?: string }) {
  const [lignes, setLignes] = useState<{ id: number; auteur: string | null; texte: string; created_at: string }[]>([]);
  const [note, setNote] = useState('');
  const charger = useCallback(async () => { try { setLignes(await db.get(`courrier_suivi?select=*&courrier_id=eq.${id}&order=created_at.desc`)); } catch { /* ignore */ } }, [id]);
  useEffect(() => { charger(); }, [charger, version]);
  const ajouter = async (e: React.FormEvent) => {
    e.preventDefault(); if (!note.trim()) return;
    await db.post('courrier_suivi', { courrier_id: id, texte: note.trim(), auteur: sessionCourante()?.email ?? null });
    setNote(''); charger();
  };
  const qui = (a: string | null) => (a === 'secretariat@crfperfection.pro' ? 'Secrétariat' : a ?? '');
  return (
    <section className="adm-carte">
      <h2>Suivi</h2>
      <form onSubmit={ajouter} className="adm-note-form">
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. : transmis au DG le 3 déc. ; réponse attendue du service RH." aria-label="Ajouter une note de suivi" />
        <button type="submit" className="adm-btn adm-btn--primaire" disabled={!note.trim()}><MessageSquarePlus aria-hidden="true" /> Ajouter</button>
      </form>
      {lignes.length === 0 ? <p className="adm-vide">Aucun événement.</p> : (
        <ul className="adm-fil">{lignes.map((l) => <li key={l.id}><strong>{l.texte.replace(/\b(a_traiter|en_cours|traite|classe|brouillon|finalise|envoye|archive)\b/g, (k) => statutCourrier(k).label)}</strong><span>{qui(l.auteur)} · {dateHeure(l.created_at)}</span></li>)}</ul>
      )}
    </section>
  );
}
