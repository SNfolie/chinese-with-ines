// Sons du cours, micro et reconnaissance vocale.
// Un paquet MP3 par leçon : m05.mp3 = les mots, p05.mp3 = les phrases. Chaque son est une tranche du paquet.
const Son = (() => {
  const paquets = new Map(), liens = new Map(), el = new Audio(); let tour = 0, stop = null;
  el.preservesPitch = el.webkitPreservesPitch = true;
  // iPhone : la première lecture doit venir d'un toucher ; on joue un silence pour débloquer
  const silence = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
  // (selon les versions, seul le début ou seule la fin du toucher compte : on réessaie jusqu'à ce qu'un son soit vraiment parti)
  let ouvert = false; el.addEventListener('playing', () => { ouvert = true; });
  for (const t of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(t, () => { if (!ouvert && el.paused) { el.src = silence; el.play().catch(() => {}); } }, { capture: true, passive: true });
  const charge = f => { if (!paquets.has(f)) paquets.set(f, fetch(f).then(r => { if (!r.ok) throw Error('son ' + r.status); return r.arrayBuffer(); }).catch(e => { paquets.delete(f); throw e; })); return paquets.get(f); };
  async function tranche(f, [o, l]) { const b = await charge(f); return b.slice(o, o + l); }
  async function lien(f, p) { const id = f + p[0]; if (!liens.has(id)) liens.set(id, URL.createObjectURL(new Blob([await tranche(f, p)], { type: 'audio/mpeg' }))); return liens.get(id); }
  function tais() { tour++; el.pause(); stop?.(); stop = null; }
  // Joue un son ; la promesse rend true s'il est allé au bout
  async function joue(f, p, vitesse = 1) {
    tais(); const t = tour; let u; try { u = await lien(f, p); } catch { return false; } if (t !== tour) return false;
    return new Promise(ok => {
      const fin = v => { el.onended = el.onerror = null; if (stop === arret) stop = null; ok(v); }, arret = () => fin(false); stop = arret;
      el.onended = () => fin(true); el.onerror = () => fin(false); el.src = u; el.playbackRate = vitesse; el.defaultPlaybackRate = vitesse; el.play().catch(() => fin(false));
    });
  }
  async function joueUrl(u) { tais(); return new Promise(ok => { const fin = v => { el.onended = el.onerror = null; stop = null; ok(v); }; stop = () => fin(false); el.onended = () => fin(true); el.onerror = () => fin(false); el.src = u; el.playbackRate = 1; el.play().catch(() => fin(false)); }); }
  let ctx = null; const contexte = () => ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  async function decode(b) { const a = await contexte().decodeAudioData(b); return { x: a.getChannelData(0), sr: a.sampleRate }; }
  const onde = async (f, p) => decode(await tranche(f, p));
  return { joue, joueUrl, tais, charge, decode, onde, contexte, el };
})();

// Sur quel appareil sommes-nous ? INSTALLEE = ouverte depuis l'icône de l'écran d'accueil
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), INSTALLEE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const MOBILE = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 2 && /Mac/.test(navigator.userAgent));

