// Les exercices. EX[type](zone, x, fin, vit) dessine l'exercice ; fin(juste, retour) le termine ; vit() dit s'il est encore à l'écran.
const EX = {};
const consigne = t => h('p.consigne', t);
const FORMES = { 1: 'M6 14H58', 2: 'M8 38L56 10', 3: 'M6 20C16 44 34 48 58 12', 4: 'M8 10L56 40' };
const ton = (t, cl = 'tonsvg') => h('span.' + cl, { html: `<svg viewBox="0 0 64 50" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${FORMES[t]}"/></svg>` });
const NOMTON = ['', '1st tone, high and flat', '2nd tone, rising', '3rd tone, low', '4th tone, falling'];

// Une liste de réponses ; touches 1 à 4
function options(liste, juste, apres, cl = '') {
  const o = h('div.options' + cl, { role: 'group' }); let fait = false;
  o.append(...liste.map(({ v, el }, i) => h('button.opt', { type: 'button', onclick: e => { if (fait) return; fait = true; const ok = juste(v), b = e.currentTarget; for (const k of o.children) { k.disabled = true; if (juste(k.v)) k.classList.add('bon'); } if (!ok) b.classList.add('faux'); apres(ok, v); } }, h('kbd', i + 1), h('span.rep', el))));
  [...o.children].forEach((k, i) => k.v = liste[i].v); return o;
}
const grosMot = (w, avecPy) => h('div.gros', avecPy ? h('p.pyg', D.mot.get(w)?.p || '') : null, h('div.geant.zh', { lang: 'zh', style: `--n:${Math.max(1, [...w].length)}` }, w));
// La première phrase de la leçon qui contient ce mot
function exemple(L, w) { const K = [...L.g.flatMap((g, a) => g.e.map((_, b) => `g${a}_${b}`)), ...L.d.l.map((_, i) => 'd' + i), ...L.t.l.map((_, i) => 't' + i), ...L.s.flatMap((_, i) => ['q' + i, 'a' + i])]; const k = K.find(k => toks(ligne(L, k).j).some(t => t[0] === w)); return k && { k, ...ligne(L, k) }; }

EX.carte = async (z, x, fin, vit) => {
  const m = D.mot.get(x.m), g = grosMot(m.h, true), ex = h('div.exemple');
  z.append(consigne('New word'), h('div.carte', g, h('p.sens', m.m), h('div.rang', btn('Listen', 'clair', () => direMot(m.h), 'son'), btn('Slow', 'clair', () => direMot(m.h, .7)), hanzi(m.h) ? btn('Watch it written', 'clair', () => montre($('.geant', g), m.h), 'plume') : null), ex));
  pied(btn('Next', 'go', () => fin(true, { muet: true, xp: 2, mot: m.h, vu: true }))); direMot(m.h);
  const L = await lecon(m.n), e = exemple(L, m.h); if (vit() && e) ex.append(h('div.ligne', hautParleur(() => sonner(m.n, e.k)), h('div', phrase(e.j), h('p.tr', e.en))));
};
// Remplace un mot par son écriture animée, trait par trait
async function montre(el, w) { const cs = [...hanzi(w)], t = Math.min(120, Math.floor((el.parentNode.clientWidth || 300) / cs.length) - 8); el.replaceChildren(); el.classList.add('anime'); for (const c of cs) { const b = h('span.mini', { style: `width:${t}px;height:${t}px` }); el.append(b); b.e = ecrit(b, c, { taille: t, guide: true }); } for (const b of [...el.children]) { if (!el.isConnected) return; await b.e.anime(); await pause(150); } }

const QUESTION = { hm: 'What does it mean?', mh: 'Which word is it?', sm: 'Listen. What does it mean?', sh: 'Listen. Which word do you hear?', st: 'Listen. Which tones do you hear?' };
EX.choix = (z, x, fin) => {
  const m = D.mot.get(x.m), son = x.t[0] === 's', r = x.t[1];
  z.append(consigne(QUESTION[x.t]), son ? h('div.question', btn('', 'ecoute', () => direMot(m.h), 'son', { ariaLabel: 'Listen again' }), btn('Slower', 'lien', () => direMot(m.h, .7))) : x.t === 'hm' ? grosMot(m.h, P.r.py) : h('p.grossens', m.m),
    options(x.o.map(v => ({ v, el: r === 'm' ? D.mot.get(v).m : r === 'h' ? h('span.zh.moyen', { lang: 'zh' }, v) : h('span.moyen', v) })), v => v === (r === 't' ? x.b : m.h), ok => { if (!son) direMot(m.h); fin(ok, { mot: m.h }); }, r === 'm' ? '' : '.deux'));
  if (son) direMot(m.h);
};

