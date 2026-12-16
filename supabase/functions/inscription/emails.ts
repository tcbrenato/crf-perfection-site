// Modèles d'e-mails (HTML compatible messageries : tableaux, styles en ligne, largeur 600 px).
export type Lang = 'fr' | 'en';

export interface Ligne { code: string; intitule: string; detail?: string }
export interface Demande {
  numero: string; formule: string; lang: Lang; items: Ligne[];
  nom?: string; fonction?: string; organisation?: string; pays?: string; email?: string; telephone?: string;
  nb_participants?: number | string | null; theme?: string; message?: string;
  participants?: { prenom?: string; nom?: string; fonction?: string; email?: string }[];
  prise_en_charge?: string | null; suivi_nom?: string; suivi_fonction?: string; suivi_email?: string; suivi_telephone?: string;
  aide_hebergement?: boolean; aide_visa?: boolean;
}

const SITE = 'https://crfperfection.pro';
const C = { navy: '#1B2A41', navy2: '#22334E', bordeaux: '#96111C', light: '#F5F6F8', line: '#E4E7EC', muted: '#4A5870', white: '#FFFFFF' };
const FONT = "font-family:'Inter','Segoe UI',Helvetica,Arial,sans-serif;";

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const nl2br = (s: unknown) => esc(s).replace(/\n/g, '<br>');

const FORMULES: Record<Lang, Record<string, string>> = {
  fr: { inter: 'Formation inter-entreprises', sur_mesure: 'Formation sur mesure', webinaire: 'Webinaire', copaf: 'COPAF 2027 (pré-inscription)', conseil: 'Demande de proposition' },
  en: { inter: 'Open (multi-company) course', sur_mesure: 'Tailored in-house training', webinaire: 'Webinar', copaf: 'COPAF 2027 (pre-registration)', conseil: 'Request for a proposal' },
};

const L = {
  fr: {
    preClient: (n: string) => `Demande ${n} bien reçue : notre équipe vous contacte sous 24 heures.`,
    titreClient: 'Votre demande est bien reçue', bonjour: (nom: string) => `Bonjour ${nom},`,
    introClient: 'Merci pour votre intérêt. Nous avons bien enregistré votre demande d’inscription. Vous trouverez ci-dessous son récapitulatif, également joint en PDF.',
    numero: 'Numéro de demande', formule: 'Formule choisie', formations: 'Formation(s)', part: 'Participants (estimation)', besoin: 'Besoin exprimé', message: 'Votre message',
    coord: 'Vos coordonnées', demande: 'Votre demande', suite: 'Et maintenant ?',
    etapes: ['Un conseiller vous contacte sous 24 heures.', 'Ensemble, nous confirmons les participants, les dates, les tarifs et les modalités.', 'Vous recevez ensuite une proposition et, le cas échéant, une facture proforma.'],
    paiement: 'Aucun paiement n’est demandé à ce stade.',
    bouton: 'Découvrir nos formations', signature: 'L’équipe CRF Perfection', cordialement: 'Cordialement,',
    pied: 'Vous recevez cet e-mail car une demande a été faite sur crfperfection.pro avec cette adresse. Pour toute question, répondez simplement à ce message.',
    slogan: 'Former. Conseiller. Faire rayonner.', catalogue: '/catalogue-2027/',
  },
  en: {
    preClient: (n: string) => `Request ${n} received: our team will contact you within 24 hours.`,
    titreClient: 'Your request has been received', bonjour: (nom: string) => `Dear ${nom},`,
    introClient: 'Thank you for your interest. We have registered your request. Please find its summary below; it is also attached as a PDF.',
    numero: 'Request number', formule: 'Selected option', formations: 'Course(s)', part: 'Participants (estimate)', besoin: 'Your need', message: 'Your message',
    coord: 'Your details', demande: 'Your request', suite: 'What happens next?',
    etapes: ['An advisor will contact you within 24 hours.', 'Together we confirm participants, dates, fees and arrangements.', 'You then receive a proposal and, where applicable, a pro forma invoice.'],
    paiement: 'No payment is required at this stage.',
    bouton: 'Explore our courses', signature: 'The CRF Perfection team', cordialement: 'Kind regards,',
    pied: 'You are receiving this email because a request was made on crfperfection.pro with this address. If you have any questions, simply reply to this message.',
    slogan: 'Train. Advise. Inspire.', catalogue: '/en/catalogue-2027/',
  },
};

