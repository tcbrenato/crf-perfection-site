import { FORMATIONS_EN_LISTE, FAMILLES_EN, lieuEn } from '/home/user/crf-perfection/content/en/catalogue.ts';
const out = FORMATIONS_EN_LISTE.filter((f: any) => !f.masquee).map((f: any) => ({ ...f, sessionsEn: (f.sessions || []).map((s: any) => ({ ...s, villeEn: lieuEn(s.ville), paysEn: lieuEn(s.pays) })) }));
console.log(JSON.stringify({ formations: out, familles: FAMILLES_EN }, null, 1));
