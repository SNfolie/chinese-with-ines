// Progression d'un élève : forme, fusion de deux appareils, contrôle, résumé.
// Ce fichier sert à la page ET au serveur du site (outils/src/web.py en fait une copie pour le serveur).
// j = expérience par jour, m = mots [force, prochain jour, instant], c = caractères écrits, l = leçons, r = réglages, z = dernière remise à zéro
const neuf = () => ({ j: {}, m: {}, c: {}, l: {}, r: { py: true, but: 60, cor: false } });
// Deux versions n'en font qu'une, sans rien perdre, dans n'importe quel ordre
function fusionne(a, b) {
  const plus = (x, y) => (y?.r?.t || 0) > (x?.r?.t || 0) ? { ...neuf().r, ...x.r, ...y.r } : { ...neuf().r, ...y?.r, ...x?.r }, r = { ...neuf(), j: { ...a.j }, m: { ...a.m }, c: { ...a.c }, l: {}, r: plus(a, b) };
  const A = a.r?.laT || 0, B = b.r?.laT || 0, d = B > A ? b.r : a.r; if (d?.la) { r.r.la = d.la; r.r.laT = d.laT || 0; }
  const z = Math.max(a.z || 0, b.z || 0); if (z) r.z = z;
  if ((a.z || 0) !== (b.z || 0)) { const n = (a.z || 0) > (b.z || 0) ? a : b; return { ...r, j: { ...n.j }, m: { ...n.m }, c: { ...n.c }, l: { ...n.l } }; }
  for (const [k, v] of Object.entries(b.j || {})) r.j[k] = Math.max(r.j[k] || 0, v);
  for (const [k, v] of Object.entries(b.m || {})) { const w = r.m[k]; if (!w || v[2] > w[2] || (v[2] === w[2] && v[0] > w[0])) r.m[k] = v; }
  for (const [k, v] of Object.entries(b.c || {})) r.c[k] = Math.max(r.c[k] || 0, v);
  for (const L of [a.l, b.l]) for (const [k, v] of Object.entries(L || {})) { const x = { ...r.l[k] }; for (const [e, w] of Object.entries(v)) x[e] = e === 'mots' ? [...new Set([...(x.mots || []), ...w])].sort((p, q) => p - q) : e === 'oral' ? (x.oral || 0) | w : Math.max(x[e] || 0, w); r.l[k] = x; }
  return r;
}
// Ne garde que ce qui a la bonne forme : le serveur ne fait confiance à rien de ce qu'il reçoit
function propre(x) {
  const o = neuf(), n = (v, a, b) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a; }, E = (v, k) => v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).slice(0, k) : [], T = 9e15;
  for (const [k, v] of E(x?.j, 1500)) if (/^20\d\d-\d\d-\d\d$/.test(k)) o.j[k] = n(v, 0, 20000);
  for (const [k, v] of E(x?.m, 1500)) if (k.length < 15 && /[\u4e00-\u9fff]/.test(k) && Array.isArray(v)) o.m[k] = [n(v[0], 0, 6), n(v[1], 0, 99999), n(v[2], 0, 9e10)];
  for (const [k, v] of E(x?.c, 1500)) if (/^[\u4e00-\u9fff]$/.test(k)) o.c[k] = n(v, 0, 3);
  for (const [k, v] of E(x?.l, 60)) if (/^([1-9]|[12]\d|30)$/.test(k) && v && typeof v === 'object') { const l = {}; if (Array.isArray(v.mots)) l.mots = [...new Set(v.mots.slice(0, 40).map(q => n(q, 0, 20)))].sort((p, q) => p - q); for (const e of ['gram', 'dial', 'ecou', 'ecri', 'test']) if (e in v) l[e] = n(v[e], 0, 100); if ('oral' in v) l.oral = n(v.oral, 0, 7); o.l[k] = l; }
  const r = x?.r || {}; o.r = { py: r.py !== false, but: [30, 60, 100, 150].includes(Number(r.but)) ? Number(r.but) : 60, cor: r.cor === true }; if (r.t) o.r.t = n(r.t, 0, T); if (r.la) { o.r.la = n(r.la, 1, 30); o.r.laT = n(r.laT, 0, T); } if (x?.z) o.z = n(x.z, 0, T);
  return o;
}
// Ce que voit la personne qui gère la classe
const resume = p => ({ x: Object.values(p.j).reduce((s, v) => s + v, 0), s: Object.values(p.l).filter(l => l.test >= 80).length, a: p.r.la || 1, w: Object.values(p.m).filter(m => m[0] > 0).length, k: Object.values(p.c).filter(Boolean).length, d: Object.keys(p.j).sort().at(-1) || '', n: Object.values(p.j).filter(Boolean).length });
// Un même élève malgré les majuscules, les accents, les espaces ou l'ordre prénom / nom
const lettres = s => String(s ?? '').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const canon = (prenom, nom) => { const a = lettres(prenom), b = lettres(nom); return a && b ? `${a} ${b}`.split(' ').sort().join(' ') : ''; };
