import { useEffect, useState } from 'react';
import { Phone, MessageCircle, Mail, UserPlus, Share2, QrCode, Download, MapPin, Globe, Linkedin, Facebook, ChevronDown, Check, X } from 'lucide-react';
import { Seo } from '@/lib/head';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { NotFound } from '@/pages/NotFound';
import { chargerCarte, initiales, lienWhatsApp, chiffres, numeros, urlCarte, vcard, telecharger, textes, type Membre, type LangCarte } from './membres';

const UI = {
  fr: { charge: 'Chargement de la carte…', erreur: 'La carte n’a pas pu être chargée. Vérifiez votre connexion puis rechargez la page.', contacter: 'Contacter',
    appeler: 'Appeler', email: 'Email', enregistrer: 'Enregistrer le contact', prepa: 'Préparation…', partager: 'Partager', copie: 'Lien copié', qr: 'QR code',
    activites: 'Ce que je fais concrètement', scanner: 'Scannez pour ouvrir la carte', png: 'Télécharger en PNG', fermer: 'Fermer', copier: 'Copiez le lien de la carte :',
    desc: (n: string) => `Carte de visite de ${n}, CRF Perfection.`, langue: 'Read in English', slogan: 'Former. Conseiller. Faire rayonner.' },
  en: { charge: 'Loading the card…', erreur: 'The card could not be loaded. Check your connection and reload the page.', contacter: 'Contact',
    appeler: 'Call', email: 'Email', enregistrer: 'Save contact', prepa: 'Preparing…', partager: 'Share', copie: 'Link copied', qr: 'QR code',
    activites: 'What I actually do', scanner: 'Scan to open the card', png: 'Download as PNG', fermer: 'Close', copier: 'Copy the card link:',
    desc: (n: string) => `Business card of ${n}, CRF Perfection.`, langue: 'Lire en français', slogan: 'Train. Advise. Make an impact.' },
};

/** Langue : ?lang=en ou ?lang=fr dans l'adresse, sinon celle du téléphone (anglais si le téléphone n'est pas en français). */
function langueInitiale(): LangCarte {
  if (typeof window === 'undefined') return 'fr';
  const q = new URLSearchParams(window.location.search).get('lang');
  if (q === 'en' || q === 'fr') return q;
  return /^fr\b/i.test(navigator.language || 'fr') ? 'fr' : 'en';
}
import './carte.css';

type Etat = { k: 'charge' } | { k: 'absent' } | { k: 'erreur' } | { k: 'ok'; m: Membre };

export function CartePage({ slug }: { slug: string }) {
  const [etat, setEtat] = useState<Etat>({ k: 'charge' });
  const [lang, setLang] = useState<LangCarte>(langueInitiale);
  const u = UI[lang];
  useEffect(() => { document.documentElement.lang = lang; }, [lang, etat]);
  const changer = () => {
    const l = lang === 'fr' ? 'en' : 'fr'; setLang(l);
    const url = new URL(window.location.href); url.searchParams.set('lang', l); window.history.replaceState(null, '', url);
  };
  useEffect(() => {
    let vivant = true;
    chargerCarte(slug).then((m) => vivant && setEtat(m ? { k: 'ok', m } : { k: 'absent' })).catch(() => vivant && setEtat({ k: 'erreur' }));
    return () => { vivant = false; };
  }, [slug]);

  if (etat.k === 'absent') return <><Header /><main id="contenu" tabIndex={-1}><NotFound /></main><Footer /></>;
  return (
    <div className="vc-fond">
      {etat.k === 'charge' && <div className="vc vc--charge" aria-busy="true"><div className="vc__haut" /><p className="vc__attente">{u.charge}</p></div>}
      {etat.k === 'erreur' && <div className="vc vc--charge"><div className="vc__haut" /><p className="vc__attente">{u.erreur}</p></div>}
      {etat.k === 'ok' && <Carte m={etat.m} lang={lang} changer={changer} />}
    </div>
  );
}

