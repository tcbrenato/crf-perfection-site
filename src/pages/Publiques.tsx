import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Send } from 'lucide-react';
import { Seo } from '@/lib/head';
import { rpc } from '@/lib/supabase-public';

const param = (k: string) => (typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get(k) ?? '');

/* — Désinscription de la newsletter (lien présent dans chaque envoi) — */
export function Desinscription() {
  const [etat, setEtat] = useState<'attente' | 'ok' | 'erreur'>('attente');
  useEffect(() => {
    const t = param('t');
    if (!/^[0-9a-f-]{36}$/i.test(t)) { setEtat('erreur'); return; }
    rpc('newsletter_desinscrire', { p_jeton: t }).then(() => setEtat('ok')).catch(() => setEtat('erreur'));
  }, []);
  return (
    <section className="section section--light page-simple">
      <Seo path="/newsletter/desinscription" title="Désinscription" description="Désinscription de la lettre d’information CRF Perfection." noindex />
      <div className="container box box--narrow page-simple__carte">
        {etat === 'attente' && <p>Un instant… / One moment…</p>}
        {etat === 'ok' && <>
          <CheckCircle2 className="page-simple__icone" aria-hidden="true" />
          <h1 className="h3">Vous êtes désinscrit(e)</h1>
          <p>Vous ne recevrez plus la lettre d’information de CRF Perfection. Vous pouvez vous réinscrire à tout moment depuis le bas de chaque page du site.</p>
          <p className="muted" lang="en">You have been unsubscribed from the CRF Perfection newsletter.</p>
        </>}
        {etat === 'erreur' && <>
          <AlertCircle className="page-simple__icone" aria-hidden="true" />
          <h1 className="h3">Lien invalide</h1>
          <p>Ce lien de désinscription n’est pas valide. Écrivez-nous à <a href="mailto:contact@crfperfection.pro">contact@crfperfection.pro</a> et nous vous retirerons de la liste.</p>
          <p className="muted" lang="en">This unsubscribe link is not valid. Email contact@crfperfection.pro and we will remove you.</p>
        </>}
        <p><Link to="/" className="btn btn--outline">Retour à l’accueil</Link></p>
      </div>
    </section>
  );
}

/* — Sondage public (/sondage/?s=…) — */
interface Question { id: string; type: 'choix' | 'multiple' | 'texte' | 'note'; libelle: string; options?: string[]; obligatoire?: boolean }
interface SondagePublic { titre: string; description: string | null; questions: Question[]; demander_identite: boolean }

const ERREURS: Record<string, string> = {
  sondage_ferme: 'Ce sondage est clos.', deja_repondu: 'Une réponse a déjà été enregistrée avec cette adresse e-mail. Merci !',
  trop_de_demandes: 'Trop de réponses en peu de temps : réessayez dans quelques minutes.', defaut: 'L’envoi a échoué. Réessayez dans un instant.',
};

