/**
 * Animations du bandeau d'accueil :
 *  - TitreMachine : le titre s'écrit lettre à lettre, reste affiché 5 s, s'efface puis recommence ;
 *  - CarrouselHero : 3 photos qui défilent seules ; la photo qui part s'envole en miniature vers le haut à gauche.
 * Accessibilité : le titre complet reste lisible par les lecteurs d'écran ; carrousel en pause au survol et au focus,
 * points de navigation au clavier ; animations désactivées si l'utilisateur demande moins de mouvement.
 */
import { useEffect, useState } from 'react';
import { Picture } from '@/components/Picture';

const moinsDeMouvement = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* — Titre « machine à écrire » — */
export function TitreMachine({ parties, id }: { parties: readonly string[]; id: string }) {
  const complet = parties.join('');
  const [n, setN] = useState(complet.length); // rendu serveur : titre complet
  const [actif, setActif] = useState(false);

  useEffect(() => {
    if (moinsDeMouvement()) return;
    setActif(true);
    let annule = false; let t: number;
    const attendre = (ms: number) => new Promise<void>((ok) => { t = window.setTimeout(ok, ms); });
    (async () => {
      setN(0); await attendre(300);
      while (!annule) {
        for (let i = 1; i <= complet.length && !annule; i++) { setN(i); await attendre(complet[i - 1] === ' ' ? 40 : 62); }
        await attendre(5000);                                   // reste affiché 5 secondes
        for (let i = complet.length - 1; i >= 0 && !annule; i--) { setN(i); await attendre(18); }
        await attendre(450);
      }
    })();
    return () => { annule = true; window.clearTimeout(t); };
  }, [complet]);

  // Découpe du texte tapé selon les trois parties (la 2ᵉ est en couleur d'accent)
  let reste = n;
  const morceaux = parties.map((p) => { const m = p.slice(0, Math.max(0, reste)); reste -= p.length; return m; });
  return (
    <h1 id={id} className="cover__title titre-machine">
      <span className="sr-only">{complet}</span>
      <span className="titre-machine__fantome" aria-hidden="true">{parties[0]}<span className="accent">{parties[1]}</span>{parties[2]}</span>
      <span className="titre-machine__texte" aria-hidden="true">
        {morceaux[0]}<span className="accent">{morceaux[1]}</span>{morceaux[2]}
        {actif && <span className={`titre-machine__curseur${n === complet.length ? ' is-fixe' : ''}`} />}
      </span>
    </h1>
  );
}

/* — Carrousel de 3 photos — */
export function CarrouselHero({ photos, intervalle = 5000 }: { photos: { nom: string; alt: string }[]; intervalle?: number }) {
  const [i, setI] = useState(0);
  const [precedente, setPrecedente] = useState<number | null>(null);
  const [pause, setPause] = useState(false);
  const aller = (k: number) => { if (k === i) return; setPrecedente(i); setI(k); };

  useEffect(() => {
    if (pause || moinsDeMouvement()) return;
    const t = window.setTimeout(() => { setPrecedente(i); setI((i + 1) % photos.length); }, intervalle);
    return () => window.clearTimeout(t);
  }, [i, pause, intervalle, photos.length]);

  return (
    <div className="carrousel" role="region" aria-roledescription="carrousel" aria-label="Photos de la COPAF 2026"
      onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)} onFocus={() => setPause(true)} onBlur={() => setPause(false)}>
      <div className="carrousel__scene">
        {photos.map((p, k) => {
          const role = k === i ? 'actuelle' : k === precedente ? 'miniature' : 'cachee';
          return (
            <div key={`${p.nom}-${role === 'miniature' ? i : 'x'}`} className={`carrousel__photo is-${role}`} aria-hidden={k !== i}
              role="group" aria-roledescription="diapositive" aria-label={`${k + 1} sur ${photos.length}`}>
              <Picture name={p.nom} alt={k === i ? p.alt : ''} priority={k === 0} sizes="(max-width: 960px) 92vw, 40vw" position="50% 45%" />
            </div>
          );
        })}
      </div>
      <div className="carrousel__points" role="group" aria-label="Choisir une photo">
        {photos.map((p, k) => (
          <button key={p.nom} type="button" className="carrousel__point" aria-current={k === i} aria-label={`Photo ${k + 1} : ${p.alt}`} onClick={() => aller(k)} />
        ))}
      </div>
    </div>
  );
}
