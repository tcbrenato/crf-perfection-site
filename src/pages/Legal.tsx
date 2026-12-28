/**
 * Pages légales : mentions légales, politique de confidentialité (RGPD), conditions d'inscription.
 * Règle : rien n'est inventé. Les informations manquantes sont marquées [À FOURNIR] ; les points rédigés
 * pour la refonte et à faire valider par le DG sont listés dans docs/A_VALIDER.md (pas sur le site public).
 */
import { Link } from 'react-router';
import { Seo } from '@/lib/head';
import { SITE } from '@content/site';
import { useI18n } from '@/i18n';

const AF = '[À FOURNIR]';
const MAJ = 'décembre 2026';
const MAJ_EN = 'December 2026';
const TBP = '[TO BE PROVIDED]';

export function Legal({ kind }: { kind: 'mentions' | 'confidentialite' | 'conditions' }) {
  const { en, L, lang } = useI18n();
  const T = en
    ? { mentions: 'Legal notice', confidentialite: 'Privacy and data protection policy', conditions: 'Registration terms' }[kind]
    : { mentions: 'Mentions légales', confidentialite: 'Politique de confidentialité et protection des données', conditions: 'Conditions d’inscription' }[kind];
  const path = L({ mentions: '/mentions-legales', confidentialite: '/confidentialite', conditions: '/conditions-inscription' }[kind]);
  const desc = en ? {
    mentions: 'Legal notice of the crfperfection.pro website: publisher, identification, hosting, intellectual property.',
    confidentialite: 'How CRF Perfection processes your personal data: purposes, legal bases, retention periods, recipients, security, your rights (GDPR), cookies and local storage.',
    conditions: 'Terms of registration for CRF Perfection courses: nature of the request, fees, payment, cancellation.',
  }[kind] : {
    mentions: 'Mentions légales du site crfperfection.pro : éditeur, identification, hébergement, propriété intellectuelle.',
    confidentialite: 'Comment CRF Perfection traite vos données personnelles : finalités, bases légales, durées de conservation, destinataires, sécurité, vos droits (RGPD), cookies et stockage local.',
    conditions: 'Conditions d’inscription aux formations CRF Perfection : nature de la demande, tarifs, règlement, annulation.',
  }[kind];
  return (
    <>
      <Seo path={path} lang={lang} title={T} description={desc} />
      <section className="section section--light">
        <div className="container prose legal">
          <h1 className="h2">{T}</h1>
          <p className="muted">{en ? `Last updated: ${MAJ_EN}.` : `Dernière mise à jour : ${MAJ}.`}</p>
          {kind === 'mentions' && (en ? <MentionsEn /> : <Mentions />)}
          {kind === 'confidentialite' && (en ? <ConfidentialiteEn /> : <Confidentialite />)}
          {kind === 'conditions' && (en ? <ConditionsEn /> : <Conditions />)}
        </div>
      </section>
    </>
  );
}

function Mentions() {
  return <>
    <h2 className="h3">Éditeur du site</h2>
    <p>CRF Perfection, Centre de Recherche et de Formation.<br />
      Identifiants : Tax ID 87015034851 · RCCM RB COT/15-B-13727.<br />
      Forme juridique et adresse du siège : {AF}.<br />
      Contact : <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a> · {SITE.contact.telephones.map((t) => t.affiche).join(' · ')}.</p>
    <h2 className="h3">Directeur de la publication</h2><p>{AF}</p>
    <h2 className="h3">Hébergement</h2><p>Site : Hostinger International Ltd. Coordonnées complètes : {AF}.<br />Base de données, fichiers et formulaires : Supabase (Union européenne, région eu-west-1).</p>
    <h2 className="h3">Propriété intellectuelle</h2><p>Les contenus, logos et photographies du site sont la propriété de CRF Perfection ou utilisés avec autorisation. Toute reproduction sans accord préalable est interdite.</p>
    <h2 className="h3">Données personnelles</h2><p>Voir la <Link to="/confidentialite">politique de confidentialité et de protection des données</Link>.</p>
  </>;
}

