/**
 * Courrier → fichier Word (.docx), à partir des mêmes paragraphes que le PDF.
 * Section « première page différente » : page 1 = en-tête + filigrane + pied ; pages suivantes = pied + numéro de page.
 * Le texte reste modifiable dans Word (police Arial 11, marges du papier à en-tête officiel).
 */
import JSZip from 'jszip';
import { IMAGES, PAGE, MARGES, TAILLE, TAILLE_TABLEAU, LARGEUR, langueDe, blocs, estImage, estTableau, largeursColonnes, type Courrier, type Para, type Run, type TableauBloc } from './modele';

const EMU = 12700; // par point
const TW = 20;     // twips par point
const W = Math.round(PAGE.w * EMU);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';

let idDessin = 1;
function image(rId: string, nom: string, cx: number, cy: number, ancre?: { y: number; derriere?: boolean }) {
  const id = idDessin++;
  const graphique = `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${nom}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
  if (!ancre) return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${nom}"/>${graphique}</wp:inline></w:drawing></w:r>`;
  return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${251658240 + id}" behindDoc="1" locked="1" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${Math.round(ancre.y)}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="${nom}"/><wp:cNvGraphicFramePr/>${graphique}</wp:anchor></w:drawing></w:r>`;
}

function run(r: Run, taille: number) {
  const rpr = `<w:rPr>${r.b ? '<w:b/>' : ''}${r.i ? '<w:i/>' : ''}${r.u ? '<w:u w:val="single"/>' : ''}${taille !== TAILLE ? `<w:sz w:val="${Math.round(taille * 2)}"/>` : ''}</w:rPr>`;
  return r.t.split('\n').map((t, k) => `${k ? `<w:r>${rpr}<w:br/></w:r>` : ''}<w:r>${rpr}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`).join('');
}

function paragraphe(b: Para) {
  const jc = b.align === 'justify' ? 'both' : b.align ?? 'left';
  const ppr = `<w:pPr>${b.garder ? '<w:keepNext/><w:keepLines/>' : ''}<w:spacing w:before="${Math.round((b.avant ?? 0) * TW)}" w:after="${Math.round((b.apres ?? 0) * TW)}"/>${b.retrait ? `<w:ind w:left="${Math.round(b.retrait * TW)}"/>` : ''}<w:jc w:val="${jc}"/></w:pPr>`;
  return `<w:p>${ppr}${b.runs.map((r) => run(r, b.taille ?? TAILLE)).join('')}</w:p>`;
}

