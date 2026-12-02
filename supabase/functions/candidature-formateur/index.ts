// Fonction « candidature-formateur » : reçoit le formulaire /devenir-formateur (multipart), contrôle l'anti-spam,
// enregistre la candidature, range le CV et la photo dans l'espace PRIVÉ « formateurs », puis envoie
// un e-mail de confirmation au candidat et une notification à l'équipe.
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM = Deno.env.get('MAIL_FROM_EQUIPE') ?? 'CRF Perfection <contact@crfperfection.pro>';
const NOTIFY = (Deno.env.get('MAIL_NOTIFY') ?? 'contact@crfperfection.pro').split(',').map((s) => s.trim()).filter(Boolean);
const SITE = 'https://crfperfection.pro';
const ORIGINES = [SITE, 'https://www.crfperfection.pro', 'http://localhost:4173', 'http://localhost:5173'];
const DOMAINES = ['Sûreté et sécurité portuaires', 'Cybersécurité et cyber-résilience', 'Intelligence artificielle et transformation numérique',
  'Marketing digital et communication', 'Management, leadership et ressources humaines', 'Gestion de projets et performance',
  'Opérations, logistique et développement durable portuaires'];
const LANGUES = ['Français', 'Anglais'];
const svc = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` };

const cors = (o: string | null) => ({
  'Access-Control-Allow-Origin': o && ORIGINES.includes(o) ? o : ORIGINES[0],
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin',
});
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const txt = (f: FormData, k: string, max: number) => String(f.get(k) ?? '').trim().slice(0, max);

/** Vérifie la signature binaire du fichier (et pas seulement son nom). */
async function typeReel(file: File): Promise<string | null> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'application/pdf';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45) return 'image/webp';
  return null;
}

function cadre(titre: string, corps: string) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#F5F6F8;font-family:'Inter','Segoe UI',Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F6F8"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fff;border-radius:18px;overflow:hidden;border:1px solid #E4E7EC">
<tr><td style="background:#1B2A41;padding:26px 32px"><img src="${SITE}/logos/crf-perfection-blanc.png" width="190" alt="CRF Perfection" style="display:block;border:0;width:190px;height:auto"></td></tr>
<tr><td style="background:#96111C;height:4px;line-height:4px;font-size:0">&nbsp;</td></tr>
<tr><td style="padding:32px;color:#1B2A41;font-size:15px;line-height:1.7"><h1 style="margin:0 0 16px;font-size:22px;line-height:1.3">${esc(titre)}</h1>${corps}</td></tr>
<tr><td style="background:#1B2A41;padding:20px 32px;color:#A9B2C1;font-size:12px;line-height:1.7">CRF Perfection · contact@crfperfection.pro · <a href="${SITE}" style="color:#A9B2C1">crfperfection.pro</a></td></tr>
</table></td></tr></table></body></html>`;
}

