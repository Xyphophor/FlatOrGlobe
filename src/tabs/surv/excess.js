// Les triangles des levés (2026-10-28) : la courbure lue dans les sommes d'angles observées de Schott (USC&GS SP 4 et
// SP 7), Delambre et Méchain, Maclear, Roy et Struve (notre transcription ; tools/internal/build/survexcess, `fog build
// surv-excess`).
// Ici, seulement l'affichage : la lecture, le nuage excès/aire, le schéma de la formule, et les triangles posés
// sur le globe et sur la carte plate azimutale (positions imprimées, pour le dessin seulement).
import { figFitBox, fbNum } from "../../core/fitbox.js";
import { FIG } from "../../core/fig.js";
import { stamp, axesStamp } from "../../core/formfigs.js";
import { setupCanvas } from "../../core/canvas.js";
import { drawGlobe25, globeVec } from "../../core/globe25d.js";
import { makeAE } from "../../core/aeproj.js";
import { drawAEMap } from "../../core/aemap.js";
import { magRot, magOrbitInit } from "../mag/shared.js";
import { SURV_EXCESS as X, SURV_EXCESS_TRI as TRI, SURV_EXCESS_ST as ST } from "../../data/presets/surv-excess.js";

const C = FIG.C, SEC = Math.PI / 648000, TD = Math.PI / 180;
// dans l'ordre de SURV_EXCESS.pubs : SP 4, SP 7, Delambre, Maclear, Roy, Struve
const PUB_COL = ["#6d28d9", "#0f766e", "#b91c1c", "#a16207", "#4b5563", "#db2777"];
const PUB_NAME = {
  sp4: ["39th parallel, USA (Schott 1900)", "39e parallèle, États-Unis (Schott 1900)"],
  sp7: ["Eastern Oblique Arc, USA (Schott 1902)", "arc oblique de l'Est, États-Unis (Schott 1902)"],
  delambre: ["Dunkirk–Barcelona (Delambre & Méchain)", "Dunkerque–Barcelone (Delambre et Méchain)"],
  maclear: ["Cape of Good Hope (Maclear 1866)", "cap de Bonne-Espérance (Maclear 1866)"],
  roy: ["Greenwich–Paris (Roy 1790)", "Greenwich–Paris (Roy 1790)"],
  struve: ["Struve arc, Baltic to Danube (1860)", "arc de Struve, Baltique–Danube (1860)"],
};
export const pubName = (id, lang) => PUB_NAME[id]?.[lang === "fr" ? 1 : 0] ?? id;

/** La lecture sous la formule. */
export function fillTri(root, tr, lang = "en") {
  const host = root.querySelector("#sv-readTri"); if (!host) return;
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const f = X.fit;
  host.innerHTML =
    `<span>${tr("sv-tri-read-n", "{n} triangles, {m} misprints set aside, {d} beyond 3σ").replace("{n}", nf(f.n)).replace("{m}", X.misprints).replace("{d}", f.dropped)}</span>` +
    `<span class="g"><b>${tr("sv-tri-read-r", "R = {r} km (16–84 %: {lo} – {hi})").replace("{r}", nf(f.R)).replace("{lo}", nf(f.lo)).replace("{hi}", nf(f.hi))}</b></span>` +
    `<span class="g">${tr("sv-tri-read-c", "correlation of excess with area r = {c} (a plane: near 0)").replace("{c}", nf(f.r, 3))}</span>` +
    `<span class="g">${tr("sv-tri-read-b", "with a constant offset of {b}″: {r} km").replace("{b}", nf(f.bias, 2).replace("-", "−")).replace("{r}", nf(f.Rbias))}</span>` +
    `<span class="f">${tr("sv-tri-read-f", "plane, best offset {o}″: residuals {fs}″ against {gs}″").replace("{o}", "+" + nf(f.flatOffset, 1)).replace("{fs}", nf(f.flatScatter, 1)).replace("{gs}", nf(f.scatter, 2))}</span>`;
  const tb = root.querySelector("#sv-tbTri"); if (!tb) return;
  const R = (x) => (x == null ? "∞" : nf(x));
  tb.innerHTML = X.pubs.map((p, i) => { const q = p.fit; return `<tr><td style="text-align:left"><span style="color:${PUB_COL[i]}">●</span> ${pubName(p.id, lang)}</td>` +
    `<td>${nf(q.n)}</td><td class="g"><b>${R(q.R)} km</b></td><td>${R(q.lo)} – ${R(q.hi)}</td><td>${nf(q.r, 2)}</td><td>${nf(q.scatter, 2)}″</td><td class="f">× ${nf(q.chi2Ratio, 1)}</td></tr>`; }).join("") +
    `<tr><td style="text-align:left"><b>${tr("sv-tri-all", "all together")}</b></td><td>${nf(f.n)}</td><td class="g"><b>${R(f.R)} km</b></td><td>${R(f.lo)} – ${R(f.hi)}</td><td><b>${nf(f.r, 2)}</b></td><td>${nf(f.scatter, 2)}″</td><td class="f">× ${nf(f.chi2Ratio, 1)}</td></tr>`;   // r et dispersion : 2026-11-27 (règle de kappa)
}

