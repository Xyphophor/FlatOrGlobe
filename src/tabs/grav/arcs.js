// gv-h1 : les arcs de méridien, réductions défaites (epic40/UC03, 2026-11-29). Données : src/data/presets/grav-arcs.js
// (fog build grav-arcs : nos transcriptions de Delambre 1810, Maclear 1866, Struve 1860 et des neuf arcs de la compilation de
// Clarke 1858 ; les réductions des bases au niveau de la mer sont celles de surv-excess, et celles des deux bases d'étalon de Clarke). Ce module ne calcule que la mise en forme : tableau, valeurs de la prose, figure.
import { FIG } from "../../core/fig.js";
import { axesStamp, stamp } from "../../core/formfigs.js";
import { ARCS, ARC_PUBS, ARC_POOL, CLARKE_ARCS, CLARKE_CROSS, LAT_PTS, LAT_FIT, ARC_PROJ } from "../../data/presets/grav-arcs.js";

const C = FIG.C;
const [P_N, P_R0, P_R0G, P_ROFF, P_OFFS, P_RMSTH, P_RMSRES, P_MEAN, P_SD, , , P_DROP, P_MINR, P_MAXR] = ARC_POOL;
const pub = (id) => ARC_PUBS.find((p) => p[0] === id);
const NAME = { delambre: "Delambre", maclear: "Maclear", struve: "Struve" };

/** Une ligne par arc : { pub, n, kind, from, to, ampSec, Lkm, deg, R, fmin, fmax, degG, RG, printed, proj }. */
export const arcRows = () => ARCS.map((a) => ({ pub: a[0], n: a[1], kind: a[2], from: a[3], to: a[4], ampSec: a[5], Lkm: a[6] / 1000, deg: a[7], R: a[8], fmin: a[9], fmax: a[10], degG: a[11], RG: a[12], printed: a[13], proj: a[14] }));

const nf = (lang, x, d) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
const dms = (lang, s) => { const d = Math.floor(s / 3600), m = Math.floor((s - d * 3600) / 60), q = s - d * 3600 - m * 60; return `${d}° ${String(m).padStart(2, "0")}′ ${nf(lang, q, 1).padStart(4, "0")}″`; };
const pct = (lang, f) => `${nf(lang, f * 100, f * 100 < 0.01 ? 4 : 3)} %`;

/** Valeurs des <span class="cv" data-v> de la prose. */
export function arcValues(lang = "en") {
  const R = arcRows(), part = R.filter((r) => r.kind === "partial");
  const fmin = Math.min(...ARC_PUBS.map((p) => p[2])), fmax = Math.max(...ARC_PUBS.map((p) => p[3]));
  const tot = R.find((r) => r.kind === "total"), stru = R.filter((r) => r.pub === "struve");
  const redMax = Math.max(...ARC_PUBS.map((p) => p[5]));
  return {
    arcN: String(R.length), arcIndep: String(P_N), arcLmin: nf(lang, Math.min(...part.map((r) => r.Lkm)), 0), arcLmax: nf(lang, tot.Lkm, 0),
    arcRmin: nf(lang, P_MINR, 0), arcRmax: nf(lang, P_MAXR, 0), arcR0: nf(lang, P_R0, 0), arcR0G: nf(lang, P_R0G, 0), arcRoff: nf(lang, P_ROFF, 0),
    arcOff: nf(lang, Math.abs(P_OFFS), 1), arcRms: nf(lang, P_RMSTH / 3600, 1), arcRes: nf(lang, P_RMSRES, 0), arcMean: nf(lang, P_MEAN, 0), arcSD: nf(lang, P_SD, 0),
    arcSDpct: nf(lang, P_SD / P_MEAN * 100, 2), arcDrop: String(P_DROP),
    arcFmin: `${nf(lang, fmin * 1e6, 1)} × 10⁻⁶`, arcFmax: `${nf(lang, fmax * 1e6, 0)} × 10⁻⁶`, arcFmaxPct: nf(lang, fmax * 100, 4),
    arcDegMove: nf(lang, Math.max(...R.map((r) => r.deg * r.fmax * 1000)), 1), arcRedM: nf(lang, redMax, 2),
    arcR0Move: nf(lang, (P_R0G - P_R0), 1),
    arcDelF: `${nf(lang, pub("delambre")[2] * 1e6, 1)}–${nf(lang, pub("delambre")[3] * 1e6, 1)} × 10⁻⁶`, arcMacF: `${nf(lang, pub("maclear")[2] * 1e6, 1)} × 10⁻⁶`, arcStrF: `${nf(lang, pub("struve")[2] * 1e6, 1)}–${nf(lang, pub("struve")[3] * 1e6, 1)} × 10⁻⁶`,
    arcProjMax: nf(lang, Math.max(...stru.map((r) => r.proj)) * 100, 0), arcProjMin: nf(lang, Math.min(...stru.map((r) => r.proj)) * 100, 2),
    arcTotDeg: nf(lang, tot.deg, 2), arcDeg3: nf(lang, R.find((r) => r.pub === "delambre" && r.n === 3).deg, 3),
    ...clarkeValues(lang),
  };
}

