import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Mail, Phone, Globe, CheckCircle2 } from 'lucide-react';
import { Seo } from '@/lib/head';
import { rpc } from '@/lib/api';
import { SITE } from '@content/site';
import { FORMATIONS } from '@content/catalogue';
import { useI18n } from '@/i18n';

export function Contact() {
  const { tr, L, lang, t } = useI18n();
  const [params] = useSearchParams();
  const [type, setType] = useState(params.get('type') === 'devis' ? 'devis' : 'contact');
  const [codes, setCodes] = useState<string[]>((params.get('code') ?? '').split(',').map((c) => c.toUpperCase()).filter((c) => FORMATIONS.some((f) => f.code === c)));
  const [f, setF] = useState({ nom: '', fonction: '', organisation: '', pays: '', email: '', telephone: '', message: '', consentement: false, site_web: '' });
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);
  const [sending, setSending] = useState(false);
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!f.nom.trim() || !/^\S+@\S+\.\S+$/.test(f.email) || !f.message.trim()) return setErr(tr('Merci de renseigner votre nom, un e-mail valide et votre message.', 'Please enter your name, a valid e-mail address and your message.'));
    if (!f.consentement) return setErr(tr('Merci d’accepter la politique de confidentialité.', 'Please accept the privacy policy.'));
    setErr(''); setSending(true);
    try { await rpc('submit_contact', { ...f, type, codes, langue: lang }); setOk(true); }
    catch (x) { setErr((x as Error).message); } finally { setSending(false); }
  };

  return (
    <>
      <Seo path={L('/contact')} lang={lang} title={tr('Contact et demande de devis', 'Contact and quotation request')} description={tr('Contactez CRF Perfection : formation, diagnostic et conseil stratégique pour les autorités portuaires africaines. +229 01 69 30 30 19 · contact@crfperfection.pro.', 'Contact CRF Perfection: training, assessment and strategic advisory for African port authorities. +229 01 69 30 30 19 · contact@crfperfection.pro.')} />
      <section className="section section--dark on-dark page-hero" aria-labelledby="ct-t">
        <div className="container hero__copy">
          <span className="eyebrow">Contact</span>
          <h1 id="ct-t" className="h1">{tr(<>Parlons de votre <span className="accent">projet</span></>, <>Let’s discuss your <span className="accent">project</span></>)}</h1>
          <p className="hero__lead">{tr('Une question sur le catalogue 2027, un programme sur mesure ou un diagnostic : notre équipe vous répond.', 'A question about the 2027 catalogue, a tailor-made programme or an assessment: our team will get back to you.')}</p>
        </div>
      </section>
      <section className="section section--light">
        <div className="container contact-grid">
          <aside className="contact-aside">
            <h2 className="h3">{tr('Nos coordonnées', 'Our contact details')}</h2>
            <ul className="contact-list" role="list">
              {SITE.contact.telephones.map((x) => <li key={x.tel}><Phone aria-hidden="true" /><span><span className="muted">{t.telLibelle[x.libelle] ?? x.libelle}</span><a href={`tel:${x.tel}`}>{x.affiche}</a></span></li>)}
              <li><Mail aria-hidden="true" /><span><span className="muted">E-mail</span><a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a></span></li>
              <li><Mail aria-hidden="true" /><span><span className="muted">COPAF</span><a href={`mailto:${SITE.contact.emailCopaf}`}>{SITE.contact.emailCopaf}</a></span></li>
              <li><Globe aria-hidden="true" /><span><span className="muted">{tr('Site', 'Website')}</span><a href={SITE.url}>{SITE.domaine}</a></span></li>
            </ul>
            <p className="muted">{t.pied.siege}{tr(' : ', ': ')}{t.pays[SITE.implantation.siege]}. {t.pied.agences}{tr(' : ', ': ')}{SITE.implantation.agences.map((a) => t.pays[a] ?? a).join(', ')}.</p>
            <p className="muted">{tr(<>Pour inscrire des participants à une formation datée, utilisez le <Link to="/inscription">formulaire d’inscription</Link>.</>, <>To register participants for a scheduled course, use the <Link to="/en/registration">registration form</Link>.</>)}</p>
          </aside>

          {ok ? (
            <div className="card confirm" role="status">
              <CheckCircle2 aria-hidden="true" className="confirm__icon" />
              <h2 className="h2">{tr('Message bien reçu', 'Message received')}</h2>
              <p>{tr('Merci. L’équipe CRF Perfection revient vers vous à l’adresse', 'Thank you. The CRF Perfection team will get back to you at')} {f.email}.</p>
              <Link to={L('/catalogue-2027')} className="btn btn--primary">{tr('Voir le catalogue 2027', 'See the 2027 catalogue')}</Link>
            </div>
          ) : (
            <form className="card form" onSubmit={submit} noValidate>
              <fieldset className="seg seg--form"><legend className="sr-only">{tr('Objet', 'Subject')}</legend>
                <label><input type="radio" name="type" checked={type === 'contact'} onChange={() => setType('contact')} /> {tr('Question', 'Question')}</label>
                <label><input type="radio" name="type" checked={type === 'devis'} onChange={() => setType('devis')} /> {tr('Demande de devis', 'Quotation request')}</label>
              </fieldset>
              <label className="hp" aria-hidden="true">Website <input tabIndex={-1} autoComplete="off" value={f.site_web} onChange={(x) => set('site_web', x.target.value)} /></label>
              <div className="form-grid">
                {([['nom', tr('Nom *', 'Name *'), 'name', 'text'], ['fonction', tr('Fonction', 'Position'), 'organization-title', 'text'], ['organisation', 'Organisation', 'organization', 'text'], ['pays', tr('Pays', 'Country'), 'country-name', 'text'], ['email', 'E-mail *', 'email', 'email'], ['telephone', tr('Téléphone', 'Phone'), 'tel', 'tel']] as const).map(([k, l, ac, t]) => (
                  <label key={k} className="field field--block"><span>{l}</span><input type={t} autoComplete={ac} value={f[k]} onChange={(x) => set(k, x.target.value)} required={l.endsWith('*')} /></label>
                ))}
                <fieldset className="pick pick--inline field--wide"><legend>{tr('Code(s) de formation concerné(s)', 'Course code(s) concerned')}</legend>
                  {FORMATIONS.map((x) => (
                    <label key={x.code} className="check"><input type="checkbox" checked={codes.includes(x.code)} onChange={() => setCodes(codes.includes(x.code) ? codes.filter((c) => c !== x.code) : [...codes, x.code])} /> {x.code}</label>
                  ))}
                </fieldset>
                <label className="field field--block field--wide"><span>{tr('Message *', 'Message *')}</span><textarea rows={6} value={f.message} onChange={(x) => set('message', x.target.value)} required /></label>
              </div>
              <label className="check"><input type="checkbox" checked={f.consentement} onChange={(x) => set('consentement', x.target.checked)} /> <span>{tr(<>J’accepte que mes données soient utilisées pour répondre à ma demande (<Link to="/confidentialite">politique de confidentialité</Link>). *</>, <>I agree that my data may be used to respond to my request (<Link to="/en/privacy">privacy policy</Link>). *</>)}</span></label>
              {err && <p className="error" role="alert">{err}</p>}
              <div className="form__nav"><button className="btn btn--primary" type="submit" disabled={sending}>{sending ? tr('Envoi…', 'Sending…') : tr('Envoyer', 'Send')}</button></div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
