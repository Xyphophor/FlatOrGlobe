// Neptune trouvée par la loi de la gravitation (2026-12-03, propriétaire : « conclure sur comment Neptune a été trouvée,
// animation et cartes, en insistant sur le fait que G a été utilisé et que Neptune a été trouvée »). Données : fog build
// phys-neptune (src/data/presets/phys-neptune.js) : les nombres de Le Verrier et les trois premières nuits de Galle (Encke,
// Astronomische Nachrichten 25, 1846) contre DE440, et l'écart d'Uranus sans Neptune (reconstruction avec DE440, pas les
// observations de 1846 ; dit dans la page). Ici : nepValues, l'animation des orbites (mountNep) et deux figures.
import { anim2d, arrow, text, disc, stamp2d, INK, SOFT, FAINT, GLOBE, FLAT, PAPER, SEA } from "../../core/anim2d.js";
import { FIG } from "../../core/fig.js";
import { stamp, axesStamp } from "../../core/formfigs.js";
import { PHYS_NEPTUNE as P } from "../../data/presets/phys-neptune.js";

const C = FIG.C, D2R = Math.PI / 180;
// précession générale en longitude de 1847 à J2000 (UAI 2006, Capitaine et al. 2003), pour porter l'orbite de Le Verrier
const pA1847 = (() => { const T = (1847 - 2000) / 100; return -(5028.796195 * T + 1.1054348 * T * T + 0.00007964 * T ** 3) / 3600; })();
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const cse = (n) => P.cases.find((c) => c.name === n);
/** Résidu (″) d'un cas à une année (interpolé, pas d'une demi-année). */
export function resAt(name, y) {
  const c = cse(name), i = (y - P.years.from) / P.years.step, k = Math.max(0, Math.min(c.res.length - 2, Math.floor(i))), f = Math.min(1, Math.max(0, i - k));
  return c.res[k] + (c.res[k + 1] - c.res[k]) * f;
}
/** Position héliocentrique (UA, écliptique J2000, x vers le point vernal) d'une planète du préréglage à une année. */
export function orbitAt(body, y) {
  const o = P.orbits[body], i = y - P.orbits.from, k = Math.max(0, Math.min(o.lon.length - 2, Math.floor(i))), f = Math.min(1, Math.max(0, i - k));
  const l = o.lon[k] + wrap(o.lon[k + 1] - o.lon[k]) * f, r = o.r[k] + (o.r[k + 1] - o.r[k]) * f;
  return { l, r, x: r * Math.cos(l * D2R), y: r * Math.sin(l * D2R) };
}
const fmtArc = (sec, lang) => { const a = Math.abs(sec), m = Math.floor(a / 60), s = Math.round(a - 60 * m); return `${sec < 0 ? "−" : ""}${m ? `${m}′` : ""}${String(s).padStart(m ? 2 : 1, "0")}″`; };

export function nepValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const b = cse("bouvard"), a = cse("all"), l = cse("leverrier"), n = cse("neptune");
  const g = P.galle.map((o) => Math.hypot(o.dRa, o.dDec));
  return {
    nLvGeoOff: nf(Math.abs(wrap(P.lv.geo - P.de.geo)) * 60, 0), nObsGeoOff: nf(Math.abs(wrap(P.obs.geo - P.de.geo)) * 60, 1),
    nLvHelOff: nf(Math.abs(wrap(P.lv.helio - P.de.helio)) * 60, 0), nLvR: nf(P.lv.r, 2), nDeR: nf(P.de.r, 2),
    nLvMass: nf(1 / P.lv.mass, 0), nDeMass: nf(1 / P.de.mass, 0), nMassRatio: nf(P.lv.mass / P.de.mass, 1),
    nGalleMax: nf(Math.max(...g), 0), nGalleMin: nf(Math.min(...g), 0),
    nB1845: fmtArc(resAt("bouvard", 1845), lang), nB1690: fmtArc(resAt("bouvard", 1690), lang), nB1821: fmtArc(resAt("bouvard", 1821), lang),
    nBrms: nf(b.rms, 1), nArms: nf(a.rms, 0), nAmax: nf(a.max, 0), nLrms: nf(l.rms, 0), nLmax: nf(l.max, 0), nNmax: nf(n.max, 1),
    nPullYear: String(Math.floor(P.pull.year)), nPullSep: nf(P.pull.sep, 1), nPullRatio: nf(P.pull.ratio * 1e4, 1),
    nLvL: nf(P.lv.helio, 2), nDeL: nf(P.de.helio, 2),
    nLv1822: nf(Math.abs(wrap(orbitAt("lv", 1822).l - orbitAt("nep", 1822).l)), 1),
    nLvMove: nf(wrap(orbitAt("lv", 1846).l - orbitAt("lv", 1822).l), 0), nNepMove: nf(wrap(orbitAt("nep", 1846).l - orbitAt("nep", 1822).l), 0),
  };
}