/** Schéma : sur le plan la somme fait 180° ; sur la sphère 180° plus l'aire divisée par R². */
export function figFxTri(tr) {
  const f = FIG.make({ w: 380, h: 220, alt: tr("fx-tri-alt", "Left, a triangle on a plane: its three angles add up to exactly 180 degrees. Right, a triangle of the same size on a sphere: its sides bow outward along the surface and its angles add up to 180 degrees plus the area divided by the square of the radius") });
  // plan
  const A = [24, 160], B = [164, 160], P = [92, 52];
  f.path(`M${A[0]} ${A[1]}L${B[0]} ${B[1]}L${P[0]} ${P[1]}Z`, { c: C.flat, w: 2 });
  f.angleAt(...A, 20, B, P, { label: "α₁", c: C.flat, pad: 9 });
  f.angleAt(...B, 20, P, A, { label: "α₂", c: C.flat, pad: 9 });
  f.angleAt(...P, 20, A, B, { label: "α₃", c: C.flat, pad: 9 });
  f.note(94, 186, tr("fx-tri-1", "plane: α₁ + α₂ + α₃ = 180°"), { anchor: "middle", size: 10, c: C.flat });
  // sphère : les côtés bombés vers l'extérieur
  const cx = 290, cy = 112, r = 86;
  f.circle(cx, cy, r, { c: C.sea, w: 1.4 });
  const a = [228, 150], b = [352, 150], p = [290, 46];
  f.path(`M${a[0]} ${a[1]}Q290 172 ${b[0]} ${b[1]}Q335 92 ${p[0]} ${p[1]}Q245 92 ${a[0]} ${a[1]}Z`, { c: C.globe, w: 2 });
  f.note(a[0] + 8, a[1] - 10, "α₁", { c: C.globe, size: 10 });
  f.note(b[0] - 20, b[1] - 10, "α₂", { c: C.globe, size: 10 });
  f.note(p[0] - 6, p[1] + 22, "α₃", { c: C.globe, size: 10 });
  f.note(cx, cy + 4, "A", { anchor: "middle", c: C.globe, size: 11 });
  f.note(cx, 214, tr("fx-tri-2", "sphere: 180° + A/R²"), { anchor: "middle", size: 10, c: C.globe });
  stamp(f, tr, tr("fx-tri-st", "the excess exaggerated"));
  return f;
}

