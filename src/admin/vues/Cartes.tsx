import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff, ExternalLink, Upload, X, Save } from 'lucide-react';
import { db, stockage } from '../session';
import { SLUGS_RESERVES, FORMAT_SLUG, initiales, type Membre } from '@/cartes/membres';

const photos = stockage('cartes');
type Brouillon = Omit<Membre, 'id' | 'activites' | 'activites_en'> & { id?: string; activitesTexte: string; activitesEnTexte: string };
const VIDE: Brouillon = { slug: '', nom: '', fonction: '', presentation: '', activitesTexte: '', telephone: '', whatsapp: '', email: '', linkedin: '', facebook: '', localisation: '', photo_url: null, publie: false, ordre: 0, fonction_en: '', presentation_en: '', activitesEnTexte: '', localisation_en: '' };
const CHAMPS: [keyof Brouillon, string, string?][] = [
  ['telephone', 'Téléphone (plusieurs : séparez par |)', '+229 … | +212 …'], ['whatsapp', 'WhatsApp (le premier numéro est utilisé)', '+229 …'], ['email', 'E-mail'],
  ['linkedin', 'LinkedIn (adresse complète)', 'https://www.linkedin.com/in/…'], ['facebook', 'Facebook (adresse complète)', 'https://www.facebook.com/…'], ['localisation', 'Localisation', 'Ville, pays'],
];
const nul = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);

/** Ce qui manque pour qu'une carte soit utile une fois publiée. */
const manques = (m: Membre) => [!m.fonction && 'fonction', !m.telephone && !m.whatsapp && !m.email && 'coordonnées'].filter(Boolean) as string[];

async function reduire(f: File): Promise<Blob> {
  const img = await createImageBitmap(f);
  const cote = Math.min(img.width, img.height);
  const c = Object.assign(document.createElement('canvas'), { width: 640, height: 640 });
  c.getContext('2d')!.drawImage(img, (img.width - cote) / 2, (img.height - cote) / 2, cote, cote, 0, 0, 640, 640);
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('Image illisible.'))), 'image/jpeg', 0.86));
}

