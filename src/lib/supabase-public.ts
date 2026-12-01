/** Appels publics (clé « publishable ») aux fonctions SQL exposées : newsletter, sondages. */
const URL_ = import.meta.env.VITE_SUPABASE_URL as string;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export async function rpc<T = unknown>(nom: string, args: object): Promise<T> {
  const r = await fetch(`${URL_}/rest/v1/rpc/${nom}`, {
    method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args),
  });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(String((d as { message?: string } | null)?.message ?? 'echec'));
  return d as T;
}