// Reconnaissance vocale du navigateur (Chrome, Edge, Safari)
const Oreille = (() => {
  // Dans une appli posée sur l'écran d'accueil d'un iPhone, Apple ne permet pas la reconnaissance : on passe tout de suite à l'enregistrement
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; let r = null, refus = !R || (IOS && INSTALLEE), coupe = 0; // coupe : dernière fois que le service n'a pas répondu
  function ecoute({ langue = 'zh-CN', partiel = () => {}, max = 12000 } = {}) {
    arrete(); return new Promise((ok, ko) => {
      const x = new R(); r = x; let parti = false; x.onstart = () => { parti = true; }; setTimeout(() => { if (!parti && r === x) { refus = true; fin(() => ko(Error('muet'))); } }, 4500); x.lang = langue; x.interimResults = true; x.maxAlternatives = 5; x.continuous = false; let dit = [], vu = '', fini = false;
      const fin = f => { if (fini) return; fini = true; clearTimeout(t); if (r === x) r = null; f(); }, t = setTimeout(() => { try { x.stop(); } catch {} }, max);
      x.onresult = e => { const d = [...e.results], f = d.filter(z => z.isFinal); vu = d.map(z => z[0].transcript).join(''); partiel(vu); if (f.length) dit = Array.from({ length: 5 }, (_, i) => f.map(z => (z[i] || z[0]).transcript).join('')); };
      x.onerror = e => { if (e.error === 'network') coupe = Date.now(); else if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') refus = true; else return; fin(() => ko(Error(e.error))); };
      x.onend = () => fin(() => ok({ texte: dit[0] || vu, choix: [...new Set(dit.length ? dit : [vu])].filter(Boolean) }));
      try { x.start(); } catch (e) { fin(() => ko(e)); }
    });
  }
  const arrete = () => { try { r?.stop(); } catch {} };
  const loin = () => navigator.onLine === false || Date.now() - coupe < 6e5; // on réessaie dix minutes plus tard
  // manque : pourquoi les mots ne peuvent pas être vérifiés, pour le dire simplement
  return { ecoute, arrete, get dispo() { return !refus && !loin(); }, get actif() { return !!r; }, get manque() { return !R ? 'navigateur' : IOS && INSTALLEE ? 'iphone' : refus ? 'micro' : loin() ? 'reseau' : ''; } };
})();

// Enregistrement au micro, en sons bruts (pas de décodage à faire, donc pareil partout) ; s'arrête tout seul après un silence
const Micro = (() => {
  let refus = !(navigator.mediaDevices?.getUserMedia && (window.AudioContext || window.webkitAudioContext)), arret = null;
  // iPhone : dit au téléphone quand on enregistre et quand on écoute, sinon le son revient tout bas dans l'écouteur
  const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch {} };
  function wav(x, sr) { const b = new DataView(new ArrayBuffer(44 + x.length * 2)), t = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); b.setUint32(4, 36 + x.length * 2, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, x.length * 2, true); let m = .05; for (const v of x) if (Math.abs(v) > m) m = Math.abs(v); x.forEach((v, i) => b.setInt16(44 + i * 2, v / m * 29000, true)); return new Blob([b], { type: 'audio/wav' }); }
  async function enregistre({ max = 9000, pause = 1100, niveau = () => {} } = {}) {
    session('play-and-record'); let flux; const c = Son.contexte(); if (c.state !== 'running') c.resume().catch(() => {});
    try { flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch (e) { refus = true; session('playback'); throw e; }
    if (c.state !== 'running') await Promise.race([c.resume(), new Promise(r => setTimeout(r, 800))]).catch(() => {});
    const src = c.createMediaStreamSource(flux), p = c.createScriptProcessor(2048, 1, 1), M = [];
    return new Promise(ok => {
      const debut = performance.now(); let parle = 0, bruit = .004, fin = false;
      const clos = () => { if (fin) return; fin = true; clearTimeout(garde); arret = null; p.onaudioprocess = null; p.disconnect(); src.disconnect(); flux.getTracks().forEach(z => z.stop()); session('playback'); const x = new Float32Array(M.reduce((s, m) => s + m.length, 0)); let o = 0; for (const m of M) { x.set(m, o); o += m.length; } ok({ url: x.length ? URL.createObjectURL(wav(x, c.sampleRate)) : '', x, sr: c.sampleRate, parle: !!parle }); };
      p.onaudioprocess = e => { const b = e.inputBuffer.getChannelData(0); M.push(new Float32Array(b)); let s = 0; for (const v of b) s += v * v; s = Math.sqrt(s / b.length); const n = performance.now(); if (n - debut < 250) bruit = Math.max(bruit, s * 1.6); niveau(Math.min(1, s * 7)); if (s > Math.max(bruit, .012)) parle = n; if ((parle && n - parle > pause) || n - debut > max || (!parle && n - debut > 5000)) clos(); };
      const garde = setTimeout(clos, max + 1500); arret = clos; src.connect(p); p.connect(c.destination);
    });
  }
  return { enregistre, arrete: () => arret?.(), get dispo() { return !refus; } };
})();