/** Formule « conseil » : demande de proposition (vocabulaire neutre, sans « inscription »). */
const PROPOSITION = {
  fr: {
    preClient: (n: string) => `Demande ${n} bien reçue : notre équipe vous contacte sous 24 heures.`,
    introClient: 'Merci pour votre intérêt. Nous avons bien enregistré votre demande de proposition. Vous trouverez ci-dessous son récapitulatif, également joint en PDF.',
    etapes: ['Un conseiller vous contacte sous 24 heures.', 'Ensemble, nous précisons votre besoin.', 'Vous recevez ensuite une proposition adaptée.'],
    paiement: 'Aucun engagement n’est pris à ce stade.',
  },
  en: {
    preClient: (n: string) => `Request ${n} received: our team will contact you within 24 hours.`,
    introClient: 'Thank you for your interest. We have registered your request for a proposal. Please find its summary below; it is also attached as a PDF.',
    etapes: ['An advisor will contact you within 24 hours.', 'Together we clarify your needs.', 'You then receive a tailored proposal.'],
    paiement: 'No commitment is made at this stage.',
  },
};
const PEC: Record<Lang, Record<string, string>> = {
  fr: { organisation: 'Par l’organisation (port, entreprise)', participant: 'Par le participant', mixte: 'Mixte', a_definir: 'À définir' },
  en: { organisation: 'The organisation (port, company)', participant: 'The participant', mixte: 'Shared', a_definir: 'To be decided' },
};
const X = {
  fr: { participants: 'Participants', pec: 'Prise en charge des frais', suivi: 'Suivi du dossier', aide: 'Aide demandée', heb: 'Hébergement', visa: 'Visa' },
  en: { participants: 'Participants', pec: 'Fees paid by', suivi: 'Follow-up contact', aide: 'Assistance requested', heb: 'Accommodation', visa: 'Visa' },
};
/** Lignes communes : participants nommés, prise en charge, suivi, aide hébergement / visa. */
function complements(d: Demande, lang: Lang) {
  const x = X[lang];
  const parts = (d.participants ?? []).filter((p) => String(p?.nom ?? '').trim());
  const aides = [d.aide_hebergement ? x.heb : '', d.aide_visa ? x.visa : ''].filter(Boolean).join(', ');
  const suivi = [d.suivi_nom, d.suivi_fonction, d.suivi_email, d.suivi_telephone].filter(Boolean).map(esc).join('<br>');
  return [
    parts.length ? rangee(`${x.participants} (${parts.length})`, parts.map((p, i) => `${i + 1}. ${esc([p.prenom, p.nom].filter(Boolean).join(' '))}${p.fonction ? ` · ${esc(p.fonction)}` : ''}${p.email ? ` · ${esc(p.email)}` : ''}`).join('<br>')) : '',
    d.prise_en_charge ? rangee(x.pec, esc(PEC[lang][d.prise_en_charge] ?? d.prise_en_charge)) : '',
    suivi ? rangee(x.suivi, suivi) : '',
    aides ? rangee(x.aide, `<span style="color:${C.bordeaux}">${esc(aides)}</span>`) : '',
  ].join('');
}
const textesMail = (lang: Lang, formule: string) => (formule === 'conseil' ? { ...L[lang], ...PROPOSITION[lang] } : L[lang]);

/* — Briques — */
function cadre(contenu: string, preheader: string, lang: Lang) {
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>CRF Perfection</title></head>
<body style="margin:0;padding:0;background:${C.light};${FONT}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.light}">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.light}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${C.white};border-radius:18px;overflow:hidden;border:1px solid ${C.line}">
<tr><td style="background:${C.navy};padding:26px 32px">
  <a href="${SITE}" style="text-decoration:none"><img src="${SITE}/logos/crf-perfection-blanc.png" width="190" alt="CRF Perfection" style="display:block;border:0;width:190px;height:auto"></a>
</td></tr>
<tr><td style="background:${C.bordeaux};height:4px;line-height:4px;font-size:0">&nbsp;</td></tr>
${contenu}
<tr><td style="background:${C.navy};padding:24px 32px;${FONT}">
  <p style="margin:0 0 6px;color:${C.white};font-size:14px;font-weight:700">${esc(L[lang].slogan)}</p>
  <p style="margin:0;color:#A9B2C1;font-size:12px;line-height:1.7">contact@crfperfection.pro · +229 01 69 30 30 19 · +1 (240) 978-4155<br><a href="${SITE}" style="color:#A9B2C1">crfperfection.pro</a></p>
