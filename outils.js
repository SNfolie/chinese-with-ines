// Petites fonctions partagées : création d'éléments, icônes, phrases chinoises avec pinyin, données des leçons
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(sel, p, ...k) {
  const [, tag, id, cl] = sel.match(/^([a-z0-9]+)?(#[\w-]+)?((?:\.[\w-]+)*)$/i) || []; const e = document.createElement(tag || 'div');
  if (id) e.id = id.slice(1); if (cl) e.className = cl.slice(1).replace(/\./g, ' ');
  if (p != null && p !== false && (p.nodeType || typeof p !== 'object' || Array.isArray(p))) { k.unshift(p); p = null; }
  for (const [a, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (a.startsWith('on')) e[a] = v; else if (a === 'html') e.innerHTML = v; else if (a in e && a !== 'list' && a !== 'style') e[a] = v; else e.setAttribute(a, v === true ? '' : v); }
  e.append(...k.flat(9).filter(x => x != null && x !== false)); return e;
}
const TR = {
  son: '<path d="M4 9.5v5h3.5L12.5 19V5L7.5 9.5z"/><path d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  plume: '<path d="M4 20l1.2-4.4L16.4 4.4a2.2 2.2 0 0 1 3.2 3.2L8.4 18.8z"/><path d="M14.5 6.5l3 3"/>', mots: '<rect x="4" y="7" width="12" height="13" rx="2.5"/><path d="M8 4h9.5A2.5 2.5 0 0 1 20 6.5V16"/>', gram: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M13.5 16.5h6M16.5 13.5v6"/>',
  dial: '<path d="M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v8a1.5 1.5 0 0 1-1.5 1.5H11l-5 4v-4h-.5A1.5 1.5 0 0 1 4 14.5z"/>', ecou: '<path d="M4 15v-2.5a8 8 0 0 1 16 0V15"/><rect x="3" y="14" width="4.5" height="6" rx="2"/><rect x="16.5" y="14" width="4.5" height="6" rx="2"/>',
  test: '<path d="M12 3.5l2.600 5.300 5.900.8-4.300 4.100 1 5.800L12 16.700l-5.200 2.800 1-5.800L3.5 9.600l5.900-.8z"/>', coche: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', croix: '<path d="M6 6l12 12M18 6L6 18"/>', play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  flamme: '<path d="M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-4.5.3 1.5 1 2.300 2 2.5C10 9 10.5 5.5 12 3z"/>', loupe: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>', reglage: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', suite: '<path d="M5 12h14M13 6l6 6-6 6"/>', retour: '<path d="M19 12H5M11 6l-6 6 6 6"/>', refait: '<path d="M5 12a7 7 0 1 1 2.200 5"/><path d="M5 19v-4.5h4.5"/>', maison: '<path d="M4 11l8-7 8 7v8.5H4z"/>', graph: '<path d="M5 19V11M12 19V5M19 19v-5"/>', efface: '<path d="M9 6h11v12H9l-6-6z"/><path d="M12.5 9.5l4.5 5M17 9.5l-4.5 5"/>', bulle: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>'
};
TR.ecri = TR.plume; TR.oral = TR.mic;
const ico = n => h('span.ico', { html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TR[n] || ''}</svg>` });
const btn = (t, cl, f, i, p = {}) => h('button' + (cl ? '.' + cl.split(' ').join('.') : ''), { type: 'button', onclick: f, ...p }, i ? ico(i) : null, t ? h('span', t) : null);
const melange = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pause = ms => new Promise(r => setTimeout(r, ms)), deux = n => String(n).padStart(2, '0');

// ---- données : un index léger au départ, puis chaque leçon à la demande
const D = { lec: new Map(), paq: new Map() };
const json = async f => { const r = await fetch(f); if (!r.ok) throw Error(f + ' ' + r.status); return r.json(); };
async function charge() {
  const x = await json('donnees/index.json'); Object.assign(D, x); D.mot = new Map(); D.par = new Map(); D.car = new Map(); D.syl = new Map();
  for (const l of D.lecons) { D.par.set(l.n, []); for (const c of l.car) D.car.set(c, l.n); }
  for (const [w, p, m, n, s] of x.mots) { const o = { h: w, p, m, n, s, k: 'w' + D.par.get(n).length }; D.par.get(n).push(o); if (!D.mot.has(w)) D.mot.set(w, o); }
  for (const g of x.py.split('|')) { const i = g.search(/[^a-z]/); for (const c of g.slice(i)) D.syl.set(c, g.slice(0, i)); }
}
const garde = (m, k, f) => { if (!m.has(k)) m.set(k, f().catch(e => { m.delete(k); throw e; })); return m.get(k); };
// Cinq leçons par paquet : a1 = leçons 1 à 5, a2 = 6 à 10…
const paquet = (d, n) => { const f = `${d}${Math.ceil(n / 5)}.json`; return garde(D.paq, f, () => json(f)); };
const lecon = n => garde(D.lec, n, () => paquet('donnees/a', n).then(x => x[n]));
const trait = c => { const n = D.car.get(c); return n ? paquet('traits/t', n).then(t => t[c]) : Promise.resolve(null); };
const info = n => D.lecons[n - 1];

// ---- phrases : « 你 nǐ|是 shì|？ » → mots avec pinyin, que l'on peut toucher
const toks = j => j.split('|').map(s => { const i = s.indexOf(' '); return i < 0 ? [s, null] : [s.slice(0, i), s.slice(i + 1)]; });
const texte = j => toks(j).map(t => t[0]).join('');
const hanzi = s => [...s].filter(c => c >= '\u4e00' && c <= '\u9fff').join('');
// Une phrase de la leçon par sa clé : g0_1 exemple, d3 dialogue, t2 texte, q1 question, a1 réponse
function ligne(L, k) {
  const m = k.match(/^([a-z])(\d+)(?:_(\d+))?$/), i = +m[2];
  if (m[1] === 'g') { const e = L.g[i].e[+m[3]]; return { j: e[0], en: e[1] }; }
  if (m[1] === 'd') return { j: L.d.l[i][1], en: L.d.l[i][2], qui: L.d.l[i][0] };
  if (m[1] === 't') return { j: L.t.l[i][0], en: L.t.l[i][1] };
  if (m[1] === 'q') return { j: L.s[i][0], en: L.s[i][1] };
  if (m[1] === 'a') return { j: L.s[i][2], en: L.s[i][3] };
  if (m[1] === 'f') { const f = L.f[i]; return { j: [f[0], f[3][0], f[1]].filter(Boolean).join('|'), en: '' }; }
}
function phrase(j, { muet = false, marque = null } = {}) {
  const e = h('span.phrase', { lang: 'zh' }); let g = null, avant = '', i = 0;
  for (const [w, p] of toks(j)) {
    if (p === null) { if (/[“（]/.test(w) || !g) avant += w; else g.append(h('span.pc', w)); continue; }
    const m = h(muet ? 'span.mot' : 'button.mot', muet ? {} : { type: 'button', onclick: () => fiche(w, p) }, h('span.py', p), h('span.hz', w)); if (marque) { const v = marque(i, w); if (v) m.classList.add(v); } i += [...w].length;
    g = h('span.grp', avant ? h('span.pc', avant) : null, m); avant = ''; e.append(g);
  }
  return e;
}
const sens = w => D.mot.get(w)?.m || D.gl[w] || '';
// Sons : mots et phrases d'une leçon, phrases communes d'Inès, syllabes
async function sonner(n, k, v = 1) { if (n === 0) return Son.joue('audio/p00.mp3', D.c[k], v); if (n === 's') return Son.joue('audio/s00.mp3', D.s[k], v); const L = await lecon(n), m = 'wx'.includes(k[0]); return Son.joue(`audio/${m ? 'm' : 'p'}${deux(n)}.mp3`, (m ? L.m : L.a)[k], v); }
const direMot = (w, v = 1) => { const m = D.mot.get(w); return m ? sonner(m.n, m.k, v) : Promise.resolve(false); };
const hautParleur = (f, t = 'Listen', cl = 'rond') => btn(cl === 'rond' ? '' : t, cl, f, 'son', { ariaLabel: t, title: t });

// ---- ce que la reconnaissance a entendu, comparé à la phrase attendue (les homophones comptent juste)
const CH = '零一二三四五六七八九';
function enChinois(s) { return s.replace(/\d+/g, d => { const n = +d; if (d.length > 4 || (d.length > 1 && d[0] === '0')) return [...d].map(c => CH[c]).join(''); if (n < 10) return CH[n]; let r = '', z = false; [[1000, '千'], [100, '百'], [10, '十'], [1, '']].forEach(([u, c]) => { const x = Math.floor(n / u) % 10; if (x) { if (z && r) r += '零'; r += (x === 1 && u === 10 && !r ? '' : CH[x]) + c; z = false; } else z = true; }); return r; }); }
const syll = s => [...hanzi(enChinois(s))].map(c => D.syl.get(c) || c);
function accord(attendu, entendu) { // plus longue suite commune, syllabe par syllabe
  const a = syll(attendu), b = syll(entendu), n = a.length, m = b.length, T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const ok = Array(n).fill(false); let i = 0, j = 0; while (i < n && j < m) { if (a[i] === b[j]) { ok[i] = true; i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
  return { ok, part: n ? ok.filter(Boolean).length / n : 0, dit: m };
}
const meilleur = (attendu, choix) => choix.map(c => ({ c, ...accord(attendu, c) })).sort((a, b) => b.part - a.part || a.dit - b.dit)[0] || { c: '', ok: [], part: 0, dit: 0 };
// Syllabe + ton → pinyin avec accent : ('hao', 3) → hǎo
function accent(s, t) { if (t > 4 || !t) return s.replace('v', 'ü'); s = s.replace('v', 'ü'); const i = s.search(/[ae]/) >= 0 ? s.search(/[ae]/) : s.includes('ou') ? s.indexOf('o') : Math.max(...['i', 'o', 'u', 'ü'].map(v => s.lastIndexOf(v))); return (s.slice(0, i + 1) + '\u0304\u0301\u030c\u0300'[t - 1] + s.slice(i + 1)).normalize('NFC'); }
const num = s => { const m = s.match(/^([a-zü]+?)(\d)?$/); return m ? [m[1], +(m[2] || 5)] : [s, 5]; };