function Confidentialite() {
  const traitements: [string, string, string, string][] = [
    ['Demandes d’inscription et de proposition (formulaire « Inscription »)', 'Identité, fonction, organisation, pays, e-mail, téléphone, formations ou offre concernées, besoin exprimé, message, date du consentement', 'Mesures précontractuelles prises à votre demande', AF],
    ['Messages du formulaire de contact', 'Identité, fonction, organisation, pays, coordonnées, message', 'Mesures précontractuelles ou intérêt légitime à répondre aux demandes', AF],
    ['Lettre d’information', 'E-mail, langue, date du consentement', 'Consentement', 'Jusqu’à votre désinscription (lien présent dans chaque envoi)'],
    ['Sondages et évaluations', 'Réponses ; nom, organisation et e-mail si vous choisissez de les indiquer', 'Consentement', AF],
    ['Candidatures au réseau d’experts (formateurs)', 'Voir la section dédiée ci-dessous', 'Consentement', 'Voir la section dédiée ci-dessous'],
    ['Organisation des formations et facturation', 'Participants inscrits, coordonnées, éléments de facturation', 'Exécution du contrat ; obligations légales comptables', AF],
    ['Mesure d’audience du site (statistiques de visite)', 'Page vue, date, pays déduit de l’adresse IP (l’adresse elle-même n’est pas conservée), site de provenance, type d’appareil, navigateur et système', 'Intérêt légitime à connaître la fréquentation du site', '13 mois, puis effacement automatique'],
  ];
  return <>
    <h2 className="h3">Responsable du traitement</h2>
    <p>CRF Perfection (Tax ID 87015034851 · RCCM RB COT/15-B-13727), adresse du siège : {AF}. Pour toute question relative à vos données : <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a>. Référent pour la protection des données : {AF}.</p>

    <h2 className="h3">Données traitées, finalités, bases légales et durées de conservation</h2>
    <p>Nous ne collectons que les données nécessaires à chaque finalité. Aucune donnée n’est vendue ni cédée à des tiers à des fins commerciales.</p>
    <div className="table-wrap"><table className="table">
      <thead><tr><th scope="col">Finalité</th><th scope="col">Données</th><th scope="col">Base légale</th><th scope="col">Durée de conservation</th></tr></thead>
      <tbody>{traitements.map((t) => <tr key={t[0]}>{t.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
    </table></div>

    <h2 className="h3">Destinataires et sous-traitants</h2>
    <p>Vos données sont accessibles uniquement aux membres habilités de l’équipe CRF Perfection (comptes nominatifs). Elles sont hébergées et traitées par des prestataires agissant pour notre compte :</p>
    <ul>
      <li><strong>Supabase</strong> : base de données, fichiers et formulaires, hébergés dans l’Union européenne (région eu-west-1) ;</li>
      <li><strong>Resend</strong> : envoi des e-mails de confirmation, de notification et de la lettre d’information ;</li>
      <li><strong>Hostinger</strong> : hébergement du site.</li>
    </ul>
    <h2 className="h3">Transferts hors de l’Union européenne</h2>
    <p>CRF Perfection est basé aux États-Unis, avec des agences en Afrique ; certains prestataires ont leur siège hors de l’Union européenne. Lorsque des données sont consultées ou transférées hors de l’Union européenne, ces transferts sont encadrés par des garanties appropriées : {AF}.</p>

    <h2 className="h3">Sécurité</h2>
    <p>Le site est servi en HTTPS. Les données sont protégées par des règles d’accès strictes : seuls les comptes autorisés peuvent les consulter. Les CV et documents joints sont conservés dans des espaces de stockage privés, jamais accessibles par un lien public. Les formulaires sont protégés contre les envois automatisés.</p>

    <h2 className="h3">Vos droits</h2>
    <p>Conformément au Règlement général sur la protection des données (RGPD) et aux lois applicables, vous disposez des droits d’accès, de rectification, d’effacement, de limitation du traitement, d’opposition et de portabilité de vos données. Lorsque le traitement repose sur votre consentement, vous pouvez le retirer à tout moment, sans remettre en cause la licéité du traitement effectué avant ce retrait.</p>
    <p>Pour exercer vos droits, écrivez à <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a> en précisant votre demande. Une réponse vous est apportée dans un délai d’un mois. Si vous estimez que vos droits ne sont pas respectés, vous pouvez introduire une réclamation auprès de l’autorité de protection des données compétente : {AF}.</p>

    <h2 id="formateurs" className="h3">Candidatures au réseau d’experts (formateurs)</h2>
    <p><strong>Finalités.</strong> Examiner votre candidature, vous proposer des missions de formation ou de conseil et, uniquement si votre profil est validé, publier sur le site une fiche comprenant votre nom, votre photo, votre titre, votre biographie, vos domaines, vos langues et votre pays.</p>
    <p><strong>Données privées.</strong> Votre CV, votre e-mail, votre téléphone, vos diplômes, votre disponibilité et le tarif éventuellement convenu ne sont jamais publiés. Le CV est stocké dans un espace privé, accessible seulement à l’équipe de CRF Perfection.</p>
    <p><strong>Base légale.</strong> Votre consentement, recueilli au moment de la candidature (deux cases distinctes : traitement des données, publication du profil).</p>
    <p><strong>Conservation.</strong> {AF}</p>
    <p><strong>Droit de retrait.</strong> Vous pouvez à tout moment demander la modification ou le retrait de votre profil publié, ou la suppression complète de votre candidature (CV et photo compris), en écrivant à <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a>. Le retrait d’un profil prend effet sur le site à la publication suivante, dans un délai maximal de {AF}.</p>

    <h2 id="cookies" className="h3">Cookies et stockage local</h2>
    <p>Le site n’utilise <strong>aucun cookie et aucun traceur tiers</strong> (ni publicité, ni outil de statistiques externe). Aucun bandeau de consentement n’est donc nécessaire.</p>
    <p id="audience"><strong>Mesure d’audience.</strong> Pour connaître la fréquentation du site, chaque page consultée est comptée par le site lui-même, sans cookie ni outil tiers : page, date, site de provenance, type d’appareil, navigateur et pays. Le pays est déduit de votre adresse IP au moment de la visite (base « IP to Country Lite » de <a href="https://db-ip.com" rel="noopener">DB-IP</a>, licence CC BY 4.0), puis l’adresse est oubliée : elle n’est jamais enregistrée. Pour compter les visiteurs distincts, une empreinte chiffrée est calculée pour la journée ; la clé qui permet de la calculer est effacée après deux jours, ce qui la rend impossible à relier à une personne. Ces statistiques sont conservées 13 mois, ne servent qu’à CRF Perfection et ne sont transmises à personne. Si votre navigateur envoie le signal « Ne pas me pister » (Do Not Track ou Global Privacy Control), votre visite n’est pas comptée.</p>
    <p>Il enregistre uniquement dans votre navigateur (stockage local), pour le fonctionnement du service que vous demandez :</p>
    <ul>
      <li>votre sélection de formations et le brouillon du formulaire d’inscription, pour ne pas perdre votre saisie ;</li>
      <li>pour les espaces réservés à l’équipe (administration, secrétariat) : la session de connexion.</li>
    </ul>
    <p>Vous pouvez effacer ces informations à tout moment depuis les réglages de votre navigateur.</p>

    <h2 className="h3">Modifications</h2>
    <p>Cette politique peut être mise à jour, notamment en cas de nouveau traitement. La date de dernière mise à jour figure en haut de la page.</p>
  </>;
}

function Conditions() {
  return <>
    <h2 className="h3">Nature de la demande</h2><p>Le formulaire en ligne constitue une demande d’inscription ou de proposition. Une inscription est confirmée après réception de la facture proforma réglée.</p>
    <h2 className="h3">Tarifs</h2><p>Les coûts de participation sont ceux du catalogue 2027, par participant. L’hébergement n’est pas inclus.</p>
    <h2 className="h3">Règlement</h2><p>Par virement bancaire sur facture proforma émise par CRF Perfection.</p>
    <h2 className="h3">Annulation, report, remplacement d’un participant</h2><p>{AF}</p>
    <h2 className="h3">Données personnelles</h2><p>Voir la <Link to="/confidentialite">politique de confidentialité</Link>.</p>
  </>;
}

/* — English versions (translation of the French texts above) — */
function MentionsEn() {
  return <>
    <h2 className="h3">Website publisher</h2>
    <p>CRF Perfection, Research and Training Centre (Centre de Recherche et de Formation).<br />
      Identifiers: Tax ID 87015034851 · RCCM RB COT/15-B-13727.<br />
      Legal form and registered office address: {TBP}.<br />
      Contact: <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a> · {SITE.contact.telephones.map((t) => t.affiche).join(' · ')}.</p>
    <h2 className="h3">Publication director</h2><p>{TBP}</p>
    <h2 className="h3">Hosting</h2><p>Website: Hostinger International Ltd. Full contact details: {TBP}.<br />Database, files and forms: Supabase (European Union, eu-west-1 region).</p>
    <h2 className="h3">Intellectual property</h2><p>The content, logos and photographs on this website are the property of CRF Perfection or are used with permission. Any reproduction without prior consent is prohibited.</p>
    <h2 className="h3">Personal data</h2><p>See the <Link to="/en/privacy">privacy and data protection policy</Link>.</p>
  </>;
}

function ConfidentialiteEn() {
  const traitements: [string, string, string, string][] = [
    ['Registration and proposal requests (“Registration” form)', 'Identity, position, organisation, country, e-mail, phone, courses or offer concerned, stated need, message, date of consent', 'Pre-contractual measures taken at your request', TBP],
    ['Messages sent through the contact form', 'Identity, position, organisation, country, contact details, message', 'Pre-contractual measures or legitimate interest in responding to requests', TBP],
    ['Newsletter', 'E-mail, language, date of consent', 'Consent', 'Until you unsubscribe (link included in every mailing)'],
    ['Surveys and evaluations', 'Answers; name, organisation and e-mail if you choose to provide them', 'Consent', TBP],
    ['Applications to the network of experts (trainers)', 'See the dedicated section below', 'Consent', 'See the dedicated section below'],
    ['Organisation of courses and invoicing', 'Registered participants, contact details, invoicing information', 'Performance of the contract; legal accounting obligations', TBP],
    ['Website audience measurement (visit statistics)', 'Page viewed, date, country derived from the IP address (the address itself is not kept), referring website, device type, browser and operating system', 'Legitimate interest in knowing how the website is used', '13 months, then automatically deleted'],
  ];
  return <>
    <h2 className="h3">Data controller</h2>
    <p>CRF Perfection (Tax ID 87015034851 · RCCM RB COT/15-B-13727), registered office address: {TBP}. For any question about your data: <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a>. Data protection contact: {TBP}.</p>

    <h2 className="h3">Data processed, purposes, legal bases and retention periods</h2>
    <p>We only collect the data needed for each purpose. No data is sold or transferred to third parties for commercial purposes.</p>
    <div className="table-wrap"><table className="table">
      <thead><tr><th scope="col">Purpose</th><th scope="col">Data</th><th scope="col">Legal basis</th><th scope="col">Retention period</th></tr></thead>
      <tbody>{traitements.map((t) => <tr key={t[0]}>{t.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
    </table></div>

    <h2 className="h3">Recipients and processors</h2>
    <p>Your data is accessible only to authorised members of the CRF Perfection team (named accounts). It is hosted and processed by service providers acting on our behalf:</p>
    <ul>
      <li><strong>Supabase</strong>: database, files and forms, hosted in the European Union (eu-west-1 region);</li>
      <li><strong>Resend</strong>: sending of confirmation and notification e-mails and of the newsletter;</li>
      <li><strong>Hostinger</strong>: website hosting.</li>
    </ul>
    <h2 className="h3">Transfers outside the European Union</h2>
    <p>CRF Perfection is headquartered in the United States, with offices in Africa; some service providers are based outside the European Union. Where data is accessed or transferred outside the European Union, these transfers are covered by appropriate safeguards: {TBP}.</p>

    <h2 className="h3">Security</h2>
    <p>The website is served over HTTPS. Data is protected by strict access rules: only authorised accounts can view it. CVs and attached documents are kept in private storage spaces and are never accessible through a public link. Forms are protected against automated submissions.</p>

    <h2 className="h3">Your rights</h2>
    <p>In accordance with the General Data Protection Regulation (GDPR) and applicable laws, you have the right to access, rectify and erase your data, to restrict its processing, to object to it and to data portability. Where processing is based on your consent, you may withdraw it at any time, without affecting the lawfulness of processing carried out before the withdrawal.</p>
    <p>To exercise your rights, write to <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a>, specifying your request. You will receive a reply within one month. If you consider that your rights have not been respected, you may lodge a complaint with the competent data protection authority: {TBP}.</p>

    <h2 id="formateurs" className="h3">Applications to the network of experts (trainers)</h2>
    <p><strong>Purposes.</strong> To review your application, offer you training or advisory missions and, only if your profile is approved, publish on the website a profile including your name, photo, title, biography, fields, languages and country.</p>
    <p><strong>Private data.</strong> Your CV, e-mail, phone number, degrees, availability and any agreed fee are never published. Your CV is stored in a private space, accessible only to the CRF Perfection team.</p>
    <p><strong>Legal basis.</strong> Your consent, collected when you apply (two separate boxes: data processing, profile publication).</p>
    <p><strong>Retention.</strong> {TBP}</p>
    <p><strong>Right of withdrawal.</strong> You may at any time request the modification or removal of your published profile, or the complete deletion of your application (including your CV and photo), by writing to <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}</a>. The removal of a profile takes effect on the website at the next publication, within a maximum of {TBP}.</p>

    <h2 id="cookies" className="h3">Cookies and local storage</h2>
    <p>The website uses <strong>no cookies and no third-party trackers</strong> (no advertising, no external analytics tool). No consent banner is therefore required.</p>
    <p id="audience"><strong>Audience measurement.</strong> To understand how the website is used, each page viewed is counted by the website itself, without cookies or third-party tools: page, date, referring website, device type, browser and country. The country is derived from your IP address at the time of the visit (“IP to Country Lite” database by <a href="https://db-ip.com" rel="noopener">DB-IP</a>, CC BY 4.0 licence), then the address is discarded: it is never stored. To count distinct visitors, an encrypted fingerprint is calculated for the day; the key used to calculate it is deleted after two days, which makes it impossible to link to a person. These statistics are kept for 13 months, are used only by CRF Perfection and are not shared with anyone. If your browser sends a “Do Not Track” or Global Privacy Control signal, your visit is not counted.</p>
    <p>It only stores in your browser (local storage), for the operation of the service you request:</p>
    <ul>
      <li>your selection of courses and the draft of the registration form, so that you do not lose what you have entered;</li>
      <li>for the areas reserved for the team (administration, secretariat): the login session.</li>
    </ul>
    <p>You can delete this information at any time from your browser settings.</p>

    <h2 className="h3">Changes</h2>
    <p>This policy may be updated, in particular when a new processing operation is introduced. The date of the last update appears at the top of the page.</p>
  </>;
}

function ConditionsEn() {
  return <>
    <h2 className="h3">Nature of the request</h2><p>The online form constitutes a registration or proposal request. A registration is confirmed once the pro forma invoice has been paid.</p>
    <h2 className="h3">Fees</h2><p>Participation fees are those of the 2027 catalogue, per participant. Accommodation is not included.</p>
    <h2 className="h3">Payment</h2><p>By bank transfer against a pro forma invoice issued by CRF Perfection.</p>
    <h2 className="h3">Cancellation, postponement, replacement of a participant</h2><p>{TBP}</p>
    <h2 className="h3">Personal data</h2><p>See the <Link to="/en/privacy">privacy policy</Link>.</p>
  </>;
}
