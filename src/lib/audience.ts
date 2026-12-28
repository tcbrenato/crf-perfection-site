/** Mesure d'audience maison : une page vue = un petit envoi à la fonction serveur « audience ».
 *  Aucun cookie, aucun stockage, aucun script tiers ; rien n'est envoyé si le visiteur a activé
 *  « Ne pas me pister » (Do Not Track / Global Privacy Control) ni depuis les navigateurs de l'équipe connectée. */
const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
let premiere = true;

function equipeConnectee() {
  try { return !!(localStorage.getItem('crf-admin-session') || localStorage.getItem('crf-secretariat-session')); } catch { return false; }
}

export function compterPage(chemin: string) {
  if (typeof window === 'undefined' || !URL_ || !import.meta.env.PROD) return;
  if (location.hostname !== 'crfperfection.pro' && location.hostname !== 'www.crfperfection.pro') return;
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (n.globalPrivacyControl || n.doNotTrack === '1' || equipeConnectee()) return;
  let utm = '';
  try { utm = new URLSearchParams(location.search).get('utm_source') ?? ''; } catch { /* ignore */ }
  // La source (site d'origine) n'a de sens que pour la première page chargée ; ensuite on navigue dans le site.
  const corps = JSON.stringify({ p: chemin, r: premiere ? document.referrer : '', u: premiere ? utm : '', w: window.innerWidth });
  premiere = false;
  const adresse = `${URL_}/functions/v1/audience`;
  try {
    if (navigator.sendBeacon?.(adresse, new Blob([corps], { type: 'text/plain' }))) return;
  } catch { /* repli ci-dessous */ }
  fetch(adresse, { method: 'POST', body: corps, keepalive: true, mode: 'no-cors', headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
}
