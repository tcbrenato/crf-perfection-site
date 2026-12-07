import { useEffect, useState } from 'react';
import { Phone, MessageCircle, Mail, UserPlus, Share2, QrCode, Download, MapPin, Globe, Linkedin, Facebook, ChevronDown, Check, X } from 'lucide-react';
import { Seo } from '@/lib/head';
import { SITE } from '@content/site';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { NotFound } from '@/pages/NotFound';
import { chargerCarte, initiales, lienWhatsApp, chiffres, urlCarte, vcard, telecharger, type Membre } from './membres';
import './carte.css';

type Etat = { k: 'charge' } | { k: 'absent' } | { k: 'erreur' } | { k: 'ok'; m: Membre };

export function CartePage({ slug }: { slug: string }) {
  const [etat, setEtat] = useState<Etat>({ k: 'charge' });
  useEffect(() => {
    let vivant = true;
    chargerCarte(slug).then((m) => vivant && setEtat(m ? { k: 'ok', m } : { k: 'absent' })).catch(() => vivant && setEtat({ k: 'erreur' }));
    return () => { vivant = false; };
  }, [slug]);

  if (etat.k === 'absent') return <><Header /><main id="contenu" tabIndex={-1}><NotFound /></main><Footer /></>;
  return (
    <div className="vc-fond">
      {etat.k === 'charge' && <div className="vc vc--charge" aria-busy="true"><div className="vc__haut" /><p className="vc__attente">Chargement de la carte…</p></div>}
      {etat.k === 'erreur' && <div className="vc vc--charge"><div className="vc__haut" /><p className="vc__attente">La carte n’a pas pu être chargée. Vérifiez votre connexion puis rechargez la page.</p></div>}
      {etat.k === 'ok' && <Carte m={etat.m} />}
    </div>
  );
}

function Carte({ m }: { m: Membre }) {
  const [qr, setQr] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  const [vcf, setVcf] = useState(false);
  const url = urlCarte(m.slug);
  const fichier = m.slug;

  const enregistrer = async () => {
    setVcf(true);
    try { telecharger(new Blob([await vcard(m)], { type: 'text/vcard;charset=utf-8' }), `${fichier}.vcf`); } finally { setVcf(false); }
  };
  const partager = async () => {
    const data = { title: `${m.nom} · CRF Perfection`, text: [m.nom, m.fonction].filter(Boolean).join(', '), url };
    if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); setCopie(true); setTimeout(() => setCopie(false), 2500); } catch { window.prompt('Copiez le lien de la carte :', url); }
  };
  const ouvrirQr = async () => {
    const QR = await import('qrcode');
    setQr(await QR.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1B2A41', light: '#FFFFFF' } }));
  };
  const telechargerQr = () => {
    if (!qr) return;
    const octets = Uint8Array.from(atob(qr.split(',')[1]), (c) => c.charCodeAt(0));
    telecharger(new Blob([octets], { type: 'image/png' }), `qr-${fichier}.png`);
  };

  const actions = [
    m.telephone && { href: `tel:${chiffres(m.telephone)}`, label: 'Appeler', icon: Phone },
    m.whatsapp && { href: lienWhatsApp(m.whatsapp), label: 'WhatsApp', icon: MessageCircle, ext: true },
    m.email && { href: `mailto:${m.email}`, label: 'Email', icon: Mail },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Phone; ext?: boolean }[];
  const reseaux = [
    m.linkedin && { href: m.linkedin, label: 'LinkedIn', icon: Linkedin },
    m.facebook && { href: m.facebook, label: 'Facebook', icon: Facebook },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Phone }[];

  return (
    <article className="vc">
      <Seo path={`/${m.slug}`} lang="fr" title={`${m.nom}${m.fonction ? ` · ${m.fonction}` : ''}`} description={m.presentation || `Carte de visite de ${m.nom}, CRF Perfection.`} noindex />
      <header className="vc__haut">
        <img className="vc__logo" src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="150" height="40" />
      </header>
      <div className="vc__identite">
        {m.photo_url
          ? <img className="vc__photo" src={m.photo_url} alt={m.nom} width="132" height="132" />
          : <div className="vc__photo vc__monogramme" aria-hidden="true">{initiales(m.nom)}</div>}
        <h1 className="vc__nom">{m.nom}</h1>
        {m.fonction && <p className="vc__fonction">{m.fonction}</p>}
        <p className="vc__org">CRF Perfection</p>
        {m.presentation && <p className="vc__presentation">{m.presentation}</p>}
      </div>

      {actions.length > 0 && (
        <nav className={`vc__actions vc__actions--${actions.length}`} aria-label="Contacter">
          {actions.map(({ href, label, icon: I, ext }) => (
            <a key={label} className="vc__action" href={href} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
              <I size={22} aria-hidden="true" /><span>{label}</span>
            </a>
          ))}
        </nav>
      )}

      <div className="vc__corps">
        <button type="button" className="vc__btn vc__btn--plein" onClick={enregistrer} disabled={vcf}>
          <UserPlus size={20} aria-hidden="true" /> {vcf ? 'Préparation…' : 'Enregistrer le contact'}
        </button>
        <div className="vc__duo">
          <button type="button" className="vc__btn" onClick={partager}>
            {copie ? <Check size={19} aria-hidden="true" /> : <Share2 size={19} aria-hidden="true" />} {copie ? 'Lien copié' : 'Partager'}
          </button>
          <button type="button" className="vc__btn" onClick={ouvrirQr}><QrCode size={19} aria-hidden="true" /> QR code</button>
        </div>

        {m.activites.length > 0 && (
          <details className="vc__activites">
            <summary>Ce que je fais concrètement <ChevronDown size={18} aria-hidden="true" /></summary>
            <ul>{m.activites.map((a, i) => <li key={i}>{a}</li>)}</ul>
          </details>
        )}

        <ul className="vc__infos">
          {m.localisation && <li><MapPin size={18} aria-hidden="true" /><span>{m.localisation}</span></li>}
          {m.email && <li><Mail size={18} aria-hidden="true" /><a href={`mailto:${m.email}`}>{m.email}</a></li>}
          {m.telephone && <li><Phone size={18} aria-hidden="true" /><a href={`tel:${chiffres(m.telephone)}`}>{m.telephone}</a></li>}
          <li><Globe size={18} aria-hidden="true" /><a href="/">crfperfection.pro</a></li>
        </ul>

        {reseaux.length > 0 && (
          <div className="vc__reseaux">
            {reseaux.map(({ href, label, icon: I }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}><I size={20} aria-hidden="true" /></a>
            ))}
          </div>
        )}
      </div>
      <footer className="vc__pied"><a href="/">CRF Perfection</a><span>{SITE.slogan}</span></footer>

      {qr && (
        <div className="vc__modale" role="dialog" aria-modal="true" aria-label="QR code de la carte" onClick={(e) => e.target === e.currentTarget && setQr(null)}>
          <div className="vc__qr">
            <button type="button" className="vc__fermer" onClick={() => setQr(null)} aria-label="Fermer"><X size={20} /></button>
            <p className="vc__qr-titre">Scannez pour ouvrir la carte</p>
            <img src={qr} alt={`QR code vers ${url}`} width="260" height="260" />
            <p className="vc__qr-url">{url.replace('https://', '')}</p>
            <button type="button" className="vc__btn vc__btn--plein" onClick={telechargerQr}><Download size={19} aria-hidden="true" /> Télécharger en PNG</button>
          </div>
        </div>
      )}
    </article>
  );
}