EX.paires = (z, x, fin) => {
  let sel = null, reste = x.m.length, err = 0; const G = melange(x.m), R = melange(x.m), cote = (a, f) => h('div.col', a.map(w => { const b = h('button.opt', { type: 'button', onclick: () => clic(b, f === 'h') }, f === 'h' ? h('span.zh.moyen', { lang: 'zh' }, w) : D.mot.get(w).m); b.w = w; b.f = f; return b; }));
  function clic(b, zh) { if (zh) direMot(b.w); if (!sel || sel.f === b.f) { sel?.classList.remove('choisi'); sel = b; b.classList.add('choisi'); return; } const a = sel; sel = null; a.classList.remove('choisi'); if (a.w === b.w) { for (const k of [a, b]) { k.classList.add('bon'); k.disabled = true; } if (!--reste) fin(err < 2, { titre: err ? 'All matched' : 'Perfect match', court: true }); } else { err++; for (const k of [a, b]) { k.classList.add('faux'); setTimeout(() => k.classList.remove('faux'), 500); } } }
  z.append(consigne('Match the pairs'), h('div.paires', cote(G, 'h'), cote(R, 'm')));
};

EX.trou = async (z, x, fin, vit) => {
  const L = await lecon(x.n); if (!vit()) return; const [g, d, aide, o] = L.f[x.i], v = h('span.vide', '\u00a0');
  z.append(consigne('Fill the gap'), h('p.phraseq', g ? phrase(g) : null, v, d ? phrase(d) : null), aide ? h('p.aide', `(${aide})`) : null,
    options(melange(o).map(j => ({ v: texte(j), el: phrase(j, { muet: true }) })), w => w === texte(o[0]), ok => { v.replaceWith(phrase(o[0])); sonner(x.n, 'f' + x.i); fin(ok, { titre: ok ? '' : 'The answer is ' + texte(o[0]), j: ligne(L, 'f' + x.i).j, son: [x.n, 'f' + x.i] }); }, '.trois'));
};

const TEMPS = /^(今天|明天|昨天|后天|每天|晚上|早上|上午|下午|周末|平时|现在|以前|最近|今年|冬天|星期.)$/, SUJ = /^(我|你|他|她|您|我们|你们|他们|咱们|大家)$/;
EX.ordre = async (z, x, fin, vit) => {
  const L = await lecon(x.n); if (!vit()) return; const l = ligne(L, x.k), T = toks(l.j).filter(t => t[1] !== null), but = T.map(t => t[0]), haut = h('div.reponse', { ariaLive: 'polite' }), bas = h('div.banque');
  const but2 = (SUJ.test(but[0]) && TEMPS.test(but[1])) || (SUJ.test(but[1]) && TEMPS.test(but[0])) ? [but[1], but[0], ...but.slice(2)].join('') : null;
  const ok = btn('Check', 'go', () => { const r = [...haut.children].map(b => b.w).join(''), j = r === but.join('') || r === but2; $$('button', z).forEach(b => b.disabled = true); ok.remove(); haut.classList.add(j ? 'bon' : 'faux'); sonner(x.n, x.k); fin(j, { j: l.j, en: l.en, son: [x.n, x.k] }); }); ok.disabled = true;
  const tuile = ([w, p]) => { const b = h('button.tuile', { type: 'button', onclick: () => { (b.parentNode === bas ? haut : bas).append(b); ok.disabled = !haut.children.length; } }, h('span.py', p), h('span.hz.zh', { lang: 'zh' }, w)); b.w = w; return b; };
  bas.append(...melange([...T, ...(x.plus || []).map(w => [w, D.mot.get(w)?.p || ''])]).map(tuile));
  z.append(consigne(x.son ? 'Listen and build the sentence' : 'Build the sentence in Chinese'), x.son ? h('div.question', btn('', 'ecoute', () => sonner(x.n, x.k), 'son', { ariaLabel: 'Listen again' }), btn('Slower', 'lien', () => sonner(x.n, x.k, .75))) : h('p.grossens', l.en), haut, bas); pied(ok); if (x.son) sonner(x.n, x.k);
};