async function envoyer(to: string[], subject: string, html: string, replyTo?: string) {
  if (!RESEND) return false;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to, subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }) });
  return r.ok;
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { headers: h });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...h, 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return json({ erreur: 'methode' }, 405);

  let f: FormData;
  try { f = await req.formData(); } catch { return json({ erreur: 'requete_invalide' }, 400); }

  // Anti-spam : champ piège, délai minimal de saisie, fenêtre de validité du formulaire
  if (txt(f, 'site_web', 200)) return json({ ok: true });
  const t0 = Number(f.get('t0') ?? 0); const ecoule = Date.now() - t0;
  if (!t0 || ecoule < 8000 || ecoule > 6 * 3600_000) return json({ erreur: 'anti_spam' }, 400);

  const nom = txt(f, 'nom', 120), titre = txt(f, 'titre', 160), email = txt(f, 'email', 254).toLowerCase(), pays = txt(f, 'pays', 100);
  const bio = txt(f, 'bio', 400), telephone = txt(f, 'telephone', 40), diplomes = txt(f, 'diplomes', 2000), disponibilite = txt(f, 'disponibilite', 300);
  const languesAutres = txt(f, 'langues_autres', 200);
  const annees = Number(f.get('annees_experience'));
  const domaines = f.getAll('domaines').map(String).filter((d) => DOMAINES.includes(d));
  const langues = f.getAll('langues').map(String).filter((l) => LANGUES.includes(l));
  if (languesAutres) langues.push(...languesAutres.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 5));
  const cv = f.get('cv'), photo = f.get('photo');
  if (nom.length < 2 || titre.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !pays || !bio || !domaines.length || !langues.length
    || !Number.isInteger(annees) || annees < 0 || annees > 70) return json({ erreur: 'champs_invalides' }, 400);
  if (f.get('consentement_traitement') !== 'oui' || f.get('consentement_publication') !== 'oui') return json({ erreur: 'consentement_requis' }, 400);
  if (!(cv instanceof File) || cv.size > 5 * 1024 * 1024 || (await typeReel(cv)) !== 'application/pdf') return json({ erreur: 'cv_invalide' }, 400);
  if (!(photo instanceof File) || photo.size > 3 * 1024 * 1024) return json({ erreur: 'photo_invalide' }, 400);
  const typePhoto = await typeReel(photo);
  if (!typePhoto || typePhoto === 'application/pdf') return json({ erreur: 'photo_invalide' }, 400);

  // Limites de débit : une candidature par adresse en 24 h ; 30 candidatures par heure au total
  const compte = async (filtre: string) => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/formateurs?select=id&${filtre}`, { headers: { ...svc, Prefer: 'count=exact', Range: '0-0' } });
    return Number((r.headers.get('content-range') ?? '*/0').split('/')[1] ?? 0);
  };
  const ilYa = (ms: number) => new Date(Date.now() - ms).toISOString();
  if (await compte(`email=eq.${encodeURIComponent(email)}&created_at=gt.${ilYa(86_400_000)}`) > 0) return json({ erreur: 'deja_recue' }, 429);
  if (await compte(`created_at=gt.${ilYa(3_600_000)}`) >= 30) return json({ erreur: 'trop_de_demandes' }, 429);

  // Enregistrement
  const maintenant = new Date().toISOString();
  const ins = await fetch(`${SUPABASE_URL}/rest/v1/formateurs`, {
    method: 'POST', headers: { ...svc, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ nom, titre, email, telephone: telephone || null, domaines, langues, langues_autres: languesAutres || null, pays, bio,
      annees_experience: annees, diplomes: diplomes || null, disponibilite: disponibilite || null,
      consentement_traitement_at: maintenant, consentement_publication_at: maintenant }),
  });
  if (!ins.ok) return json({ erreur: 'enregistrement' }, 500);
  const [ligne] = await ins.json();

  // Fichiers dans l'espace privé
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[typePhoto]!;
  const depot = async (chemin: string, file: File, type: string) => (await fetch(`${SUPABASE_URL}/storage/v1/object/formateurs/${chemin}`, {
    method: 'POST', headers: { ...svc, 'Content-Type': type, 'x-upsert': 'true' }, body: file })).ok;
  const cvPath = `candidatures/${ligne.id}/cv.pdf`, photoPath = `candidatures/${ligne.id}/photo.${ext}`;
  const okCv = await depot(cvPath, cv, 'application/pdf'), okPhoto = await depot(photoPath, photo, typePhoto);
  await fetch(`${SUPABASE_URL}/rest/v1/formateurs?id=eq.${ligne.id}`, { method: 'PATCH', headers: { ...svc, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ cv_path: okCv ? cvPath : null, photo_path: okPhoto ? photoPath : null }) });

  // E-mails
  await envoyer([email], 'Votre candidature au réseau d’experts · CRF Perfection', cadre('Nous avons bien reçu votre candidature', `
    <p>Bonjour ${esc(nom)},</p>
    <p>Merci pour votre intérêt pour le réseau d’experts de CRF Perfection. Votre candidature a bien été enregistrée ; notre équipe l’examinera et reviendra vers vous.</p>
    <p>Votre profil (nom, photo, biographie, domaines, langues, pays) ne sera publié sur le site qu’après validation. Vous pouvez à tout moment demander la modification ou le retrait de votre profil et de vos données en répondant à cet e-mail.</p>
    <p>Cordialement,<br><strong>L’équipe CRF Perfection</strong></p>`), 'contact@crfperfection.pro');
  await envoyer(NOTIFY, `Nouvelle candidature formateur · ${nom}`, cadre('Nouvelle candidature au réseau d’experts', `
    <p><strong>${esc(nom)}</strong> · ${esc(titre)}<br>${esc(pays)} · ${annees} an(s) d’expérience</p>
    <p><strong>Domaines :</strong> ${esc(domaines.join(', '))}<br><strong>Langues :</strong> ${esc(langues.join(', '))}</p>
    <p>${esc(bio)}</p>
    <p>CV ${okCv ? 'reçu' : 'NON reçu'} · photo ${okPhoto ? 'reçue' : 'NON reçue'}. À examiner dans l’administration, rubrique « Formateurs ».</p>
    <p><a href="${SITE}/admin/?vue=formateurs" style="color:#96111C;font-weight:700">Ouvrir l’administration</a></p>`), email);

  return json({ ok: true });
});
