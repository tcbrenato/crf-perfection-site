/** Vivier de formateurs : candidature (/devenir-formateur), liste publique (/formateurs) et fiches (/formateurs/<slug>). */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, CheckCircle2, Send, MapPin, Languages, UserRound } from 'lucide-react';
import { Seo } from '@/lib/head';
import { PageHero } from '@/pages/Content';
import { THEMES } from '@content/offres';
import { useI18n } from '@/i18n';
import { PROFILS, type ProfilPublic } from '@content/formateurs';

const FN = `${import.meta.env.VITE_SUPABASE_URL ?? ''}/functions/v1/candidature-formateur`;
const DOMAINES = THEMES.map((t) => t.titre);
const ERREURS_EN: Record<string, string> = {
  champs_invalides: 'Please check the required fields (marked with an asterisk).',
  consentement_requis: 'Please tick both consent boxes.',
  cv_invalide: 'The CV must be a PDF file of 5 MB maximum.',
  photo_invalide: 'The photo must be a JPG, PNG or WebP image of 3 MB maximum.',
  deja_recue: 'An application has already been received from this address today. Our team will get back to you.',
  trop_de_demandes: 'Too many applications in a short time: please try again in an hour.',
  anti_spam: 'The form has expired or was sent too quickly. Reload the page and try again.',
  defaut: 'Sending failed. Please try again or write to us at contact@crfperfection.pro.',
};
const ERREURS: Record<string, string> = {
  champs_invalides: 'Vérifiez les champs obligatoires (marqués d’un astérisque).',
  consentement_requis: 'Merci de cocher les deux cases de consentement.',
  cv_invalide: 'Le CV doit être un fichier PDF de 5 Mo maximum.',
  photo_invalide: 'La photo doit être une image JPG, PNG ou WebP de 3 Mo maximum.',
  deja_recue: 'Une candidature a déjà été reçue avec cette adresse aujourd’hui. Notre équipe vous répondra.',
  trop_de_demandes: 'Trop de candidatures en peu de temps : réessayez dans une heure.',
  anti_spam: 'Le formulaire a expiré ou a été envoyé trop vite. Rechargez la page et réessayez.',
  defaut: 'L’envoi a échoué. Réessayez ou écrivez-nous à contact@crfperfection.pro.',
};