EX.sensphrase = async (z, x, fin, vit) => { // entendre ou lire une phrase, choisir sa traduction
  const L = await lecon(x.n); if (!vit()) return; const l = ligne(L, x.k);
  z.append(consigne(x.son ? 'Listen. What did they say?' : 'What does this sentence mean?'), x.son ? h('div.question', btn('', 'ecoute', () => sonner(x.n, x.k), 'son', { ariaLabel: 'Listen again' }), btn('Slower', 'lien', () => sonner(x.n, x.k, .75))) : h('p.phraseq', phrase(l.j)),
    options(melange([x.k, ...x.o]).map(k => ({ v: k, el: ligne(L, k).en })), k => k === x.k, ok => { if (!x.son) sonner(x.n, x.k); fin(ok, { j: l.j, en: l.en, son: [x.n, x.k] }); })); if (x.son) sonner(x.n, x.k);
};

EX.nombre = async (z, x, fin, vit) => {
  const L = await lecon(x.n); if (!vit()) return; const but = String(L.num[x.i]), e = h('div.ecran', { ariaLive: 'polite' }); let s = ''; const maj = () => { e.textContent = s || '…'; ok.disabled = !s; };
  const ok = btn('Check', 'go', () => { const j = s === but; $$('button', z).forEach(b => b.disabled = true); fin(j, { titre: j ? '' : 'It was ' + but, son: [x.n, 'n' + x.i] }); }), touche = k => btn(k === '←' ? '' : k, 'touche', () => { s = k === '←' ? s.slice(0, -1) : (s + k).slice(0, 6); maj(); }, k === '←' ? 'efface' : null, k === '←' ? { ariaLabel: 'Delete' } : {});
  z.append(consigne(x.n < 4 ? 'Listen. Type the digits you hear' : 'Listen. Type the number you hear'), h('div.question', btn('', 'ecoute', () => sonner(x.n, 'n' + x.i), 'son', { ariaLabel: 'Listen again' }), btn('Slower', 'lien', () => sonner(x.n, 'n' + x.i, .7))), e, h('div.clavier', [...'123456789'].map(touche), h('span'), touche('0'), touche('←'))); pied(ok); maj(); sonner(x.n, 'n' + x.i);
};

const gras = s => { const p = h('p'); s.split(/([\u4e00-\u9fff…]+(?:[ 、，]?[\u4e00-\u9fff…]+)*)/).forEach((t, i) => p.append(i % 2 ? h('b.zh', { lang: 'zh' }, t) : t)); return p; };
EX.regle = async (z, x, fin, vit) => {
  const L = await lecon(x.n); if (!vit()) return; const g = L.g[x.i];
  z.append(consigne('Grammar'), h('h2.zhmix', g.h), h('div.regle', gras(g.p)), h('div.exemples', g.e.map((e, b) => h('div.ligne', hautParleur(() => sonner(x.n, `g${x.i}_${b}`)), h('div', phrase(e[0]), h('p.tr', e[1]))))));
  pied(IA.dispo ? btn('Ask Inès', 'clair', () => demande(x.n, g.h), 'bulle') : null, btn('Got it', 'go', () => fin(true, { muet: true, xp: 2 }))); sonner(x.n, `g${x.i}_0`);
};