/** Les triangles : excès observé contre √aire (à peu près le côté). La courbe du globe ajustée, le meilleur décalage du plan. */
export function figTriData(tr) {
  const f = FIG.make({ w: 380, h: 372, alt: tr("fx-trid-alt", "Observed excess of each survey triangle against the square root of its area. The points rise along a parabola, the excess growing with the area as on a sphere; the dashed horizontal line, the flat model's best constant offset, misses both the small and the large triangles") });
  const X0 = 46, X1 = 364, Y0 = 228, Y1 = 30, XMAX = 125, YMIN = -6, YMAX = 80;
  const px = (s) => X0 + (s / XMAX) * (X1 - X0), py = (e) => Y0 - ((e - YMIN) / (YMAX - YMIN)) * (Y0 - Y1);
  for (const v of [0, 20, 40, 60, 80]) { f.dash(X0, py(v), X1, py(v), { c: "#e7e3da", dash: "3 3" }); f.note(X0 - 5, py(v) + 4, `${v}″`, { anchor: "end" }); }
  for (const v of [0, 25, 50, 75, 100, 125]) { f.dash(px(v), Y0, px(v), Y1, { c: "#e7e3da", dash: "3 3" }); f.note(px(v), Y0 + 14, String(v), { anchor: "middle" }); }
  for (const t of TRI) f.dot(px(Math.sqrt(t[3])), py(Math.max(YMIN, Math.min(YMAX, t[2]))), { r: 1.5, c: PUB_COL[t[0]] });
  // globe : ε = K·A, A en m², K en 1/m² -> secondes
  let d = ""; for (let s = 0; s <= XMAX; s += 2) { const e = (X.fit.K * s * s * 1e6) / SEC; if (e > YMAX) break; d += `${d ? "L" : "M"}${px(s).toFixed(1)} ${py(e).toFixed(1)}`; }
  f.path(d, { c: C.globe, w: 2 });
  f.dash(X0, py(X.fit.flatOffset), X1, py(X.fit.flatOffset), { c: C.flat, w: 1.8, dash: "6 4" });
  f.note(px(62), py(46), tr("fx-trid-1", "globe: ε = A/R²"), { c: C.globe, size: 10 });
  f.note(X1, py(X.fit.flatOffset) - 6, tr("fx-trid-2", "plane, best constant offset"), { c: C.flat, size: 10, anchor: "end" });
  const short = { sp4: tr("fx-trid-3", "39th parallel"), sp7: tr("fx-trid-4", "Eastern Oblique Arc"), delambre: "Delambre", maclear: "Maclear", roy: "Roy", struve: "Struve" };
  X.pubs.forEach((p, i) => { const x = X0 + 8 + (i % 2) * 112, y = Y1 + 4 + Math.floor(i / 2) * 13; f.dot(x, y, { r: 3, c: PUB_COL[i] }); f.note(x + 6, y + 4, short[p.id] ?? p.id, { size: 9.5, c: PUB_COL[i] }); });
  f.note(4, 262, tr("fx-trid-5", "excess ε (″) against √area (km)"), { size: 9.5 });
  // l'encadré de l'ajustement (core/fitbox.js), sous le graphe : pas de χ²/ν, les volumes n'impriment pas d'erreur indépendante
  figFitBox(f, X1, 272, { flags: "surv/sv-h2tri", R: X.fit.R, range: `${fbNum(X.fit.lo)}–${fbNum(X.fit.hi)} km`, r: X.fit.r, scatter: `${fbNum(X.fit.scatter, 2)}″`, chi2nu: null,
    title: `${fbNum(X.fit.n)} ${tr("fx-trid-7", "triangles")}`, col: C.globe, align: "right" });
  axesStamp(f, tr, tr("fx-trid-st", "x = √area"));
  return f;
}

// --------------------------------------------------------------- les triangles sur le globe et sur la carte plate
const TRIC = { yaw: -0.5, pitch: 0.42, spin: 0, spinning: false, drag: false, lx: 0, ly: 0 };
// face à l'Atlantique (30° W) : l'Amérique du Nord, l'Europe et le Cap à la fois
const faceAtlantic = () => { TRIC.spin = 30 * TD - Math.PI / 2 - TRIC.yaw; };
faceAtlantic();
const placed = () => TRI.filter((t) => t[5] >= 0 && t[6] >= 0 && t[7] >= 0);