const [L_A, L_B, L_SEB, L_T, L_RMS, L_A2, L_B2, L_SEB2, L_T2, L_RMS2, , L_BG, , L_TG, L_MEAN0, L_SD0, L_N, L_DROP] = LAT_FIT;
const cl = (id) => CLARKE_ARCS.find((a) => a[0] === id);
/** Valeurs de la compilation de Clarke et du degré contre la latitude (<span class="cv" data-v>). */
export function clarkeValues(lang = "en") {
  const nf1 = (x, d) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const e = cl("english"), pe = cl("peruvian"), ind = cl("indian"), fr = cl("french"), ru = cl("russian");
  const known = CLARKE_CROSS.filter((c) => c[6] === 1).length;
  const pts = LAT_PTS, peru = pts.find((p) => p[0] === "clarke-peruvian"), top = pts.reduce((a, p) => (p[2] > a[2] ? p : a));
  const proj = (x) => ARC_PROJ.find((q) => q[0] === x)[1];
  return {
    clN: String(CLARKE_ARCS.length), clSt: String(CLARKE_ARCS.reduce((a, c) => a + c[6], 0)), clChecks: String(CLARKE_CROSS.length), clKnown: String(known),
    clEngF: `${nf1(e[14] * 1e6, 2)} × 10⁻⁶ – ${nf1(e[15] * 1e6, 1)} × 10⁻⁶`, clEngDeg: nf1(e[11], 3), clEngR: nf1(e[12], 0), clEngMove: nf1((e[16] - e[11]) * 1000, 1),
    clFrR: nf1(fr[12], 0), clRuR: nf1(ru[12], 0), clIndR: nf1(ind[12], 0), clPeR: nf1(pe[12], 0), clRmin: nf1(Math.min(...CLARKE_ARCS.map((a) => a[12])), 0), clRmax: nf1(Math.max(...CLARKE_ARCS.map((a) => a[12])), 0),
    latN: String(L_N), latDrop: String(L_DROP), latA: nf1(L_A, 2), latB: nf1(L_B * 1000, 1), latBse: nf1(L_SEB * 1000, 1), latT: nf1(L_T, 0), latRms: nf1(L_RMS * 1000, 0), latSD0: nf1(L_SD0 * 1000, 0), latMean0: nf1(L_MEAN0, 2),
    latA2: nf1(L_A2, 2), latB2: nf1(L_B2, 2), latT2: nf1(L_T2, 0), latBG: nf1(L_BG * 1000, 1), latTG: nf1(L_TG, 0), latBgap: nf1(Math.abs(L_BG - L_B) / L_B * 100, 1),
    latPeru: nf1(peru[3], 2), latPeruLat: nf1(peru[2], 1), latTop: nf1(top[3], 2), latTopLat: nf1(top[2], 0), latRise: nf1((top[3] - peru[3]) * 1000, 0),
    perH: nf1(peru[3] * 1000 / ARC_POOL[1], 0), perHf: `${nf1(1e6 / ARC_POOL[1], 0)} × 10⁻⁶`,
    projF100: `${nf1(proj(100) * 1e6, 0)} × 10⁻⁶`, projF300: `${nf1(proj(300) * 1e6, 0)} × 10⁻⁶`, projM300: nf1(proj(300) * 111.2 * 1000, 0), projNeed: nf1((top[3] - peru[3]) / 111.2 * 100, 2), projRatio: nf1((top[3] - peru[3]) / 111.2 / proj(300), 0),
  };
}