</td></tr>
</table>
</td></tr></table></body></html>`;
}

const rangee = (k: string, v: string) => `<tr>
  <td style="padding:9px 0;border-bottom:1px solid ${C.line};color:${C.muted};font-size:13px;width:38%;vertical-align:top;${FONT}">${esc(k)}</td>
  <td style="padding:9px 0;border-bottom:1px solid ${C.line};color:${C.navy};font-size:14px;font-weight:600;vertical-align:top;${FONT}">${v}</td></tr>`;

function formationsHtml(items: Ligne[]) {
  return items.map((i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px"><tr>
    <td width="46" valign="top" style="padding-top:2px"><span style="display:inline-block;background:${C.navy};color:${C.white};font-size:12px;font-weight:800;border-radius:6px;padding:4px 8px;${FONT}">${esc(i.code)}</span></td>
    <td valign="top" style="${FONT}"><div style="color:${C.navy};font-size:14px;font-weight:700;line-height:1.4">${esc(i.intitule)}</div>${i.detail ? `<div style="color:${C.muted};font-size:12px;margin-top:2px">${esc(i.detail)}</div>` : ''}</td>
  </tr></table>`).join('');
}

function blocTitre(t: string) {
  return `<p style="margin:26px 0 10px;color:${C.bordeaux};font-size:11px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;${FONT}">${esc(t)}</p>`;
}

function bouton(href: string, texte: string, plein = true) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-table;margin:6px 8px 0 0"><tr><td style="border-radius:999px;background:${plein ? C.bordeaux : C.white};border:1.5px solid ${plein ? C.bordeaux : C.line}">
  <a href="${href}" style="display:inline-block;padding:12px 24px;color:${plein ? C.white : C.navy};font-size:14px;font-weight:700;text-decoration:none;border-radius:999px;${FONT}">${esc(texte)}</a></td></tr></table>`;
}

function badgeNumero(label: string, numero: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 4px"><tr><td style="background:${C.light};border:1px solid ${C.line};border-radius:12px;padding:12px 18px;${FONT}">
  <div style="color:${C.muted};font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase">${esc(label)}</div>
  <div style="color:${C.navy};font-size:24px;font-weight:800;letter-spacing:1px;margin-top:2px">${esc(numero)}</div></td></tr></table>`;
}

