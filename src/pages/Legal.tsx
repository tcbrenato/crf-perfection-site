/**
 * Pages légales : mentions légales, politique de confidentialité (RGPD), conditions d'inscription.
 * Règle : rien n'est inventé. Les informations manquantes sont marquées [À FOURNIR] ; les points rédigés
 * pour la refonte et à faire valider par le DG sont listés dans docs/A_VALIDER.md (pas sur le site public).
 */
import { Link } from 'react-router-dom';
import { Seo } from '@/lib/head';
import { SITE } from '@content/site';

const AF = '[À FOURNIR]';
const MAJ = 'décembre 2026';

export function Legal({ kind }: { kind: 'mentions' | 'confidentialite' | 'conditions' }) {
  const T = { mentions: 'Mentions légales', confidentialite: 'Politique de confidentialité et protection des données', conditions: 'Conditions d’inscription' }[kind];
  const path = { mentions: '/mentions-legales', confidentialite: '/confidentialite', conditions: '/conditions-inscription' }[kind];
  const desc = {
    mentions: 'Mentions légales du site crfperfection.pro : éditeur, identification, hébergement, propriété intellectuelle.',
    confidentialite: 'Comment CRF Perfection traite vos données personnelles : finalités, bases légales, durées de conservation, destinataires, sécurité, vos droits (RGPD), cookies et stockage local.',
    conditions: 'Conditions d’inscription aux formations CRF Perfection : nature de la demande, tarifs, règlement, annulation.',
  }[kind];
  return (
    <>
      <Seo path={path} title={T} description={desc} />
      <section className="section section--light">
        <div className="container prose legal">
          <h1 className="h2">{T}</h1>
          <p className="muted">Dernière mise à jour : {MAJ}.</p>
          {kind === 'mentions' && <Mentions />}
          {kind === 'confidentialite' && <Confidentialite />}
          {kind === 'conditions' && <Conditions />}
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
    <p>Le site n’utilise <strong>aucun cookie publicitaire, aucun outil de mesure d’audience et aucun traceur tiers</strong>. Aucun bandeau de consentement n’est donc nécessaire.</p>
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