/* ---- l'animation : Uranus, Neptune et l'orbite de Le Verrier, 1780 → 1850 --------------------------------------------- */
// À gauche (en haut sur téléphone), vue de dessus à l'échelle (UA) : le Soleil, l'orbite d'Uranus, celle de Neptune (DE440)
// et l'orbite calculée par Le Verrier (tirets) ; la flèche ambre est la traction de Neptune sur Uranus (sa direction ; sa
// grandeur rapportée à celle du Soleil est imprimée). À droite, l'écart d'Uranus en longitude par rapport à la meilleure
// orbite sans Neptune ajustée sur 1781-1820 (les tables de Bouvard, 1821) ; il se trace jusqu'à l'année en cours.
export function mountNep(canvas, tr, lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const Y0 = 1781, Y1 = 1850, SPAN = 30, GALLE = 1846.73;
  return anim2d(canvas, { span: SPAN, u0: 0, draw(ctx, W, H, u) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const s = u * SPAN, y = Math.min(Y1, Y0 + (s / (SPAN - 3)) * (Y1 - Y0)), side = W >= 600, phone = W < 480;
    const TT = 8 + 17 * text(ctx, tr("an-nep-t", "Uranus strays, Neptune pulls: the planet found by the law of gravitation"), 10, 16, { size: phone ? 12 : 13, bold: true, maxW: W - 20 });
    const foot = side ? 40 : 56, h = H - TT - foot;
    const A = side ? { x: 0, y: TT, w: W * 0.48, h } : { x: 0, y: TT, w: W, h: h * 0.56 }, B = side ? { x: W * 0.48, y: TT, w: W * 0.52, h } : { x: 0, y: TT + h * 0.56, w: W, h: h * 0.44 };
    // --- vue de dessus
    const cx = A.x + A.w / 2, cy = A.y + A.h / 2 + 8, sc = Math.min(A.w, A.h - 24) / 2 / 38;
    const P2 = (x, yy) => [cx + x * sc, cy - yy * sc];
    for (const [r, col, dash] of [[19.2, GLOBE, []], [30.07, SEA, []]]) { ctx.strokeStyle = col; ctx.globalAlpha = 0.35; ctx.lineWidth = 1; ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(cx, cy, r * sc, 0, 2 * Math.PI); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.setLineDash([]);
    // l'orbite de Le Verrier (ellipse de ses éléments, dans l'écliptique)
    { const a = 36.154, e = 0.10761, peri = 284.75 + pA1847; /* ses éléments (AN 25), équinoxe 1847 → J2000 */ ctx.strokeStyle = FLAT; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.1; ctx.beginPath();
      for (let k = 0; k <= 120; k++) { const nu = (k / 120) * 2 * Math.PI, rr = (a * (1 - e * e)) / (1 + e * Math.cos(nu)), l = nu + peri * D2R, [px, py] = P2(rr * Math.cos(l), rr * Math.sin(l)); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke(); ctx.setLineDash([]); }
    disc(ctx, cx, cy, 5, "#fbbf24", FLAT, 1);
    const U = orbitAt("ura", y), Nn = orbitAt("nep", y), L = orbitAt("lv", y);
    const [ux, uy] = P2(U.x, U.y), [nx, ny] = P2(Nn.x, Nn.y), [lx, ly] = P2(L.x, L.y);
    // traînées
    for (const [b, col] of [["ura", GLOBE], ["nep", SEA]]) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); for (let q = Y0; q <= y; q += 0.5) { const o = orbitAt(b, q), [px, py] = P2(o.x, o.y); q === Y0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); } ctx.stroke(); }
    disc(ctx, ux, uy, 5, GLOBE, "#fff", 1); disc(ctx, nx, ny, 5, SEA, "#fff", 1);
    if (y >= 1846) disc(ctx, lx, ly, 4, "rgba(180,83,9,0.25)", FLAT, 1.2);
    // la traction de Neptune sur Uranus : direction, longueur fixe ; la grandeur par rapport au Soleil, imprimée
    const dx = Nn.x - U.x, dy = Nn.y - U.y, d = Math.hypot(dx, dy), rel = P.de.mass / (d * d) / (1 / (U.r * U.r));
    arrow(ctx, ux, uy, ux + (dx / d) * 34, uy - (dy / d) * 34, FLAT, 2, 7);
    text(ctx, `${nf(rel * 1e4, 1)} × 10⁻⁴ ${tr("an-nep-sun", "of the Sun's pull")}`, A.x + 10, A.y + 32, { size: 10, c: FLAT, maxW: A.w * 0.45 });
    text(ctx, tr("an-nep-u", "Uranus"), ux + 8, uy - 6, { size: 10.5, c: GLOBE, bold: true });
    text(ctx, tr("an-nep-n", "Neptune"), nx + 8, ny + 12, { size: 10.5, c: SEA, bold: true });
    text(ctx, String(Math.floor(y)), A.x + 10, A.y + 16, { size: 15, bold: true, mono: true });
    if (y >= GALLE) {
      ctx.strokeStyle = FLAT; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(cx, cy); const lvl = P.lv.helio * D2R; ctx.lineTo(cx + Math.cos(lvl) * 38 * sc, cy - Math.sin(lvl) * 38 * sc); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, tr("an-nep-found", "23 Sept 1846: found within 1° of Le Verrier's place"), A.x + 10, A.y + A.h - 6, { size: 10, c: FLAT, bold: true, maxW: A.w - 20, up: true });
    }
    text(ctx, tr("an-nep-lvorb", "dashed: Le Verrier's computed orbit"), A.x + 10, A.y + 46, { size: 9.5, c: FLAT, maxW: A.w * 0.42 });
    // --- l'écart d'Uranus sans Neptune
    const gx0 = B.x + 46, gx1 = B.x + B.w - 12, gy0 = B.y + B.h - 26, gy1 = B.y + 30, yA = 1690, yB = 1850;
    const X = (yy) => gx0 + ((yy - yA) / (yB - yA)) * (gx1 - gx0), Yv = (sec) => (gy0 + gy1) / 2 - (sec / 200) * (gy0 - gy1) / 2;
    ctx.fillStyle = "rgba(15,118,110,0.08)"; ctx.fillRect(X(1781), gy1, X(1821) - X(1781), gy0 - gy1);
    text(ctx, tr("an-nep-fit", "orbit fitted here"), (X(1781) + X(1821)) / 2, gy1 + 10, { size: 9, c: SEA, align: "center" });
    ctx.strokeStyle = FAINT; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy1); ctx.lineTo(gx0, gy0); ctx.lineTo(gx1, gy0); ctx.stroke();
    for (const v of [-180, -120, -60, 0, 60, 120, 180]) { text(ctx, `${v / 60}′`, gx0 - 4, Yv(v) + 3, { size: 9.5, c: SOFT, align: "right" }); if (v) { ctx.strokeStyle = "#eef0f3"; ctx.beginPath(); ctx.moveTo(gx0, Yv(v)); ctx.lineTo(gx1, Yv(v)); ctx.stroke(); } }
    ctx.strokeStyle = FAINT; ctx.beginPath(); ctx.moveTo(gx0, Yv(0)); ctx.lineTo(gx1, Yv(0)); ctx.stroke();
    for (const yy of [1700, 1750, 1800, 1850]) text(ctx, String(yy), X(yy), gy0 + 13, { size: 9.5, c: SOFT, align: "center" });
    text(ctx, tr("an-nep-y", "Uranus ahead (+) or behind (−) its best orbit without Neptune"), gx0 - 40, gy1 - 14, { size: 9.5, c: SOFT, maxW: gx1 - gx0 + 40 });
    // les observations anciennes (avant la découverte, 1690-1771) : toujours là ; puis l'écart s'écrit jusqu'à l'année en cours
    const yEnd = Math.min(y, 1846.5);
    ctx.strokeStyle = GLOBE; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let q = yA; q <= yEnd; q += 0.5) { const px = X(q), py = Yv(resAt("bouvard", q)); q === yA ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
    ctx.stroke();
    disc(ctx, X(yEnd), Yv(resAt("bouvard", yEnd)), 3.5, GLOBE);
    { const nearR = X(yEnd) > gx1 - 44; text(ctx, fmtArc(resAt("bouvard", yEnd), lang), X(yEnd) + (nearR ? -6 : 6), Yv(resAt("bouvard", yEnd)) + (resAt("bouvard", yEnd) < 0 ? 12 : -6), { size: 10, mono: true, c: GLOBE, align: nearR ? "right" : "left" }); }
    text(ctx, tr("an-nep-old", "old sightings (Flamsteed, Bradley, Mayer…)"), X(1691), Yv(-120), { size: 9, c: SOFT, maxW: X(1781) - X(1691) - 4 });
    stamp2d(ctx, W, tr("an-nep-st", "orbits at true scale (AU, DE440); Uranus's drift is a reconstruction with DE440"), false, H);
  } });
}

