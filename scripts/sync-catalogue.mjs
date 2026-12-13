// Récupère les champs modifiables des formations (dates, lieux, coûts, état, annonce) saisis dans le panneau
// d'administration et les écrit dans content/catalogue/surcharges.json, lu au moment du build.
// En cas d'échec réseau, le fichier existant est conservé : le site se construit toujours.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FICHIER = path.join(ROOT, 'content/catalogue/surcharges.json');
const env = Object.fromEntries((await readFile(path.join(ROOT, '.env.production'), 'utf8')).split('\n')
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const URL_ = process.env.VITE_SUPABASE_URL ?? env.VITE_SUPABASE_URL;
const KEY = process.env.VITE_SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_ANON_KEY;
const CHAMPS = 'code,famille,intitule,intitule_en,lieu,lieu_en,periode,periode_en,cout,cout_en,sessions,tarifs,etat,annonce,annonce_en,'
  + 'visible,ajoutee,slug,duree,duree_en,cadre,cadre_en,cible,cible_en,objectif,objectif_en,public_cible,public_cible_en,format,format_en,prerequis,prerequis_en,contenu,contenu_en';

try {
  const r = await fetch(`${URL_}/rest/v1/formations?select=${CHAMPS}&order=code`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const rows = await r.json();
  if (!Array.isArray(rows) || rows.length < 10) throw new Error('réponse inattendue');
  const out = Object.fromEntries(rows.map(({ code, ...x }) => [code, x]));
  await writeFile(FICHIER, JSON.stringify(out, null, 1) + '\n');
  console.log(`catalogue : ${rows.length} formations synchronisées depuis l'administration`);
} catch (e) {
  console.warn(`catalogue : synchronisation impossible (${e.message}), données précédentes conservées`);
}
