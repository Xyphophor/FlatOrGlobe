// La constante de gravitation G (2026-12-03, propriétaire : « certains ont du mal à comprendre pourquoi la difficulté à
// mesurer G ne veut pas dire que la gravité est fausse » ; une section sur G, Cavendish, des animations et des cartes, les
// données brutes refaites, puis les mesures remises en perspective). Données : fog build phys-g (src/data/presets/phys-g.js) :
// les 29 lignes de Cavendish (1798) recalculées, G tiré de son seul appareil (sans la Terre), les mesures suivantes jusqu'à
// CODATA 2022. Ici : les valeurs de la prose (gValues), la balance de torsion animée (mountCav), le zoom arrière sur toutes
// les mesures (mountGZoom), les figures (physFxCav, physFxGM, physFigCav29) et le tableau (fillGTable).
import { anim2d, arrow, text, disc, stamp2d, INK, SOFT, FAINT, GLOBE, FLAT, PAPER, SEA } from "../../core/anim2d.js";
import { FIG } from "../../core/fig.js";
import { stamp, axesStamp } from "../../core/formfigs.js";
import { PHYS_G } from "../../data/presets/phys-g.js";

const C = FIG.C;
const G0 = PHYS_G.codata.G;   // 6.6743 (1e-11 SI), CODATA 2022
const CAV = PHYS_G.cav;
export const GN = 9.80665;
/** GM⊕ (IERS 2010) et son incertitude ; GM☉ (système de constantes de l'UAI 2009, Luzum et al. 2011) et la sienne. */
export const GM_EARTH = { v: 3.986004418e14, u: 8e5 }, GM_SUN = { v: 1.32712442099e20, u: 1e10 };

/** Les lignes du second fil (14 expériences, 23 lignes) : N et B moyens, la balance « typique » de l'animation. */
export function typical() {
  const w = CAV.rows.filter((r) => r.wire === 2), n = w.length;
  return { N: w.reduce((s, r) => s + r.N, 0) / n, B: w.reduce((s, r) => s + r.B, 0) / n };
}
/** Déplacement des boules (m) pour B divisions de l'échelle d'ivoire (1/20 pouce, à 38,3 pouces du centre). */
export const ballShift = (B) => B * (0.0254 / 20) * (CAV.l / CAV.scale);
/** Force (N) qui écarte chaque boule de x en N secondes d'oscillation (demi-période) : m k π² x / N² (Cavendish p. 513, k = 1,0353). */
export const forceOf = (x, N) => CAV.m * 1.0353 * Math.PI ** 2 * x / (N * N);
/** Attraction (N) de deux masses à distance r (G en 1e-11 SI). */
export const pull = (m1, m2, r, G = G0) => (G * 1e-11 * m1 * m2) / (r * r);

export function stats(xs) {
  const n = xs.length, m = xs.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1));
  return { n, m, sd, sem: sd / Math.sqrt(n) };
}

