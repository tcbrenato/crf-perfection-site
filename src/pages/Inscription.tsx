import { ETATS, fermee } from '@/components/FormationCard';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, Building2, MonitorPlay, Anchor, MessageCircleQuestion, Check, CheckCircle2, Download, ArrowLeft, ArrowRight, Search, Plus, X, Phone, MessageCircle } from 'lucide-react';
import { Seo } from '@/lib/head';
import { Drapeau } from '@/components/Drapeau';
import { useI18n, langDe, type Lang } from '@/i18n';
import { FORMATIONS, FAMILLES, parCode, type Famille, type Formation } from '@content/catalogue';
import { FORMATIONS_EN } from '@content/en/formations';
import { SITE } from '@content/site';
import { nomOffre } from '@content/offres';
import { PROFILS } from '@content/formateurs';

type Formule = 'inter' | 'sur_mesure' | 'webinaire' | 'copaf' | 'conseil';
type Pec = 'organisation' | 'participant' | 'mixte' | 'a_definir';
const PECS: Pec[] = ['organisation', 'participant', 'mixte', 'a_definir'];
interface Participant { prenom: string; nom: string; fonction: string; email: string }
const PART_VIDE: Participant = { prenom: '', nom: '', fonction: '', email: '' };

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL ?? ''}/functions/v1/inscription`;
const BROUILLON = 'crf-inscription-v2';

const TX = {
  fr: {
    seoT: 'Inscription et demande de proposition', seoD: 'Inscrivez-vous à une formation CRF Perfection (inter-entreprises, sur mesure, webinaire, COPAF 2027) ou demandez une proposition de conseil, d’étude ou de formation. Réponse sous 24 h.',
    eyebrow: 'Inscription', titre: ['Choisissez votre ', 'formule', ''], chapo: 'Trois étapes, deux minutes. Inscription à une formation ou demande de proposition : aucun paiement en ligne, notre équipe vous contacte sous 24 heures.',
    etapes: ['Formule', 'Précisions', 'Coordonnées'],
    formules: {
      inter: { t: 'Formation inter-entreprises', d: 'Une formation datée du catalogue 2027, à un lieu fixé, avec des participants de plusieurs organisations.' },
      sur_mesure: { t: 'Formation sur mesure', d: 'Un programme conçu pour votre organisation, dans vos locaux ou sur un site de votre choix.' },
      webinaire: { t: 'Webinaire', d: 'Une journée en ligne sur un sujet précis (W1, W2).' },
      copaf: { t: 'COPAF 2027', d: 'Pré-inscription à la 2ᵉ Conférence des Ports Africains, en partenariat avec la PMAESA.' },
      conseil: { t: 'Demander une proposition', d: 'Conseil et accompagnement, études et recherche, formation ou expert : décrivez votre besoin, nous vous adressons une proposition.' },
    } as Record<Formule, { t: string; d: string }>,
    choisirFormations: 'Choisissez la ou les formations', rechercher: 'Rechercher (code ou mot-clé)', aucune: 'Aucune formation ne correspond.',
    nb: 'Nombre approximatif de participants', theme: 'Thème ou besoin de formation', themePh: 'Ex. : management d’équipe, IA pour les RH, cybersécurité…',
    copafTxt: 'Indiquez simplement vos coordonnées : nous vous tiendrons informé du programme et des dates de la COPAF 2027.',
    conseilTxt: 'Un conseiller vous recontacte sous 24 heures pour préciser votre besoin.', themeConseil: 'Thème ou besoin', themeConseilPh: 'Ex. : diagnostic de maturité numérique de notre port, étude de marché, formation de 15 cadres…',
    merciProposition: 'Merci. Notre équipe vous contacte sous 24 heures pour préciser votre besoin et vous adresser une proposition adaptée.',
    nom: 'Nom et prénom', fonction: 'Fonction', organisation: 'Entreprise ou organisation', pays: 'Pays', email: 'E-mail professionnel', tel: 'Téléphone', message: 'Message (facultatif)',
    obligatoire: 'champ obligatoire', consent: 'J’accepte que mes données soient utilisées pour traiter ma demande, conformément à la', politique: 'politique de confidentialité',
    continuer: 'Continuer', retour: 'Retour', envoyer: 'Envoyer ma demande', envoi: 'Envoi en cours…',
    erreurs: { participant: 'L’e-mail d’un participant n’est pas valide.', suivi: 'L’e-mail de la personne qui suit l’inscription n’est pas valide.', formule: 'Choisissez une formule.', formation: 'Choisissez au moins une formation.', coord: 'Renseignez votre nom, votre organisation et un e-mail valide.', consent: 'Merci d’accepter la politique de confidentialité.', envoi: 'L’envoi a échoué. Réessayez ou écrivez-nous à contact@crfperfection.pro.', limite: 'Trop de demandes depuis cette adresse. Réessayez dans une heure.' },
    recu: 'Demande reçue', numero: 'Votre numéro de demande', merci: (e: string) => `Merci. Notre équipe vous contacte sous 24 heures pour finaliser votre inscription (participants, tarifs et modalités). Un récapitulatif est envoyé à ${e}.`,
    merciSansMail: 'Merci. Notre équipe vous contacte sous 24 heures pour finaliser votre inscription (participants, tarifs et modalités).',
    pdf: 'Télécharger le récapitulatif (PDF)', autre: 'Faire une autre demande', catalogue: 'Retour au catalogue',
    resume: 'Votre sélection',
    pharesEyebrow: 'Axe 1 · Formations phares 2027', pharesT: 'Inscrivez-vous en un clic', pharesD: 'Cochez une ou plusieurs formations, puis continuez : il ne reste que vos coordonnées.',
    formation: 'Formation', jours: 'jours', choisie: 'Sélectionnée', choisir: 'Choisir',
    autresFormules: 'Autres formules', autresD: 'Autre formation du catalogue, formation sur mesure, COPAF ou demande de proposition.',
    continuerN: (n: number) => `Continuer avec ${n} formation${n > 1 ? 's' : ''}`,
    inclus: { heb: 'Hébergement non inclus', tlIn: 'Transport local inclus', tlOut: 'Transport local non inclus' },
    participantsT: 'Participants', participantsD: 'Indiquez les personnes à inscrire (vous pourrez compléter plus tard avec notre équipe).',
    prenom: 'Prénom', nomP: 'Nom', emailP: 'E-mail', ajouter: 'Ajouter un participant', retirer: 'Retirer', maxParts: '30 participants au maximum par demande.',
    pecT: 'Prise en charge des frais', pecs: { organisation: 'Par l’organisation (port, entreprise)', participant: 'Par le participant', mixte: 'Mixte', a_definir: 'À définir' } as Record<Pec, string>,
    suiviCase: 'Une autre personne suit l’inscription (assistant·e, service formation, achats…)', suiviT: 'Personne qui suit l’inscription',
    aideT: 'Avez-vous besoin d’aide ?', aideHeb: 'Pour l’hébergement (réservation d’hôtel)', aideVisa: 'Pour le visa (lettre d’invitation)',
    contactT: 'Vous préférez appeler ?', contactD: 'Notre équipe répond à vos questions.', whatsapp: 'WhatsApp',
  },
  en: {
    seoT: 'Course registration', seoD: 'Choose your CRF Perfection training option: open course, tailored in-house training, webinar or COPAF 2027. Our team will contact you within 24 hours.',
    eyebrow: 'Registration', titre: ['Choose your ', 'option', ''], chapo: 'Three steps, two minutes. Course registration or request for a proposal: no online payment, our team will contact you within 24 hours.',
    etapes: ['Option', 'Details', 'Contact'],
    formules: {
      inter: { t: 'Open (multi-company) course', d: 'A dated course from the 2027 catalogue, at a set venue, with participants from several organisations.' },
      sur_mesure: { t: 'Tailored in-house training', d: 'A programme designed for your organisation, on your premises or at a venue of your choice.' },
      webinaire: { t: 'Webinar', d: 'A one-day online session on a specific topic (W1, W2).' },
      copaf: { t: 'COPAF 2027', d: 'Pre-registration for the 2nd Conference of African Ports, in partnership with PMAESA.' },
      conseil: { t: 'Request a proposal', d: 'Advisory and support, studies and research, training or an expert: describe your needs and we will send you a proposal.' },
    },
    choisirFormations: 'Choose one or more courses', rechercher: 'Search (code or keyword)', aucune: 'No course matches.',
    nb: 'Approximate number of participants', theme: 'Training topic or need', themePh: 'E.g. team management, AI for HR, cybersecurity…',
    copafTxt: 'Just leave your contact details: we will keep you informed about the COPAF 2027 programme and dates.',
    conseilTxt: 'An advisor will get back to you within 24 hours to clarify your needs.', themeConseil: 'Topic or need', themeConseilPh: 'E.g. digital maturity assessment of our port, market study, training for 15 managers…',
    merciProposition: 'Thank you. Our team will contact you within 24 hours to clarify your needs and send you a tailored proposal.',
    nom: 'Full name', fonction: 'Position', organisation: 'Company or organisation', pays: 'Country', email: 'Work email', tel: 'Phone', message: 'Message (optional)',
    obligatoire: 'required', consent: 'I agree that my data may be used to process my request, in accordance with the', politique: 'privacy policy',
    continuer: 'Continue', retour: 'Back', envoyer: 'Send my request', envoi: 'Sending…',
    erreurs: { participant: 'A participant’s email is not valid.', suivi: 'The follow-up contact’s email is not valid.', formule: 'Please choose an option.', formation: 'Please choose at least one course.', coord: 'Please enter your name, your organisation and a valid email.', consent: 'Please accept the privacy policy.', envoi: 'Sending failed. Please try again or email contact@crfperfection.pro.', limite: 'Too many requests from this address. Please try again in an hour.' },
    recu: 'Request received', numero: 'Your request number', merci: (e: string) => `Thank you. Our team will contact you within 24 hours to finalise your registration (participants, fees and arrangements). A summary has been sent to ${e}.`,
    merciSansMail: 'Thank you. Our team will contact you within 24 hours to finalise your registration (participants, fees and arrangements).',
    pdf: 'Download the summary (PDF)', autre: 'Make another request', catalogue: 'Back to the catalogue',
    resume: 'Your selection',
    pharesEyebrow: 'Track 1 · Flagship courses 2027', pharesT: 'Register in one click', pharesD: 'Tick one or more courses, then continue: only your contact details remain.',
    formation: 'Course', jours: 'days', choisie: 'Selected', choisir: 'Select',
    autresFormules: 'Other options', autresD: 'Another catalogue course, tailored training, COPAF or a request for a proposal.',
    continuerN: (n: number) => `Continue with ${n} course${n > 1 ? 's' : ''}`,
    inclus: { heb: 'Accommodation not included', tlIn: 'Local transport included', tlOut: 'Local transport not included' },
    participantsT: 'Participants', participantsD: 'List the people to register (you can complete this later with our team).',
    prenom: 'First name', nomP: 'Last name', emailP: 'Email', ajouter: 'Add a participant', retirer: 'Remove', maxParts: 'Up to 30 participants per request.',
    pecT: 'Who pays the fees?', pecs: { organisation: 'The organisation (port, company)', participant: 'The participant', mixte: 'Shared', a_definir: 'To be decided' },
    suiviCase: 'Someone else follows up on this registration (assistant, training or purchasing department…)', suiviT: 'Person following up the registration',
    aideT: 'Do you need help?', aideHeb: 'With accommodation (hotel booking)', aideVisa: 'With the visa (invitation letter)',
    contactT: 'Prefer to call?', contactD: 'Our team will answer your questions.', whatsapp: 'WhatsApp',
  },
};

const ICONES: Record<Formule, typeof Users> = { inter: Users, sur_mesure: Building2, webinaire: MonitorPlay, copaf: Anchor, conseil: MessageCircleQuestion };
const ORDRE: Formule[] = ['inter', 'sur_mesure', 'copaf', 'conseil'];
const FAMILLES_INTER: Famille[] = ['T', 'C'];

interface Etat {
  formule: Formule | ''; codes: string[]; nb: string; theme: string;
  nom: string; fonction: string; organisation: string; pays: string; email: string; telephone: string; message: string;
  consentement: boolean; site_web: string;
  participants: Participant[]; prise_en_charge: Pec | ''; autreSuivi: boolean;
  suivi_nom: string; suivi_fonction: string; suivi_email: string; suivi_telephone: string;
  aide_hebergement: boolean; aide_visa: boolean;
}
const VIDE: Etat = {
  formule: '', codes: [], nb: '', theme: '', nom: '', fonction: '', organisation: '', pays: '', email: '', telephone: '', message: '', consentement: false, site_web: '',
  participants: [{ ...PART_VIDE }], prise_en_charge: '', autreSuivi: false, suivi_nom: '', suivi_fonction: '', suivi_email: '', suivi_telephone: '', aide_hebergement: false, aide_visa: false,
};
const EMAIL_OK = /^\S+@\S+\.\S+$/;
/** Ce que comprend l'inscription (deck validé par la DG : hébergement non inclus ; transport local inclus pour T2 et T6, d'après le coût affiché). */
const transportInclus = (f: Formation) => /transport local inclus/i.test(f.cout ?? '');

const titreDe = (f: Formation, lang: Lang) => (lang === 'en' ? FORMATIONS_EN[f.code].intitule : f.intitule);
const detailDe = (f: Formation, lang: Lang) => { const e = FORMATIONS_EN[f.code]; return lang === 'en' ? `${e.periode} · ${e.lieu}` : `${f.periode} · ${f.lieu}`; };
/** Formations phares (axe 1), dans l'ordre du calendrier. Titre court = intitulé officiel avant « : » (comme la brochure). */
const PHARES = FORMATIONS.filter((f) => f.famille === 'T');
const courtDe = (f: Formation, lang: Lang) => (lang === 'en' ? FORMATIONS_EN[f.code].intitule : f.intitule).split(/\s:\s|:\s/)[0].trim();
const ISO: Record<string, string> = { 'Émirats arabes unis': 'ae', Sénégal: 'sn', Maroc: 'ma', Togo: 'tg', 'Côte d’Ivoire': 'ci', Nigéria: 'ng' };
const moisDe = (d: string, lang: Lang) => new Date(`${d}T12:00:00`).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { month: 'long' });
const estPhare = (c: string) => PHARES.some((f) => f.code === c);
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function Inscription() {
  const { lang, l } = useI18n();
  const t = TX[lang];
  const [params] = useSearchParams();
  const [e, setE] = useState<Etat>(VIDE);
  const [step, setStep] = useState(0);
  /** Vrai quand on passe directement des formations phares aux coordonnées. */
  const rapide = e.formule === 'inter' && e.codes.length > 0 && e.codes.every(estPhare);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ numero: string; pdf?: string; emails?: string } | null>(null);

  // Brouillon local + préremplissage (?code=T2,C6 ou ?formule=copaf)
  useEffect(() => {
    let base = VIDE;
    try { const b = localStorage.getItem(BROUILLON); if (b) { base = { ...VIDE, ...JSON.parse(b), consentement: false, site_web: '' }; if (!Array.isArray(base.participants) || !base.participants.length) base.participants = [{ ...PART_VIDE }]; } } catch { /* ignore */ }
    const codes = (params.get('code') ?? '').split(',').map((c) => c.trim().toUpperCase()).filter((c) => FORMATIONS.some((x) => x.code === c));
    if (base.formule === 'webinaire') base = { ...base, formule: 'inter', codes: [] };
    const f = params.get('formule') as Formule | null;
    if (codes.length) {
      const fam = parCode(codes[0])!.famille;
      const formule: Formule = fam === 'B' ? 'sur_mesure' : fam === 'W' ? 'webinaire' : 'inter';
      base = { ...base, formule, codes: formule === 'sur_mesure' ? [] : codes, theme: formule === 'sur_mesure' ? codes.map((c) => `${c} · ${titreDe(parCode(c)!, langDe(window.location.pathname))}`).join('\n') : base.theme };
      // Formations phares : on reste sur le premier écran, la formation est déjà cochée
      setStep(codes.every(estPhare) ? 0 : 1);
    } else if (f && ORDRE.includes(f)) {
      base = { ...base, formule: f };
      // ?offre=<slug> : préremplit « Thème ou besoin » avec l'offre concernée (page d'offre, expert…)
      const nom = params.get('offre') ? nomOffre(params.get('offre')!, PROFILS) : null;
      if (nom) base = { ...base, formule: 'conseil', theme: `Offre concernée : ${nom}` };
      setStep(1);
    }
    setE(base);
  }, [params]);
  useEffect(() => { try { localStorage.setItem(BROUILLON, JSON.stringify({ ...e, consentement: false, site_web: '' })); } catch { /* ignore */ } }, [e]);

  const up = (p: Partial<Etat>) => setE((x) => ({ ...x, ...p }));
  const liste = useMemo(() => {
    const fams: Famille[] = e.formule === 'webinaire' ? ['W'] : FAMILLES_INTER;
    const n = norm(q);
    return fams.map((k) => ({ k, items: FORMATIONS.filter((f) => f.famille === k && (!n || norm(`${f.code} ${f.intitule} ${FORMATIONS_EN[f.code].intitule}`).includes(n))) }));
  }, [e.formule, q]);
  const choisies = e.codes.map(parCode).filter(Boolean) as Formation[];
  /** Participants, prise en charge et suivi : pour les formations (pas pour la COPAF ni une demande de proposition). */
  const avecParticipants = e.formule === 'inter' || e.formule === 'sur_mesure' || e.formule === 'webinaire';
  /** Aide hébergement / visa : seulement pour une formation en présentiel hors de chez soi. */
  const avecAide = e.formule === 'inter';
  const nommes = e.participants.filter((x) => x.nom.trim());
  const upPart = (i: number, p: Partial<Participant>) => setE((x) => ({ ...x, participants: x.participants.map((y, j) => (j === i ? { ...y, ...p } : y)) }));

  const valider = (s: number) => {
    if (s === 0 && !e.formule) return t.erreurs.formule;
    if (s === 1 && (e.formule === 'inter' || e.formule === 'webinaire') && e.codes.length === 0) return t.erreurs.formation;
    if (s === 2 && (!e.nom.trim() || !e.organisation.trim() || !EMAIL_OK.test(e.email))) return t.erreurs.coord;
    if (s === 2 && avecParticipants && e.participants.some((x) => x.email.trim() && !EMAIL_OK.test(x.email.trim()))) return t.erreurs.participant;
    if (s === 2 && avecParticipants && e.autreSuivi && e.suivi_email.trim() && !EMAIL_OK.test(e.suivi_email.trim())) return t.erreurs.suivi;
    if (s === 2 && !e.consentement) return t.erreurs.consent;
    return '';
  };
  const suivant = () => { const m = valider(step); setErr(m); if (!m) { setStep(step === 0 && rapide ? 2 : step + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
  const basculerPhare = (code: string) => {
    setErr('');
    setE((x) => {
      const garde = x.formule === 'inter' ? x.codes : [];
      return { ...x, formule: 'inter', codes: garde.includes(code) ? garde.filter((c) => c !== code) : [...garde, code] };
    });
  };
  const nbPhares = e.formule === 'inter' ? e.codes.filter(estPhare).length : 0;

  const envoyer = async () => {
    const m = valider(2); setErr(m); if (m) return;
    setSending(true);
    try {
      const r = await fetch(FN_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '' },
        body: JSON.stringify({
          ...e, autreSuivi: undefined,
          nb_participants: Math.max(e.nb ? Number(e.nb) : 0, avecParticipants ? nommes.length : 0) || null,
          codes: e.formule === 'inter' || e.formule === 'webinaire' ? e.codes : [], langue: lang,
          participants: avecParticipants ? nommes.map((x) => ({ prenom: x.prenom.trim(), nom: x.nom.trim(), fonction: x.fonction.trim(), email: x.email.trim() })) : [],
          prise_en_charge: avecParticipants && e.prise_en_charge ? e.prise_en_charge : null,
          ...(avecParticipants && e.autreSuivi ? {} : { suivi_nom: '', suivi_fonction: '', suivi_email: '', suivi_telephone: '' }),
          aide_hebergement: avecAide && e.aide_hebergement, aide_visa: avecAide && e.aide_visa,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(String(d?.erreur ?? ''));
      setDone({ numero: d.numero ?? '', pdf: d.pdf, emails: d.emails });
      try { localStorage.removeItem(BROUILLON); } catch { /* ignore */ }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (x) {
      const m = String((x as Error).message);
      setErr(m.includes('trop_de_demandes') ? t.erreurs.limite : m.includes('participant_invalide') ? t.erreurs.participant : t.erreurs.envoi);
    } finally { setSending(false); }
  };

  const telechargerPdf = () => {
    if (!done?.pdf) return;
    const bytes = Uint8Array.from(atob(done.pdf), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    Object.assign(document.createElement('a'), { href: url, download: `CRF-Perfection-${done.numero}.pdf` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <>
      <Seo path={l('inscription')} lang={lang} title={t.seoT} description={t.seoD} />
      <section className="section section--dark on-dark page-hero ins-hero" aria-labelledby="ins-t">
        <div className="container cover__inner" style={{ textAlign: 'center' }}>
          <span className="eyebrow">{t.eyebrow}</span>
          <h1 id="ins-t" className="h1">{t.titre[0]}<span className="accent">{t.titre[1]}</span>{t.titre[2]}</h1>
          <p className="cover__lead">{t.chapo}</p>
        </div>
      </section>

      <section className="section section--light ins">
        <div className="container ins__wrap">
          {done ? (
            <div className="box ins__done" role="status">
              <CheckCircle2 aria-hidden="true" className="ins__done-icon" />
              <h2 className="h2">{t.recu}</h2>
              {done.numero && <p className="ins__num"><span>{t.numero}</span><strong>{done.numero}</strong></p>}
              <p className="lead">{e.formule === 'conseil' ? t.merciProposition : done.emails === 'envoyes' ? t.merci(e.email) : t.merciSansMail}</p>
              <div className="btn-row" style={{ justifyContent: 'center' }}>
                {done.pdf && <button type="button" className="btn btn--primary" onClick={telechargerPdf}><Download aria-hidden="true" /> {t.pdf}</button>}
                <button type="button" className="btn btn--outline" onClick={() => { setDone(null); setE(VIDE); setStep(0); }}>{t.autre}</button>
                <Link to={l('catalogue')} className="btn btn--outline">{t.catalogue}</Link>
              </div>
            </div>
          ) : (
            <>
              <ol className="ins__steps" aria-label={t.eyebrow}>
                {t.etapes.map((s, i) => (
                  <li key={s} className={i < step ? 'is-done' : i === step ? 'is-current' : ''} aria-current={i === step ? 'step' : undefined}>
                    <span className="ins__dot">{i < step ? <Check aria-hidden="true" /> : i + 1}</span><span className="ins__label">{s}</span>
                  </li>
                ))}
              </ol>
              <div className="ins__bar" aria-hidden="true"><span style={{ width: `${((step + 1) / 3) * 100}%` }} /></div>

              <form className="box ins__form" noValidate onSubmit={(ev) => { ev.preventDefault(); if (step < 2) suivant(); else envoyer(); }}>
                <label className="hp" aria-hidden="true">Site web <input tabIndex={-1} autoComplete="off" value={e.site_web} onChange={(x) => up({ site_web: x.target.value })} /></label>

                {step === 0 && (
                  <fieldset className="ins__phares">
                    <legend><span className="ins__rappel">{t.pharesEyebrow}</span><strong className="ins__h">{t.pharesT}</strong><span className="muted">{t.pharesD}</span></legend>
                    {PHARES.map((f, i) => {
                      const s0 = f.sessions[0]; const on = e.formule === 'inter' && e.codes.includes(f.code); const ferme = fermee(f) && !on;
                      return (
                        <label key={f.code} className={`ins__phare${on ? ' is-checked' : ''}${ferme ? ' is-ferme' : ''}`}>
                          <input type="checkbox" checked={on} disabled={ferme} onChange={() => basculerPhare(f.code)} />
                          <span className="ins__pnum" aria-hidden="true">{i + 1}</span>
                          <span className="ins__ptext">
                            <span className="ins__pform">{t.formation} {i + 1}{s0 && <> · {moisDe(s0.debut, lang)}</>}</span>
                            <strong>{courtDe(f, lang)}</strong>
                            <span className="ins__plieu">{s0 && ISO[s0.pays] && <Drapeau code={ISO[s0.pays]} nom={s0.pays} />}<b>{s0?.ville}</b> · {lang === 'en' ? FORMATIONS_EN[f.code].periode : f.periode} · {f.jours} {t.jours}</span>
                            <span className="ins__pcible">{lang === 'en' ? FORMATIONS_EN[f.code].cible : f.cible}</span>
                            <span className="ins__pinclus"><span className={transportInclus(f) ? 'is-in' : ''}>{transportInclus(f) ? t.inclus.tlIn : t.inclus.tlOut}</span><span>{t.inclus.heb}</span></span>
                            {f.etat !== 'ouverte' && <em className={`etat-formation__badge etat-formation__badge--${f.etat}`}>{ETATS[f.etat][lang]}</em>}
                          </span>
                          <span className="ins__pcheck"><Check aria-hidden="true" /><span>{on ? t.choisie : t.choisir}</span></span>
                        </label>
                      );
                    })}
                    {nbPhares > 0 && <button type="submit" className="btn btn--primary ins__pgo">{t.continuerN(nbPhares)} <ArrowRight aria-hidden="true" /></button>}
                  </fieldset>
                )}
                {step === 0 && (
                  <fieldset className="ins__formules">
                    <legend><strong className="ins__h">{t.autresFormules}</strong> <span className="muted">{t.autresD}</span></legend>
                    {ORDRE.map((f) => {
                      const Icon = ICONES[f];
                      return (
                        <label key={f} className={`ins__formule${e.formule === f ? ' is-checked' : ''}`}>
                          <input type="radio" name="formule" checked={e.formule === f} onChange={() => up({ formule: f, codes: f === e.formule ? e.codes : [] })} />
                          <span className="ins__ficon"><Icon aria-hidden="true" /></span>
                          <span className="ins__ftext"><strong>{t.formules[f].t}</strong><span>{t.formules[f].d}</span></span>
                          <span className="ins__check" aria-hidden="true"><Check /></span>
                        </label>
                      );
                    })}
                  </fieldset>
                )}

                {step === 1 && (
                  <div className="ins__step">
                    <p className="ins__rappel">{t.formules[e.formule as Formule].t}</p>
                    {(e.formule === 'inter' || e.formule === 'webinaire') && (
                      <>
                        <h2 className="ins__h">{t.choisirFormations}</h2>
                        <label className="field field--search"><span className="sr-only">{t.rechercher}</span><Search aria-hidden="true" />
                          <input type="search" placeholder={t.rechercher} value={q} onChange={(x) => setQ(x.target.value)} /></label>
                        {liste.map(({ k, items }) => items.length > 0 && (
                          <fieldset key={k} className="ins__liste">
                            <legend>{lang === 'en' ? ({ T: 'Track 1 · Flagship', W: 'Webinars', C: 'Track 3 · Other courses', B: 'Track 2 · Targeted' } as const)[k] : FAMILLES[k].nom}</legend>
                            {items.map((f) => (
                              <label key={f.code} className={`ins__item${e.codes.includes(f.code) ? ' is-checked' : ''}${fermee(f) ? ' is-ferme' : ''}`}>
                                <input type="checkbox" checked={e.codes.includes(f.code)} disabled={fermee(f) && !e.codes.includes(f.code)} onChange={() => up({ codes: e.codes.includes(f.code) ? e.codes.filter((c) => c !== f.code) : [...e.codes, f.code] })} />
                                <span className="code code--navy">{f.code}</span>
                                <span className="ins__itext"><strong>{titreDe(f, lang)}</strong><span>{detailDe(f, lang)}</span>
                                  {estPhare(f.code) && <span className="ins__pinclus"><span className={transportInclus(f) ? 'is-in' : ''}>{transportInclus(f) ? t.inclus.tlIn : t.inclus.tlOut}</span><span>{t.inclus.heb}</span></span>}
                                  {f.etat !== 'ouverte' && <em className={`etat-formation__badge etat-formation__badge--${f.etat}`}>{ETATS[f.etat][lang]}</em>}</span>
                              </label>
                            ))}
                          </fieldset>
                        ))}
                        {liste.every((x) => x.items.length === 0) && <p className="muted">{t.aucune}</p>}
                        <label className="field field--block ins__nb"><span>{t.nb}</span>
                          <input type="number" min={1} max={500} inputMode="numeric" value={e.nb} onChange={(x) => up({ nb: x.target.value })} /></label>
                      </>
                    )}
                    {e.formule === 'sur_mesure' && (
                      <>
                        <label className="field field--block"><span>{t.theme}</span>
                          <textarea rows={4} placeholder={t.themePh} value={e.theme} onChange={(x) => up({ theme: x.target.value })} /></label>
                        <label className="field field--block ins__nb"><span>{t.nb}</span>
                          <input type="number" min={1} max={500} inputMode="numeric" value={e.nb} onChange={(x) => up({ nb: x.target.value })} /></label>
                      </>
                    )}
                    {e.formule === 'copaf' && <p className="note">{t.copafTxt} <a href={SITE.copafUrl} target="_blank" rel="noopener">copaf-ports.com</a></p>}
                    {e.formule === 'conseil' && (
                      <>
                        <label className="field field--block"><span>{t.themeConseil}</span>
                          <textarea rows={4} placeholder={t.themeConseilPh} value={e.theme} onChange={(x) => up({ theme: x.target.value })} /></label>
                        <p className="note">{t.conseilTxt}</p>
                      </>
                    )}
                  </div>
                )}

                {step === 2 && (
                  <div className="ins__step">
                    {choisies.length > 0 && (
                      <div className="ins__resume"><span>{t.resume}</span>{choisies.map((f) => <span key={f.code} className="ins__chip"><span className="code code--navy">{f.code}</span> {estPhare(f.code) ? courtDe(f, lang) : titreDe(f, lang)}</span>)}</div>
                    )}
                    {rapide && <label className="field field--block ins__nb"><span>{t.nb}</span>
                      <input type="number" min={1} max={500} inputMode="numeric" value={e.nb} onChange={(x) => up({ nb: x.target.value })} /></label>}
                    <div className="form-grid">
                      {([['nom', t.nom, 'name', 'text', true], ['fonction', t.fonction, 'organization-title', 'text', false], ['organisation', t.organisation, 'organization', 'text', true],
                        ['pays', t.pays, 'country-name', 'text', false], ['email', t.email, 'email', 'email', true], ['telephone', t.tel, 'tel', 'tel', false]] as const).map(([k, lab, ac, ty, req]) => (
                        <label key={k} className="field field--block"><span>{lab}{req && <> <abbr title={t.obligatoire}>*</abbr></>}</span>
                          <input type={ty} autoComplete={ac} required={req} value={e[k]} onChange={(x) => up({ [k]: x.target.value } as Partial<Etat>)} /></label>
                      ))}
                      <label className="field field--block field--wide"><span>{e.formule === 'conseil' ? t.theme : t.message}</span>
                        <textarea rows={4} value={e.formule === 'conseil' ? e.theme : e.message} onChange={(x) => up(e.formule === 'conseil' ? { theme: x.target.value } : { message: x.target.value })} /></label>
                    </div>

                    {avecParticipants && (
                      <fieldset className="ins__bloc">
                        <legend><strong className="ins__h">{t.participantsT}{nommes.length > 0 && <> ({nommes.length})</>}</strong> <span className="muted">{t.participantsD}</span></legend>
                        {e.participants.map((p, i) => (
                          <div key={i} className="ins__part">
                            <span className="ins__pnum" aria-hidden="true">{i + 1}</span>
                            {([['prenom', t.prenom, 'given-name', 'text'], ['nom', t.nomP, 'family-name', 'text'], ['fonction', t.fonction, 'organization-title', 'text'], ['email', t.emailP, 'email', 'email']] as const).map(([k, lab, ac, ty]) => (
                              <label key={k} className="field field--block"><span>{lab}</span>
                                <input type={ty} autoComplete={i === 0 ? ac : 'off'} value={p[k]} onChange={(x) => upPart(i, { [k]: x.target.value })} /></label>
                            ))}
                            {e.participants.length > 1 && <button type="button" className="ins__retirer" aria-label={`${t.retirer} ${i + 1}`} title={t.retirer}
                              onClick={() => up({ participants: e.participants.filter((_, j) => j !== i) })}><X aria-hidden="true" /></button>}
                          </div>
                        ))}
                        {e.participants.length < 30
                          ? <button type="button" className="btn btn--outline btn--sm" onClick={() => up({ participants: [...e.participants, { ...PART_VIDE }] })}><Plus aria-hidden="true" /> {t.ajouter}</button>
                          : <p className="muted">{t.maxParts}</p>}
                      </fieldset>
                    )}

                    {avecParticipants && (
                      <fieldset className="ins__bloc">
                        <legend><strong className="ins__h">{t.pecT}</strong></legend>
                        <div className="ins__pecs">
                          {PECS.map((k) => (
                            <label key={k} className={`ins__pec${e.prise_en_charge === k ? ' is-checked' : ''}`}>
                              <input type="radio" name="pec" checked={e.prise_en_charge === k} onChange={() => up({ prise_en_charge: k })} /><span>{t.pecs[k]}</span></label>
                          ))}
                        </div>
                        <label className="check"><input type="checkbox" checked={e.autreSuivi} onChange={(x) => up({ autreSuivi: x.target.checked })} /><span>{t.suiviCase}</span></label>
                        {e.autreSuivi && (
                          <div className="form-grid ins__suivi">
                            <p className="ins__rappel field--wide">{t.suiviT}</p>
                            {([['suivi_nom', t.nom, 'text'], ['suivi_fonction', t.fonction, 'text'], ['suivi_email', t.email, 'email'], ['suivi_telephone', t.tel, 'tel']] as const).map(([k, lab, ty]) => (
                              <label key={k} className="field field--block"><span>{lab}</span>
                                <input type={ty} autoComplete="off" value={e[k]} onChange={(x) => up({ [k]: x.target.value } as Partial<Etat>)} /></label>
                            ))}
                          </div>
                        )}
                      </fieldset>
                    )}

                    {avecAide && (
                      <fieldset className="ins__bloc">
                        <legend><strong className="ins__h">{t.aideT}</strong></legend>
                        <label className="check"><input type="checkbox" checked={e.aide_hebergement} onChange={(x) => up({ aide_hebergement: x.target.checked })} /><span>{t.aideHeb}</span></label>
                        <label className="check"><input type="checkbox" checked={e.aide_visa} onChange={(x) => up({ aide_visa: x.target.checked })} /><span>{t.aideVisa}</span></label>
                      </fieldset>
                    )}

                    <label className="check"><input type="checkbox" checked={e.consentement} onChange={(x) => up({ consentement: x.target.checked })} />
                      <span>{t.consent} <Link to={l('confidentialite')} target="_blank">{t.politique}</Link>. *</span></label>
                  </div>
                )}

                {err && <p className="error" role="alert">{err}</p>}
                <div className="form__nav">
                  {step > 0 && <button type="button" className="btn btn--outline" onClick={() => { setErr(''); setStep(step === 2 && rapide ? 0 : step - 1); }}><ArrowLeft aria-hidden="true" /> {t.retour}</button>}
                  <button type="submit" className="btn btn--primary" disabled={sending}>
                    {step < 2 ? <>{t.continuer} <ArrowRight aria-hidden="true" /></> : sending ? t.envoi : t.envoyer}
                  </button>
                </div>
              </form>

              <aside className="ins__contact" aria-label={t.contactT}>
                <div><strong>{t.contactT}</strong> <span className="muted">{t.contactD}</span></div>
                <div className="ins__contact-btns">
                  {SITE.contact.whatsapp && <a className="btn btn--primary btn--sm" href={`https://wa.me/${SITE.contact.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener"><MessageCircle aria-hidden="true" /> {t.whatsapp}</a>}
                  {SITE.contact.telephones.map((x) => (
                    <a key={x.tel} className="btn btn--outline btn--sm" href={`tel:${x.tel}`}><Phone aria-hidden="true" /> {x.affiche} <span className="muted">· {x.libelle}</span></a>
                  ))}
                </div>
              </aside>
            </>
          )}
        </div>
      </section>
    </>
  );
}
