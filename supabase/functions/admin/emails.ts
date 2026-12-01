// Modèles d'e-mails du panneau d'administration (copie allégée de inscription/emails.ts ; HTML compatible messageries : tableaux, styles en ligne, largeur 600 px).
export type Lang = 'fr' | 'en';

const SITE = 'https://crfperfection.pro';
const C = { navy: '#1B2A41', navy2: '#22334E', bordeaux: '#96111C', light: '#F5F6F8', line: '#E4E7EC', muted: '#4A5870', white: '#FFFFFF' };
const FONT = "font-family:'Inter','Segoe UI',Helvetica,Arial,sans-serif;";

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const nl2br = (s: unknown) => esc(s).replace(/\n/g, '<br>');

const L = {
  fr: { signature: 'L’équipe CRF Perfection', cordialement: 'Cordialement,', slogan: 'Former. Conseiller. Faire rayonner.' },
  en: { signature: 'The CRF Perfection team', cordialement: 'Kind regards,', slogan: 'Train. Advise. Inspire.' },
};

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

function bouton(href: string, texte: string, plein = true) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-table;margin:6px 8px 0 0"><tr><td style="border-radius:999px;background:${plein ? C.bordeaux : C.white};border:1.5px solid ${plein ? C.bordeaux : C.line}">
  <a href="${href}" style="display:inline-block;padding:12px 24px;color:${plein ? C.white : C.navy};font-size:14px;font-weight:700;text-decoration:none;border-radius:999px;${FONT}">${esc(texte)}</a></td></tr></table>`;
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

/* — Invitation d'un membre de l'équipe au panneau d'administration — */
export function mailInvitation(nom: string, lien: string, invitePar: string, oubli = false) {
  const intro = oubli
    ? 'Vous avez demandé à choisir un nouveau mot de passe pour le panneau d’administration de crfperfection.pro. Cliquez sur le bouton ci-dessous. Si vous n’êtes pas à l’origine de cette demande, ignorez simplement cet e-mail.'
    : `${invitePar} vous a ajouté(e) à l’équipe qui gère les demandes du site crfperfection.pro. Cliquez sur le bouton ci-dessous pour choisir votre mot de passe et entrer dans le panneau.`;
  const contenu = `<tr><td style="padding:34px 32px 8px;${FONT}">
    <h1 style="margin:0;color:${C.navy};font-size:22px;line-height:1.3;font-weight:800">${oubli ? 'Choisir votre mot de passe' : 'Votre accès au panneau d’administration'}</h1>
    <p style="margin:18px 0 0;color:${C.navy};font-size:15px;line-height:1.7">Bonjour${nom ? ' ' + esc(nom) : ''},<br><br>${esc(intro)}</p>
    <p style="margin:24px 0 0">${bouton(lien, 'Choisir mon mot de passe')}</p>
    <p style="margin:22px 0 0;color:${C.muted};font-size:13px;line-height:1.6">Ce lien est personnel et expire rapidement. S’il a expiré, ouvrez ${SITE}/admin/ et cliquez sur « Mot de passe oublié ou jamais défini ? ».</p>
  </td></tr>
  <tr><td style="padding:22px 32px 32px;${FONT}">
    <p style="margin:0;color:${C.navy};font-size:14px;line-height:1.6">Cordialement,<br><strong>L’équipe CRF Perfection</strong></p>
  </td></tr>`;
  return cadre(contenu, 'Votre accès au panneau d’administration CRF Perfection', 'fr');
}

/* — Lettre d'information (newsletter) — */
export function mailNewsletter(sujet: string, contenu: string, desinscription: string, lang: Lang = 'fr') {
  const t = L[lang];
  const pied = lang === 'en'
    ? `You receive this newsletter because you subscribed on crfperfection.pro. <a href="${desinscription}" style="color:${C.muted}">Unsubscribe</a>.`
    : `Vous recevez cette lettre car vous vous êtes inscrit(e) sur crfperfection.pro. <a href="${desinscription}" style="color:${C.muted}">Se désinscrire</a>.`;
  const corps = `<tr><td style="padding:34px 32px 8px;${FONT}">
    <p style="margin:0 0 10px;color:${C.bordeaux};font-size:11px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase">${lang === 'en' ? 'Newsletter' : 'Lettre d’information'}</p>
    <h1 style="margin:0;color:${C.navy};font-size:24px;line-height:1.3;font-weight:800">${esc(sujet)}</h1>
    <div style="margin:18px 0 0;color:${C.navy};font-size:15px;line-height:1.7">${liens(nl2br(contenu))}</div>
  </td></tr>
  <tr><td style="padding:22px 32px 8px;${FONT}">
    ${bouton(SITE + (lang === 'en' ? '/en/' : '/catalogue-2027/'), lang === 'en' ? 'Visit our website' : 'Voir le catalogue 2027')}
    <p style="margin:22px 0 0;color:${C.navy};font-size:14px;line-height:1.6">${esc(t.cordialement)}<br><strong>${esc(t.signature)}</strong></p>
  </td></tr>
  <tr><td style="padding:8px 32px 28px;${FONT}"><p style="margin:0;color:${C.muted};font-size:12px;line-height:1.6">${pied}</p></td></tr>`;
  return cadre(corps, contenu.slice(0, 120), lang);
}

/** Rend cliquables les adresses web d'un texte déjà échappé. */
function liens(html: string) {
  return html.replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" style="color:${C.bordeaux};font-weight:600">${u}</a>`);
}