function tableau(b: TableauBloc) {
  const larg = largeursColonnes(b.tableau, LARGEUR).map((w) => Math.round(w * TW));
  const bord = (c: string) => `<w:${c} w:val="single" w:sz="4" w:space="0" w:color="8C939F"/>`;
  const sz = Math.round(TAILLE_TABLEAU * 2);
  const court = b.tableau.length <= 12; // gardé d'un seul tenant dans Word, comme dans le PDF
  const lignes = b.tableau.map((r, ri) => `<w:tr>${ri === 0 ? '<w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>'}${r.map((t, k) => `<w:tc><w:tcPr><w:tcW w:w="${larg[k]}" w:type="dxa"/>${ri === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="E8EBEF"/>' : ''}</w:tcPr>${(t || '').split('\n').map((x) => `<w:p><w:pPr>${court && ri < b.tableau.length - 1 ? '<w:keepNext/>' : ''}<w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:rPr>${ri === 0 ? '<w:b/>' : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${esc(x)}</w:t></w:r></w:p>`).join('')}</w:tc>`).join('')}</w:tr>`).join('');
  const tbl = `<w:tbl><w:tblPr><w:tblW w:w="${larg.reduce((x, y) => x + y, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(bord).join('')}</w:tblBorders><w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${larg.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${lignes}</w:tbl>`;
  return `${tbl}<w:p><w:pPr><w:spacing w:before="0" w:after="${Math.round((b.apres ?? 0) * TW)}"/></w:pPr></w:p>`;
}

export async function courrierDocx(c: Courrier, cachetPng: ArrayBuffer | null): Promise<Blob> {
  idDessin = 1;
  const [entete, filigrane, pied] = await Promise.all([IMAGES.entete, IMAGES.filigrane, IMAGES.pied].map((i) => fetch(i.src).then((r) => r.arrayBuffer())));
  const zip = new JSZip();
  const avecCachet = !!(c.cachet && cachetPng);

  // Corps du document
  let corps = '';
  for (const b of blocs(c)) {
    if (estTableau(b)) { corps += tableau(b); continue; }
    if (estImage(b)) {
      if (!avecCachet) continue;
      const dim = await taillePng(cachetPng!);
      const cx = Math.round(b.largeur * EMU); const cy = Math.round((b.largeur * dim.h / dim.w) * EMU);
      corps += `<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="80"/><w:ind w:left="${Math.round(b.retrait * TW)}"/></w:pPr>${image('rIdCachet', 'Cachet', cx, cy)}</w:p>`;
    } else corps += paragraphe(b);
  }
  const sect = `<w:sectPr><w:headerReference w:type="first" r:id="rIdH1"/><w:headerReference w:type="default" r:id="rIdH2"/><w:footerReference w:type="first" r:id="rIdF1"/><w:footerReference w:type="default" r:id="rIdF2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${Math.round(MARGES.haut * TW)}" w:right="${Math.round(MARGES.droite * TW)}" w:bottom="${Math.round(MARGES.bas * TW)}" w:left="${Math.round(MARGES.gauche * TW)}" w:header="0" w:footer="0" w:gutter="0"/><w:titlePg/></w:sectPr>`;
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${corps}${sect}</w:body></w:document>`);

  // En-têtes et pieds
  const hEn = Math.round(IMAGES.entete.h * EMU), hFi = Math.round(IMAGES.filigrane.h * EMU), hPi = Math.round(IMAGES.pied.h * EMU);
  zip.file('word/header1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}><w:p><w:pPr><w:spacing w:after="0"/></w:pPr>${image('rIdFiligrane', 'Filigrane CRF', W, hFi, { y: IMAGES.filigrane.y * EMU })}${image('rIdEntete', 'En-tete CRF Perfection', W, hEn, { y: 0 })}</w:p></w:hdr>`);
  zip.file('word/header2.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}><w:p><w:pPr><w:spacing w:after="0"/></w:pPr></w:p></w:hdr>`);
  const piedImg = image('rIdPied', 'Pied de page CRF Perfection', W, hPi, { y: Math.round(PAGE.h * EMU) - hPi });
  zip.file('word/footer1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}><w:p><w:pPr><w:spacing w:after="0"/></w:pPr>${piedImg}</w:p></w:ftr>`);
  const yNum = Math.round((PAGE.h - IMAGES.pied.h - 22) * TW);
  const champ = (instr: string) => `<w:r><w:rPr><w:sz w:val="17"/><w:color w:val="59667A"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="17"/><w:color w:val="59667A"/></w:rPr><w:instrText xml:space="preserve"> ${instr} </w:instrText></w:r><w:r><w:rPr><w:sz w:val="17"/><w:color w:val="59667A"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="17"/><w:color w:val="59667A"/></w:rPr><w:t>2</w:t></w:r><w:r><w:rPr><w:sz w:val="17"/><w:color w:val="59667A"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>`;
  zip.file('word/footer2.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}><w:p><w:pPr><w:spacing w:after="0"/></w:pPr>${image('rIdPied', 'Pied de page CRF Perfection', W, hPi, { y: Math.round(PAGE.h * EMU) - hPi })}</w:p><w:p><w:pPr><w:framePr w:w="1600" w:wrap="around" w:hAnchor="page" w:vAnchor="page" w:x="${Math.round((PAGE.w - MARGES.droite) * TW) - 1600}" w:y="${yNum}"/><w:spacing w:after="0"/><w:jc w:val="right"/></w:pPr>${champ('PAGE')}<w:r><w:rPr><w:sz w:val="17"/><w:color w:val="59667A"/></w:rPr><w:t>/</w:t></w:r>${champ('NUMPAGES')}</w:p></w:ftr>`);

  const relImg = (id: string, cible: string) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${cible}"/>`;
  zip.file('word/_rels/header1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relImg('rIdEntete', 'entete.png')}${relImg('rIdFiligrane', 'filigrane.png')}</Relationships>`);
  zip.file('word/_rels/footer1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relImg('rIdPied', 'pied.png')}</Relationships>`);
  zip.file('word/_rels/footer2.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relImg('rIdPied', 'pied.png')}</Relationships>`);
  const T = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="${T}/styles" Target="styles.xml"/><Relationship Id="rIdSettings" Type="${T}/settings" Target="settings.xml"/><Relationship Id="rIdH1" Type="${T}/header" Target="header1.xml"/><Relationship Id="rIdH2" Type="${T}/header" Target="header2.xml"/><Relationship Id="rIdF1" Type="${T}/footer" Target="footer1.xml"/><Relationship Id="rIdF2" Type="${T}/footer" Target="footer2.xml"/>${avecCachet ? relImg('rIdCachet', 'cachet.png') : ''}</Relationships>`);
  zip.file('word/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:color w:val="12161F"/><w:sz w:val="${TAILLE * 2}"/><w:szCs w:val="${TAILLE * 2}"/><w:lang w:val="${langueDe(c) === 'en' ? 'en-GB' : 'fr-FR'}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`);
  zip.file('word/settings.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:updateFields w:val="false"/><w:defaultTabStop w:val="708"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);

  zip.file('word/media/entete.png', entete); zip.file('word/media/filigrane.png', filigrane); zip.file('word/media/pied.png', pied);
  if (avecCachet) zip.file('word/media/cachet.png', cachetPng!);
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/word/footer2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${T}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  zip.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(c.objet || 'Courrier')}</dc:title><dc:creator>CRF Perfection</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/** Largeur et hauteur d'un PNG (lues dans l'en-tête IHDR). */
async function taillePng(buf: ArrayBuffer) {
  const v = new DataView(buf);
  return { w: v.getUint32(16), h: v.getUint32(20) };
}