export function Sondage() {
  const [s, setS] = useState<SondagePublic | null>(null);
  const [etat, setEtat] = useState<'chargement' | 'pret' | 'introuvable' | 'merci'>('chargement');
  const [rep, setRep] = useState<Record<string, string | string[] | number>>({});
  const [id, setId] = useState({ nom: '', email: '', organisation: '' });
  const [piege, setPiege] = useState('');
  const [err, setErr] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const slug = param('s');

  useEffect(() => {
    if (!slug) { setEtat('introuvable'); return; }
    rpc<SondagePublic | null>('get_sondage', { p_slug: slug })
      .then((d) => { if (d && d.questions) { setS(d); setEtat('pret'); } else setEtat('introuvable'); })
      .catch(() => setEtat('introuvable'));
  }, [slug]);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const manque = s!.questions.find((q) => q.obligatoire && (rep[q.id] === undefined || rep[q.id] === '' || (Array.isArray(rep[q.id]) && !(rep[q.id] as string[]).length)));
    if (manque) return setErr(`Merci de répondre à la question : « ${manque.libelle} ».`);
    if (id.email && !/^\S+@\S+\.\S+$/.test(id.email.trim())) return setErr('Adresse e-mail invalide.');
    setEnvoi(true);
    try { await rpc('repondre_sondage', { p_slug: slug, p: { ...id, reponses: rep, site_web: piege } }); setEtat('merci'); window.scrollTo({ top: 0 }); }
    catch (x) { setErr(ERREURS[(x as Error).message] ?? ERREURS.defaut); } finally { setEnvoi(false); }
  };

  return (
    <section className="section section--light page-simple">
      <Seo path="/sondage" title={s?.titre || 'Sondage'} description="Sondage CRF Perfection." noindex />
      <div className="container box box--narrow page-simple__carte sondage">
        {etat === 'chargement' && <p>Chargement du sondage…</p>}
        {etat === 'introuvable' && <>
          <AlertCircle className="page-simple__icone" aria-hidden="true" />
          <h1 className="h3">Sondage indisponible</h1>
          <p>Ce sondage n’existe pas ou n’est plus ouvert. Merci de votre intérêt.</p>
          <p><Link to="/" className="btn btn--outline">Retour à l’accueil</Link></p>
        </>}
        {etat === 'merci' && <>
          <CheckCircle2 className="page-simple__icone" aria-hidden="true" />
          <h1 className="h3">Merci pour votre réponse</h1>
          <p>Vos réponses ont bien été enregistrées. Elles nous aident à améliorer nos formations.</p>
          <p><Link to="/" className="btn btn--outline">Découvrir le site</Link></p>
        </>}
        {etat === 'pret' && s && (
          <form onSubmit={envoyer} noValidate>
            <span className="eyebrow">Sondage CRF Perfection</span>
            <h1 className="h3">{s.titre}</h1>
            {s.description && <p className="sondage__desc">{s.description}</p>}
            <ol className="sondage__questions">
              {s.questions.map((q) => (
                <li key={q.id} className="sondage__q">
                  <fieldset>
                    <legend>{q.libelle}{q.obligatoire && <span className="sondage__req" aria-label="obligatoire"> *</span>}</legend>
                    {q.type === 'texte' && <textarea rows={4} value={String(rep[q.id] ?? '')} onChange={(e) => setRep({ ...rep, [q.id]: e.target.value })} maxLength={3000} />}
                    {q.type === 'choix' && (q.options ?? []).map((o) => (
                      <label key={o} className="check"><input type="radio" name={q.id} checked={rep[q.id] === o} onChange={() => setRep({ ...rep, [q.id]: o })} /> {o}</label>
                    ))}
                    {q.type === 'multiple' && (q.options ?? []).map((o) => {
                      const v = (rep[q.id] as string[] | undefined) ?? [];
                      return <label key={o} className="check"><input type="checkbox" checked={v.includes(o)} onChange={(e) => setRep({ ...rep, [q.id]: e.target.checked ? [...v, o] : v.filter((x) => x !== o) })} /> {o}</label>;
                    })}
                    {q.type === 'note' && (
                      <div className="sondage__notes" role="radiogroup">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <label key={n} className={`sondage__note${rep[q.id] === n ? ' is-on' : ''}`}><input type="radio" name={q.id} checked={rep[q.id] === n} onChange={() => setRep({ ...rep, [q.id]: n })} /><span>{n}</span></label>
                        ))}
                        <span className="sondage__echelle">1 = pas du tout satisfait · 5 = très satisfait</span>
                      </div>
                    )}
                  </fieldset>
                </li>
              ))}
            </ol>
            {s.demander_identite && (
              <fieldset className="sondage__id">
                <legend>Vos coordonnées (facultatif)</legend>
                <div className="sondage__grille">
                  <label className="field"><span>Nom</span><input value={id.nom} onChange={(e) => setId({ ...id, nom: e.target.value })} autoComplete="name" /></label>
                  <label className="field"><span>Organisation</span><input value={id.organisation} onChange={(e) => setId({ ...id, organisation: e.target.value })} autoComplete="organization" /></label>
                  <label className="field"><span>E-mail</span><input type="email" value={id.email} onChange={(e) => setId({ ...id, email: e.target.value })} autoComplete="email" /></label>
                </div>
              </fieldset>
            )}
            <input type="text" name="site_web" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" value={piege} onChange={(e) => setPiege(e.target.value)} />
            {err && <p className="form-error" role="alert">{err}</p>}
            <button type="submit" className="btn btn--primary" disabled={envoi}><Send aria-hidden="true" /> {envoi ? 'Envoi…' : 'Envoyer mes réponses'}</button>
          </form>
        )}
      </div>
    </section>
  );
}
