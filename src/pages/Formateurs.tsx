/** Vivier de formateurs : candidature (/devenir-formateur), liste publique (/formateurs) et fiches (/formateurs/<slug>). */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Send, MapPin, Languages, UserRound } from 'lucide-react';
import { Seo } from '@/lib/head';
import { PageHero } from '@/pages/Content';
import { THEMES } from '@content/offres';
import { PROFILS, type ProfilPublic } from '@content/formateurs';

const FN = `${import.meta.env.VITE_SUPABASE_URL ?? ''}/functions/v1/candidature-formateur`;
const DOMAINES = THEMES.map((t) => t.titre);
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
  const t0 = useRef(0);
  useEffect(() => { t0.current = Date.now(); }, []);
  const [bio, setBio] = useState('');
  const [err, setErr] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [ok, setOk] = useState(false);

  const soumettre = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr('');
    const f = new FormData(e.currentTarget);
    if (!f.getAll('domaines').length) return setErr('Choisissez au moins un domaine.');
    if (!f.getAll('langues').length && !String(f.get('langues_autres') ?? '').trim()) return setErr('Indiquez au moins une langue.');
    if (!e.currentTarget.checkValidity()) { e.currentTarget.reportValidity(); return; }
    f.set('t0', String(t0.current));
    setEnvoi(true);
    try {
      const r = await fetch(FN, { method: 'POST', headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '' }, body: f });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(String(d?.erreur ?? 'defaut'));
      setOk(true); window.scrollTo({ top: 0 });
    } catch (x) { setErr(ERREURS[(x as Error).message] ?? ERREURS.defaut); } finally { setEnvoi(false); }
  };

  return (
    <>
      <Seo path="/devenir-formateur" title="Devenir formateur : rejoindre le réseau d’experts CRF Perfection"
        description="Consultants, experts et formateurs : proposez votre profil pour intervenir dans les formations et missions de CRF Perfection auprès des ports et des institutions." />
      <PageHero id="df-t" eyebrow="Notre réseau d’experts" lead="Vous êtes consultant, expert ou formateur dans l’un de nos domaines ? Proposez votre profil : notre équipe l’examine et vous recontacte.">Devenir <span className="accent">formateur</span></PageHero>
      <section className="section section--light">
        <div className="container box--narrow">
          {ok ? (
            <div className="card form-ok" role="status">
              <CheckCircle2 aria-hidden="true" />
              <h2 className="h3">Candidature envoyée</h2>
              <p>Merci. Un e-mail de confirmation vient de vous être envoyé. Votre profil ne sera publié qu’après validation par notre équipe.</p>
              <Link to="/" className="btn btn--outline">Retour à l’accueil</Link>
            </div>
          ) : (
            <form className="card form formateur-form" onSubmit={soumettre} noValidate encType="multipart/form-data">
              <fieldset><legend>Identité</legend>
                <div className="form__grid">
                  <label className="field field--block"><span>Nom et prénom *</span><input name="nom" required minLength={2} maxLength={120} autoComplete="name" /></label>
                  <label className="field field--block"><span>Titre ou fonction *</span><input name="titre" required minLength={2} maxLength={160} placeholder="Ex. : Consultant en cybersécurité industrielle" /></label>
                  <label className="field field--block"><span>E-mail * <small>(privé)</small></span><input name="email" type="email" required autoComplete="email" /></label>
                  <label className="field field--block"><span>Téléphone <small>(privé)</small></span><input name="telephone" type="tel" autoComplete="tel" maxLength={40} /></label>
                  <label className="field field--block"><span>Pays *</span><input name="pays" required maxLength={100} autoComplete="country-name" /></label>
                  <label className="field field--block"><span>Années d’expérience *</span><input name="annees_experience" type="number" min={0} max={70} required inputMode="numeric" /></label>
                </div>
              </fieldset>
              <fieldset><legend>Domaine(s) d’intervention *</legend>
                <div className="form__checks">{DOMAINES.map((d) => <label key={d} className="check"><input type="checkbox" name="domaines" value={d} /> {d}</label>)}</div>
              </fieldset>
              <fieldset><legend>Langues de travail *</legend>
                <div className="form__checks form__checks--ligne">
                  <label className="check"><input type="checkbox" name="langues" value="Français" /> Français</label>
                  <label className="check"><input type="checkbox" name="langues" value="Anglais" /> Anglais</label>
                </div>
                <label className="field field--block"><span>Autres langues (séparées par des virgules)</span><input name="langues_autres" maxLength={200} placeholder="Ex. : Portugais, Arabe" /></label>
              </fieldset>
              <fieldset><legend>Parcours</legend>
                <label className="field field--block"><span>Diplômes et certifications</span><textarea name="diplomes" rows={3} maxLength={2000} /></label>
                <label className="field field--block"><span>Disponibilité</span><input name="disponibilite" maxLength={300} placeholder="Ex. : quelques jours par mois, missions à l’étranger possibles" /></label>
                <label className="field field--block"><span>Courte biographie * <small>({bio.length}/400)</small></span>
                  <textarea name="bio" rows={4} required maxLength={400} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Votre parcours et vos spécialités, en quelques lignes : elles pourront être publiées sur votre profil." /></label>
              </fieldset>
              <fieldset><legend>Documents</legend>
                <div className="form__grid">
                  <label className="field field--block"><span>CV (PDF, 5 Mo max.) *</span><input name="cv" type="file" accept="application/pdf,.pdf" required /></label>
                  <label className="field field--block"><span>Photo (JPG, PNG ou WebP, 3 Mo max.) *</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
                </div>
                <p className="muted">Votre CV est conservé dans un espace privé, accessible uniquement à l’équipe de CRF Perfection. Il n’est jamais publié.</p>
              </fieldset>
              <input type="text" name="site_web" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
              <fieldset><legend className="sr-only">Consentements</legend>
                <label className="check"><input type="checkbox" name="consentement_publication" value="oui" required /> <span>J’accepte que, après validation, CRF Perfection publie sur son site un profil comprenant mon nom, ma photo, ma biographie, mes domaines, mes langues et mon pays. *</span></label>
                <label className="check"><input type="checkbox" name="consentement_traitement" value="oui" required /> <span>J’accepte que mes données (dont mon CV et mes coordonnées, qui restent privés) soient traitées pour examiner ma candidature et me proposer des missions, conformément à la <Link to="/confidentialite#formateurs">politique de confidentialité</Link>. Je peux demander leur retrait à tout moment. *</span></label>
              </fieldset>
              {err && <p className="form-error" role="alert">{err}</p>}
              <div className="form__nav"><button type="submit" className="btn btn--primary" disabled={envoi}><Send aria-hidden="true" /> {envoi ? 'Envoi…' : 'Envoyer ma candidature'}</button></div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}

function CarteExpert({ p }: { p: ProfilPublic }) {
  return (
    <li className="card expert">
      <div className="expert__tete">
        {p.photo ? <img src={p.photo} alt="" width="72" height="72" loading="lazy" className="expert__photo" /> : <span className="expert__photo expert__photo--vide" aria-hidden="true"><UserRound /></span>}
        <div><h2 className="h3 expert__nom"><Link to={`/formateurs/${p.slug}`}>{p.nom}</Link></h2><p className="expert__titre">{p.titre}</p></div>
      </div>
      <ul className="expert__domaines" aria-label="Domaines">{p.domaines.map((d) => <li key={d}>{d}</li>)}</ul>
      <p className="expert__meta"><MapPin aria-hidden="true" /> {p.pays} <Languages aria-hidden="true" /> {p.langues.join(', ')}</p>
      <p className="expert__bio">{p.bio}</p>
      <div className="card__foot btn-row">
        <Link to={`/inscription?formule=conseil&offre=expert-${p.slug}`} className="btn btn--primary btn--sm">Demander cet expert</Link>
        <Link to={`/formateurs/${p.slug}`} className="link-arrow">Profil <ArrowRight aria-hidden="true" /></Link>
      </div>
    </li>
  );
}

/* — /formateurs (créée seulement au-delà du seuil de profils publiés) — */
export function FormateursPage() {
  const [domaine, setDomaine] = useState('');
  const liste = PROFILS.filter((p) => !domaine || p.domaines.includes(domaine));
  return (
    <>
      <Seo path="/formateurs" title="Nos experts : le réseau de formateurs de CRF Perfection" description="Les experts et formateurs du réseau CRF Perfection, par domaine : sûreté, cybersécurité, IA, marketing, management, projets et opérations portuaires." />
      <PageHero id="fx-t" eyebrow="Qui sommes-nous · Nos experts" lead="Les formateurs et consultants qui interviennent avec CRF Perfection.">Notre réseau d’<span className="accent">experts</span></PageHero>
      <section className="section section--light">
        <div className="container">
          <div className="theme-filtres" role="group" aria-label="Filtrer par domaine">
            <button type="button" className="theme-filtre" aria-pressed={!domaine} onClick={() => setDomaine('')}>Tous les domaines</button>
            {DOMAINES.filter((d) => PROFILS.some((p) => p.domaines.includes(d))).map((d) => <button key={d} type="button" className="theme-filtre" aria-pressed={domaine === d} onClick={() => setDomaine(d)}>{d}</button>)}
          </div>
          <ul className="grid grid--3 experts" role="list" style={{ marginTop: 'var(--s-4)' }}>{liste.map((p) => <CarteExpert key={p.slug} p={p} />)}</ul>
          <p className="muted" style={{ textAlign: 'center', marginTop: 'var(--s-4)' }}>Vous êtes expert dans l’un de ces domaines ? <Link to="/devenir-formateur">Devenir formateur</Link></p>
        </div>
      </section>
    </>
  );
}

/* — /formateurs/<slug> — */
export function FormateurFiche({ slug }: { slug: string }) {
  const p = PROFILS.find((x) => x.slug === slug)!;
  return (
    <>
      <Seo path={`/formateurs/${p.slug}`} title={`${p.nom}, ${p.titre}`} description={p.bio.slice(0, 155)} />
      <section className="section section--light">
        <div className="container box--narrow">
          <Link to="/formateurs" className="link-arrow">Tous nos experts</Link>
          <article className="card expert expert--fiche" style={{ marginTop: 'var(--s-3)' }}>
            <div className="expert__tete">
              {p.photo ? <img src={p.photo} alt={`Portrait de ${p.nom}`} width="120" height="120" className="expert__photo" /> : <span className="expert__photo expert__photo--vide" aria-hidden="true"><UserRound /></span>}
              <div><h1 className="h2 expert__nom">{p.nom}</h1><p className="expert__titre">{p.titre}</p></div>
            </div>
            <ul className="expert__domaines" aria-label="Domaines">{p.domaines.map((d) => <li key={d}>{d}</li>)}</ul>
            <p className="expert__meta"><MapPin aria-hidden="true" /> {p.pays} <Languages aria-hidden="true" /> {p.langues.join(', ')}</p>
            <p>{p.bio}</p>
            <div className="btn-row"><Link to={`/inscription?formule=conseil&offre=expert-${p.slug}`} className="btn btn--primary">Demander cet expert</Link></div>
          </article>
        </div>
      </section>
    </>
  );
}