export function gValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const all = stats(CAV.rows.map((r) => r.G)), w1 = stats(CAV.rows.filter((r) => r.wire === 1).map((r) => r.G)), w2 = stats(CAV.rows.filter((r) => r.wire === 2).map((r) => r.G));
  const t = typical(), x = ballShift(t.B), F = forceOf(x, t.N), W = CAV.m * GN;
  const person = pull(70, CAV.m, 1), cod = PHYS_G.list.filter((m) => m.group === "codata");
  const spread = (PHYS_G.codata.max - PHYS_G.codata.min) / G0;
  // le 5,48 de Cavendish pour le premier fil : ses six lignes, avec 4,88 lu 5,88
  const w1p = CAV.rows.filter((r) => r.wire === 1).map((r) => r.Dp), w1alt = (w1p.reduce((s, d) => s + d, 0) + 1) / w1p.length;
  const old = PHYS_G.list.filter((m) => m.group !== "codata"), oldG = old.map((m) => m.G);
  return {
    gCod: nf(G0, 5), gCodU: nf(PHYS_G.codata.u, 5), gCodPpm: nf((PHYS_G.codata.u / G0) * 1e6, 0),
    gCavN: nf(all.n), gCavG: nf(all.m, 2), gCavSem: nf(all.sem, 2), gCavSd: nf(all.sd, 2), gCavOff: nf(((all.m - G0) / G0) * 100, 1),
    gCavZ: nf((all.m - G0) / all.sem, 1), gCavG1: nf(w1.m, 2), gCavG2: nf(w2.m, 2), gCavSem2: nf(w2.sem, 2), gCavOff2: nf(((w2.m - G0) / G0) * 100, 1),
    gCavN1: nf(w1.n), gCavN2: nf(w2.n),
    gCavD: nf(CAV.meanD, 3), gCavDp1: nf(CAV.meanDp1, 2), gCavDp2: nf(CAV.meanDp2, 2), gCavDalt: nf(w1alt, 2), gCavMax: nf(CAV.maxDiff, 3),
    gCavM: nf(CAV.M, 0), gCavMb: nf(CAV.m, 2), gCavR: nf(CAV.r * 100, 1), gCavL: nf(CAV.l * 2, 2),
    gTypN: nf(t.N / 60, 1), gTypB: nf(t.B, 2), gTypX: nf(x * 1000, 1), gF: (F * 1e7).toLocaleString(lang, { maximumFractionDigits: 1 }),
    gFug: nf((F / GN) * 1e9, 0), gFrac: nf(W / F / 1e6, 0), gW: nf(W, 1),
    gPerson: nf((person / F) * 100, 1), gPersonN: (person * 1e9).toLocaleString(lang, { maximumFractionDigits: 1 }),
    gNlist: nf(PHYS_G.list.length), gNcod: nf(cod.length), gMin: nf(PHYS_G.codata.min, 5), gMax: nf(PHYS_G.codata.max, 5),
    gSpreadPpm: nf(spread * 1e6, 0), gSpreadPct: nf(spread * 100, 3), gKg: nf(75 * spread * 1000, 0),
    gOldMin: nf(Math.min(...oldG), 3), gOldMax: nf(Math.max(...oldG), 3),
    gGMePpb: nf((GM_EARTH.u / GM_EARTH.v) * 1e9, 0), gGMsPpt: nf((GM_SUN.u / GM_SUN.v) * 1e12, 0),
    gMeKg: nf(GM_EARTH.v / (G0 * 1e-11) / 1e24, 3), gMePpm: nf((PHYS_G.codata.u / G0) * 1e6, 0),
    gRatio: nf((PHYS_G.codata.u / G0) / (GM_SUN.u / GM_SUN.v) / 1e3, 0),
  };
}

/* ---- le tableau des mesures ---------------------------------------------------------------------------------------- */
export function fillGTable(tb, lang = "en", tr = (k, fb) => fb) {
  if (!tb) return;
  const nf = (x, d) => (lang === "en" ? x.toFixed(d) : x.toFixed(d).replace(".", ","));
  const dec = (v) => { const s = String(v); return s.includes(".") ? s.split(".")[1].length : 0; };
  const rows = [{ year: 1798, authors: "H. Cavendish", method: tr("g-tb-cav", "torsion balance, 29 lines recomputed here (his density, then G from the apparatus alone)"), q: "density", value: CAV.meanD, G: stats(CAV.rows.map((r) => r.G)).m, uG: stats(CAV.rows.map((r) => r.G)).sem, cav: true }, ...PHYS_G.list];
  tb.innerHTML = rows.map((m) => {
    const val = m.q === "density" ? `${tr("g-tb-dens", "density")} ${nf(m.value, m.cav ? 3 : dec(m.value))}${m.unc != null ? ` ± ${nf(m.unc, dec(m.unc))}` : ""}` : `${nf(m.value, dec(m.value))}${m.unc != null ? ` ± ${nf(m.unc, dec(m.unc))}` : ""}`;
    const g = m.cav ? `${nf(m.G, 2)} ± ${nf(m.uG, 2)}` : nf(m.G, m.group === "codata" ? 5 : 3) + (m.q === "density" ? " *" : "");
    return `<tr><td class="num">${m.year}</td><td>${m.authors}${m.id && m.group === "codata" ? ` (${m.id})` : ""}</td><td>${m.cav ? m.method : tr(`g-m-${m.id}`, m.method)}</td><td class="num">${val}</td><td class="num">${g}</td></tr>`;
  }).join("");
}

