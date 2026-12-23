// Analyse des tons : tout se passe dans le navigateur, rien n'est envoyé.
// 1. mélodie de la voix (hauteur toutes les 10 ms)  2. alignement de l'élève sur le modèle  3. avis par syllabe
const Tons = (() => {
  // Change la cadence du son, avec un filtre pour ne garder que les fréquences utiles
  function reduit(x, sr, cible) {
    if (sr === cible) return x;
    const fc = Math.min(.45 * cible / sr, .5), L = Math.max(16, Math.round(4 * sr / cible)), h = new Float32Array(2 * L + 1);
    let s = 0;
    for (let i = -L; i <= L; i++) { const w = .5 + .5 * Math.cos(Math.PI * i / (L + 1)); h[i + L] = (i ? Math.sin(2 * Math.PI * fc * i) / (Math.PI * i) : 2 * fc) * w; s += h[i + L]; }
    const n = Math.floor(x.length * cible / sr), y = new Float32Array(n);
    for (let k = 0; k < n; k++) { const c = Math.round(k * sr / cible); let a = 0; for (let i = -L; i <= L; i++) a += h[i + L] * (x[c + i] || 0); y[k] = a / s; }
    return y;
  }
  // Début et fin de la parole, en secondes
  function bornes(x, sr) {
    const W = Math.round(sr / 100), e = []; let m = 0;
    for (let i = 0; i + W <= x.length; i += W) { let s = 0; for (let j = 0; j < W; j++) s += x[i + j] ** 2; s = Math.sqrt(s / W); e.push(s); if (s > m) m = s; }
    const t = Math.max(m * .06, .003); let a = e.findIndex((v, i) => v > t && e[i + 1] > t), b = e.length - 1; while (b > a && e[b] <= t) b--;
    return a < 0 ? null : [a / 100, (b + 1) / 100];
  }
  // Hauteur en Hz toutes les 10 ms (0 = son sans voix). Autocorrélation normalisée, puis meilleur chemin.
  function melodie(x, sr = 8000) {
    const W = Math.round(.032 * sr), H = sr / 100, lo = Math.floor(sr / 520), hi = Math.floor(sr / 70), n = Math.floor((x.length - W - hi) / H);
    if (n < 3) return new Float32Array(Math.max(n, 0));
    const E = new Float32Array(n), R = []; let max = 0;
    for (let i = 0; i < n; i++) {
      const o = i * H; let ma = 0; for (let j = 0; j < W; j++) ma += x[o + j]; ma /= W;
      let e0 = 1e-9; for (let j = 0; j < W; j++) e0 += (x[o + j] - ma) ** 2; E[i] = Math.sqrt(e0 / W); if (E[i] > max) max = E[i];
      const r = new Float32Array(hi + 1);
      for (let k = lo - 1; k <= hi; k++) { let mb = 0, ab = 0, bb = 1e-9; for (let j = 0; j < W; j++) mb += x[o + k + j]; mb /= W; for (let j = 0; j < W; j++) { const b = x[o + k + j] - mb; ab += (x[o + j] - ma) * b; bb += b * b; } r[k] = ab / Math.sqrt(e0 * bb); }
      R.push(r);
    }
    const seuil = Math.max(max * .06, .001), C = R.map((r, i) => {
      if (E[i] <= seuil) return [[0, 0]];
      const p = []; for (let k = lo; k < hi; k++) if (r[k] >= r[k - 1] && r[k] > r[k + 1] && r[k] > .3) { const u = r[k - 1] - 2 * r[k] + r[k + 1]; p.push([sr / (k + (u ? (r[k - 1] - r[k + 1]) / (2 * u) : 0)), 1 - r[k] + .01 * k / lo]); }
      p.sort((a, b) => a[1] - b[1]); return [...p.slice(0, 5), [0, .54]];
    });
    let best = C[0].map(c => c[1]); const B = [];
    for (let i = 1; i < n; i++) {
      const nb = [], bk = [];
      for (const [f, c] of C[i]) { let v = 1e9, q = 0; C[i - 1].forEach(([g], j) => { const z = best[j] + ((f === 0) === (g === 0) ? 0 : .16) + (f && g ? 1.1 * Math.abs(Math.log2(f / g)) : 0); if (z < v) { v = z; q = j; } }); nb.push(v + c); bk.push(q); }
      best = nb; B.push(bk);
    }
    const P = new Float32Array(n); let j = best.indexOf(Math.min(...best));
    for (let i = n - 1; i >= 0; i--) { P[i] = C[i][j][0]; if (i) j = B[i - 1][j]; }
    return P;
  }
  // Empreinte du son toutes les 10 ms (12 coefficients), pour aligner deux voix différentes
  function traits(x, sr = 16000) {
    const N = 512, W = 400, H = 160, n = Math.max(1, Math.floor((x.length - W) / H)), out = [];
    const mel = f => 2595 * Math.log10(1 + f / 700), b = []; for (let i = 0; i < 28; i++) b.push(Math.floor(513 * 700 * (10 ** ((mel(80) + (mel(7600) - mel(80)) * i / 27) / 2595) - 1) / sr));
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let t = 0; t < n; t++) {
      re.fill(0); im.fill(0); for (let i = 0; i < W; i++) { const v = x[t * H + i] - .95 * (x[t * H + i - 1] || 0); re[i] = v * (.5 - .5 * Math.cos(2 * Math.PI * i / (W - 1))); }
      for (let i = 1, j = 0; i < N; i++) { let k = N >> 1; for (; j & k; k >>= 1) j ^= k; j ^= k; if (i < j) { const a = re[i]; re[i] = re[j]; re[j] = a; } }
      for (let l = 2; l <= N; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < N; i += l) { let r = 1, s = 0; for (let k = 0; k < l / 2; k++) { const u = i + k, v = u + l / 2, p = re[v] * r - im[v] * s, q = re[v] * s + im[v] * r; re[v] = re[u] - p; im[v] = im[u] - q; re[u] += p; im[u] += q; const z = r * wr - s * wi; s = r * wi + s * wr; r = z; } } }
      const G = []; for (let i = 0; i < 26; i++) { let s = 1e-6; for (let k = b[i]; k <= b[i + 2]; k++) { const w = k <= b[i + 1] ? (k - b[i]) / Math.max(1, b[i + 1] - b[i]) : (b[i + 2] - k) / Math.max(1, b[i + 2] - b[i + 1]); s += w * (re[k] ** 2 + im[k] ** 2); } G.push(Math.log(s)); }
      const c = new Float32Array(12); for (let q = 1; q <= 12; q++) { let s = 0; for (let i = 0; i < 26; i++) s += G[i] * Math.cos(Math.PI * q * (i + .5) / 26); c[q - 1] = s; } out.push(c);
    }
    for (let q = 0; q < 12; q++) { let m = 0, v = 0; for (const c of out) m += c[q]; m /= n; for (const c of out) v += (c[q] - m) ** 2; v = Math.sqrt(v / n) + 1e-6; for (const c of out) c[q] = (c[q] - m) / v; }
    return out;
  }
  // Pour chaque instant du modèle, l'instant correspondant chez l'élève
  function aligne(a, b) {
    const n = a.length, m = b.length, D = new Float32Array((n + 1) * (m + 1)).fill(1e9), w = m + 1; D[0] = 0;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { let d = 0; for (let q = 0; q < 12; q++) d += (a[i - 1][q] - b[j - 1][q]) ** 2; D[i * w + j] = Math.sqrt(d) + Math.min(D[(i - 1) * w + j - 1], D[(i - 1) * w + j] + .6, D[i * w + j - 1] + .6); }
    const M = new Int32Array(n); let i = n, j = m, L = 0;
    while (i > 0 && j > 0) { M[i - 1] = j - 1; L++; const x = D[(i - 1) * w + j - 1], y = D[(i - 1) * w + j] + .6, z = D[i * w + j - 1] + .6; if (x <= y && x <= z) { i--; j--; } else if (y <= z) i--; else j--; }
    return { M, cout: D[n * w + m] / Math.max(1, L) };
  }
  const mediane = v => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
  const moy = v => v.reduce((s, x) => s + x, 0) / v.length;
  // Une voix : bornes, mélodie en demi-tons autour de la hauteur habituelle de la personne, empreinte
  function voix(x, sr) {
    const b = bornes(x, sr); if (!b) return null;
    const y = x.subarray ? x.subarray(Math.floor(b[0] * sr), Math.ceil(b[1] * sr)) : x.slice(Math.floor(b[0] * sr), Math.ceil(b[1] * sr));
    const q = new Float32Array(y.length + Math.round(sr * .06)); q.set(y);
    const f = melodie(reduit(q, sr, 8000)), v = f.filter(z => z > 0); if (v.length < 6) return null;
    const m = mediane(v); return { st: Array.from(f, z => z > 0 ? 12 * Math.log2(z / m) : null), tr: traits(reduit(q, sr, 16000)), deb: b[0], duree: b[1] - b[0], voise: v.length };
  }
  // Portrait d'une syllabe en 16 nombres : cinq hauteurs, pente, étendue, creux et sommet, voisines, place, durée
  function portrait(st, T, k, n = T.length) {
    const V = st.filter(v => v !== null), m = moy(V), ec = Math.max(1.8, Math.min(4.5, Math.sqrt(moy(V.map(v => (v - m) ** 2))))), seg = q => { const [, a, b] = T[q], i = Math.max(0, Math.round(a / 10)), j = Math.max(i + 3, Math.round(b / 10)), z = []; for (let u = i; u < j && u < st.length; u++) if (st[u] !== null) z.push(st[u]); return z; };
    const z = seg(k); if (z.length < 4) return null; const p = [.1, .3, .5, .7, .9].map(q => { const u = q * (z.length - 1), i = Math.floor(u); return z[i] + (z[Math.min(i + 1, z.length - 1)] - z[i]) * (u - i); });
    const av = k ? seg(k - 1) : [], ap = k < n - 1 ? seg(k + 1) : [], L = moy(T.map(t => t[2] - t[1])), bas = Math.min(...p), haut = Math.max(...p);
    return [...p.map(v => v / ec), (p[4] - p[0]) / ec, (haut - bas) / ec, p.indexOf(bas) / 4, p.indexOf(haut) / 4, av.length ? (av.at(-1) - p[0]) / ec : 0, ap.length ? (ap[0] - p[4]) / ec : 0, av.length ? 1 : 0, ap.length ? 1 : 0, n > 1 ? k / (n - 1) : .5, (T[k][2] - T[k][1]) / L, Math.min(1, n / 8)];
  }
  // Petit réseau appris sur les enregistrements du cours : quel ton entend-on ?
  const NET = /*NET*/{"m":[-0.048,-0.144,-0.173,-0.144,-0.066,-0.018,1.093,0.51,0.442,0.14,-0.156,0.721,0.773,0.453,1.039,0.788],"e":[1.095,1.083,1.081,1.123,1.208,1.308,0.942,0.429,0.445,1.243,1.24,0.45,0.42,0.333,0.308,0.311],"w1":[[0.277,0.063,0.19,-0.172,-0.641,-0.437,-0.938,-0.144,-0.249,-0.033,0.051,0.021,0.04,0.293,0.094,-0.263],[0.124,0.671,0.251,-0.092,0.11,-0.039,-0.174,-0.431,0.301,-0.146,-0.016,0.258,0.128,0.788,0.423,0.301],[-0.701,-0.472,0.122,0.249,0.295,0.883,0.686,-0.765,0.833,-0.015,0.271,0.257,0.288,-0.414,-0.155,0.08],[0.417,-0.426,-0.572,-0.012,0.366,-0.349,0.167,0.373,-0.22,-0.846,-0.153,-0.443,-0.035,-0.171,0.34,0.191],[0.183,0.348,0.456,-0.152,-0.635,-0.865,0.98,-0.25,0.037,0.026,0.224,-0.263,0.299,0.004,-0.829,0.179],[-0.793,-0.194,0.525,0.349,-0.131,0.116,-0.137,-0.112,-0.217,0.195,0.149,0.216,-0.643,-0.133,-1.29,-0.224],[-0.055,-0.19,-0.051,0.075,0.44,0.157,0.263,-0.38,-0.182,-0.248,1.164,0.258,0.3,0.095,0.118,-0.183],[0.261,0.584,0.949,1.025,0.435,0.223,0.247,-0.101,-0.042,-0.26,0.115,-0.241,0.044,0.127,0.219,-0.328],[0.59,-0.409,-0.705,-0.275,0.96,0.473,0.766,-0.242,-0.456,-0.126,-0.128,-0.082,-0.315,0.213,0.002,-0.1],[-0.457,0.74,0.317,0.398,0.321,0.636,-0.531,0.123,0.052,-0.252,0.145,0.074,-0.351,-0.05,0.36,-0.075],[-0.024,-0.043,0.036,-0.061,-0.121,-0.04,0.025,-0.024,-0.237,0.552,-0.252,0.363,0.191,0.098,1.032,-0.065],[-0.394,-0.401,0.124,0.837,-0.021,0.418,0.028,-0.482,-0.075,0.034,-0.308,-0.306,-0.162,-0.0,0.359,0.038],[-0.527,-0.296,0.123,-0.307,0.368,0.798,1.158,-0.012,-0.267,0.096,0.332,0.031,0.031,-0.304,0.121,0.095],[-0.479,0.54,-0.305,-0.305,-0.564,0.109,-0.187,0.207,0.497,-0.576,0.152,0.02,-0.402,0.165,-0.052,-0.657],[-0.118,0.06,0.029,0.017,0.064,0.328,0.419,0.176,0.527,0.136,-0.096,-0.076,-0.701,0.779,-0.272,-1.375],[-0.448,0.372,0.084,0.01,-0.996,-0.728,-1.437,-0.221,0.328,0.119,-0.001,0.223,0.235,-0.3,-0.32,-0.021],[0.62,-0.173,-0.431,-0.222,0.379,0.047,-0.935,1.04,0.367,0.001,-0.109,0.072,-0.038,-0.312,-0.1,0.13],[0.07,-0.254,-0.621,-0.474,-0.003,0.154,-0.225,0.524,-0.078,0.434,-0.141,-0.339,-0.373,0.206,-0.487,0.242],[-0.476,-0.173,-0.04,-0.239,-0.276,0.203,-0.113,-0.314,-0.09,-0.126,-0.362,-0.388,-0.104,-0.535,0.021,-0.676],[-0.897,-0.872,-0.212,-0.223,-0.724,0.238,-0.145,-0.108,0.466,-0.168,0.444,-0.033,-0.052,0.144,-0.318,-0.056],[-0.171,0.437,0.024,0.031,0.242,0.088,-0.618,0.022,-0.069,-0.434,0.211,-0.076,0.765,-0.105,0.506,0.106],[0.132,0.098,-0.64,-1.164,0.053,-0.254,-0.479,0.408,0.006,0.457,-0.218,-0.428,-0.137,-0.043,-0.115,-0.534],[-0.954,-0.148,0.676,0.554,-0.127,0.734,0.481,0.135,0.327,-0.201,0.048,-0.132,-0.198,0.24,-0.415,0.554],[-0.498,-0.612,-0.079,0.566,-0.017,0.205,0.46,0.016,0.201,1.916,0.163,0.35,-0.26,-0.118,0.094,-0.073]],"b1":[-0.699,0.774,-0.007,-0.956,0.124,-0.313,0.999,0.635,1.057,-0.233,1.7,0.057,0.31,0.472,-0.287,0.064,-0.235,0.258,0.681,-0.739,0.178,-0.326,0.123,-0.799],"w2":[[-0.153,-0.19,-0.434,-0.255,-0.525,-0.977,0.161,0.388,-0.925,0.458,0.504,0.233,-0.585,0.1,0.634,1.076,-0.27,-0.136,-0.47,-0.489,-0.703,0.19,0.382,-0.954],[-0.71,0.745,-0.473,-0.72,0.249,0.233,-0.873,-0.524,-0.659,0.318,-0.128,0.03,0.438,0.856,-0.123,-0.031,-0.736,-0.512,0.512,-0.282,0.685,-0.099,0.728,0.438],[0.317,-0.273,0.499,0.167,0.331,-0.097,1.032,0.705,0.321,0.142,-0.977,-0.336,0.137,-0.64,-0.64,-0.071,0.308,0.69,0.655,0.626,-0.022,0.5,-0.031,0.452],[0.781,-0.305,0.604,0.492,0.586,0.276,-0.206,-0.015,0.932,-0.503,0.531,-0.125,-0.107,-0.15,0.007,-0.527,1.099,-0.021,-0.653,0.268,-0.1,-0.489,-0.895,-0.115]],"b2":[-0.54,-0.34,0.247,0.301]}/*FIN*/;
  function devine(f) { if (!NET || !f) return null; const a = NET.b1.map((b, i) => Math.tanh(b + f.reduce((s, v, j) => s + NET.w1[i][j] * (v - NET.m[j]) / NET.e[j], 0))), o = NET.b2.map((b, i) => b + a.reduce((s, v, j) => s + NET.w2[i][j] * v, 0)), m = Math.max(...o), x = o.map(v => Math.exp(v - m)), t = x.reduce((s, v) => s + v, 0); return x.map(v => v / t); }
  // Syllabe seule : on compare sa courbe aux quatre gabarits tirés d'une voix humaine (moyenne et variance de dix points)
  const GAB = [[[-0.72,2.44],[-0.37,1.9],[-0.02,1.31],[0.13,1.29],[0.16,1.32],[0.14,1.33],[0.05,1.33],[0.03,1.32],[0.17,1.31],[0.43,1.41]],[[-2.15,3.57],[-2.22,1.8],[-2.04,1.59],[-1.8,1.53],[-1.43,1.55],[-0.72,1.44],[0.38,1.51],[1.67,1.55],[3.26,1.58],[5.05,2.2]],[[2.32,3.17],[1.51,2.81],[0.11,2.59],[-1.12,2.21],[-1.93,3.44],[-2.55,4.71],[-2.36,5.98],[-0.78,3.61],[1.35,2.53],[3.44,2.58]],[[1.39,5.91],[1.42,4.6],[1.43,4.04],[1.27,3.74],[0.87,3.92],[0.1,4.39],[-0.85,5.85],[-1.74,7.1],[-1.88,7.79],[-2.01,11.13]]];
  function devineSeule(st) {
    const a = st.findIndex(v => v !== null); if (a < 0) return null; let b = st.length - 1; while (st[b] === null) b--; const c = st.slice(a, b + 1); if (c.length < 6) return null;
    let d = c[0]; for (let i = 0; i < c.length; i++) { if (c[i] === null) { let j = i; while (c[j] === null) j++; c[i] = d + (c[j] - d) / (j - i + 1); } d = c[i]; }
    const z = Array.from({ length: 10 }, (_, k) => { const u = (k + .5) / 10 * (c.length - 1), i = Math.floor(u); return c[i] + ((c[i + 1] ?? c[i]) - c[i]) * (u - i); }), m = moy(z), L = GAB.map(g => g.reduce((l, [q, v], i) => l - ((z[i] - m - q) ** 2 / v + Math.log(v)) / 6, 0)), x = Math.max(...L), e = L.map(v => Math.exp(v - x)), t = e.reduce((p, q) => p + q, 0); return e.map(v => v / t);
  }
  // modele, eleve : { x: Float32Array, sr } ; T : [[ton, début ms, fin ms], …] compté depuis le début de la parole du modèle
  function compare(modele, eleve, T) {
    const r = modele.v || (modele.v = voix(modele.x, modele.sr)), s = voix(eleve.x, eleve.sr);
    if (!r || !s) return { ok: false, raison: 'silence' };
    const { M, cout } = aligne(r.tr, s.tr), va = i => M[Math.max(0, Math.min(M.length - 1, i))];
    const Te = T.map(([t, a, b]) => { const x = va(Math.round(a / 10)) * 10, y = va(Math.round(b / 10) - 1) * 10 + 10; return [t, x, Math.max(y, x + 40)]; });
    // « faux » seulement si le ton attendu est très peu probable et qu'un autre s'impose : moins de 3 % de fausses alertes aux essais
    const S = T.map(([t], k) => {
      if (t > 4) return { t, etat: 'neutre' };
      const seule = T.length === 1, pr = seule ? devineSeule(r.st) : devine(portrait(r.st, T, k)), pe = seule ? devineSeule(s.st) : devine(portrait(s.st, Te, k)); if (!pr || !pe) return { t, etat: 'doute' };
      const m = Math.max(...pe), dit = pe.indexOf(m) + 1, p = pe[t - 1]; return { t, p, dit, etat: p < .1 && m > .65 && pr[t - 1] > .3 ? 'faux' : p < .25 ? 'doute' : 'bon' };
    });
    const rel = r.duree / s.duree;
    return { ok: cout < 4.7 && rel > .3 && rel < 3, cout, S, courbe: { r: r.st, s: Array.from(M, j => s.st[j] ?? null) }, duree: r.duree };
  }
  return { compare, portrait, devine, voix, melodie, traits, aligne, reduit, bornes };
})();
if (typeof module !== 'undefined') module.exports = Tons;