/* — E-mail envoyé à la personne qui s'inscrit — */
export function mailClient(d: Demande) {
  const t = textesMail(d.lang, d.formule);
  const recap = [
    rangee(t.formule, esc(FORMULES[d.lang][d.formule] ?? d.formule)),
    d.nb_participants ? rangee(t.part, esc(d.nb_participants)) : '',
    d.theme ? rangee(t.besoin, nl2br(d.theme)) : '',
    d.message ? rangee(t.message, nl2br(d.message)) : '',
    complements(d, d.lang),
  ].join('');
  const coord = [d.nom, d.fonction, d.organisation, d.pays, d.email, d.telephone].filter(Boolean).map(esc).join('<br>');
  const contenu = `<tr><td style="padding:34px 32px 8px;${FONT}">
    <h1 style="margin:0;color:${C.navy};font-size:24px;line-height:1.25;font-weight:800">${esc(t.titreClient)}</h1>
    <p style="margin:18px 0 0;color:${C.navy};font-size:15px;line-height:1.6">${esc(t.bonjour(d.nom ?? ''))}</p>
    <p style="margin:8px 0 0;color:${C.muted};font-size:15px;line-height:1.6">${esc(t.introClient)}</p>
    ${badgeNumero(t.numero, d.numero)}
    ${d.items.length ? blocTitre(t.formations) + formationsHtml(d.items) : ''}
    ${blocTitre(t.demande)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${recap}</table>
    ${blocTitre(t.coord)}
    <p style="margin:0;color:${C.navy};font-size:14px;line-height:1.7">${coord}</p>
  </td></tr>
  <tr><td style="padding:22px 32px 8px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.navy};border-radius:14px"><tr><td style="padding:22px 24px;${FONT}">
      <p style="margin:0 0 12px;color:${C.white};font-size:16px;font-weight:700">${esc(t.suite)}</p>
      ${t.etapes.map((e, i) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px"><tr>
        <td valign="top" width="30"><span style="display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;border-radius:50%;border:1px solid rgba(255,255,255,.5);color:${C.white};font-size:12px;font-weight:700">${i + 1}</span></td>
        <td style="color:#E4E7EC;font-size:14px;line-height:1.5;${FONT}">${esc(e)}</td></tr></table>`).join('')}
      <p style="margin:10px 0 0;color:#A9B2C1;font-size:13px">${esc(t.paiement)}</p>
    </td></tr></table>
  </td></tr>
  <tr><td style="padding:18px 32px 32px;${FONT}">
    ${bouton(SITE + t.catalogue, t.bouton)}
    <p style="margin:22px 0 0;color:${C.navy};font-size:14px;line-height:1.6">${esc(t.cordialement)}<br><strong>${esc(t.signature)}</strong></p>
    <p style="margin:18px 0 0;color:${C.muted};font-size:12px;line-height:1.6">${esc(t.pied)}</p>
  </td></tr>`;
  return cadre(contenu, t.preClient(d.numero), d.lang);
}

/* — Alerte envoyée à l'équipe CRF Perfection (toujours en français) — */
export function mailEquipe(d: Demande) {
  const lignes = [
    rangee('Formule', esc(FORMULES.fr[d.formule] ?? d.formule)),
    d.nb_participants ? rangee('Participants (estimation)', esc(d.nb_participants)) : '',
    d.theme ? rangee('Besoin exprimé', nl2br(d.theme)) : '',
    d.message ? rangee('Message', nl2br(d.message)) : '',
    complements(d, 'fr'),
    rangee('Langue du site', d.lang === 'en' ? 'Anglais' : 'Français'),
  ].join('');
  const contact = [
    rangee('Nom', esc(d.nom)), d.fonction ? rangee('Fonction', esc(d.fonction)) : '', rangee('Organisation', esc(d.organisation)),
    d.pays ? rangee('Pays', esc(d.pays)) : '',
    rangee('E-mail', `<a href="mailto:${esc(d.email)}" style="color:${C.navy}">${esc(d.email)}</a>`),
    d.telephone ? rangee('Téléphone', `<a href="tel:${esc(String(d.telephone).replace(/\s/g, ''))}" style="color:${C.navy}">${esc(d.telephone)}</a>`) : '',
  ].join('');
  const sujetReponse = encodeURIComponent(`Votre demande ${d.numero} · CRF Perfection`);
  const contenu = `<tr><td style="padding:30px 32px 8px;${FONT}">
    <p style="margin:0;display:inline-block;background:#FBE9EA;color:${C.bordeaux};font-size:11px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;border-radius:999px;padding:6px 12px">${d.formule === 'conseil' ? 'Demande de proposition' : 'Nouvelle demande'} · à traiter sous 24 h</p>
    <h1 style="margin:16px 0 0;color:${C.navy};font-size:22px;line-height:1.3;font-weight:800">${esc(d.organisation)}</h1>
    <p style="margin:6px 0 0;color:${C.muted};font-size:14px">${esc(d.nom)}${d.fonction ? ` · ${esc(d.fonction)}` : ''}</p>
    ${badgeNumero('Numéro de demande', d.numero)}
    ${d.items.length ? blocTitre('Formation(s) demandée(s)') + formationsHtml(d.items) : ''}
    ${blocTitre('Demande')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${lignes}</table>
    ${blocTitre('Contact')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${contact}</table>
  </td></tr>
  <tr><td style="padding:22px 32px 32px;${FONT}">
    ${bouton(`mailto:${esc(d.email)}?subject=${sujetReponse}`, `Répondre à ${d.nom ?? 'la personne'}`)}
    ${bouton(`${SITE}/admin/`, 'Ouvrir l’administration', false)}
    <p style="margin:18px 0 0;color:${C.muted};font-size:12px;line-height:1.6">Le récapitulatif PDF envoyé à la personne est joint à cet e-mail.</p>
  </td></tr>`;
  return cadre(contenu, `Nouvelle demande ${d.numero} · ${d.organisation ?? ''}`, 'fr');
}

/* — E-mail libre envoyé depuis le panneau d'administration (même habillage) — */
export function mailLibre(sujet: string, message: string, lang: Lang = 'fr') {
  const t = L[lang];
  const contenu = `<tr><td style="padding:34px 32px 8px;${FONT}">
    <h1 style="margin:0;color:${C.navy};font-size:22px;line-height:1.3;font-weight:800">${esc(sujet)}</h1>
    <div style="margin:18px 0 0;color:${C.navy};font-size:15px;line-height:1.7">${nl2br(message)}</div>
  </td></tr>
  <tr><td style="padding:22px 32px 32px;${FONT}">
    <p style="margin:0;color:${C.navy};font-size:14px;line-height:1.6">${esc(t.cordialement)}<br><strong>${esc(t.signature)}</strong></p>
  </td></tr>`;
  return cadre(contenu, message.slice(0, 120), lang);
}
