// Récupère les profils de formateurs « publiés » (champs publics uniquement) et le seuil d'affichage,
// copie leurs photos dans public/formateurs-photos/ (servies par le site lui-même) et écrit
// content/formateurs/publies.json, lu au moment du build. En cas d'échec, le fichier existant est conservé.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FICHIER = path.join(ROOT, 'content/formateurs/publies.json');
const PHOTOS = path.join(ROOT, 'public/formateurs-photos');
const env = Object.fromEntries((await readFile(path.join(ROOT, '.env.production'), 'utf8')).split('\n')
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const URL_ = process.env.VITE_SUPABASE_URL ?? env.VITE_SUPABASE_URL;
const KEY = process.env.VITE_SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_ANON_KEY;

try {
  const r = await fetch(`${URL_}/rest/v1/rpc/formateurs_publies`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  if (!d || !Array.isArray(d.profils)) throw new Error('réponse inattendue');
  await rm(PHOTOS, { recursive: true, force: true });
  await mkdir(PHOTOS, { recursive: true });
  for (const p of d.profils) {
    if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`slug invalide : ${p.slug}`);
    if (!p.photo) continue;
    try {
      const img = await fetch(p.photo, { signal: AbortSignal.timeout(15000) });
      const type = img.headers.get('content-type') ?? '';
      const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
      if (!img.ok || !type.startsWith('image/')) throw new Error(String(img.status));
      await writeFile(path.join(PHOTOS, `${p.slug}.${ext}`), Buffer.from(await img.arrayBuffer()));
      p.photo = `/formateurs-photos/${p.slug}.${ext}`;
    } catch { p.photo = null; }
  }
  await writeFile(FICHIER, JSON.stringify({ seuil: d.seuil ?? 8, profils: d.profils }, null, 1) + '\n');
  console.log(`formateurs : ${d.profils.length} profil(s) publié(s), seuil d'affichage ${d.seuil}`);
} catch (e) {
  console.warn(`formateurs : synchronisation impossible (${e.message}), données précédentes conservées`);
}