/* ---- la balance de Cavendish, animée ---------------------------------------------------------------------------------- */
// Vue de dessus, à l'échelle : la caisse, le bras de 1,86 m et ses deux boules de 5 cm, les deux poids de plomb de 158 kg sur
// leur support tournant. Les poids passent de la position médiane à « + », le bras oscille autour de son nouvel équilibre
// (une oscillation de 7 min en 3,5 s), puis les poids passent à « − ». Le déplacement (3 divisions, 4 mm au bout du bras) est
// invisible à cette échelle : un médaillon montre l'échelle d'ivoire agrandie d'un facteur imprimé, et la courbe de lecture
// en fonction du temps se trace à côté, avec les extrêmes dont Cavendish tirait le point de repos.
export function mountCav(canvas, tr, lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const t = typical(), N = t.N, B = t.B, SPAN = 40, MIN_PER_S = 2;   // 1 s d'animation = 2 min
  const x = ballShift(B), F = forceOf(x, N);
  const rBall = 0.0254, rW = Math.cbrt((3 * CAV.M) / (4 * Math.PI * 11340));   // boules de 2 pouces ; plomb 11 340 kg/m³
  // le support des poids : 90° (médiane), off (« + » : chaque poids à côté d'une boule, de part et d'autre), puis 180° − off
  // (« − ») en repassant par la médiane, comme chez Cavendish ; deux changements d'équilibre, à mi-mouvement
  const off = Math.atan2(CAV.r, CAV.l), moves = [[2, 4, Math.PI / 2, off], [20, 22, off, Math.PI - off]], steps = [[3, B], [21, -2 * B]];
  const ease = (f) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, f)));
  const phi = (s) => { let p = Math.PI / 2; for (const [a, b, p0, p1] of moves) if (s > a) p = p0 + (p1 - p0) * ease((s - a) / (b - a)); return p; };
  // la lecture (divisions) : réponse amortie d'un oscillateur de demi-période N à chaque changement d'équilibre
  const om = Math.PI / N, gam = 0.0003;
  const reading = (s) => steps.reduce((y, [a, d]) => { const tau = (s - a) * MIN_PER_S * 60; return tau > 0 ? y + d * (1 - Math.exp(-gam * tau) * Math.cos(om * tau)) : y; }, 0);
  return anim2d(canvas, { span: SPAN, u0: 0, draw(ctx, W, H, u) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const s = u * SPAN, side = W >= 600, phone = W < 480;
    const TT = 8 + 17 * text(ctx, tr("an-cav-t", "Cavendish's torsion balance (1798): lead weights pull two small balls"), 10, 16, { size: phone ? 12 : 13, bold: true, maxW: W - 20 });
    const foot = side ? 40 : 70, h = H - TT - foot;
    const A = side ? { x: 0, y: TT, w: W * 0.5, h } : { x: 0, y: TT, w: W, h: h * 0.56 }, Bp = side ? { x: W * 0.5, y: TT, w: W * 0.5, h } : { x: 0, y: TT + h * 0.56, w: W, h: h * 0.44 };
    // --- la balance vue de dessus, à l'échelle
    const Rw = Math.hypot(CAV.l, CAV.r), span = 2 * (Rw + rW) + 0.06, sc = Math.min((A.w - 24) / span, (A.h - 34) / span), cx = A.x + A.w / 2, cy = A.y + 22 + (A.h - 22) / 2;
    ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, Rw * sc, 0, 2 * Math.PI); ctx.stroke();   // le cercle que parcourent les poids
    const th = (reading(s) * (0.0254 / 20)) / (CAV.scale);   // rad, vraie rotation du bras
    ctx.strokeStyle = FAINT; ctx.lineWidth = 1; ctx.strokeRect(cx - (CAV.l + 0.08) * sc, cy - 0.06 * sc, 2 * (CAV.l + 0.08) * sc, 0.12 * sc);   // la caisse étroite
    const ca = Math.cos(th), sa = Math.sin(th);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - CAV.l * sc * ca, cy - CAV.l * sc * sa); ctx.lineTo(cx + CAV.l * sc * ca, cy + CAV.l * sc * sa); ctx.stroke();
    for (const k of [-1, 1]) disc(ctx, cx + k * CAV.l * sc * ca, cy + k * CAV.l * sc * sa, Math.max(2, rBall * sc), "#94a3b8", INK, 1);
    disc(ctx, cx, cy, 2.5, INK);
    // les poids, sur leur support tournant autour du même axe
    const ph = phi(s), atNear = Math.abs(ph - off) < 1e-3 || Math.abs(ph - (Math.PI - off)) < 1e-3;
    for (const k of [-1, 1]) {
      const wx = cx + k * Rw * sc * Math.cos(ph), wy = cy + k * Rw * sc * Math.sin(ph);
      disc(ctx, wx, wy, rW * sc, "rgba(71,85,105,0.55)", INK, 1.2);
      if (atNear) { const bx = cx + Math.sign(wx - cx) * CAV.l * sc; arrow(ctx, bx, cy, bx, cy + (wy - cy) * 0.55, FLAT, 1.6, 6); }
    }
    ctx.strokeStyle = FAINT; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(cx - Rw * sc * Math.cos(ph), cy - Rw * sc * Math.sin(ph)); ctx.lineTo(cx + Rw * sc * Math.cos(ph), cy + Rw * sc * Math.sin(ph)); ctx.stroke(); ctx.setLineDash([]);
    const lab = s < 2 ? tr("an-cav-mid", "weights midway") : atNear ? (s < 20 ? tr("an-cav-plus", "weights at +") : tr("an-cav-minus", "weights at −")) : tr("an-cav-moving", "weights moving");
    text(ctx, lab, A.x + 10, A.y + 14, { size: 11, c: SOFT });
    text(ctx, `${tr("an-cav-time", "time")} ${nf(s * MIN_PER_S, 0)} min`, A.x + A.w - 10, A.y + 14, { size: 11, mono: true, align: "right" });
    // médaillon : l'échelle d'ivoire au bout du bras, agrandie
    const zx = A.x + A.w - (phone ? 120 : 150), zy = A.y + A.h - 46, zw = phone ? 110 : 140, pxDiv = zw / 12, mag = (pxDiv / ((0.0254 / 20) * sc));
    ctx.fillStyle = "#fffbeb"; ctx.fillRect(zx, zy, zw, 26); ctx.strokeStyle = SOFT; ctx.lineWidth = 1; ctx.strokeRect(zx, zy, zw, 26);
    for (let d = -6; d <= 6; d++) { const xx = zx + zw / 2 + d * pxDiv; ctx.beginPath(); ctx.moveTo(xx, zy); ctx.lineTo(xx, zy + (d % 2 ? 6 : 10)); ctx.stroke(); }
    const ptr = zx + zw / 2 + reading(s) * pxDiv;
    ctx.strokeStyle = GLOBE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ptr, zy + 4); ctx.lineTo(ptr, zy + 24); ctx.stroke();
    text(ctx, `${tr("an-cav-zoom", "ivory scale, magnified")} ×${nf(mag, 0)}`, zx + zw, zy - 4, { size: 9.5, c: SOFT, align: "right" });
    // --- la lecture en fonction du temps
    const gx0 = Bp.x + 44, gx1 = Bp.x + Bp.w - 12, gy0 = Bp.y + Bp.h - 24, gy1 = Bp.y + 22, Tm = SPAN * MIN_PER_S;
    const X = (m) => gx0 + (m / Tm) * (gx1 - gx0), Y = (d) => (gy0 + gy1) / 2 - (d / (2.4 * B)) * (gy0 - gy1) / 2;
    ctx.strokeStyle = FAINT; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy1); ctx.lineTo(gx0, gy0); ctx.lineTo(gx1, gy0); ctx.stroke();
    for (const d of [-2, -1, 0, 1, 2]) { const v = d * B; text(ctx, nf(v, 1), gx0 - 4, Y(v) + 3, { size: 9.5, c: SOFT, align: "right" }); ctx.strokeStyle = d ? "#eef0f3" : FAINT; ctx.beginPath(); ctx.moveTo(gx0, Y(v)); ctx.lineTo(gx1, Y(v)); ctx.stroke(); }
    for (let m = 0; m <= Tm; m += 20) text(ctx, String(m), X(m), gy0 + 13, { size: 9.5, c: SOFT, align: "center" });
    text(ctx, tr("an-cav-x", "minutes"), gx1, gy0 + 24, { size: 9.5, c: SOFT, align: "right" });
    text(ctx, tr("an-cav-y", "reading (divisions)"), gx0 - 34, gy1 - 8, { size: 9.5, c: SOFT });
    ctx.strokeStyle = GLOBE; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let q = 0; q <= s; q += 0.05) { const xx = X(q * MIN_PER_S), yy = Y(reading(q)); q ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.stroke();
    // les deux équilibres, et B
    for (const [a, q] of [[3, 1], [21, -1]]) if (s > a + 2) { ctx.strokeStyle = SEA; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(X(a * MIN_PER_S), Y(q * B)); ctx.lineTo(X(Math.min(s, a === 3 ? 21 : SPAN) * MIN_PER_S), Y(q * B)); ctx.stroke(); ctx.setLineDash([]); }
    if (s > 8) text(ctx, `B ≈ ${nf(B, 2)} ${tr("an-cav-div", "div.")}  ·  ${tr("an-cav-swing", "one swing")} N ≈ ${nf(N / 60, 1)} min`, gx0 + 6, gy1 + 2, { size: 10, c: SEA, maxW: gx1 - gx0 - 8 });
    disc(ctx, X(s * MIN_PER_S), Y(reading(s)), 3.5, GLOBE);
    text(ctx, `F = m k π² x / N² ≈ ${nf(F * 1e7, 1)} × 10⁻⁷ N ${tr("an-cav-each", "on each ball")}`, 10, H - foot + 16, { size: 10.5, mono: true, maxW: W - 20 });
    stamp2d(ctx, W, tr("an-cav-st", "top view at true scale (arm 1.86 m); the arm's turn is real (0.2°), magnified only in the inset"), false, H);
  } });
}

