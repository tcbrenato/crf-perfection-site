import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, Smartphone, LogOut, Copy, Check } from 'lucide-react';
import { Seo } from '@/lib/head';
import { mfaInscrire, mfaValider } from '@/admin/session';

/**
 * Double vérification :
 *  - mode « code » : le compte a déjà un téléphone, on demande le code à 6 chiffres ;
 *  - mode « inscrire » : on ajoute un téléphone (QR code à scanner), puis on valide un premier code.
 */
export function DoubleVerification({ mode, facteur, obligatoire = false, onOk, quitter, enCarte = false }: {
  mode: 'code' | 'inscrire'; facteur?: string | null; obligatoire?: boolean; onOk: () => void; quitter: () => void; enCarte?: boolean;
}) {
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [nouveau, setNouveau] = useState<{ id: string; qr: string; cle: string } | null>(null);
  const [copie, setCopie] = useState(false);

  useEffect(() => {
    if (mode === 'inscrire') mfaInscrire().then(setNouveau).catch((e) => setErr((e as Error).message));
  }, [mode]);

  const id = mode === 'code' ? facteur : nouveau?.id;
  const valider = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    const c = code.replace(/\D/g, '');
    if (c.length !== 6 || !id) return setErr('Saisissez les 6 chiffres affichés dans l’application.');
    setEnvoi(true);
    try { await mfaValider(id, c); onOk(); } catch (x) { setErr((x as Error).message); setCode(''); } finally { setEnvoi(false); }
  };
  const copier = () => { if (nouveau) navigator.clipboard?.writeText(nouveau.cle).then(() => { setCopie(true); setTimeout(() => setCopie(false), 1500); }).catch(() => {}); };

  const corps = (
    <form className="adm-login__carte mfa" onSubmit={valider} noValidate>
      <div className="adm-login__haut"><img src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="574" height="87" /><span>Sécurité</span></div>
      <div className="adm-login__corps">
        <h1 className="ptl-choix__titre"><ShieldCheck aria-hidden="true" /> Double vérification</h1>
        {mode === 'code' ? (
          <p className="adm-sous">Ouvrez votre application d’authentification et saisissez le code à 6 chiffres affiché pour <strong>CRF Perfection</strong>.</p>
        ) : (
          <>
            <p className="adm-sous">{obligatoire
              ? 'Votre compte a des droits étendus : il doit être protégé par un code sur votre téléphone, en plus du mot de passe. Cela se fait une seule fois.'
              : 'Protégez votre compte par un code sur votre téléphone, en plus du mot de passe.'}</p>
            <ol className="mfa-etapes">
              <li><Smartphone aria-hidden="true" /> <span>Installez <strong>Google Authenticator</strong> ou <strong>Microsoft Authenticator</strong> sur votre téléphone (gratuit).</span></li>
              <li><span>Dans l’application, touchez <strong>+</strong> puis <strong>Scanner un code QR</strong>, et visez ce code :</span></li>
            </ol>
            {nouveau ? (
              <div className="mfa-qr">
                <img src={nouveau.qr} alt="Code QR à scanner avec l’application d’authentification" width="190" height="190" />
                <p className="adm-sous">Impossible de scanner ? Choisissez « Saisir une clé » et tapez :</p>
                <button type="button" className="mfa-cle" onClick={copier} title="Copier la clé">
                  <code>{nouveau.cle.replace(/(.{4})/g, '$1 ').trim()}</code>{copie ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                </button>
              </div>
            ) : !err && <p className="adm-vide">Préparation…</p>}
            <p className="adm-sous mfa-etape3">Saisissez enfin le code à 6 chiffres que l’application affiche :</p>
          </>
        )}
        <label className="adm-champ"><span>Code à 6 chiffres</span>
          <input className="mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={7} value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))} autoFocus={mode === 'code'} placeholder="123 456" />
        </label>
        {err && <p className="adm-erreur" role="alert">{err}</p>}
        <button type="submit" className="adm-btn adm-btn--primaire adm-btn--large" disabled={envoi || (mode === 'inscrire' && !nouveau)}>
          {envoi ? 'Vérification…' : mode === 'code' ? 'Valider' : 'Activer la double vérification'}
        </button>
        {mode === 'code' && <p className="adm-sous">Téléphone perdu ou changé ? Demandez à la Direction du Numérique de réinitialiser votre double vérification.</p>}
        <button type="button" className="adm-lien" onClick={quitter}>{enCarte ? 'Fermer' : <><LogOut aria-hidden="true" /> Se déconnecter</>}</button>
      </div>
    </form>
  );
  if (enCarte) return <div className="adm-modal" role="dialog" aria-modal="true" aria-label="Double vérification">{corps}</div>;
  return <div className="adm-login"><Seo path="/espace" title="Portail" description="Espace réservé." noindex />{corps}</div>;
}