// Dialogue ou texte : d'abord l'oreille, puis la lecture
EX.dialogue = async (z, x, fin, vit) => {
  const L = await lecon(x.n); if (!vit()) return; const D1 = x.de === 'd', T = D1 ? L.d.l.map(l => ({ qui: l[0], j: l[1], en: l[2] })) : L.t.l.map(l => ({ qui: L.t.v, j: l[0], en: l[1] })), gens = [...new Set(T.map(l => l.qui))]; let lu = false, joue = false, tour = 0, lent = false;
  const B = T.map((l, i) => h('div.bulle' + (D1 && gens.indexOf(l.qui) % 2 ? '.droite' : ''), D1 ? h('small', NOM[l.qui] || l.qui) : null, h('div.corps', hautParleur(() => { tour++; maj(false); sonner(x.n, x.de + i, lent ? .75 : 1); }), h('div', h('span.onde', { ariaHidden: 'true' }, Array.from({ length: Math.min(26, 6 + texte(l.j).length) }, (_, k) => h('i', { style: `height:${7 + (k * 7 + i * 5) % 13}px` }))), h('div.txt', phrase(l.j), h('p.tr', l.en))))));
  const liste = h('div.bulles.cache', B), tout = btn('Play all', 'go', jouer, 'play'), maj = v => { joue = v; tout.replaceChildren(ico(v ? 'pause' : 'play'), h('span', v ? 'Pause' : 'Play all')); if (!v) B.forEach(b => b.classList.remove('on')); };
  async function jouer() { if (joue) { tour++; Son.tais(); return maj(false); } const t = ++tour; maj(true); for (let i = 0; i < T.length; i++) { B.forEach((b, k) => b.classList.toggle('on', k === i)); B[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (!await sonner(x.n, x.de + i, lent ? .75 : 1) || t !== tour || !vit()) return t === tour && maj(false); await pause(280); if (t !== tour) return; } maj(false); if (!lu) voir.classList.add('appel'); }
  const voir = btn('Show the text', 'clair', () => { lu = !lu; liste.classList.toggle('cache', !lu); voir.classList.remove('appel'); voir.lastChild.textContent = lu ? 'Hide the text' : 'Show the text'; outils.hidden = !lu; }, 'dial'), v2 = btn('Slower', 'clair', () => { lent = !lent; v2.setAttribute('aria-pressed', lent); }, null, { ariaPressed: 'false' });
  const tr = btn('English', 'puce', () => { const v = !liste.classList.toggle('sanstr'); tr.setAttribute('aria-pressed', v); }, null, { ariaPressed: 'true' }), outils = h('div.rang', { hidden: true }, bPinyin(), tr);
  z.append(h('div.scene', h('img', { src: `img/l${deux(x.n)}.webp`, alt: '' }), h('div.scenetxt', consigne(D1 ? 'Dialogue' : 'Short text'), h('h2', D1 ? L.d.sc : L.t.h), h('p', 'Listen first, without the text. Then read it, and tap any word for its meaning.'), h('div.rang', tout, voir, v2), outils)), liste); if (D1) z.classList.add('large');
  pied(btn('To the questions', 'go', () => { tour++; Son.tais(); fin(true, { muet: true, xp: 5 }); }));
};
EX.question = async (z, x, fin, vit) => {
  const L = await lecon(x.n); if (!vit()) return; const [q, ...o] = L[x.de].q[x.i], T = L[x.de].l; let tour = 0;
  const encore = async () => { const t = ++tour; for (let i = 0; i < T.length; i++) { if (t !== tour || !vit() || !await sonner(x.n, x.de + i)) return; await pause(200); } };
  z.append(consigne('About what you heard'), h('h2', q), h('div.rang', btn('Listen again', 'clair', encore, 'son')), options(melange(o).map(v => ({ v, el: v })), v => v === o[0], ok => { tour++; Son.tais(); fin(ok, { titre: ok ? '' : 'Answer: ' + o[0], court: true }); }));
};

// ---- écrire : on dessine avec la souris ou le doigt
function ecrit(b, c, { taille, guide = false, plein = false }) {
  const s = getComputedStyle(document.documentElement), v = n => s.getPropertyValue(n).trim(), sombre = matchMedia('(prefers-color-scheme:dark)').matches && document.documentElement.dataset.theme !== 'light' || document.documentElement.dataset.theme === 'dark';
  const w = HanziWriter.create(b, c, { width: taille, height: taille, padding: taille * .07, showCharacter: plein, showOutline: guide, strokeAnimationSpeed: 1.25, delayBetweenStrokes: 140, strokeColor: sombre ? '#fbeef0' : '#2b1030', outlineColor: sombre ? '#5b3d63' : '#e7d9e6', drawingColor: '#e5533a', drawingWidth: Math.max(4, taille * .045), highlightColor: '#ffc933', highlightCompleteColor: '#ffc933', charDataLoader: (k, ok, ko) => { trait(k).then(ok, ko); } });
  return { w, anime: () => Promise.resolve(w.animateCharacter()), indice: () => w.highlightStroke?.(w._q || 0) };
}
function carre(taille) { return h('div.carre', { style: `width:${taille}px;height:${taille}px`, html: '<svg class="mizi" viewBox="0 0 100 100" aria-hidden="true"><path d="M0 0L100 100M100 0L0 100M50 0V100M0 50H100"/></svg>' }); }
// Fait dessiner un caractère ; rend le nombre d'erreurs
function dessine(boite, c, { guide, aide = 3, etat = () => {} }) {
  const t = boite.clientWidth, b = h('div.toile'); boite.append(b); const e = ecrit(b, c, { taille: t, guide }); let ok; const p = new Promise(r => ok = r); let n = 0, tot = 0; trait(c).then(d => { tot = d.strokes.length; etat(0, tot, 0); });
  const quiz = () => e.w.quiz({ leniency: 1.15, showHintAfterMisses: aide, highlightOnComplete: true, onMistake: d => { etat(d.strokeNum, tot, d.totalMistakes, true); b.classList.remove('secoue'); void b.offsetWidth; b.classList.add('secoue'); }, onCorrectStroke: d => { n = d.strokeNum + 1; e.w._q = n; etat(n, tot, d.totalMistakes); }, onComplete: d => ok({ err: d.totalMistakes, tot }) });
  return { p, quiz, ...e, revoir: async () => { e.w.cancelQuiz(); await e.anime(); await pause(350); if (!b.isConnected) return; await e.w.hideCharacter(); e.w._q = 0; quiz(); }, ote: () => b.remove() };
}
const cote = () => Math.floor(Math.min(340, innerWidth - 48, innerHeight * .46));
EX.trace = async (z, x, fin, vit) => {
  const m = D.mot.get(x.m), box = carre(cote()), msg = h('p.tip', { ariaLive: 'polite' }), sous = consigne('Watch, then trace it'); let d;
  z.append(sous, h('div.mottrace', hautParleur(() => direMot(m.h)), h('div', h('b', m.p), h('span', m.m)), [...m.h].length > 1 ? h('span.zh.dans', { lang: 'zh' }, [...m.h].map(k => k === x.c ? h('mark', '？') : k)) : null), box, msg); direMot(m.h);
  const etat = (i, t, e, faux) => msg.textContent = faux ? (e > 2 ? 'Look at the hint, then try that stroke again' : 'Not quite, try that stroke again') : i ? `Stroke ${i} of ${t}` : `${t} strokes. Draw with your finger or the mouse`;
  const B = btn('Watch', 'clair', () => d.revoir(), 'play'), I = btn('Hint', 'clair', () => d.indice(), 'loupe'), saute = btn('Skip', 'lien', () => fin(false, { muet: true, saute: true })); pied(saute, B, I);
  d = dessine(box, x.c, { guide: true, etat }); await d.anime(); if (!vit()) return; await pause(300); await d.w.hideCharacter(); d.quiz(); await d.p; if (!vit()) return;
  await pause(500); d.ote(); sous.textContent = 'Now from memory'; d = dessine(box, x.c, { guide: false, etat }); d.quiz(); const r = await d.p; if (!vit()) return;
  const ok = r.err <= Math.max(2, r.tot * .5); if (ok) P.c[x.c] = Math.min(3, (P.c[x.c] || 0) + 1); direMot(m.h); fin(ok, { titre: r.err ? '' : 'Every stroke right', mot: m.h, court: true });
};
EX.ecrire = async (z, x, fin, vit) => { // dictée : on entend le mot, on l'écrit de mémoire
  const m = D.mot.get(x.m), cs = [...hanzi(m.h)], box = carre(cote()), msg = h('p.tip', { ariaLive: 'polite' }), cases = h('div.cases', cs.map(() => h('span.zh', { lang: 'zh' }))); let d, err = 0, tot = 0;
  z.append(consigne(x.sens ? 'Write it in Chinese' : 'Listen and write the word'), x.sens ? h('p.grossens', m.m) : h('div.question', btn('', 'ecoute', () => direMot(m.h), 'son', { ariaLabel: 'Listen again' })), cases, box, msg); if (!x.sens) direMot(m.h);
  pied(btn('Skip', 'lien', () => fin(false, { mot: m.h })), btn('Hint', 'clair', () => d.indice(), 'loupe'), btn('Show me', 'clair', () => { err += 3; d.revoir(); }, 'play'));
  for (let i = 0; i < cs.length; i++) { cases.children[i].classList.add('la'); d = dessine(box, cs[i], { guide: false, aide: 2, etat: (a, t, e, f) => msg.textContent = f ? 'Not quite, try that stroke again' : `Character ${i + 1} of ${cs.length}${a ? `, stroke ${a} of ${t}` : ''}` }); d.quiz(); const r = await d.p; if (!vit()) return; err += r.err; tot += r.tot; cases.children[i].textContent = cs[i]; cases.children[i].classList.remove('la'); await pause(420); d.ote(); }
  const ok = err <= Math.max(2, tot * .45); if (ok) for (const c of cs) P.c[c] = Math.min(3, (P.c[c] || 0) + 1); direMot(m.h); fin(ok, { mot: m.h });
};

// ---- parler
async function prise(mic, { son = true, mots = true, partiel, langue } = {}) {
  // Deux autorisations différentes : la parole d'abord ; l'enregistrement s'y ajoute (sur ordinateur) une fois accordé. Sur téléphone, un seul à la fois.
  Son.tais(); const M = mots && Oreille.dispo, E = son && Micro.dispo && (!M || (!MOBILE && Ici.micOk)); let a = null, b = null; if (!M && !E) return { a, b, rien: true };
  marque(); mic.classList.add('on'); try {
    await Promise.allSettled([M ? Oreille.ecoute({ partiel, langue }).then(r => { a = r; if (E) setTimeout(Micro.arrete, 250); }) : 0, E ? Micro.enregistre({ niveau: v => mic.style.setProperty('--v', v) }).then(r => { b = r; if (M && !a) setTimeout(Oreille.arrete, 500); }) : 0]);
    // reconnaissance injoignable : on enregistre à la place, sans faire retoucher le bouton
    if (M && !a && !b && !Oreille.dispo && Micro.dispo) { partiel?.('Once more, please. I’m recording you…'); b = await Micro.enregistre({ niveau: v => mic.style.setProperty('--v', v) }).catch(() => null); }
  } finally { mic.classList.remove('on'); mic.style.setProperty('--v', 0); if (a || b) demarque(); }
  if (b) accorde('micOk'); if (a) accorde('mic');
  return { a, b, rien: !a && !b };
}
// syllabes d'une phrase, avec 儿 collé à la précédente
const morceaux = j => toks(j).filter(t => t[1] !== null).flatMap(([w, p]) => { const c = [...w]; if (c.length > 1 && c.at(-1) === '儿' && p.endsWith('r')) { c.pop(); c[c.length - 1] += '儿'; } return c; });
function courbes(r, T, S) { // la voix du modèle (large) et la tienne (fine), syllabe par syllabe
  const W = 640, H = 190, d = Math.max(r.courbe.r.length / 100, .3), X = t => 14 + t / d * (W - 28), Y = v => 74 - Math.max(-9, Math.min(9, v)) * 6.6;
  const trace = v => { let s = '', on = false; v.forEach((q, i) => { if (q === null) { on = false; return; } s += (on ? 'L' : 'M') + X(i / 100).toFixed(1) + ' ' + Y(q).toFixed(1); on = true; }); return s; };
  return h('div.courbes', { html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Your melody compared with the model">${T.map((t, i) => `<rect x="${X(t[1] / 1000)}" y="6" width="${Math.max(6, X(t[2] / 1000) - X(t[1] / 1000))}" height="136" rx="7" class="e-${r.S[i].etat}"/>`).join('')}<path d="${trace(r.courbe.r)}" class="modele"/><path d="${trace(r.courbe.s)}" class="toi"/>${T.map((t, i) => `<text x="${(X(t[1] / 1000) + X(t[2] / 1000)) / 2}" y="172" class="t-${r.S[i].etat}">${S[i] || ''}</text>`).join('')}</svg>` }, h('p.legende', h('i.modele'), 'Model', h('i.toi'), 'You'));
}
async function voirTons(x, b, j) { // compare la mélodie ; rend { el, part }
  const L = await lecon(x.n), p = L.a[x.k] || L.m[x.k], T = p[2], f = `audio/${L.a[x.k] ? 'p' : 'm'}${deux(x.n)}.mp3`, r = Tons.compare(await Son.onde(f, p), b, T), S = morceaux(j);
  if (!r.S) return { el: h('p.tip', 'I could not hear you. Come closer to the microphone and try again.'), part: null };
  const V = r.S.filter(s => s.t < 5), bons = V.filter(s => s.etat !== 'faux').length, F = r.S.map((s, i) => ({ ...s, c: S[i] })).filter(s => s.etat === 'faux').slice(0, 2);
  if (!r.ok) return { el: h('div', courbes(r, T, S), h('p.tip', 'I had trouble following you. Listen again, then repeat the whole sentence.')), part: null };
  return { el: h('div', h('p.verdict', F.length ? `Tones: ${bons} of ${V.length} sound right` : 'No wrong tone spotted'), courbes(r, T, S), F.length ? h('ul.conseils', F.map(s => h('li', h('b.zh', { lang: 'zh' }, s.c), ` is ${NOMTON[s.t]}.`, s.dit ? ` Yours sounded like the ${['', '1st', '2nd', '3rd', '4th'][s.dit]}.` : ''))) : null), part: bons / Math.max(1, V.length) };
}
EX.parle = async (z, x, fin, vit) => {
  const L = await lecon(x.n); if (!vit()) return; const l = ligne(L, x.k); let n = 0, best = 0, moi = null;
  const ph = h('div.phraseq', phrase(l.j)), res = h('div.res', { ariaLive: 'polite' }), tip = h('p.tip', 'Listen, then tap the microphone and repeat'), mic = btn('', 'mic', go, 'mic', { ariaLabel: 'Speak' }), ecouter = v => sonner(x.n, x.k, v);
  const reecoute = btn('Hear myself', 'clair', () => moi && Son.joueUrl(moi), 'son'), tons = btn('Check my tones', 'clair', () => go(null, true), 'graph'), suite = btn('Continue', 'go', () => fin(best >= .7 || n >= 3, { muet: true, xp: best >= .7 ? 10 : 4 })); reecoute.hidden = suite.hidden = true; const besoinTons = () => { tons.hidden = !(Micro.dispo && Oreille.dispo && (MOBILE || !Ici.micOk)); }; besoinTons();
  z.append(consigne('Listen and repeat'), ph, h('p.tr', l.en), h('div.rang', btn('Listen', 'clair', () => ecouter(1), 'son'), btn('Slower', 'clair', () => ecouter(.75))), mic, tip, res, h('div.rang', reecoute, tons)); pied(btn('Can’t speak now', 'lien', () => { S.muet = true; fin(true, { muet: true, xp: 0 }); }), suite); ecouter(1);
  async function go(_, seul) {
    if (mic.classList.contains('on')) { Oreille.arrete(); Micro.arrete(); return; } tip.textContent = 'I’m listening…'; const { a, b, rien } = await prise(mic, { mots: !seul, partiel: t => vit() && (tip.textContent = t) }); if (!vit()) return;
    if (rien) { tip.textContent = 'The microphone is not available here. Say it out loud, then continue.'; best = .7; suite.hidden = false; return; }
    n++; suite.hidden = false; tip.textContent = ''; besoinTons(); const R = [];
    if (a) { const m = meilleur(texte(l.j), a.choix); best = Math.max(best, m.part); ph.replaceChildren(phrase(l.j, { marque: (i, w) => { const k = [...w].map((c, q) => [c, i + q]).filter(([c]) => hanzi(c)); return k.length ? k.every(([, q]) => m.ok[hanziAvant(l.j, q)]) ? 'bon' : 'rate' : ''; } })); R.push(h('p.verdict', !a.texte ? 'I didn’t catch that. Try again.' : m.part >= .95 ? 'Perfect, every word was clear!' : m.part >= .7 ? 'Good! Most of it was clear.' : 'Almost. Listen again and try once more.'), a.texte ? h('p.entendu', 'I heard: ', h('span.zh', { lang: 'zh' }, a.texte)) : null); }
    if (b) { moi = b.url; reecoute.hidden = false; try { const t = await voirTons(x, b, l.j); if (!vit()) return; R.push(t.el); if (!a) best = Math.max(best, t.part ?? (b.parle ? .7 : 0)); } catch {} }
    res.replaceChildren(...R.filter(Boolean)); tip.textContent = best >= .7 ? '' : 'Tap to try again'; requestAnimationFrame(() => res.scrollIntoView({ block: 'end', behavior: 'smooth' }));
  }
};
// position d'un signe de la phrase parmi les seuls caractères chinois
const hanziAvant = (j, q) => { const s = [...toks(j).filter(t => t[1] !== null).map(t => t[0]).join('')]; return s.slice(0, q).filter(c => hanzi(c)).length; };

// Jeu de rôle : l'autre voix parle, tu joues ton personnage à partir du sens
EX.role = async (z, x, fin, vit) => {
  const L = await lecon(x.n); if (!vit()) return; const T = L.d.l, bulles = h('div.bulles'), tip = h('p.tip'), mic = btn('', 'mic', () => {}, 'mic', { ariaLabel: 'Speak' }), aide = btn('Show it', 'clair', () => {}, 'dial', { title: 'Show the Chinese' }), zone = h('div.micro.colle', tip, h('div.trio', aide, mic, h('span'))); let bon = 0, tot = 0; z.classList.add('large'); zone.hidden = true;
  z.append(consigne(`You play ${NOM[x.qui]}`), h('h2', L.d.sc), bulles, zone); pied(btn('Can’t speak now', 'lien', () => { S.muet = true; fin(true, { muet: true, xp: 0 }); }));
  for (let i = 0; i < T.length; i++) {
    const [qui, j, en] = T[i], moi = qui === x.qui, b = h('div.bulle' + (moi ? '.droite' : ''), h('small', NOM[qui]), h('div.corps', h('div', moi ? h('p.tr.dire', en) : h('div.txt', phrase(j), h('p.tr', en))))); bulles.append(b); requestAnimationFrame(() => b.scrollIntoView({ block: 'end', behavior: 'smooth' }));
    if (!moi) { zone.hidden = true; await sonner(x.n, 'd' + i); await pause(250); if (!vit()) return; continue; }
    tot++; zone.hidden = false; let vu = false, essais = 0; aide.hidden = false; aide.onclick = () => { vu = true; aide.hidden = true; $('.corps>div', b).append(h('div.txt', phrase(j))); sonner(x.n, 'd' + i); }; tip.textContent = 'Say it in Chinese';
    const r = await new Promise(ok => { mic.onclick = async () => { if (mic.classList.contains('on')) { Oreille.arrete(); Micro.arrete(); return; } const { a, b: s, rien } = await prise(mic, { partiel: t => vit() && (tip.textContent = t) }); if (!vit()) return ok(null); if (rien) return ok({ part: vu ? .6 : 1, texte: '' }); if (a) { const m = meilleur(texte(j), a.choix); essais++; if (m.part >= .7 || essais > 2) return ok({ part: m.part, texte: a.texte }); tip.textContent = a.texte ? 'Not quite. Try again, or tap “Show it”.' : 'I didn’t catch that. Try again.'; } else ok({ part: s?.parle ? .9 : .5, texte: '' }); }; suivantRole = () => ok(null); }); if (!vit()) return; if (!r) return;
    if (r.part >= .7 && !vu) bon++; b.classList.add(r.part >= .7 ? 'bon' : 'rate'); $('.corps>div', b).replaceChildren(h('div.txt', phrase(j), h('p.tr', en))); zone.hidden = true; if (r.part < .95) { await sonner(x.n, 'd' + i); if (!vit()) return; } await pause(200);
  }
  zone.hidden = true; if (!S.muet) P.l[x.n] = { ...P.l[x.n], oral: (P.l[x.n]?.oral || 0) | 2 }; fin(true, { titre: bon === tot ? 'You knew every line' : `You knew ${bon} of ${tot} lines`, court: true, xp: 5 + 5 * bon });
};
let suivantRole = null;

// ---- sons et tons
EX.ton = (z, x, fin) => { const k = x.s + x.t, dire = v => sonner('s', k, v); z.append(consigne('Listen. Which tone is it?'), h('div.question', btn('', 'ecoute', () => dire(), 'son', { ariaLabel: 'Listen again' }), h('p.moyen', x.s.replace('v', 'ü'))), options([1, 2, 3, 4].map(t => ({ v: t, el: h('span.tonopt', ton(t), h('b', accent(x.s, t)), h('small', NOMTON[t].split(', ')[1])) })), v => v === x.t, (ok, v) => fin(ok, { titre: ok ? '' : `It was ${accent(x.s, x.t)}, the ${NOMTON[x.t]}`, court: true, sonS: k }), '.quatre')); dire(); };
EX.syl = (z, x, fin) => { const dire = () => sonner('s', x.s); z.append(consigne('Listen. Which one do you hear?'), h('div.question', btn('', 'ecoute', dire, 'son', { ariaLabel: 'Listen again' })), options(x.o.map(v => ({ v, el: h('span.moyen', accent(...num(v))) })), v => v === x.s, ok => fin(ok, { titre: ok ? '' : 'It was ' + accent(...num(x.s)), court: true, sonS: x.s }), '.deux')); dire(); };