/** Tableau des neuf arcs de Clarke. */
export function fillClarkeTable(root, tr, lang = "en") {
  const tb = root.querySelector("#gravTabClarke"); if (!tb) return;
  const head = [tr("cl-h-arc", "Arc"), tr("cl-h-st", "Stations"), tr("cl-h-lat", "Latitudes, first and last"), tr("cl-h-amp", "θ, first to last"), tr("cl-h-L", "Length"), tr("cl-h-deg", "Per degree"), tr("cl-h-R", "L/θ as a radius"), tr("cl-h-red", "Reductions of the bases"), tr("cl-h-pg", "Page")];
  const lat = (x) => `${nf(lang, Math.abs(x), 3)}° ${x < 0 ? "S" : "N"}`;
  const note = { french: tr("cl-n-french", "Delambre's arc again"), russian: tr("cl-n-russian", "Struve's arc again"), lambton: tr("cl-n-lambton", "overlaps the Indian arc") };
  const rows = CLARKE_ARCS.map((a) => {
    const red = a[14] == null ? tr("cl-nored", "not printed") : `${nf(lang, a[14] * 1e6, 2)} – ${nf(lang, a[15] * 1e6, 1)} × 10⁻⁶`;
    return [`${a[1]}${note[a[0]] ? ` (${note[a[0]]})` : ""}`, String(a[6]), `${lat(a[7])} – ${lat(a[8])}`, dms(lang, a[9]), `${nf(lang, a[10], 1)} km`, `${nf(lang, a[11], 3)} km`, `${nf(lang, a[12], 0)} km`, red, `${a[5]} (pdf ${a[4]})`];
  });
  tb.innerHTML = `<thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, j) => `<td${j === 5 ? ' class="g"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody>`;
}

/** Le degré de latitude contre la latitude moyenne, tous les tronçons indépendants ; la droite ; la sphère (une moyenne) ; le plan n'a pas de degré. */
export function figArcsLat(tr) {
  const f = FIG.make({ w: 400, h: 318, alt: tr("lt-alt", "Length of one degree of latitude against mean latitude, 32 independent stretches of arc of Delambre, Maclear, Struve and Clarke, from 1.5 degrees (Peru) to 60 degrees (Scotland). The degree grows from 110.6 km near the equator to 111.4 km at 60 degrees. The straight line through the stretches rises by 16 metres per degree of latitude; a sphere is the horizontal dashed line, one degree for every latitude. The flat model has no degree to draw: its angle is 0 at every length") });
  const X0 = 52, X1 = 386, Y0 = 250, Y1 = 50, XM = 65, D0 = 110.4, D1 = 111.7, X = (lat) => X0 + lat / XM * (X1 - X0), Y = (d) => Y0 - (d - D0) / (D1 - D0) * (Y0 - Y1);
  for (const d of [110.5, 110.8, 111.1, 111.4]) { f.dash(X0, Y(d), X1, Y(d), { c: "#e7e3da" }); f.note(X0 - 5, Y(d) + 3, nf("en", d, 1), { anchor: "end", size: 9 }); }
  for (const k of [0, 10, 20, 30, 40, 50, 60]) { f.line(X(k), Y0, X(k), Y0 + 4, { c: C.faint }); f.note(X(k), Y0 + 16, `${k}°`, { anchor: "middle", size: 9 }); }
  f.line(X0, Y(L_A), X1, Y(L_A + L_B * XM), { c: C.globe, w: 1.8 });
  f.note(X1 - 4, Y(L_A + L_B * XM) - 7, `${tr("lt-line", "straight line")}: +${nf("en", L_B * 1000, 1)} m ${tr("lt-perdeg", "per degree of latitude")}`, { anchor: "end", c: C.globe, size: 10 });
  f.dash(X0, Y(L_MEAN0), X1, Y(L_MEAN0), { c: C.soft });
  f.note(X0 + 6, Y(L_MEAN0) + 15, tr("lt-sphere", "a sphere: one degree"), { anchor: "start", c: C.soft, size: 10 });
  const col = { delambre: C.ink, maclear: C.globe, struve: C.soft, "clarke-english": C.flat, "clarke-indian": C.sea, "clarke-prussian": C.ground, "clarke-peruvian": C.ink, "clarke-hanoverian": C.ground, "clarke-danish": C.ground };
  for (const p of LAT_PTS) {
    const x = X(p[2]), y = Y(p[3]);
    if (p[0].startsWith("clarke")) f.circle(x, y, 3.6, { c: col[p[0]], w: 1.8, fill: "#fff" }); else f.dot(x, y, { r: 3.6, c: col[p[0]] });
  }
  f.note(X1, Y0 + 30, tr("lt-xl", "mean latitude of the stretch"), { anchor: "end", size: 9.5 });
  f.note(8, Y1 - 8, tr("lt-yl", "km per degree"), { anchor: "start", size: 9.5 });
  [[tr("lt-k1", "dots: Delambre, Maclear, Struve"), 52], [tr("lt-k2", "rings: Clarke (English, Indian, Prussian, Peruvian, Hanoverian, Danish)"), 52]].forEach(([t, x], i) => f.note(x, 292 + i * 14, t, { size: 9.5 }));
  stamp(f, tr, tr("lt-st", "vertical axis starts at 110.4 km, not 0"));
  return f;
}


/** Tableau des arcs : publiés, réductions, longueur au sol, degré. */
export function fillArcTable(root, tr, lang = "en") {
  const tb = root.querySelector("#gravTabArcs"); if (!tb) return;
  const head = [tr("ar-h-arc", "Arc"), tr("ar-h-amp", "Angle between the end plumb lines (θ)"), tr("ar-h-L", "Length as published"), tr("ar-h-deg", "Per degree, as published"),
    tr("ar-h-red", "Reductions of the bases to sea level"), tr("ar-h-degG", "Per degree, reductions undone"), tr("ar-h-R", "L/θ as a radius")];
  const rows = arcRows().map((r) => {
    const p = pub(r.pub), same = p[2] === p[3];
    const red = same ? pct(lang, p[2]) : `${pct(lang, p[2])} – ${pct(lang, p[3])}`;
    const tag = r.kind === "total" ? ` (${tr("ar-total", "the whole arc")})` : r.kind === "overlap" ? ` (${tr("ar-overlap", "overlaps the one above")})` : "";
    return [`${NAME[r.pub]} ${r.n}: ${r.from} – ${r.to}${tag}`, dms(lang, r.ampSec), `${nf(lang, r.Lkm, 1)} km`, `${nf(lang, r.deg, 3)} km`, red, `${nf(lang, r.degG, 3)} km`, `${nf(lang, r.R, 0)} km`];
  });
  tb.innerHTML = `<thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, j) => `<td${j === 3 || j === 5 ? ' class="g"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody>`;
}

/** L'angle entre les fils à plomb des deux bouts de chaque arc contre sa longueur : le globe (R commun), le plan (0), échelle des deux axes. */
export function figArcs(tr) {
  const f = FIG.make({ w: 400, h: 298, alt: tr("ar-alt", "Angle between the plumb lines at the two ends of each arc of meridian against its length, thirteen independent arcs of Delambre, Maclear and Struve (135 to 329 km) and the whole arc of Delambre, 1,075 km. All the points lie on one straight line through zero, the globe with R = 6,372 km, 1 degree per 111.2 km. The flat model gives zero at every length, the horizontal axis. The same points with the reductions of the bases undone sit at the same place") });
  const X0 = 50, X1 = 384, Y0 = 244, Y1 = 46, Lmax = 1100, Tmax = 10, X = (km) => X0 + km / Lmax * (X1 - X0), Y = (deg) => Y0 - deg / Tmax * (Y0 - Y1);
  for (const d of [2, 4, 6, 8, 10]) { f.dash(X0, Y(d), X1, Y(d), { c: "#e7e3da" }); f.note(X0 - 5, Y(d) + 3, `${d}°`, { anchor: "end", size: 9 }); }
  for (const k of [0, 200, 400, 600, 800, 1000]) { f.line(X(k), Y0, X(k), Y0 + 4, { c: C.faint }); f.note(X(k), Y0 + 16, `${k}`, { anchor: "middle", size: 9 }); }
  f.line(X0, Y0, X1, Y0, { c: C.flat, w: 2.4 });
  f.note(X1 - 4, Y0 - 6, tr("ar-flat", "flat: 0° at every length"), { anchor: "end", c: C.flat, size: 10 });
  f.line(X0, Y0, X(Lmax), Y(Lmax / P_R0 * 180 / Math.PI), { c: C.globe, w: 1.6, dash: "5 4" });
  f.note(X(430), Y(430 / P_R0 * 180 / Math.PI) + 34, `${tr("ar-globe", "one radius for all")}: R = ${Math.round(P_R0).toLocaleString("en")} km`, { anchor: "start", c: C.globe, size: 10 });
  const col = { delambre: C.ink, maclear: C.globe, struve: C.soft };
  for (const r of arcRows()) {
    const x = X(r.Lkm), y = Y(r.ampSec / 3600), xg = X(r.Lkm * (1 + r.fmax));
    if (r.kind === "total" || r.kind === "overlap") f.circle(x, y, 4.2, { c: col[r.pub], w: 1.6, fill: "#fff" }); else f.dot(x, y, { r: 3.6, c: col[r.pub] });
    f.circle(xg, y, 6.5, { c: C.faint, w: 1 });   // the same arc, reductions undone: indistinguishable on this scale
  }
  f.note(X0, 30, tr("ar-key", "dot: published · ring: reductions undone · open: whole or overlapping arc"), { size: 9 });
  f.note(X1, Y0 + 30, tr("ar-xl", "length of the arc (km)"), { anchor: "end", size: 9.5 });
  f.note(X0 - 5, Y1 - 6, tr("ar-yl", "θ"), { anchor: "end", size: 9.5 });
  [["delambre", 64], ["maclear", 150], ["struve", 236]].forEach(([k, x]) => { f.dot(x, 285, { r: 3.6, c: col[k] }); f.note(x + 8, 289, NAME[k], { size: 9.5 }); });
  axesStamp(f, tr, tr("ar-st", "Delambre 1810, Maclear 1866, Struve 1860"));
  return f;
}
export const ARC_FIGS = { gravFigArcs: figArcs, gravFigArcsLat: figArcsLat };
