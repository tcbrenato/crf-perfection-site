import { useState } from 'react';
import { X, Send } from 'lucide-react';
import { action } from '../session';

/** Fenêtre d'envoi d'un e-mail mis en forme (aux couleurs CRF Perfection). */
export function Composer({ titre, a, sujet: s0, message: m0, cible, pdfDe, proformaDe, proformaNumero, langue = 'fr', fermer, apres }: {
  titre: string; a: string[]; sujet: string; message: string; cible?: string; pdfDe?: number; proformaDe?: number; proformaNumero?: string; langue?: 'fr' | 'en';
  fermer: () => void; apres?: () => Promise<void> | void;
}) {
  const [sujet, setSujet] = useState(s0);
  const [message, setMessage] = useState(m0);
  const [pdf, setPdf] = useState(false);
  const [pf, setPf] = useState(!!proformaDe);
  const [envoi, setEnvoi] = useState(false);
  const [err, setErr] = useState('');

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sujet.trim() || !message.trim()) return setErr('L’objet et le message sont obligatoires.');
    setEnvoi(true); setErr('');
    try {
      await action({ action: 'email', to: a, sujet, message, cible, langue, ...(pf && proformaDe ? { joindre_proforma: proformaDe } : pdf && pdfDe ? { joindre_pdf_de: pdfDe } : {}) });
      await apres?.(); fermer();
    } catch (x) { setErr((x as Error).message); } finally { setEnvoi(false); }
  };

  return (
    <div className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="composer-t" onKeyDown={(e) => e.key === 'Escape' && fermer()}>
      <form className="adm-modal__carte" onSubmit={envoyer}>
        <div className="adm-modal__tete"><h2 id="composer-t">{titre}</h2><button type="button" className="adm-icone" onClick={fermer} aria-label="Fermer"><X /></button></div>
        <p className="adm-sous">À : {a.length > 3 ? `${a.slice(0, 3).join(', ')} et ${a.length - 3} autre(s)` : a.join(', ')}</p>
        <label className="adm-champ"><span>Objet</span><input value={sujet} onChange={(e) => setSujet(e.target.value)} /></label>
        <label className="adm-champ"><span>Message</span><textarea rows={10} value={message} onChange={(e) => setMessage(e.target.value)} autoFocus /></label>
        {proformaDe && <label className="adm-case"><input type="checkbox" checked={pf} onChange={(e) => setPf(e.target.checked)} /> Joindre la proforma {proformaNumero} (PDF)</label>}
        {pdfDe && !proformaDe && <label className="adm-case"><input type="checkbox" checked={pdf} onChange={(e) => setPdf(e.target.checked)} /> Joindre le PDF récapitulatif de la demande</label>}
        <p className="adm-sous">L’e-mail part depuis contact@crfperfection.pro, avec l’en-tête et la signature CRF Perfection. Les réponses arrivent dans la boîte contact@crfperfection.pro.</p>
        {err && <p className="adm-erreur" role="alert">{err}</p>}
        <div className="adm-boutons adm-boutons--fin">
          <button type="button" className="adm-btn adm-btn--clair" onClick={fermer}>Annuler</button>
          <button type="submit" className="adm-btn adm-btn--primaire" disabled={envoi}><Send aria-hidden="true" /> {envoi ? 'Envoi…' : 'Envoyer'}</button>
        </div>
      </form>
    </div>
  );
}