export function Cartes() {
  const [liste, setListe] = useState<Membre[] | null>(null);
  const [b, setB] = useState<Brouillon | null>(null);
  const [msg, setMsg] = useState('');
  const [occupe, setOccupe] = useState(false);

  const charger = useCallback(async () => {
    try { setListe(await db.get<Membre[]>('members?select=*&order=ordre.asc,nom.asc')); } catch (e) { setMsg((e as Error).message); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const faire = async (fn: () => Promise<unknown>, ok: string) => {
    setOccupe(true); setMsg('');
    try { await fn(); await charger(); setMsg(ok); return true; } catch (e) { setMsg((e as Error).message); return false; } finally { setOccupe(false); }
  };

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault(); if (!b) return;
    const slug = b.slug.trim().toLowerCase();
    if (!b.id) {
      if (!FORMAT_SLUG.test(slug) || slug.length < 2 || slug.length > 40) return setMsg('Adresse invalide : lettres minuscules sans accent, chiffres et tirets (ex. « jean-dupont »).');
      if (SLUGS_RESERVES.includes(slug)) return setMsg(`« ${slug} » est réservé à une page du site. Choisissez une autre adresse.`);
      if (liste?.some((m) => m.slug === slug)) return setMsg(`L’adresse « ${slug} » est déjà utilisée par une autre carte.`);
    }
    if (!b.nom.trim()) return setMsg('Le nom est obligatoire.');
    if (b.email && !/^\S+@\S+\.\S+$/.test(b.email.trim())) return setMsg('Adresse e-mail invalide.');
    for (const k of ['linkedin', 'facebook'] as const) if (nul(b[k]) && !/^https:\/\//.test(b[k]!.trim())) return setMsg(`L’adresse ${k === 'linkedin' ? 'LinkedIn' : 'Facebook'} doit commencer par https://`);
    const corps = {
      nom: b.nom.trim(), fonction: nul(b.fonction), presentation: nul(b.presentation),
      activites: b.activitesTexte.split('\n').map((s) => s.trim()).filter(Boolean),
      telephone: nul(b.telephone), whatsapp: nul(b.whatsapp), email: nul(b.email), linkedin: nul(b.linkedin), facebook: nul(b.facebook),
      localisation: nul(b.localisation), photo_url: b.photo_url,
      fonction_en: nul(b.fonction_en), presentation_en: nul(b.presentation_en), localisation_en: nul(b.localisation_en),
      activites_en: b.activitesEnTexte.split('\n').map((s) => s.trim()).filter(Boolean), publie: b.publie, ordre: Number(b.ordre) || 0,
    };
    const ok = await faire(() => (b.id ? db.patch(`members?id=eq.${b.id}`, corps) : db.post('members', { ...corps, slug })), b.id ? 'Carte enregistrée.' : `Carte « ${slug} » créée.`);
    if (ok) setB(null);
  };

  const envoyerPhoto = async (f: File | undefined) => {
    if (!f || !b) return;
    const slug = b.slug.trim().toLowerCase();
    if (!FORMAT_SLUG.test(slug)) return setMsg('Saisissez d’abord l’adresse de la carte.');
    setOccupe(true); setMsg('');
    try {
      const chemin = `${slug}-${Date.now()}.jpg`;
      await photos.envoyer(chemin, await reduire(f), 'image/jpeg');
      setB({ ...b, photo_url: photos.urlPublique(chemin) });
      setMsg('Photo prête : cliquez sur « Enregistrer » pour la garder.');
    } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); }
  };

  const supprimer = (m: Membre) => {
    if (!window.confirm(`Supprimer définitivement la carte de ${m.nom} (crfperfection.pro/${m.slug}) ? Le lien et le QR code ne fonctionneront plus.`)) return;
    faire(async () => {
      await db.del(`members?id=eq.${m.id}`);
      const f = m.photo_url?.split('/cartes/')[1]; if (f) await photos.supprimer(f);
    }, `Carte de ${m.nom} supprimée.`);
  };

  const editer = (m: Membre) => { setMsg(''); setB({ ...m, activitesTexte: m.activites.join('\n'), activitesEnTexte: (m.activites_en ?? []).join('\n') }); window.scrollTo(0, 0); };

  if (b) {
    const champ = (k: keyof Brouillon) => ({ value: (b[k] as string | null) ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setB({ ...b, [k]: e.target.value }) });
    return (
      <form className="adm-pile" onSubmit={enregistrer} noValidate>
        <div className="adm-carte">
          <h2>{b.id ? `Modifier la carte de ${b.nom}` : 'Nouvelle carte'}</h2>
          <div className="adm-grille-champs">
            <label className="adm-champ"><span>Adresse de la carte *</span>
              <input value={b.slug} readOnly={!!b.id} disabled={!!b.id} onChange={(e) => setB({ ...b, slug: e.target.value.toLowerCase() })} placeholder="ex. jean-dupont" autoCapitalize="off" spellCheck={false} />
              <small>{b.id ? 'L’adresse ne peut plus être modifiée.' : 'Non modifiable après création.'} crfperfection.pro/{b.slug || '…'}</small></label>
            <label className="adm-champ"><span>Nom complet *</span><input {...champ('nom')} /></label>
            <label className="adm-champ"><span>Fonction</span><input {...champ('fonction')} /></label>
            <label className="adm-champ"><span>Ordre d’affichage</span><input type="number" value={b.ordre} onChange={(e) => setB({ ...b, ordre: Number(e.target.value) })} /></label>
          </div>
          <label className="adm-champ"><span>Phrase de présentation</span><textarea rows={3} {...champ('presentation')} /></label>
          <label className="adm-champ"><span>Ce que je fais concrètement (une ligne par élément)</span><textarea rows={5} {...champ('activitesTexte')} /></label>
          <div className="adm-grille-champs">
            {CHAMPS.map(([k, label, ph]) => <label key={k} className="adm-champ"><span>{label}</span><input {...champ(k)} placeholder={ph} type={k === 'email' ? 'email' : 'text'} /></label>)}
          </div>
          <fieldset className="adm-carte-en">
            <legend>Version anglaise (bouton FR / EN de la carte)</legend>
            <p className="adm-sous">Si un champ reste vide, la carte en anglais affiche le texte français.</p>
            <div className="adm-grille-champs">
              <label className="adm-champ"><span>Fonction (anglais)</span><input {...champ('fonction_en')} /></label>
              <label className="adm-champ"><span>Localisation (anglais)</span><input {...champ('localisation_en')} /></label>
            </div>
            <label className="adm-champ"><span>Phrase de présentation (anglais)</span><textarea rows={3} {...champ('presentation_en')} /></label>
            <label className="adm-champ"><span>What I actually do (une ligne par élément)</span><textarea rows={5} {...champ('activitesEnTexte')} /></label>
          </fieldset>
          <div className="adm-champ"><span>Photo</span>
            <div className="adm-carte-photo">
              {b.photo_url ? <img src={b.photo_url} alt="" width="72" height="72" /> : <div className="adm-carte-mono">{initiales(b.nom || '?')}</div>}
              <label className="adm-btn adm-btn--clair"><Upload aria-hidden="true" /> {b.photo_url ? 'Changer' : 'Ajouter une photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => envoyerPhoto(e.target.files?.[0])} /></label>
              {b.photo_url && <button type="button" className="adm-btn adm-btn--danger" onClick={() => setB({ ...b, photo_url: null })}><X aria-hidden="true" /> Retirer (monogramme)</button>}
            </div>
            <small>Sans photo, la carte affiche les initiales.</small>
          </div>
          <label className="adm-case"><input type="checkbox" checked={b.publie} onChange={(e) => setB({ ...b, publie: e.target.checked })} /> Carte publiée (visible par tous à son adresse)</label>
          {msg && <p className="adm-info" role="status">{msg}</p>}
          <div className="adm-boutons adm-boutons--fin">
            <button type="button" className="adm-btn adm-btn--clair" onClick={() => { setB(null); setMsg(''); }}>Annuler</button>
            <button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Save aria-hidden="true" /> Enregistrer</button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="adm-pile">
      <div className="adm-boutons">
        <button type="button" className="adm-btn adm-btn--primaire" onClick={() => { setMsg(''); setB({ ...VIDE, ordre: (liste?.length ?? 0) + 1 }); }}><Plus aria-hidden="true" /> Nouvelle carte</button>
      </div>
      {msg && <p className="adm-info" role="status">{msg}</p>}
      <div className="adm-table">
        <table>
          <thead><tr><th>Carte</th><th>Adresse</th><th>État</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{(liste ?? []).map((m) => {
            const manque = manques(m);
            return (
              <tr key={m.id} className="sans-lien">
                <td><strong>{m.nom}</strong><small>{m.fonction || 'Fonction à compléter'}</small></td>
                <td><a href={`/${m.slug}`} target="_blank" rel="noopener noreferrer">/{m.slug} <ExternalLink size={13} aria-hidden="true" /></a></td>
                <td>{m.publie ? <span className="adm-badge adm-badge--succes">Publiée</span> : <span className="adm-badge adm-badge--neutre">Masquée</span>}
                  {manque.length > 0 && <small>À compléter : {manque.join(', ')}</small>}</td>
                <td><div className="adm-cellule-actions">
                  <button type="button" className="adm-btn adm-btn--clair" onClick={() => editer(m)}><Pencil aria-hidden="true" /> Modifier</button>
                  <button type="button" className="adm-btn adm-btn--clair" disabled={occupe}
                    onClick={() => { if (!m.publie && manque.length && !window.confirm(`Il manque : ${manque.join(', ')}. Publier quand même ?`)) return; faire(() => db.patch(`members?id=eq.${m.id}`, { publie: !m.publie }), m.publie ? `Carte de ${m.nom} masquée.` : `Carte de ${m.nom} publiée : crfperfection.pro/${m.slug}`); }}>
                    {m.publie ? <><EyeOff aria-hidden="true" /> Masquer</> : <><Eye aria-hidden="true" /> Publier</>}</button>
                  <button type="button" className="adm-icone" aria-label={`Supprimer la carte de ${m.nom}`} disabled={occupe} onClick={() => supprimer(m)}><Trash2 /></button>
                </div></td>
              </tr>
            );
          })}</tbody>
        </table>
        {!liste && !msg && <p className="adm-vide">Chargement…</p>}
        {liste?.length === 0 && <p className="adm-vide">Aucune carte pour l’instant.</p>}
      </div>
    </div>
  );
}