/* ---- toutes les mesures, de près puis de loin ------------------------------------------------------------------------ */
// Une ligne par mesure (de haut en bas : 1798, puis les suivantes par année), sa valeur de G et sa barre d'incertitude.
// La fenêtre horizontale s'élargit : ±0,04 % (le « problème de G »), ±2,5 % (Cavendish et le XIXe siècle), puis de 0 à 2 G,
// où toutes les mesures tombent sur un même trait ; la largeur de la fenêtre est imprimée à chaque instant.
export function mountGZoom(canvas, tr, lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const cav = stats(CAV.rows.map((r) => r.G));
  // le nom d'auteur (sans initiales) pour les mesures anciennes, l'identifiant du CODATA pour les modernes
  const surname = (a) => a.split(/ and |, /).map((p) => p.split(" ").filter((w) => !/^[A-Z][a-z]?\.$|^[A-Z]\.-?[A-Z]?\.?$/.test(w)).join(" ")).join(", ");
  const rows = [{ id: "Cavendish", year: 1798, G: cav.m, uG: cav.sem, dots: CAV.rows.map((r) => r.G), group: "cav" }, ...PHYS_G.list.map((m) => ({ id: m.group === "codata" ? m.id : surname(m.authors), year: m.year, G: m.G, uG: m.uG, group: m.group }))];
  const SPAN = 24, H0 = 0.0028, H1 = 0.17, H2 = G0;   // demi-largeurs de la fenêtre (1e-11 SI)
  const half = (s) => {
    const seg = (a, b, x, y, t) => (t <= a ? x : t >= b ? y : Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * (0.5 - 0.5 * Math.cos((Math.PI * (t - a)) / (b - a)))));
    return s < 9 ? seg(5, 8, H0, H1, s) : seg(12, 16, H1, H2, s);
  };
  const lbl = (g) => (g === "cav" ? "#64748b" : g === "19th" ? FLAT : g === "20th" ? "#7c3aed" : GLOBE);
  return anim2d(canvas, { span: SPAN, u0: 0, draw(ctx, W, H, u) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const s = u * SPAN, phone = W < 480, hw = half(s), c0 = G0;
    const TT = 8 + 17 * text(ctx, tr("an-gz-t", "Every measurement of G, seen close up and then from afar"), 10, 16, { size: phone ? 12 : 13, bold: true, maxW: W - 20 });
    // en-tête (largeur de la fenêtre, légende) et message du bas, qui peuvent passer sur deux lignes au téléphone
    const pct = (2 * hw / G0) * 100;
    const n1 = text(ctx, `${tr("an-gz-win", "window")}: ${nf(c0 - hw, hw > 1 ? 1 : hw > 0.01 ? 2 : 4)} – ${nf(c0 + hw, hw > 1 ? 1 : hw > 0.01 ? 2 : 4)}  (${pct >= 10 ? nf(pct, 0) : nf(pct, pct < 1 ? 2 : 1)} % ${tr("an-gz-ofg", "of G")})`, 10, TT + 14, { size: 11, mono: true, maxW: W - 20 });
    // légende en couleur, passée à la ligne si besoin
    let kx = 10, n2 = 1; const ky0 = TT + 14 + 14 * n1; ctx.font = "9.5px system-ui, sans-serif";
    for (const [g, lab] of [["cav", tr("an-gz-k1", "Cavendish 1798")], ["19th", tr("an-gz-k2", "19th century")], ["20th", tr("an-gz-k3", "1930, 1942")], ["codata", "CODATA " + tr("an-gz-k4", "inputs 1982–2018")]]) {
      const wl = ctx.measureText(lab).width + 22;
      if (kx > 10 && kx + wl > W - 10) { kx = 10; n2++; }
      const ky = ky0 + 13 * (n2 - 1);
      disc(ctx, kx + 4, ky - 3, 3.5, lbl(g)); text(ctx, lab, kx + 11, ky, { size: 9.5, c: SOFT }); kx += wl;
    }
    const msg = s < 5 ? tr("an-gz-m1", "Close up, the 16 modern results disagree by more than their error bars: the \"G problem\".")
      : s < 12 ? tr("an-gz-m2", "Wider: Cavendish (grey ticks: his 29 lines, one by one) and the 19th century come into view.")
        : tr("an-gz-m3", "From zero: every measurement since 1798 falls on the same line. None is anywhere near 0.");
    const n3 = text(ctx, msg, 10, H - 8, { size: 10.5, c: INK, maxW: W - 20, up: true });
    const left = phone ? 78 : 150, right = W - 14, top = TT + 14 + 14 * n1 + 13 * n2 + 16, bot = H - 8 - 14 * n3 - 32;
    const X = (g) => left + ((g - (c0 - hw)) / (2 * hw)) * (right - left);
    const rowH = (bot - top) / rows.length, Y = (i) => top + (i + 0.5) * rowH;
    // la bande CODATA et sa valeur
    ctx.fillStyle = "rgba(29,78,216,0.10)"; const b0 = Math.max(left, X(G0 - PHYS_G.codata.u)), b1 = Math.min(right, X(G0 + PHYS_G.codata.u)); ctx.fillRect(b0, top - 6, Math.max(1, b1 - b0), bot - top + 6);
    ctx.strokeStyle = GLOBE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(G0), top - 6); ctx.lineTo(X(G0), bot); ctx.stroke();
    // graduations
    const ticks = []; const stepT = Math.pow(10, Math.floor(Math.log10(hw))) * (hw / Math.pow(10, Math.floor(Math.log10(hw))) > 4 ? 2 : hw / Math.pow(10, Math.floor(Math.log10(hw))) > 2 ? 1 : 0.5);
    for (let g = Math.ceil((c0 - hw) / stepT) * stepT; g <= c0 + hw + 1e-12; g += stepT) ticks.push(g);
    const dTick = Math.max(0, -Math.floor(Math.log10(stepT) + 1e-9));
    ctx.strokeStyle = "#eef0f3"; for (const g of ticks) { ctx.beginPath(); ctx.moveTo(X(g), top - 6); ctx.lineTo(X(g), bot); ctx.stroke(); }
    const every = Math.ceil(ticks.length / (phone ? 4 : 7));
    ticks.forEach((g, i) => { if (i % every === 0) text(ctx, nf(g, dTick), X(g), bot + 13, { size: 9.5, c: SOFT, align: "center" }); });
    text(ctx, "G (10⁻¹¹ m³ kg⁻¹ s⁻²)", right, bot + 26, { size: 9.5, c: SOFT, align: "right" });
    if (c0 - hw <= 0.0001) { text(ctx, tr("an-gz-zero", "G = 0: nothing attracts"), X(0) + 4, top - 10, { size: 10, c: FLAT }); ctx.strokeStyle = FLAT; ctx.beginPath(); ctx.moveTo(X(0), top - 6); ctx.lineTo(X(0), bot); ctx.stroke(); }
    // les lignes
    rows.forEach((r, i) => {
      const y = Y(i), col = lbl(r.group);
      if (!phone || i % 2 === 0 || r.group === "cav") text(ctx, phone ? String(r.year) : `${r.year} ${r.id.length > 14 ? r.id.slice(0, 13) + "…" : r.id}`, left - 6, y + 3, { size: phone ? 8.5 : 9.5, c: SOFT, align: "right" });
      if (r.dots) { ctx.fillStyle = "rgba(100,116,139,0.45)"; for (const g of r.dots) { const xx = X(g); if (xx >= left && xx <= right) ctx.fillRect(xx - 1, y - 3, 2, 6); } }
      const xc = X(r.G);
      if (r.uG) { const e0 = Math.max(left, X(r.G - r.uG)), e1 = Math.min(right, X(r.G + r.uG)); if (e1 > left && e0 < right) { ctx.strokeStyle = col; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(e0, y); ctx.lineTo(e1, y); ctx.stroke(); } }
      if (xc < left) { arrow(ctx, left + 12, y, left + 2, y, col, 1.3, 5); } else if (xc > right) { arrow(ctx, right - 12, y, right - 2, y, col, 1.3, 5); } else disc(ctx, xc, y, Math.max(1.8, Math.min(3, rowH * 0.35)), col);
    });
  } });
}