/* ---- la figure du ciel le 23 septembre 1846 ---------------------------------------------------------------------- */
function figSky(tr) {
  const f = FIG.make({ w: 380, h: 240, alt: tr("fx-nsky-alt", "A patch of sky along the ecliptic in Aquarius on 23 September 1846, longitude increasing to the left as seen in the sky. Le Verrier's computed place, from his elements, lies on the ecliptic; the planet Galle found that night lies about 55 arc minutes to the east and half a degree south; today's ephemeris DE440 puts Neptune on Galle's point. A circle of one degree around the prediction and the full Moon's size are drawn for scale.") });
  const ox = 30, oy = 46, w = 330, hh = 160, l0 = 327.2, l1 = 323.6, b0 = 0.8, b1 = -1.3;
  const X = (l) => ox + ((l0 - l) / (l0 - l1)) * w, Y = (b) => oy + ((b0 - b) / (b0 - b1)) * hh, sc = w / (l0 - l1);
  f.line(ox, Y(0), ox + w, Y(0), { c: C.faint, w: 1 }); f.note(ox + 2, Y(0) - 4, tr("fx-nsky-ecl", "ecliptic"), { size: 9.5 });
  for (const l of [327, 326, 325, 324]) { f.line(X(l), oy + hh, X(l), oy + hh + 5, { c: C.faint, w: 1 }); f.note(X(l), oy + hh + 16, `${l}°`, { size: 9.5, anchor: "middle" }); }
  f.note(ox + w / 2, oy + hh + 30, tr("fx-nsky-x", "geocentric ecliptic longitude (east to the left)"), { size: 9.5, anchor: "middle" });
  const lp = [X(P.lv.geo), Y(0)], ob = [X(P.obs.geo), Y(P.obs.geoLat)], de = [X(P.de.geo), Y(P.de.geoLat)];
  f.circle(lp[0], lp[1], sc * 1, { c: C.flat, dash: "4 3", w: 1.1 });
  f.dot(lp[0], lp[1], { r: 4.5, c: C.flat });
  f.note(lp[0] + 6, lp[1] - 8, tr("fx-nsky-lv", "Le Verrier's place"), { size: 10, c: C.flat });
  f.circle(de[0], de[1], 7, { c: C.sea, w: 1.6 });
  f.dot(ob[0], ob[1], { r: 3.5, c: C.globe });
  f.note(ob[0] - 10, ob[1] + 18, tr("fx-nsky-obs", "found by Galle (dot), DE440 (ring)"), { size: 10, c: C.globe, anchor: "middle" });
  f.circle(X(326.8), Y(0.45), sc * 0.26, { c: C.soft, w: 1 }); f.note(X(326.8) + sc * 0.26 + 4, Y(0.45) + 4, tr("fx-nsky-moon", "full Moon"), { size: 9 });
  f.note(lp[0] - sc + 2, lp[1] - sc * 0.72, tr("fx-nsky-1deg", "1° around the prediction"), { size: 9, c: C.flat });
  axesStamp(f, tr, tr("fx-nsky-st", "angles to scale; 1846 Sept 23.5, Berlin"));
  return f;
}
/** Les quatre ajustements d'Uranus : sans Neptune (1781-1820, puis toutes les années), avec la planète de Le Verrier, avec Neptune. */
function figRes(tr) {
  const f = FIG.make({ w: 380, h: 250, alt: tr("fx-nres-alt", "Uranus's heliocentric longitude minus the best orbit computed four ways, 1690 to 1846. Without Neptune, fitted on 1781-1820, the old sightings are two minutes of arc off and the planet drifts behind after 1822, by two and a half minutes in 1845. Without Neptune, fitted on all years, no orbit does better than about plus or minus one minute. With Le Verrier's planet, the residual stays within about forty seconds. With Neptune, it is zero.") });
  const ox = 46, oy = 212, w = 318, hh = 176, yA = 1690, yB = 1847, lim = 180;
  const X = (y) => ox + ((y - yA) / (yB - yA)) * w, Y = (v) => oy - hh / 2 - (v / lim) * (hh / 2);
  f.axes(ox, oy, w + 4, hh + 8, {});
  for (const v of [-180, -120, -60, 0, 60, 120, 180]) { f.line(ox, Y(v), ox + w, Y(v), { c: v ? "#eef0f3" : C.faint, w: 1 }); f.note(ox - 4, Y(v) + 3, `${v / 60}′`, { size: 9.5, anchor: "end" }); }
  for (const y of [1700, 1750, 1800, 1846]) f.note(X(y), oy + 14, String(y), { size: 9.5, anchor: "middle" });
  const line = (name, col, dash) => { const c = cse(name); let d = ""; c.res.forEach((v, i) => { const yy = P.years.from + i * P.years.step; d += (i ? "L" : "M") + X(yy).toFixed(1) + " " + Y(v).toFixed(1); }); f.path(d, { c: col, w: 1.7, dash }); };
  line("bouvard", C.globe); line("all", C.soft, "5 3"); line("leverrier", C.flat); line("neptune", C.sea);
  f.note(ox + 6, oy - hh - 2, tr("fx-nres-1", "no Neptune, fitted 1781–1820"), { size: 9.5, c: C.globe });
  f.note(ox + 6, oy - hh + 11, tr("fx-nres-2", "no Neptune, fitted on all years"), { size: 9.5, c: C.soft });
  f.note(ox + 190, oy - hh - 2, tr("fx-nres-3", "with Le Verrier's planet"), { size: 9.5, c: C.flat });
  f.note(ox + 190, oy - hh + 11, tr("fx-nres-4", "with Neptune (DE440): zero"), { size: 9.5, c: C.sea });
  axesStamp(f, tr, tr("fx-nres-st", "heliocentric longitude, reconstruction with DE440"));
  return f;
}
function figPert(tr) {
  const f = FIG.make({ w: 380, h: 220, alt: tr("fx-npert-alt", "The Sun, Uranus at r and Neptune at r sub N. Uranus is pulled towards the Sun, and towards Neptune along r sub N minus r; because the Sun is pulled by Neptune too, its own acceleration towards Neptune is subtracted. Near conjunction, in 1822, Neptune pulled Uranus forward before and back after.") });
  const S = [60, 172], U = [236, 150], N = [320, 46];
  f.circle(S[0], S[1], 12, { fill: "#fde68a", c: C.flat }); f.note(S[0], S[1] + 28, tr("fx-npert-sun", "Sun"), { size: 10, anchor: "middle" });
  f.circle(U[0], U[1], 7, { fill: "#93c5fd", c: C.globe }); f.note(U[0] - 4, U[1] + 22, "Uranus", { size: 10, anchor: "middle", c: C.globe });
  f.circle(N[0], N[1], 7, { fill: "#99f6e4", c: C.sea }); f.note(N[0], N[1] - 12, "Neptune", { size: 10, anchor: "middle", c: C.sea });
  f.arrow(S[0], S[1], U[0] - 8, U[1] + 1, { c: C.ink, w: 1.4 }); f.note((S[0] + U[0]) / 2, (S[1] + U[1]) / 2 + 18, "r⃗", { size: 12, anchor: "middle" });
  f.arrow(S[0], S[1], N[0] - 6, N[1] + 6, { c: C.soft, w: 1.2, dash: "4 3" }); f.note((S[0] + N[0]) / 2 - 14, (S[1] + N[1]) / 2 - 8, "r⃗_N", { size: 11, c: C.soft, anchor: "end" });
  const dn = Math.hypot(N[0] - U[0], N[1] - U[1]), ds = Math.hypot(S[0] - U[0], S[1] - U[1]);
  f.arrow(U[0], U[1], U[0] + ((N[0] - U[0]) / dn) * 44, U[1] + ((N[1] - U[1]) / dn) * 44, { c: C.flat, w: 2.2 }); f.note(U[0] + 26, U[1] - 46, "G M_N", { size: 10.5, c: C.flat });
  f.arrow(U[0], U[1], U[0] + ((S[0] - U[0]) / ds) * 50, U[1] + ((S[1] - U[1]) / ds) * 50, { c: C.ink, w: 2.2 }); f.note(U[0] - 54, U[1] - 10, "G M☉", { size: 10.5 });
  f.note(8, 208, `${tr("fx-npert-1", "Neptune's pull on Uranus in 1822, closest:")} ${(P.pull.ratio * 1e4).toFixed(1)} × 10⁻⁴ ${tr("fx-npert-2", "of the Sun's")}`, { size: 10 });
  stamp(f, tr, tr("fx-sch", "schematic"));
  return f;
}
export const NEP_FIGS = { physFigNepSky: figSky, physFigNepRes: figRes, physFxPert: figPert };
