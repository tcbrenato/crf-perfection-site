/** Drapeaux nationaux (SVG dessinés, proportions 3:2) des pays représentés à la COPAF. */
const DRAPEAUX: Record<string, JSX.Element> = {
  ng: <><rect width="90" height="60" fill="#fff" /><rect width="30" height="60" fill="#008751" /><rect x="60" width="30" height="60" fill="#008751" /></>,
  sl: <><rect width="90" height="20" fill="#1EB53A" /><rect y="20" width="90" height="20" fill="#fff" /><rect y="40" width="90" height="20" fill="#0072C6" /></>,
  ci: <><rect width="30" height="60" fill="#F77F00" /><rect x="30" width="30" height="60" fill="#fff" /><rect x="60" width="30" height="60" fill="#009E60" /></>,
  tg: <>
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} y={i * 12} width="90" height="12" fill={i % 2 ? '#FFCE00' : '#006A4E'} />)}
    <rect width="36" height="36" fill="#D21034" />
    <polygon fill="#fff" points="18,7 20.6,14.9 28.9,14.9 22.2,19.8 24.8,27.7 18,22.8 11.2,27.7 13.8,19.8 7.1,14.9 15.4,14.9" />
  </>,
  ae: <><rect width="90" height="20" fill="#00732F" /><rect y="20" width="90" height="20" fill="#fff" /><rect y="40" width="90" height="20" fill="#000" /><rect width="22.5" height="60" fill="#FF0000" /></>,
  sn: <><rect width="30" height="60" fill="#00853F" /><rect x="30" width="30" height="60" fill="#FDEF42" /><rect x="60" width="30" height="60" fill="#E31B23" />
    <polygon fill="#00853F" points="45,20 47.4,27.3 55.1,27.3 48.9,31.8 51.2,39.1 45,34.6 38.8,39.1 41.1,31.8 34.9,27.3 42.6,27.3" /></>,
  ma: <><rect width="90" height="60" fill="#C1272D" />
    <polygon fill="none" stroke="#006233" strokeWidth="2.4" strokeLinejoin="miter" points="45,17 51.5,41 32.6,26 57.4,26 38.5,41" /></>,
};

export function Drapeau({ code, nom }: { code: string; nom: string }) {
  const d = DRAPEAUX[code];
  if (!d) return null;
  return <svg className="drapeau" viewBox="0 0 90 60" role="img" aria-label={`Drapeau : ${nom}`}><title>{nom}</title>{d}</svg>;
}

/**
 * Logos officiels des ports : déposer les fichiers dans src/assets/ports/<identifiant>.png (ou .svg/.webp),
 * par ex. npa.png, slpa.png, abidjan.png, san-pedro.png, lome.png, casablanca.png. Absent = rien n'est affiché.
 */
const LOGOS = import.meta.glob('/src/assets/ports/*.{png,svg,webp,jpg}', { eager: true, import: 'default' }) as Record<string, string>;
export const logoPort = (id: string) => Object.entries(LOGOS).find(([k]) => k.split('/').pop()!.replace(/\.\w+$/, '') === id)?.[1] ?? null;