/* ---- les figures ---------------------------------------------------------------------------------------------------- */
function figCav(tr) {
  const f = FIG.make({ w: 380, h: 230, alt: tr("fx-cav-alt", "Top view of a torsion balance: a light arm of half-length l hangs from a thin wire at its centre and carries a small ball of mass m at each end. A large lead weight of mass M sits beside each ball at a distance r, on opposite sides, so the two attractions turn the arm the same way. The arm turns until the twisted wire balances them; the ball moves aside by x. Timing one swing, N, gives the stiffness of the wire without knowing it.") });
  const cx = 190, cy = 112, L = 150;
  f.circle(cx, cy, 4, { fill: C.ink });
  f.line(cx - L, cy, cx + L, cy, { c: C.ink, w: 2.2 });
  f.dash(cx - L, cy - 9, cx + L, cy + 9, { c: C.globe });
  for (const k of [-1, 1]) {
    f.circle(cx + k * L, cy, 7, { fill: "#cbd5e1" });
    f.circle(cx + k * L, cy + k * 44, 22, { fill: "#cbd5e1", c: C.ink });
    f.arrow(cx + k * L, cy + k * 7, cx + k * L, cy + k * 18, { c: C.flat, w: 2 });
  }
  f.note(cx + L + 10, cy + 4, "m", { size: 12 });
  f.note(cx + L + 26, cy + 48, "M", { size: 12 });
  f.seg(cx + L - 34, cy, cx + L - 34, cy + 44, { label: "r", side: 10 });
  f.seg(cx, cy - 24, cx + L, cy - 24, { label: "l" });
  f.note(cx + L + 12, cy - 2, "x", { size: 12, c: C.globe });
  f.note(cx + 8, cy - 6, tr("fx-cav-wire", "wire"), { size: 10 });
  f.note(cx - L + 20, cy + 70, "F = G M m / r²", { size: 11, c: C.flat });
  f.note(8, 222, "G = π² x r² / (M N²)  ·  N : " + tr("fx-cav-n", "time of one swing"), { size: 10 });
  stamp(f, tr, tr("fx-sch", "schematic"));
  return f;
}
function figGM(tr) {
  const f = FIG.make({ w: 380, h: 220, alt: tr("fx-gm-alt", "A planet on an orbit of mean radius a around the Sun, taking a time T for one turn. Kepler's third law in Newton's form gives G times the Sun's mass from a and T alone: G M equals four pi squared a cubed over T squared. The product is measured very precisely; G and M separately are not.") });
  const cx = 150, cy = 112, a = 82;
  f.ellipse(cx, cy, a, a * 0.96, { c: C.soft, w: 1.3 });
  f.circle(cx, cy, 11, { fill: "#fde68a", c: C.flat });
  f.note(cx, cy + 26, "M", { size: 12, anchor: "middle" });
  const p = [cx + a * Math.cos(-0.7), cy + a * 0.96 * Math.sin(-0.7)];
  f.circle(p[0], p[1], 6, { fill: "#93c5fd", c: C.globe });
  f.seg(cx, cy, p[0], p[1], { label: "a", side: -10 });
  f.arrow(p[0] + 4, p[1] + 10, p[0] + 26, p[1] + 34, { c: C.globe, w: 1.6 });
  f.note(p[0] + 30, p[1] + 40, tr("fx-gm-turn", "one turn in T"), { size: 10 });
  f.note(252, 132, "G M = 4π² a³ / T²", { size: 12 });
  f.note(252, 154, tr("fx-gm-1", "a, T: measured"), { size: 10 });
  f.note(252, 171, tr("fx-gm-2", "G M: known to 10 digits"), { size: 10, c: C.globe });
  f.note(252, 188, tr("fx-gm-3", "G alone: 5 digits"), { size: 10, c: C.flat });
  f.note(252, 205, tr("fx-gm-4", "M in kg = (G M) / G"), { size: 10 });
  stamp(f, tr, tr("fx-sch", "schematic"));
  return f;
}
/** Les 29 lignes de Cavendish : G tiré de son seul appareil, ligne par ligne, contre la valeur d'aujourd'hui. */
function figCav29(tr, v) {
  const f = FIG.make({ w: 380, h: 250, alt: tr("fx-c29-alt", "Cavendish's 29 lines of 1798, each turned into G from his apparatus alone: the first wire's six lines in amber, the stiffer wire's 23 in blue, against the experiment number. Most lie between 6.4 and 7.1; their mean is about 1 % above today's value, drawn as a line.") });
  const ox = 46, oy = 210, w = 316, hh = 176, lo = 6.0, hi = 7.8;
  const X = (i) => ox + 10 + (i / 28) * (w - 20), Y = (g) => oy - ((g - lo) / (hi - lo)) * hh;
  f.axes(ox, oy, w + 4, hh + 8, { x: tr("fx-c29-x", "line of his table"), y: "G" });
  for (const g of [6.0, 6.5, 7.0, 7.5]) { f.line(ox, Y(g), ox + w, Y(g), { c: "#eef0f3", w: 1 }); f.note(ox - 4, Y(g) + 3, g.toFixed(1), { size: 9.5, anchor: "end" }); }
  f.line(ox, Y(G0), ox + w, Y(G0), { c: C.globe, w: 1.4 }); f.note(ox + w, Y(G0) - 4, `${tr("fx-c29-today", "today")} ${G0.toFixed(3)}`, { size: 9.5, c: C.globe, anchor: "end" });
  const m = stats(CAV.rows.map((r) => r.G)).m;
  f.dash(ox, Y(m), ox + w, Y(m), { c: C.ink }); f.note(ox + 6, Y(m) - 4, `${tr("fx-c29-mean", "his mean")} ${m.toFixed(2)}`, { size: 9.5 });
  CAV.rows.forEach((r, i) => f.circle(X(i), Y(r.G), 3.2, { fill: r.wire === 1 ? C.flat : C.globe, c: "#fff", w: 0.8 }));
  f.note(ox + 10, oy - hh + 2, tr("fx-c29-w1", "● first wire (exp. 1–3)"), { size: 9.5, c: C.flat });
  f.note(ox + 150, oy - hh + 2, tr("fx-c29-w2", "● second wire (exp. 4–17)"), { size: 9.5, c: C.globe });
  axesStamp(f, tr, tr("fx-c29-st", "G in 10⁻¹¹ m³ kg⁻¹ s⁻²"));
  return f;
}
export const G_FIGS = { physFxCav: figCav, physFxGM: figGM, physFigCav29: figCav29 };