/** Le globe : les triangles à leur vraie taille (à l'échelle), tournant ; glisser pour orbiter. */
export function drawTriGlobe(t_) {
  const cv = document.getElementById("svTriGlobe"); if (!cv) return;
  const { ctx, W, H } = setupCanvas(cv); if (!W) return;
  const tr = t_ || ((k, fb) => fb);
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fdfdfc"; ctx.fillRect(0, 0, W, H);
  const sc = Math.min(W, H) * 0.46, cx = W / 2, cy = H / 2 + 6;
  const P = (p) => { const q = magRot(TRIC, p); return [cx + q[0] * sc, cy - q[1] * sc, q[2]]; };
  drawGlobe25(ctx, P, sc);
  ctx.lineWidth = 1;
  for (const t of placed()) {
    const v = [t[5], t[6], t[7]].map((i) => P(globeVec(ST[i][0], ST[i][1])));
    if (v.some((q) => q[2] < 0)) continue;
    ctx.strokeStyle = PUB_COL[t[0]];
    ctx.beginPath(); ctx.moveTo(v[0][0], v[0][1]); ctx.lineTo(v[1][0], v[1][1]); ctx.lineTo(v[2][0], v[2][1]); ctx.closePath(); ctx.stroke();
  }
  ctx.font = "600 10.5px ui-monospace, Menlo, monospace"; ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = C.globe; ctx.fillText(tr("sv-tri-globe-1", "globe: every side as measured"), 10, 10);
  ctx.fillStyle = "#7d848f"; ctx.font = "10px ui-monospace, Menlo, monospace"; ctx.textBaseline = "bottom";
  ctx.fillText(tr("sv-tri-globe-2", "true scale · drag to orbit"), 10, H - 8);
}

const NP = makeAE({ lat0: 90, lon0: -95 });
// couleur d'un côté : carte ÷ mesure, bleu trop court, rouge trop long, échelle logarithmique saturée à ×0,8 et ×1,25
function ratioColor(r) {
  const u = Math.max(-1, Math.min(1, Math.log(r) / Math.log(1.25)));
  const a = Math.abs(u), mix = (c0, c1) => Math.round(c0 + (c1 - c0) * a);
  return u >= 0 ? `rgb(${mix(150, 185)},${mix(150, 28)},${mix(150, 28)})` : `rgb(${mix(150, 37)},${mix(150, 99)},${mix(150, 235)})`;
}

/** La carte plate azimutale centrée sur le pôle Nord, à la meilleure échelle : chaque côté coloré par carte ÷ mesure. */
export function drawTriFlat(t_) {
  const cv = document.getElementById("svTriFlat"); if (!cv) return;
  const { ctx, W, H } = setupCanvas(cv); if (!W) return;
  const tr = t_ || ((k, fb) => fb);
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fdfdfc"; ctx.fillRect(0, 0, W, H);
  // tout le disque, le pôle au centre, le méridien 95° W vers le bas (comme les cartes de la Terre plate, à une rotation près)
  const Rpx = Math.min(W, H - 50) / 2 - 6, cx = W / 2, cy = 26 + Rpx;
  const { project } = drawAEMap(ctx, NP, { cx, cy, Rpx, grid: 30 });
  const kmpd = X.flatNP.kmPerDeg;
  ctx.lineWidth = 1.2;
  for (const t of placed()) {
    const v = [t[5], t[6], t[7]].map((i) => ST[i]);
    const sp = v.map((q) => project(q[0], q[1]));
    for (let i = 0; i < 3; i++) {
      const a = v[(i + 1) % 3], b = v[(i + 2) % 3];
      // un côté non imprimé (ou mal imprimé, donc non utilisé) : gris
      ctx.strokeStyle = t[8 + i] > 0 ? ratioColor((NP.dist(a, b) * kmpd) / t[8 + i]) : "#9aa1aa";
      ctx.beginPath(); ctx.moveTo(...sp[(i + 1) % 3]); ctx.lineTo(...sp[(i + 2) % 3]); ctx.stroke();
    }
  }
  // légende
  ctx.font = "600 10.5px ui-monospace, Menlo, monospace"; ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = C.flat; ctx.fillText(tr("sv-tri-flat-1", "flat map, pole at the centre, best scale"), 10, 6);
  const bx = 10, by = H - 22, bw = Math.min(160, W - 20);
  for (let i = 0; i <= bw; i++) { ctx.fillStyle = ratioColor(Math.exp(Math.log(0.8) + (Math.log(1.25 / 0.8) * i) / bw)); ctx.fillRect(bx + i, by, 1.5, 8); }
  ctx.fillStyle = "#5b6470"; ctx.font = "10px ui-monospace, Menlo, monospace"; ctx.textBaseline = "top";
  ctx.fillText("×0.8", bx, by + 10); ctx.textAlign = "center"; ctx.fillText("1", bx + bw / 2, by + 10); ctx.textAlign = "right"; ctx.fillText("×1.25", bx + bw, by + 10);
  ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.fillStyle = "#7d848f";
  ctx.fillText(tr("sv-tri-flat-2", "side on the map ÷ side measured"), 10, by - 3);
}