function Carte({ m, lang, changer }: { m: Membre; lang: LangCarte; changer: () => void }) {
  const u = UI[lang];
  const t = textes(m, lang);
  const [qr, setQr] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  const [vcf, setVcf] = useState(false);
  const url = urlCarte(m.slug, lang);
  const fichier = lang === 'en' ? `${m.slug}-en` : m.slug;

  const enregistrer = async () => {
    setVcf(true);
    try { telecharger(new Blob([await vcard(m, lang)], { type: 'text/vcard;charset=utf-8' }), `${fichier}.vcf`); } finally { setVcf(false); }
  };
  const partager = async () => {
    const data = { title: `${m.nom} · CRF Perfection`, text: [m.nom, t.fonction].filter(Boolean).join(', '), url };
    if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); setCopie(true); setTimeout(() => setCopie(false), 2500); } catch { window.prompt(u.copier, url); }
  };
  useEffect(() => { setQr(null); }, [lang]);
  const ouvrirQr = async () => {
    const QR = await import('qrcode');
    setQr(await QR.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1B2A41', light: '#FFFFFF' } }));
  };
  const telechargerQr = () => {
    if (!qr) return;
    const octets = Uint8Array.from(atob(qr.split(',')[1]), (c) => c.charCodeAt(0));
    telecharger(new Blob([octets], { type: 'image/png' }), `qr-${fichier}.png`);
  };

  const tels = numeros(m.telephone);
  const wa = numeros(m.whatsapp)[0];
  const actions = [
    tels[0] && { href: `tel:${chiffres(tels[0])}`, label: u.appeler, icon: Phone },
    wa && { href: lienWhatsApp(wa), label: 'WhatsApp', icon: MessageCircle, ext: true },
    m.email && { href: `mailto:${m.email}`, label: u.email, icon: Mail },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Phone; ext?: boolean }[];
  const reseaux = [
    m.linkedin && { href: m.linkedin, label: 'LinkedIn', icon: Linkedin },
    m.facebook && { href: m.facebook, label: 'Facebook', icon: Facebook },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Phone }[];

  return (
    <article className="vc">
      <Seo path={`/${m.slug}`} lang={lang} title={`${m.nom}${t.fonction ? ` · ${t.fonction}` : ''}`} description={t.presentation || u.desc(m.nom)} noindex />
      <header className="vc__haut">
        <img className="vc__logo" src="/logos/crf-perfection-blanc.png" alt="CRF Perfection" width="150" height="40" />
        <button type="button" className="vc__langue" onClick={changer} aria-label={u.langue} lang={lang === 'fr' ? 'en' : 'fr'}>
          <span className={lang === 'fr' ? 'is-on' : ''}>FR</span><span className={lang === 'en' ? 'is-on' : ''}>EN</span>
        </button>
      </header>
      <div className="vc__identite">
        {m.photo_url
          ? <img className="vc__photo" src={m.photo_url} alt={m.nom} width="132" height="132" />
          : <div className="vc__photo vc__monogramme" aria-hidden="true">{initiales(m.nom)}</div>}
        <h1 className="vc__nom">{m.nom}</h1>
        {t.fonction && <p className="vc__fonction">{t.fonction}</p>}
        <p className="vc__org">CRF Perfection</p>
        {t.presentation && <p className="vc__presentation">{t.presentation}</p>}
      </div>

      {actions.length > 0 && (
        <nav className={`vc__actions vc__actions--${actions.length}`} aria-label={u.contacter}>
          {actions.map(({ href, label, icon: I, ext }) => (
            <a key={label} className="vc__action" href={href} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
              <I size={22} aria-hidden="true" /><span>{label}</span>
            </a>
          ))}
        </nav>
      )}

      <div className="vc__corps">
        <button type="button" className="vc__btn vc__btn--plein" onClick={enregistrer} disabled={vcf}>
          <UserPlus size={20} aria-hidden="true" /> {vcf ? u.prepa : u.enregistrer}
        </button>
        <div className="vc__duo">
          <button type="button" className="vc__btn" onClick={partager}>
            {copie ? <Check size={19} aria-hidden="true" /> : <Share2 size={19} aria-hidden="true" />} {copie ? u.copie : u.partager}
          </button>
          <button type="button" className="vc__btn" onClick={ouvrirQr}><QrCode size={19} aria-hidden="true" /> {u.qr}</button>
        </div>

        {t.activites.length > 0 && (
          <details className="vc__activites">
            <summary>{u.activites} <ChevronDown size={18} aria-hidden="true" /></summary>
            <ul>{t.activites.map((a, i) => <li key={i}>{a}</li>)}</ul>
          </details>
        )}

        <ul className="vc__infos">
          {t.localisation && <li><MapPin size={18} aria-hidden="true" /><span>{t.localisation}</span></li>}
          {m.email && <li><Mail size={18} aria-hidden="true" /><a href={`mailto:${m.email}`}>{m.email}</a></li>}
          {tels.map((t) => <li key={t}><Phone size={18} aria-hidden="true" /><a href={`tel:${chiffres(t)}`}>{t}</a></li>)}
          <li><Globe size={18} aria-hidden="true" /><a href={lang === 'en' ? '/en/' : '/'}>crfperfection.pro</a></li>
        </ul>

        {reseaux.length > 0 && (
          <div className="vc__reseaux">
            {reseaux.map(({ href, label, icon: I }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}><I size={20} aria-hidden="true" /></a>
            ))}
          </div>
        )}
      </div>
      <footer className="vc__pied"><a href={lang === 'en' ? '/en/' : '/'}>CRF Perfection</a><span>{u.slogan}</span></footer>

      {qr && (
        <div className="vc__modale" role="dialog" aria-modal="true" aria-label={u.qr} onClick={(e) => e.target === e.currentTarget && setQr(null)}>
          <div className="vc__qr">
            <button type="button" className="vc__fermer" onClick={() => setQr(null)} aria-label={u.fermer}><X size={20} /></button>
            <p className="vc__qr-titre">{u.scanner}</p>
            <img src={qr} alt={`QR code → ${url}`} width="260" height="260" />
            <p className="vc__qr-url">{url.replace('https://', '')}</p>
            <button type="button" className="vc__btn vc__btn--plein" onClick={telechargerQr}><Download size={19} aria-hidden="true" /> {u.png}</button>
          </div>
        </div>
      )}
    </article>
  );
}
