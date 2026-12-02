/**
 * Carte « Le mot du DG » + fenêtre modale de l'éditorial (ouverte uniquement au clic).
 * Accessibilité : role="dialog", aria-modal, titre relié, focus piégé, Échap et clic extérieur pour fermer,
 * focus rendu au bouton d'ouverture, défilement de la page bloqué pendant l'ouverture. Photos validées par le DG.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Quote, ArrowRight } from 'lucide-react';
import { EDITORIAL } from '@content/site';
import { Picture, imageExiste } from '@/components/Picture';
import type { Lang } from '@/i18n/routes';

const FOCUSABLES = 'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export function MotDuDg({ lang, libelles, variante = 'carte' }: { lang: Lang; libelles: { etiquette: string; ouvrir: string; fermer: string; note: string; bouton?: string }; variante?: 'carte' | 'bouton' }) {
  const [ouvert, setOuvert] = useState(false);
  const declencheur = useRef<HTMLButtonElement>(null);
  const boite = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const premier = boite.current?.querySelector<HTMLElement>(FOCUSABLES);
    premier?.focus();
    const clavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); setOuvert(false); return; }
      if (e.key !== 'Tab' || !boite.current) return;
      const els = [...boite.current.querySelectorAll<HTMLElement>(FOCUSABLES)];
      if (!els.length) return;
      const [a, z] = [els[0], els[els.length - 1]];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', clavier);
    return () => { document.removeEventListener('keydown', clavier); document.body.style.overflow = avant; declencheur.current?.focus(); };
  }, [ouvert]);

  return (
    <>
      {variante === 'bouton' ? (
        <button ref={declencheur} type="button" className="btn btn--outline motdg-bouton" onClick={() => setOuvert(true)} aria-haspopup="dialog">
          <Quote aria-hidden="true" /> {libelles.bouton ?? libelles.ouvrir}
        </button>
      ) : (
      <button ref={declencheur} type="button" className="motdg" onClick={() => setOuvert(true)} aria-haspopup="dialog">
        <span className="motdg__icone" aria-hidden="true"><Quote /></span>
        <span className="motdg__txt">
          <span className="motdg__etiquette">{libelles.etiquette}</span>
          <span className="motdg__titre">{EDITORIAL.titre.join('')}</span>
          <span className="motdg__lire">{libelles.ouvrir} <ArrowRight aria-hidden="true" /></span>
        </span>
      </button>
      )}

      {ouvert && createPortal(
        <div className="modale" onMouseDown={(e) => { if (e.target === e.currentTarget) setOuvert(false); }}>
          <div ref={boite} className="modale__boite" role="dialog" aria-modal="true" aria-labelledby="motdg-titre" aria-describedby="motdg-texte">
            <div className="modale__tete">
              <p className="eyebrow">{EDITORIAL.surtitre}</p>
              <button type="button" className="modale__fermer" onClick={() => setOuvert(false)} aria-label={libelles.fermer}><X aria-hidden="true" /></button>
            </div>
            <h2 id="motdg-titre" className="h3">{EDITORIAL.titre[0]}<span className="accent">{EDITORIAL.titre[1]}</span>{EDITORIAL.titre[2]}</h2>
            {lang === 'en' && libelles.note && <p className="muted">{libelles.note}</p>}
            {EDITORIAL.photos.some((p) => imageExiste(p.nom)) && (
              <div className="modale__photos">
                {EDITORIAL.photos.filter((p) => imageExiste(p.nom)).map((p, k) => (
                  <figure key={p.nom} className="modale__photo"><Picture name={p.nom} alt={p.alt} sizes={k === 0 ? "(max-width: 700px) 92vw, 46rem" : "(max-width: 700px) 46vw, 22rem"} position="50% 30%" /></figure>
                ))}
              </div>
            )}
            <div id="motdg-texte" className="modale__texte prose" lang="fr">
              <p><em>{EDITORIAL.salutation}</em></p>
              {EDITORIAL.paragraphes.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
              <p className="modale__signature"><strong>{EDITORIAL.signature}</strong><br />{EDITORIAL.fonction}</p>
            </div>
            <div className="modale__pied"><button type="button" className="btn btn--primary" onClick={() => setOuvert(false)}>{libelles.fermer}</button></div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