/** Montage des deux vues : orbite à la souris sur le globe, export (un tour en 20 s). */
export function initTriMaps(tr) {
  const g = document.getElementById("svTriGlobe"); if (!g) return;
  magOrbitInit(g, TRIC, () => drawTriGlobe(tr));
  let saved = null;
  g.__anim = {
    duration: 20,
    begin: () => { saved = { spin: TRIC.spin }; },
    frameAt: (t) => { TRIC.spin = saved.spin + (2 * Math.PI * t) / 20; drawTriGlobe(tr); },
    end: () => { Object.assign(TRIC, saved); saved = null; drawTriGlobe(tr); },
  };
}

// ---- La réduction au niveau de la mer, en deux parties (propriétaire, 2026-11-29 : « montrer que ça ne fait pas la Terre
// un plan pour autant ») : 1. sa taille, base par base, telle que les volumes l'impriment ; 2. l'ajustement refait avec les
// bases telles que mesurées au sol, la réduction défaite avec les nombres des volumes (fog surv-excess, `unreduced`).
const RED = () => X.bases.filter((b) => b[4] != null);
/** Les nombres des deux notes (span.cv). */
export function redValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const R = RED(), fr = R.map((b) => -b[6]), big = R.reduce((a, b) => (-b[6] > -a[6] ? b : a)), small = R.reduce((a, b) => (-b[6] < -a[6] ? b : a));
  const U = X.unreduced, f = X.fit;
  const sci = (x) => { const e = Math.floor(Math.log10(x)), m = x / 10 ** e; return `${nf(m, 1)} × 10${String(e).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d])}`; };
  return { redN: String(X.bases.length), redMinF: sci(Math.min(...fr)), redMaxF: sci(Math.max(...fr)), redMaxM: nf(-big[4], 2), redMaxL: nf(big[3] / 1000, 1),
    redMaxH: nf(big[5]), redMinMM: nf(-small[4] * 1000, 1), redR: nf(f.R), redU: nf(U.R), redUlo: nf(U.lo), redUhi: nf(U.hi), redDiff: nf(U.R - f.R, 1),
    redUr: nf(U.r, 3), redPct: nf((U.R - f.R) / f.R * 100, 3) };
}
/** Le tableau des bases. */
export function fillRed(root, lang = "en") {
  const tb = root.querySelector("#sv-tbRed"); if (!tb) return;
  const nf = (x, d = 0) => (x == null ? "—" : x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d }));
  const sci = (x) => (x == null ? "—" : `${nf(-x * 1e6, 2)} × 10⁻⁶`);
  tb.innerHTML = X.bases.map((b) => `<tr><td style="text-align:left">${b[1]} – ${b[2]}</td><td style="text-align:left">${pubName(b[0], lang)}</td>` +
    `<td>${nf(b[3] / 1000, 3)} km</td><td>${b[5] == null ? "—" : `${nf(b[5])} m`}</td><td>${b[4] == null ? "—" : `${nf(b[4], 4).replace("-", "−")} m`}${b[7] === "height" ? "*" : ""}</td><td>${sci(b[6])}</td></tr>`).join("");
}
/** La figure : la réduction de chaque base en fraction de sa longueur (échelle log), puis R avec et sans elle. */
export function figRedData(tr) {
  const lang = (typeof document !== "undefined" && document.documentElement.lang) || "en";
  const nf = (x) => Math.round(x).toLocaleString(lang);
  const f = FIG.make({ w: 380, h: 266, alt: tr("fx-red-alt", "Top: the reduction to sea level of each base line as a fraction of its length, on a logarithmic scale from one part in ten million to one part in a thousand; the largest, El Paso, is three parts in ten thousand. Bottom: the Earth's radius from the same triangles with the reduced bases, 6,383 km, and with the bases as measured on the ground, 6,384 km; the plane would need an infinite radius") });
  const X0 = 62, X1 = 366, lx = (v) => X0 + (Math.log10(v) + 7) / 4 * (X1 - X0);
  for (const e of [-7, -6, -5, -4, -3]) { f.dash(lx(10 ** e), 42, lx(10 ** e), 112, { c: "#e7e3da" }); f.note(lx(10 ** e), 126, `10${String(e).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d])}`, { anchor: "middle", size: 9.5 }); }
  const P = X.pubs.map((p) => p.id);
  RED().forEach((b) => { const i = P.indexOf(b[0]); f.dot(lx(-b[6]), 50 + i * 10, { r: 3, c: PUB_COL[i] }); });
  const SHORT = { sp4: "SP 4", sp7: "SP 7", delambre: "Delambre", maclear: "Maclear", roy: "Roy", struve: "Struve" };
  P.forEach((id, i) => f.note(X0 - 6, 53 + i * 10, SHORT[id] ?? id, { anchor: "end", size: 8.5, c: PUB_COL[i] }));
  f.note(X1, 34, tr("fx-red-1", "1. the reduction to sea level, fraction of each base"), { anchor: "end", size: 9.5 });
  // 2. R avec et sans
  const U = X.unreduced, F = X.fit, R0 = 6340, R1 = 6430, rx = (r) => X0 + (r - R0) / (R1 - R0) * (X1 - 30 - X0);
  const row = (y, q, col, lab) => {
    f.line(rx(q.lo), y, rx(q.hi), y, { c: col, w: 1.4 }); f.line(rx(q.lo), y - 4, rx(q.lo), y + 4, { c: col, w: 1.2 }); f.line(rx(q.hi), y - 4, rx(q.hi), y + 4, { c: col, w: 1.2 });
    f.dot(rx(q.R), y, { r: 3.5, c: col }); f.note(rx(q.hi) + 6, y + 4, `${lab} ${nf(q.R)} km`, { size: 9.5, c: col });
  };
  f.note(X1, 152, tr("fx-red-2", "2. R from the same triangles"), { anchor: "end", size: 9.5 });
  for (const r of [6350, 6375, 6400, 6425]) { f.dash(rx(r), 162, rx(r), 212, { c: "#e7e3da" }); f.note(rx(r), 226, nf(r), { anchor: "middle", size: 9.5 }); }
  row(176, F, C.globe, tr("fx-red-3", "reduced bases"));
  row(198, U, C.ink, tr("fx-red-4", "as measured"));
  f.note(X1, 252, tr("fx-red-5", "plane: R = ∞, off the scale either way · 16–84 % bootstrap"), { anchor: "end", size: 9.5, c: C.flat });
  axesStamp(f, tr, tr("fx-red-st", "log scale above; R axis from 6,340 km"));
  return f;
}

