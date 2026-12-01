import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Trash2, Send, ShieldCheck, User } from 'lucide-react';
import { action } from '../session';
import { dateCourte, ilYa, type Membre } from '../donnees';

const ROLES = {
  administrateur: { label: 'Administrateur', desc: 'Tout le panneau, y compris la gestion de l’équipe.' },
  equipe: { label: 'Équipe', desc: 'Tout le panneau, sauf ajouter, modifier ou retirer des membres.' },
};

export function Equipe({ chef }: { chef: boolean }) {
  const [membres, setMembres] = useState<Membre[]>([]);
  const [moi, setMoi] = useState('');
  const [charge, setCharge] = useState(false);
  const [msg, setMsg] = useState('');
  const [f, setF] = useState({ email: '', nom: '', role: 'equipe' as Membre['role'] });
  const [occupe, setOccupe] = useState(false);

  const charger = useCallback(async () => {
    try { const r = await action<{ membres: Membre[]; moi: string }>({ action: 'equipe_liste' }); setMembres(r.membres); setMoi(r.moi); setCharge(true); } catch (e) { setMsg((e as Error).message); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const faire = async (fn: () => Promise<unknown>, ok: string) => {
    setOccupe(true); setMsg('');
    try { await fn(); await charger(); setMsg(ok); } catch (e) { setMsg((e as Error).message); } finally { setOccupe(false); }
  };
  const inviter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setMsg('Adresse e-mail invalide.');
    faire(async () => { await action({ action: 'equipe_inviter', ...f, email: f.email.trim() }); setF({ email: '', nom: '', role: 'equipe' }); },
      `Invitation envoyée à ${f.email.trim()}. La personne choisit son mot de passe depuis le lien reçu.`);
  };

  return (
    <div className="adm-pile">
      {chef ? (
        <form className="adm-carte" onSubmit={inviter} noValidate>
          <h2><UserPlus aria-hidden="true" /> Ajouter un membre</h2>
          <p className="adm-sous">La personne reçoit un e-mail aux couleurs CRF Perfection avec un lien pour choisir son mot de passe.</p>
          <div className="adm-grille-champs">
            <label className="adm-champ"><span>Nom</span><input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} placeholder="Prénom Nom" /></label>
            <label className="adm-champ"><span>E-mail *</span><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
            <label className="adm-champ"><span>Rôle</span><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Membre['role'] })}>
              {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}</select></label>
          </div>
          <p className="adm-sous">{ROLES[f.role].desc}</p>
          <div className="adm-boutons adm-boutons--fin"><button type="submit" className="adm-btn adm-btn--primaire" disabled={occupe}><Send aria-hidden="true" /> Envoyer l’invitation</button></div>
        </form>
      ) : <p className="adm-carte adm-sous">Votre rôle « Équipe » permet de consulter la liste des membres. Seul un administrateur peut la modifier.</p>}

      {msg && <p className="adm-info" role="status">{msg}</p>}

      <div className="adm-table">
        <table>
          <thead><tr><th>Membre</th><th>Rôle</th><th>Ajouté le</th><th>Dernière connexion</th>{chef && <th><span className="sr-only">Actions</span></th>}</tr></thead>
          <tbody>{membres.map((m) => {
            const soi = m.user_id === moi;
            return (
              <tr key={m.user_id} className="sans-lien">
                <td><strong>{m.nom || m.email}{soi && ' (vous)'}</strong>{m.nom && <small>{m.email}</small>}</td>
                <td>{chef && !soi ? (
                  <select aria-label={`Rôle de ${m.email}`} value={m.role} disabled={occupe} onChange={(e) => faire(() => action({ action: 'equipe_role', user_id: m.user_id, email: m.email, role: e.target.value }), 'Rôle mis à jour.')}>
                    {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}
                  </select>
                ) : <span className="adm-role">{m.role === 'administrateur' ? <ShieldCheck aria-hidden="true" /> : <User aria-hidden="true" />} {ROLES[m.role]?.label ?? m.role}</span>}</td>
                <td>{dateCourte(m.created_at)}</td>
                <td>{m.derniere_connexion ? <>{dateCourte(m.derniere_connexion)}<small>{ilYa(m.derniere_connexion)}</small></> : <span className="adm-badge adm-badge--attente">Jamais connecté</span>}</td>
                {chef && <td>{!soi && <div className="adm-cellule-actions">
                  <button type="button" className="adm-btn adm-btn--clair" disabled={occupe} onClick={() => faire(() => action({ action: 'equipe_renvoyer', user_id: m.user_id }), `Nouveau lien envoyé à ${m.email}.`)}><Send aria-hidden="true" /> Renvoyer un lien</button>
                  <button type="button" className="adm-icone" aria-label={`Retirer ${m.email}`} disabled={occupe} onClick={() => window.confirm(`Retirer ${m.email} de l’équipe ? Son compte de connexion sera supprimé.`) && faire(() => action({ action: 'equipe_retirer', user_id: m.user_id }), `${m.email} a été retiré(e) de l’équipe.`)}><Trash2 /></button>
                </div>}</td>}
              </tr>
            );
          })}</tbody>
        </table>
        {!charge && !msg && <p className="adm-vide">Chargement…</p>}
      </div>
    </div>
  );
}
