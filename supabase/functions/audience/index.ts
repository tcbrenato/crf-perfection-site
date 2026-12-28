// Fonction « audience » : reçoit une page vue du site public (navigator.sendBeacon) et l'enregistre.
// - Aucun cookie, aucun script tiers. L'adresse IP sert seulement à trouver le pays et à calculer l'empreinte
//   du jour dans la base (audience_enregistrer) ; elle n'est jamais enregistrée ni écrite dans les journaux.
// - Robots ignorés, origine contrôlée, corps limité, limite par visiteur et par heure dans la fonction SQL.
// - Clé service : secret de la fonction (Deno.env), jamais dans le code.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ORIGINES = ['https://crfperfection.pro', 'https://www.crfperfection.pro'];
const SITE = /(^|\.)crfperfection\.pro$/i;
const ROBOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor|curl|wget|python|java\/|go-http|axios|node-fetch|facebookexternalhit|whatsapp|telegram/i;
const INTERNES = /^\/(admin|espace|secretariat|sondage|newsletter)(\/|$)/;

const vide = (status = 204) => new Response(null, { status });

/** Source de la visite : campagne (utm_source), sinon le site d'où l'on vient, nom lisible pour les plus courants. */
function source(ref: string, utm: string): string {
  if (utm) return utm.toLowerCase().replace(/[^a-z0-9 ._-]/g, '').slice(0, 40);
  if (!ref) return '';
  let h = '';
  try { h = new URL(ref).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
  if (!h || SITE.test(h)) return '';
  const noms: [RegExp, string][] = [
    [/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)yahoo\./, 'Yahoo'], [/duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)yandex\./, 'Yandex'],
    [/(^|\.)ecosia\.org$/, 'Ecosia'], [/(^|\.)qwant\.com$/, 'Qwant'], [/linkedin\.com$|lnkd\.in$/, 'LinkedIn'], [/facebook\.com$|fb\.me$|^m\.facebook/, 'Facebook'],
    [/instagram\.com$/, 'Instagram'], [/(^|\.)t\.co$|twitter\.com$|(^|\.)x\.com$/, 'X (Twitter)'], [/whatsapp\.(com|net)$|wa\.me$/, 'WhatsApp'],
    [/youtube\.com$|youtu\.be$/, 'YouTube'], [/mail\.google\.com$/, 'Gmail'], [/outlook\.(live|office)\.com$/, 'Outlook'], [/chatgpt\.com$|openai\.com$/, 'ChatGPT'],
    [/copaf-ports\.com$/, 'COPAF'],
  ];
  for (const [re, nom] of noms) if (re.test(h)) return nom;
  return h.slice(0, 60);
}

function appareil(ua: string, largeur: number): string {
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(ua)) return 'tablette';
  if (/mobi|iphone|ipod|android.*mobile|windows phone/i.test(ua)) return 'mobile';
  if (largeur > 0 && largeur < 768) return 'mobile';
  return 'ordinateur';
}
function navigateur(ua: string): string {
  if (/edg(e|a|ios)?\//i.test(ua)) return 'Edge';
  if (/opr\/|opera/i.test(ua)) return 'Opera';
  if (/samsungbrowser/i.test(ua)) return 'Samsung Internet';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/chrome|crios|chromium/i.test(ua)) return 'Chrome';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Autre';
}
function systeme(ua: string): string {
  if (/windows/i.test(ua)) return 'Windows';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
  if (/android/i.test(ua)) return 'Android';
  if (/mac os x|macintosh/i.test(ua)) return 'macOS';
  if (/cros/i.test(ua)) return 'ChromeOS';
  if (/linux/i.test(ua)) return 'Linux';
  return 'Autre';
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return vide(405);
  const origine = req.headers.get('origin');
  if (origine && !ORIGINES.includes(origine)) return vide(403);
  const ua = req.headers.get('user-agent') ?? '';
  if (!ua || ROBOT.test(ua)) return vide();

  let d: { p?: unknown; r?: unknown; l?: unknown; w?: unknown; u?: unknown };
  try {
    const texte = await req.text();
    if (texte.length > 2000) return vide(413);
    d = JSON.parse(texte);
  } catch { return vide(400); }

  const chemin = typeof d.p === 'string' ? d.p.split(/[?#]/)[0].slice(0, 200) : '';
  if (!chemin.startsWith('/') || INTERNES.test(chemin)) return vide();
  const langue = chemin === '/en' || chemin.startsWith('/en/') ? 'en' : 'fr';
  const ref = typeof d.r === 'string' ? d.r.slice(0, 500) : '';
  const utm = typeof d.u === 'string' ? d.u.slice(0, 60) : '';
  const largeur = typeof d.w === 'number' && Number.isFinite(d.w) ? d.w : 0;
  const ip = (req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? '').trim();

  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/audience_enregistrer`, {
    method: 'POST',
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      p_ip: /^[0-9a-f:.]{3,45}$/i.test(ip) ? ip : null, p_ua: ua.slice(0, 300), p_chemin: chemin, p_langue: langue,
      p_source: source(ref, utm), p_appareil: appareil(ua, largeur), p_navigateur: navigateur(ua), p_systeme: systeme(ua),
    }),
  });
  if (!r.ok) console.error('audience', r.status); // jamais l'adresse IP dans les journaux
  return vide();
});