/** Les valeurs de la carte « red » (2026-11-29). */
export function redValueLookup(lang = "en") { const v = redValues(lang); return (k) => v[k] ?? k; }

// ---- La réfraction latérale (propriétaire, 2026-11-29, après l'objection « la réfraction latérale peut fausser les
// angles horizontaux ») : 1. le schéma, deux triangles de part et d'autre d'un côté commun courbé ; 2. les données, 538 paires
// de triangles accolés (fog surv-excess, `lateral`) : la somme de leurs excès contre la somme de leurs aires, et les deux
// résidus de chaque paire l'un contre l'autre.
const LAT = () => X.lateral;
/** Les nombres de la section (span.cv) et des cartes. */
export function latValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/^-/, "−");
  const L = LAT();
  return { latN: nf(L.pairs), latR: nf(L.fit.R), latLo: nf(L.fit.lo), latHi: nf(L.fit.hi), latr: nf(L.fit.r, 3), latRho: nf(L.rho, 2),
    latSig: nf(Math.sqrt(Math.max(0, -L.cov)), 2), latMax: nf(L.sigmaMax, 2), latSd: nf(L.sdRes, 2), latR1: nf(X.fit.R) };
}
export function latValueLookup(lang = "en") { const v = latValues(lang); return (k) => v[k] ?? k; }

