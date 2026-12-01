import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, CheckCircle2 } from 'lucide-react';
import { rpc } from '@/lib/supabase-public';
import { useI18n } from '@/i18n';

const T = {
  fr: { titre: 'Lettre d’information', texte: 'Nouvelles sessions, COPAF et publications : quelques e-mails par an.', email: 'Votre e-mail', bouton: 'S’abonner',
    consent: 'J’accepte de recevoir la lettre d’information de CRF Perfection. Désinscription en un clic à tout moment.', politique: 'Confidentialité',
    ok: 'Merci, votre inscription est enregistrée.', erreurs: { email_invalide: 'Adresse e-mail invalide.', consentement_requis: 'Merci de cocher la case de consentement.', defaut: 'Inscription impossible pour le moment. Réessayez plus tard.' } as Record<string, string> },
  en: { titre: 'Newsletter', texte: 'New sessions, COPAF and publications: a few emails a year.', email: 'Your email', bouton: 'Subscribe',
    consent: 'I agree to receive the CRF Perfection newsletter. One-click unsubscribe at any time.', politique: 'Privacy',
    ok: 'Thank you, you are subscribed.', erreurs: { email_invalide: 'Invalid email address.', consentement_requis: 'Please tick the consent box.', defaut: 'Subscription is not possible right now. Please try again later.' } as Record<string, string> },
};

/** Inscription à la newsletter (pied de page). */
export function NewsletterForm() {
  const { lang, l } = useI18n();
  const t = T[lang];
  const [email, setEmail] = useState('');
  const [ok, setOk] = useState(false);
  const [consent, setConsent] = useState(false);
  const [piege, setPiege] = useState('');
  const [err, setErr] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr(t.erreurs.email_invalide);
    if (!consent) return setErr(t.erreurs.consentement_requis);
    setEnvoi(true);
    try { await rpc('newsletter_inscrire', { p: { email: email.trim(), consentement: true, langue: lang, site_web: piege } }); setOk(true); }
    catch (x) { setErr(t.erreurs[(x as Error).message] ?? t.erreurs.defaut); } finally { setEnvoi(false); }
  };

  if (ok) return <p className="nl-form__ok" role="status"><CheckCircle2 aria-hidden="true" /> {t.ok}</p>;
  return (
    <form className="nl-form" onSubmit={envoyer} noValidate>
      <h2 className="site-footer__title">{t.titre}</h2>
      <p className="site-footer__text">{t.texte}</p>
      <div className="nl-form__ligne">
        <label className="sr-only" htmlFor="nl-email">{t.email}</label>
        <input id="nl-email" type="email" autoComplete="email" placeholder={t.email} value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" className="btn btn--white" disabled={envoi}><Send aria-hidden="true" /> {t.bouton}</button>
      </div>
      <input type="text" name="site_web" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" value={piege} onChange={(e) => setPiege(e.target.value)} />
      <label className="nl-form__consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>{t.consent} <Link to={l('confidentialite')}>{t.politique}</Link></span></label>
      {err && <p className="nl-form__err" role="alert">{err}</p>}
    </form>
  );
}
