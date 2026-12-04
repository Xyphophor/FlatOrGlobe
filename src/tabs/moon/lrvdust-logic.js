// La poussière du rover d'Apollo 16 (2026-12-04) : calculs purs de la section moon-h2dust, sur les nombres de
// fog build moon-lrvdust (src/data/presets/moon-lrvdust.js). Rien n'est ajusté ici sauf la parabole de dessin, refaite
// sur les mêmes points que le Go (même résultat, testé).

/** Moindres carrés y = c0 + c1 t + c2 t² (t centré par l'appelant). */
export function quad(t, y) {
  const S = Array.from({ length: 5 }, (_, p) => t.reduce((s, v) => s + v ** p, 0));
  const B = [0, 1, 2].map((p) => t.reduce((s, v, i) => s + v ** p * y[i], 0));
  const A = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]];
  const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  const D = det(A);
  return [0, 1, 2].map((k) => det(A.map((row, i) => row.map((v, j) => (j === k ? B[i] : v)))) / D);
}

/** Le suivi d'un nuage à un niveau : t (images vidéo depuis le milieu), X, Z (px) et les paraboles ajustées. */
export function cloudTrack(cloud, level) {
  const mid = (cloud.first + cloud.last) / 2, pts = level.pts;
  const t = pts.map((p) => p[0] - mid), X = pts.map((p) => p[1]), Z = pts.map((p) => p[2]);
  const cx = quad(t, X), cz = quad(t, Z);
  return { mid, t, X, Z, cx, cz, a: -2 * cz[2], b: 2 * cx[2], at: (tt) => [cx[0] + cx[1] * tt + cx[2] * tt * tt, cz[0] + cz[1] * tt + cz[2] * tt * tt] };
}

/** g (m/s²) d'une accélération a en px par image vidéo², à l'échelle k (px/m) et dt (s par image). */
export const gOf = (a, k, dt) => a / (k * dt * dt);
/** Le ralenti qu'il faudrait pour qu'une chute à g sur Terre (9,81) paraisse g sur le film, et la cadence de prise de vue qu'il demande. */
export const slowFactor = (g, gEarth = 9.81) => Math.sqrt(gEarth / g);
export const fpsNeeded = (g, fps = 24, gEarth = 9.81) => fps * slowFactor(g, gEarth);

/** Le taux de freinage (1/s) de l'air au niveau de la mer sur un grain de diamètre d (m) à la vitesse v (m/s) : Schiller-Naumann. */
export function kappaDrag(d, v, { rhoAir = 1.225, mu = 1.81e-5, rhoP = 3100 } = {}) {
  if (v <= 0) return 0;
  const re = (rhoAir * v * d) / mu, cd = re < 1000 ? (24 / re) * (1 + 0.15 * re ** 0.687) : 0.44;
  return (3 * rhoAir * cd * v) / (4 * rhoP * d);
}

/** Vitesse limite (m/s) d'un grain dans l'air (pesanteur g) : l'équilibre poids = traînée, par dichotomie. */
export function terminal(d, g = 9.81, o = {}) {
  let lo = 0, hi = 50;
  for (let i = 0; i < 80; i++) { const v = (lo + hi) / 2; if (kappaDrag(d, v, o) * v > g) hi = v; else lo = v; }
  return (lo + hi) / 2;
}

/** Un grain lancé à (vx, vz) m/s : position au temps t (s) dans le vide, ou dans l'air (pas de 1 ms), en mètres. */
export function flight(vx, vz, t, g, d = 0, air = false, o = {}) {
  if (!air) return [vx * t, vz * t - 0.5 * g * t * t];
  let x = 0, z = 0, ux = vx, uz = vz;
  const h = 0.001, n = Math.round(t / h);
  for (let i = 0; i < n; i++) {
    const v = Math.hypot(ux, uz), k = kappaDrag(d, v, o);
    ux -= k * ux * h; uz -= (g + k * uz) * h; x += ux * h; z += uz * h;
    if (z < 0 && uz < 0) { z = 0; ux = 0; uz = 0; }
  }
  return [x, z];
}

/** Un nuage de grains reproductible : n tirages (générateur linéaire congruentiel), diamètres log-normaux (médiane, σ du log),
 *  vitesses au plus celles du sommet (vx, vz) : une fraction 1 − |N(0, spread)| de chacune, de sorte que (vx, vz) borde le nuage. */
export function grains(n, { vx, vz, spread = 0.25, median = 70e-6, sigLn = 1.2, seed = 7 }) {
  let s = seed >>> 0;
  const rnd = () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const f = () => Math.max(0.15, 1 - Math.abs(spread * gauss()));
  return Array.from({ length: n }, () => ({ vx: vx * f(), vz: vz * f(), d: median * Math.exp(sigLn * gauss()) }));
}