/** Schéma : le côté AB, courbé vers le triangle du bas, agrandit les deux angles du haut et rapetisse ceux du bas. */
export function figLat(tr) {
  const f = FIG.make({ w: 380, h: 250, alt: tr("fx-lat-alt", "Two survey triangles share the side from A to B, one above it and one below. The sight line from A to B is bent sideways, bowing downward into the lower triangle. Each end sees the other displaced upward, so the two angles of the upper triangle at A and B grow by delta and the two of the lower triangle shrink by the same delta: the bend adds to one sum what it takes from the other, and the sum of the two excesses does not see it") });
  const A = [70, 128], B = [310, 128], Cu = [190, 30], Cd = [175, 222];
  const P = (p) => `${p[0]} ${p[1]}`;
  f.path(`M${P(A)}L${P(Cu)}L${P(B)}`, { c: C.globe, w: 1.6 });
  f.path(`M${P(A)}L${P(Cd)}L${P(B)}`, { c: C.ink, w: 1.6 });
  f.line(A[0], A[1], B[0], B[1], { c: C.soft, w: 1, dash: "4 3" });
  f.path(`M${P(A)}Q190 168 ${P(B)}`, { c: C.flat, w: 2.2 });   // la ligne de visée courbée vers le bas
  for (const [p, n] of [[A, "A"], [B, "B"], [Cu, "C"], [Cd, "D"]]) { f.dot(p[0], p[1], { r: 3.5 }); f.note(p[0] + (n === "A" ? -14 : n === "B" ? 8 : 6), p[1] + (n === "C" ? -4 : n === "D" ? 14 : 4), n, { size: 11, c: C.ink }); }
  f.note(100, 108, "+δ", { size: 11, c: C.globe }); f.note(262, 108, "+δ", { size: 11, c: C.globe });
  f.note(100, 154, "−δ", { size: 11, c: C.ink }); f.note(262, 154, "−δ", { size: 11, c: C.ink });
  f.note(190, 76, tr("fx-lat-1", "E₁ + 2δ"), { anchor: "middle", size: 10.5, c: C.globe });
  f.note(175, 196, tr("fx-lat-2", "E₂ − 2δ"), { anchor: "middle", size: 10.5, c: C.ink });
  f.note(330, 176, tr("fx-lat-3", "sight line bent sideways"), { anchor: "end", size: 9.5, c: C.flat });
  f.note(372, 244, tr("fx-lat-4", "the pair: E₁ + E₂, the bend gone"), { anchor: "end", size: 10, c: C.ink });
  stamp(f, tr, tr("fx-lat-st", "schematic, the bend exaggerated"));
  return f;
}