/* — /devenir-formateur — */
export function DevenirFormateur() {
  const { tr, L, lang, c } = useI18n();
  const nomDomaine = (d: string) => c.themes[DOMAINES.indexOf(d)]?.titre ?? d;
  const E = lang === 'en' ? ERREURS_EN : ERREURS;
  const t0 = useRef(0);
  useEffect(() => { t0.current = Date.now(); }, []);
  const [bio, setBio] = useState('');
  const [err, setErr] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [ok, setOk] = useState(false);

  const soumettre = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr('');
    const f = new FormData(e.currentTarget);
    if (!f.getAll('domaines').length) return setErr(tr('Choisissez au moins un domaine.', 'Choose at least one field.'));
    if (!f.getAll('langues').length && !String(f.get('langues_autres') ?? '').trim()) return setErr(tr('Indiquez au moins une langue.', 'Indicate at least one language.'));
    if (!e.currentTarget.checkValidity()) { e.currentTarget.reportValidity(); return; }
    f.set('t0', String(t0.current));
    setEnvoi(true);
    try {
      const r = await fetch(FN, { method: 'POST', headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '' }, body: f });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(String(d?.erreur ?? 'defaut'));
      setOk(true); window.scrollTo({ top: 0 });
    } catch (x) { setErr(E[(x as Error).message] ?? E.defaut); } finally { setEnvoi(false); }
  };

  return (
    <>
      <Seo path={L('/devenir-formateur')} lang={lang} title={tr('Devenir formateur : rejoindre le réseau d’experts CRF Perfection', 'Become a trainer: join the CRF Perfection network of experts')}
        description={tr('Consultants, experts et formateurs : proposez votre profil pour intervenir dans les formations et missions de CRF Perfection auprès des ports et des institutions.', 'Consultants, experts and trainers: submit your profile to take part in CRF Perfection’s courses and missions for ports and institutions.')} />
      <PageHero id="df-t" eyebrow={tr('Notre réseau d’experts', 'Our network of experts')} lead={tr('Vous êtes consultant, expert ou formateur dans l’un de nos domaines ? Proposez votre profil : notre équipe l’examine et vous recontacte.', 'Are you a consultant, expert or trainer in one of our fields? Submit your profile: our team will review it and get back to you.')}>{tr(<>Devenir <span className="accent">formateur</span></>, <>Become a <span className="accent">trainer</span></>)}</PageHero>
      <section className="section section--light">
        <div className="container box--narrow">
          {ok ? (
            <div className="card form-ok" role="status">
              <CheckCircle2 aria-hidden="true" />
              <h2 className="h3">{tr('Candidature envoyée', 'Application sent')}</h2>
              <p>{tr('Merci. Un e-mail de confirmation vient de vous être envoyé. Votre profil ne sera publié qu’après validation par notre équipe.', 'Thank you. A confirmation e-mail has just been sent to you. Your profile will only be published after it has been approved by our team.')}</p>
              <Link to={L('/')} className="btn btn--outline">{tr('Retour à l’accueil', 'Back to home')}</Link>
            </div>
          ) : (
            <form className="card form formateur-form" onSubmit={soumettre} noValidate encType="multipart/form-data">
              <fieldset><legend>{tr('Identité', 'Identity')}</legend>
                <div className="form__grid">
                  <label className="field field--block field--pleine"><span>{tr('Nom et prénom *', 'Full name *')}</span><input name="nom" required minLength={2} maxLength={120} autoComplete="name" /></label>
                  <label className="field field--block field--pleine"><span>{tr('Titre ou fonction *', 'Title or position *')}</span><input name="titre" required minLength={2} maxLength={160} placeholder={tr('Ex. : Consultant en cybersécurité industrielle', 'E.g. Industrial cybersecurity consultant')} /></label>
                  <label className="field field--block"><span>E-mail * <small>{tr('(privé)', '(private)')}</small></span><input name="email" type="email" required autoComplete="email" /></label>
                  <label className="field field--block"><span>{tr('Téléphone', 'Phone')} <small>{tr('(privé)', '(private)')}</small></span><input name="telephone" type="tel" autoComplete="tel" maxLength={40} /></label>
                  <label className="field field--block"><span>{tr('Pays *', 'Country *')}</span><input name="pays" required maxLength={100} autoComplete="country-name" /></label>
                  <label className="field field--block"><span>{tr('Années d’expérience *', 'Years of experience *')}</span><input name="annees_experience" type="number" min={0} max={70} required inputMode="numeric" /></label>
                </div>
              </fieldset>
              <fieldset><legend>{tr('Domaine(s) d’intervention *', 'Field(s) of expertise *')}</legend>
                <div className="form__checks">{DOMAINES.map((d) => <label key={d} className="check"><input type="checkbox" name="domaines" value={d} /> {nomDomaine(d)}</label>)}</div>
              </fieldset>
              <fieldset><legend>{tr('Langues de travail *', 'Working languages *')}</legend>
                <div className="form__checks form__checks--ligne">
                  <label className="check"><input type="checkbox" name="langues" value="Français" /> {tr('Français', 'French')}</label>
                  <label className="check"><input type="checkbox" name="langues" value="Anglais" /> {tr('Anglais', 'English')}</label>
                </div>
                <label className="field field--block"><span>{tr('Autres langues (séparées par des virgules)', 'Other languages (separated by commas)')}</span><input name="langues_autres" maxLength={200} placeholder={tr('Ex. : Portugais, Arabe', 'E.g. Portuguese, Arabic')} /></label>
              </fieldset>
              <fieldset><legend>{tr('Parcours', 'Background')}</legend>
                <label className="field field--block"><span>{tr('Diplômes et certifications', 'Degrees and certifications')}</span><textarea name="diplomes" rows={3} maxLength={2000} /></label>
                <label className="field field--block"><span>{tr('Disponibilité', 'Availability')}</span><input name="disponibilite" maxLength={300} placeholder={tr('Ex. : quelques jours par mois, missions à l’étranger possibles', 'E.g. a few days a month, missions abroad possible')} /></label>
                <label className="field field--block"><span>{tr('Courte biographie *', 'Short biography *')} <small>({bio.length}/400)</small></span>
                  <textarea name="bio" rows={4} required maxLength={400} value={bio} onChange={(e) => setBio(e.target.value)} placeholder={tr('Votre parcours et vos spécialités, en quelques lignes : elles pourront être publiées sur votre profil.', 'Your background and specialities in a few lines: they may be published on your profile.')} /></label>
              </fieldset>
              <fieldset><legend>Documents</legend>
                <div className="form__grid">
                  <label className="field field--block"><span>{tr('CV (PDF, 5 Mo max.) *', 'CV (PDF, 5 MB max.) *')}</span><input name="cv" type="file" accept="application/pdf,.pdf" required /></label>
                  <label className="field field--block"><span>{tr('Photo (JPG, PNG ou WebP, 3 Mo max.) *', 'Photo (JPG, PNG or WebP, 3 MB max.) *')}</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
                </div>
                <p className="muted">{tr('Votre CV est conservé dans un espace privé, accessible uniquement à l’équipe de CRF Perfection. Il n’est jamais publié.', 'Your CV is kept in a private space, accessible only to the CRF Perfection team. It is never published.')}</p>
              </fieldset>
              <input type="text" name="site_web" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
              <fieldset><legend className="sr-only">{tr('Consentements', 'Consent')}</legend>
                <label className="check"><input type="checkbox" name="consentement_publication" value="oui" required /> <span>{tr('J’accepte que, après validation, CRF Perfection publie sur son site un profil comprenant mon nom, ma photo, ma biographie, mes domaines, mes langues et mon pays. *', 'I agree that, once approved, CRF Perfection may publish on its website a profile including my name, photo, biography, fields, languages and country. *')}</span></label>
                <label className="check"><input type="checkbox" name="consentement_traitement" value="oui" required /> <span>{tr(<>J’accepte que mes données (dont mon CV et mes coordonnées, qui restent privés) soient traitées pour examiner ma candidature et me proposer des missions, conformément à la <Link to="/confidentialite#formateurs">politique de confidentialité</Link>. Je peux demander leur retrait à tout moment. *</>, <>I agree that my data (including my CV and contact details, which remain private) may be processed to review my application and offer me missions, in accordance with the <Link to="/en/privacy#formateurs">privacy policy</Link>. I can request their removal at any time. *</>)}</span></label>
              </fieldset>
              {err && <p className="form-error" role="alert">{err}</p>}
              <div className="form__nav"><button type="submit" className="btn btn--primary" disabled={envoi}><Send aria-hidden="true" /> {envoi ? tr('Envoi…', 'Sending…') : tr('Envoyer ma candidature', 'Send my application')}</button></div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}

function CarteExpert({ p }: { p: ProfilPublic }) {
  const { tr, L } = useI18n();
  return (
    <li className="card expert">
      <div className="expert__tete">
        {p.photo ? <img src={p.photo} alt="" width="72" height="72" loading="lazy" className="expert__photo" /> : <span className="expert__photo expert__photo--vide" aria-hidden="true"><UserRound /></span>}
        <div><h2 className="h3 expert__nom"><Link to={L(`/formateurs/${p.slug}`)}>{p.nom}</Link></h2><p className="expert__titre">{p.titre}</p></div>
      </div>
      <ul className="expert__domaines" aria-label={tr('Domaines', 'Fields')}>{p.domaines.map((d) => <li key={d}>{d}</li>)}</ul>
      <p className="expert__meta"><MapPin aria-hidden="true" /> {p.pays} <Languages aria-hidden="true" /> {p.langues.join(', ')}</p>
      <p className="expert__bio">{p.bio}</p>
      <div className="card__foot btn-row">
        <Link to={L(`/inscription?formule=conseil&offre=expert-${p.slug}`)} className="btn btn--primary btn--sm">{tr('Demander cet expert', 'Request this expert')}</Link>
        <Link to={L(`/formateurs/${p.slug}`)} className="link-arrow">{tr('Profil', 'Profile')} <ArrowRight aria-hidden="true" /></Link>
      </div>
    </li>
  );
}

/* — /formateurs (créée seulement au-delà du seuil de profils publiés) — */
export function FormateursPage() {
  const { tr, L, lang } = useI18n();
  const [domaine, setDomaine] = useState('');
  const liste = PROFILS.filter((p) => !domaine || p.domaines.includes(domaine));
  return (
    <>
      <Seo path={L('/formateurs')} lang={lang} title={tr('Nos experts : le réseau de formateurs de CRF Perfection', 'Our experts: the CRF Perfection network of trainers')} description={tr('Les experts et formateurs du réseau CRF Perfection, par domaine : sûreté, cybersécurité, IA, marketing, management, projets et opérations portuaires.', 'The experts and trainers in the CRF Perfection network, by field: security, cybersecurity, AI, marketing, management, projects and port operations.')} />
      <PageHero id="fx-t" eyebrow={tr('Qui sommes-nous · Nos experts', 'About us · Our experts')} lead={tr('Les formateurs et consultants qui interviennent avec CRF Perfection.', 'The trainers and consultants who work with CRF Perfection.')}>{tr(<>Notre réseau d’<span className="accent">experts</span></>, <>Our network of <span className="accent">experts</span></>)}</PageHero>
      <section className="section section--light">
        <div className="container">
          <div className="theme-filtres" role="group" aria-label={tr('Filtrer par domaine', 'Filter by field')}>
            <button type="button" className="theme-filtre" aria-pressed={!domaine} onClick={() => setDomaine('')}>{tr('Tous les domaines', 'All fields')}</button>
            {DOMAINES.filter((d) => PROFILS.some((p) => p.domaines.includes(d))).map((d) => <button key={d} type="button" className="theme-filtre" aria-pressed={domaine === d} onClick={() => setDomaine(d)}>{d}</button>)}
          </div>
          <ul className="grid grid--3 experts" role="list" style={{ marginTop: 'var(--s-4)' }}>{liste.map((p) => <CarteExpert key={p.slug} p={p} />)}</ul>
          <p className="muted" style={{ textAlign: 'center', marginTop: 'var(--s-4)' }}>{tr('Vous êtes expert dans l’un de ces domaines ?', 'Are you an expert in one of these fields?')} <Link to={L('/devenir-formateur')}>{tr('Devenir formateur', 'Become a trainer')}</Link></p>
        </div>
      </section>
    </>
  );
}

/* — /formateurs/<slug> — */
export function FormateurFiche({ slug }: { slug: string }) {
  const { tr, L, lang } = useI18n();
  const p = PROFILS.find((x) => x.slug === slug)!;
  return (
    <>
      <Seo path={L(`/formateurs/${p.slug}`)} lang={lang} title={`${p.nom}, ${p.titre}`} description={p.bio.slice(0, 155)} />
      <section className="section section--light">
        <div className="container box--narrow">
          <Link to={L('/formateurs')} className="link-arrow">{tr('Tous nos experts', 'All our experts')}</Link>
          <article className="card expert expert--fiche" style={{ marginTop: 'var(--s-3)' }}>
            <div className="expert__tete">
              {p.photo ? <img src={p.photo} alt={tr(`Portrait de ${p.nom}`, `Portrait of ${p.nom}`)} width="120" height="120" className="expert__photo" /> : <span className="expert__photo expert__photo--vide" aria-hidden="true"><UserRound /></span>}
              <div><h1 className="h2 expert__nom">{p.nom}</h1><p className="expert__titre">{p.titre}</p></div>
            </div>
            <ul className="expert__domaines" aria-label={tr('Domaines', 'Fields')}>{p.domaines.map((d) => <li key={d}>{d}</li>)}</ul>
            <p className="expert__meta"><MapPin aria-hidden="true" /> {p.pays} <Languages aria-hidden="true" /> {p.langues.join(', ')}</p>
            <p>{p.bio}</p>
            <div className="btn-row"><Link to={L(`/inscription?formule=conseil&offre=expert-${p.slug}`)} className="btn btn--primary">{tr('Demander cet expert', 'Request this expert')}</Link></div>
          </article>
        </div>
      </section>
    </>
  );
}