/** Les données : la paire (E₁ + E₂ contre √(A₁ + A₂)), puis les deux résidus de chaque paire l'un contre l'autre. */
export function figLatData(tr) {
  const L = LAT(), K = X.fit.K;
  const f = FIG.make({ w: 380, h: 470, alt: tr("fx-latd-alt", "Top: for 538 pairs of adjoining triangles on opposite sides of a shared side, the sum of their two excesses against the square root of their summed area: the points rise along the same parabola as the single triangles, R about 6,389 km. Bottom: the residual of one triangle of each pair against the other's; a shared sideways bend would line them up along the falling diagonal, they form a round cloud with a slight lean, correlation minus 0.2") });
  const X0 = 46, X1 = 364, Y0 = 200, Y1 = 26, XMAX = 160, YMIN = -6, YMAX = 120;
  const px = (s) => X0 + (s / XMAX) * (X1 - X0), py = (e) => Y0 - ((e - YMIN) / (YMAX - YMIN)) * (Y0 - Y1);
  for (const v of [0, 40, 80, 120]) { f.dash(X0, py(v), X1, py(v), { c: "#e7e3da", dash: "3 3" }); f.note(X0 - 5, py(v) + 4, `${v}″`, { anchor: "end" }); }
  for (const v of [0, 40, 80, 120, 160]) { f.dash(px(v), Y0, px(v), Y1, { c: "#e7e3da", dash: "3 3" }); f.note(px(v), Y0 + 14, String(v), { anchor: "middle" }); }
  for (const p of L.pts) f.dot(px(Math.sqrt(p[1] + p[3])), py(Math.max(YMIN, Math.min(YMAX, p[0] + p[2]))), { r: 1.6, c: C.globe });
  let d = ""; for (let s = 0; s <= XMAX; s += 2) { const e = (L.fit.K * s * s * 1e6) / SEC; if (e > YMAX) break; d += `${d ? "L" : "M"}${px(s).toFixed(1)} ${py(e).toFixed(1)}`; }
  f.path(d, { c: C.globe, w: 2 });
  f.note(X0 + 6, Y1 + 6, tr("fx-latd-1", "each dot: a pair of adjoining triangles"), { size: 9.5, c: C.globe });
  f.note(X1, Y0 + 30, tr("fx-latd-2", "E₁ + E₂ (″) against √(A₁ + A₂) (km)"), { anchor: "end", size: 9.5 });
  figFitBox(f, X0 + 8, Y1 + 14, { flags: "surv/sv-h2tri", ng: false, R: L.fit.R, range: `${fbNum(L.fit.lo)}–${fbNum(L.fit.hi)} km`, r: L.fit.r, scatter: `${fbNum(L.fit.scatter, 2)}″`, chi2nu: null,
    title: `${fbNum(L.pairs)} ${tr("fx-latd-3", "pairs")}`, col: C.globe, size: 9 });
  // les résidus
  const Q0 = 252, Q1 = 428, cx = 120, cy = (Q0 + Q1) / 2, M = 4, sc = (Q1 - Q0) / 2 / M;
  const qx = (r) => cx + Math.max(-M, Math.min(M, r)) * sc, qy = (r) => cy - Math.max(-M, Math.min(M, r)) * sc;
  f.path(`M${cx - M * sc} ${Q0}H${cx + M * sc}V${Q1}H${cx - M * sc}Z`, { c: C.faint, w: 1, fill: "none" });
  f.line(cx - M * sc, cy, cx + M * sc, cy, { c: "#e7e3da", w: 1 }); f.line(cx, Q0, cx, Q1, { c: "#e7e3da", w: 1 });
  f.line(qx(-M), qy(M), qx(M), qy(-M), { c: C.flat, w: 1.4, dash: "5 3" });
  for (const p of L.pts) f.dot(qx(p[0] - K * p[1] * 1e6 / SEC), qy(p[2] - K * p[3] * 1e6 / SEC), { r: 1.4, c: C.ink });
  for (const v of [-4, 0, 4]) { f.note(qx(v), Q1 + 13, `${v}″`, { anchor: "middle", size: 9 }); f.note(cx - M * sc - 4, qy(v) + 3, `${v}″`, { anchor: "end", size: 9 }); }
  f.note(cx + M * sc + 10, Q0 + 12, tr("fx-latd-4", "residual of one triangle"), { size: 9.5 });
  f.note(cx + M * sc + 10, Q0 + 25, tr("fx-latd-5", "against the other's"), { size: 9.5 });
  f.note(cx + M * sc + 10, Q0 + 52, `ρ = ${fbNum(L.rho, 2)}`, { size: 11, c: C.ink });
  f.note(cx + M * sc + 10, Q0 + 80, tr("fx-latd-6", "dashed: a shared bend"), { size: 9.5, c: C.flat });
  f.note(cx + M * sc + 10, Q0 + 93, tr("fx-latd-7", "alone (ρ = −1)"), { size: 9.5, c: C.flat });
  f.note(cx + M * sc + 10, Q0 + 120, tr("fx-latd-8", "at most {s}″ per triangle").replace("{s}", fbNum(L.sigmaMax, 2)), { size: 9.5, c: C.ink });
  axesStamp(f, tr, tr("fx-latd-st", "x = √area; residuals cut at ±4″"));
  return f;
}
