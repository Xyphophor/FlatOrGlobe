// La pression mesurée (2026-12-03, propriétaire : « des données empiriques sourcées pour le gradient de pression ») : les
// baromètres des stations IGRA 2 contre leur altitude nivelée, les radiosondages kilomètre par kilomètre, Périer 1648 et
// l'Everest 1981 (fog build atmo-press) ; le baromètre de Torricelli et les cerclages d'un réservoir, la même loi dp = ρ g dh
// dans le mercure et dans l'eau. Valeurs : pressValues ; figures : FIG (SVG), dessinées par formfigs.js.
import { FIG } from "../../core/fig.js";
import { stamp, axesStamp } from "../../core/formfigs.js";
import { ATMO_PRESS, ATMO_PRESS_ST } from "../../data/presets/atmo-press.js";

const C = FIG.C, AMBER = "#b45309";
const poly = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
export const RHO_HG = 13595.1, RHO_W = 999.97, RHO_AIR = 1.225, G0 = 9.80665, P_STD = 101325;

/** Hauteur de la colonne (m) d'un liquide de masse volumique rho qui équilibre la pression p (Pa). */
export const columnHeight = (p, rho) => p / (rho * G0);
/** Montée (m) qui fait baisser le mercure d'un millimètre près du sol : ρ_Hg g · 1 mm = ρ_air g · Δh. */
export const metresPerMmHg = (rhoAir = RHO_AIR) => (RHO_HG * 0.001) / rhoAir;
/** Profondeurs des cerclages d'un réservoir de hauteur D où chaque cerclage porte la même force : la pression croît comme d,
 *  la charge cumulée comme d², donc d_i = D √(i/n). */
export const hoopDepths = (D, n) => Array.from({ length: n }, (_, i) => D * Math.sqrt((i + 1) / n));
/** Pression (hPa) au-dessus d'une station : la droite ajustée p0 e^(−h/H). */
export const fitP = (h) => ATMO_PRESS.p0 * Math.exp(-h / ATMO_PRESS.H);

/** Médiane des radiosondages (hPa) à une hauteur z (km), interpolée en ln p entre deux kilomètres. */
export function sndAt(z) {
  const P = ATMO_PRESS.prof, i = P.findIndex((r) => r[0] > z); if (i <= 0) return NaN;
  const a = P[i - 1], b = P[i], f = (z - a[0]) / (b[0] - a[0]);
  return Math.exp(Math.log(a[2]) + f * (Math.log(b[2]) - Math.log(a[2])));
}

export function pressValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const A = ATMO_PRESS, ev = A.hist.find((r) => r[0] === "everest1981"), max = ATMO_PRESS_ST.reduce((m, r) => (r[4] > m[4] ? r : m));
  const prof = (k) => A.prof.find((r) => r[0] === k);
  return {
    prN: nf(A.stations - A.out), prAll: nf(A.stations), prOut: nf(A.out), prSnd: nf(A.soundings), prP0: nf(A.p0, 1),
    prH: nf(A.H / 1000, 2), prSH: nf(A.sH), prHT: nf(A.HT / 1000, 2), prT: nf(A.Tmed - 273.15, 1), prSd: nf(A.sd * 100, 1),
    prPerH: nf(A.perierH / 1000, 1), prMaxH: nf(max[4]), prMaxP: nf(max[6]), prEvSnd: nf(sndAt(ev[2] / 1000)),
    prEvP: nf(ev[3]), prEvFit: nf(fitP(ev[2])), prP10: nf(prof(10)[2]), prP20: nf(prof(20)[2], 1), prP30: nf(prof(30)[2], 1), prN10: nf(prof(10)[1]),
    prTop: nf(A.prof[A.prof.length - 1][0]), prPTop: nf(A.prof[A.prof.length - 1][2], 1),
    hgMm: nf(columnHeight(P_STD, RHO_HG) * 1000), wM: nf(columnHeight(P_STD, RHO_W), 2), mPerMm: nf(metresPerMmHg(), 1),
    airT: nf(P_STD / G0 / 1000, 1),
  };
}

/** Les baromètres des stations contre leur altitude nivelée, et les cinq lectures de Périer. */
function figStations(tr, v) {
  const f = FIG.make({ w: 400, h: 270, alt: tr("pr-st-alt", "Left: the median pressure read by each radiosonde station's barometer in 2026 against the station's levelled elevation, from sea level to 3,233 metres, on a logarithmic pressure axis; the points lie along a straight line, an exponential fall. Right: Périer's five mercury heights of 1648 against his heights above the lowest station, with the curve the stations give") });
  const A = ATMO_PRESS;
  // panneau des stations
  const X0 = 42, X1 = 236, Y0 = 224, Y1 = 40, hMax = 3600, lp0 = Math.log(600), lp1 = Math.log(1050);
  const x = (h) => X0 + (h / hMax) * (X1 - X0), y = (p) => Y0 - ((Math.log(p) - lp0) / (lp1 - lp0)) * (Y0 - Y1);
  for (const p of [600, 700, 800, 900, 1000]) { f.dash(X0, y(p), X1, y(p), { c: "#e7e3da" }); f.note(X0 - 4, y(p) + 3, `${p}`, { anchor: "end", size: 9 }); }
  for (const h of [0, 1000, 2000, 3000]) f.note(x(h), Y0 + 13, `${h / 1000}`, { anchor: "middle", size: 9 });
  f.line(X0, Y0, X1, Y0, { c: C.faint, w: 1 }); f.line(X0, Y0, X0, Y1, { c: C.faint, w: 1 });
  // points (cercles pleins : gardés ; creux : écartés par la règle des 3 écarts-types)
  for (const r of ATMO_PRESS_ST) {
    if (r[8]) f.circle(x(r[4]), y(r[6]), 2.2, { c: AMBER, w: 1 });
    else f.dot(x(r[4]), y(r[6]), { r: 1.5, c: C.globe });
  }
  f.line(x(0), y(fitP(0)), x(hMax), y(fitP(hMax)), { c: C.ink, w: 1.2 });
  f.note(X0 + 8, y(690), `p₀ = ${v.prP0} hPa, H = ${v.prH} km`, { size: 9.5, c: C.ink });
  f.note(X0 + 8, y(690) + 13, `${v.prN} ${tr("pr-st-kept", "stations")}`, { size: 9, c: C.globe });
  f.note(X0 + 8, y(690) + 25, `${v.prOut} ${tr("pr-st-out", "set aside (hollow)")}`, { size: 9, c: AMBER });
  f.note(X0, Y0 + 27, tr("pr-st-x", "station elevation (km)"), { size: 9.5 });
  f.note(X0 - 36, Y1 - 10, tr("pr-st-y", "barometer (hPa)"), { size: 9.5, c: C.globe });
  // panneau de Périer
  const P0 = 272, P1 = 380, h2 = 1000, l0 = 274, l1 = 318;
  const px = (h) => P0 + (h / h2) * (P1 - P0), py = (l) => Y0 - ((l - l0) / (l1 - l0)) * (Y0 - Y1);
  for (const l of [280, 290, 300, 310]) { f.dash(P0, py(l), P1, py(l), { c: "#e7e3da" }); f.note(P0 - 3, py(l) + 3, `${l}`, { anchor: "end", size: 8.5 }); }
  for (const h of [0, 500, 1000]) f.note(px(h), Y0 + 13, `${h}`, { anchor: h ? (h === h2 ? "end" : "middle") : "start", size: 9 });
  f.line(P0, Y0, P1, Y0, { c: C.faint, w: 1 });
  const per = A.hist.filter((r) => r[0] === "perier1648"), l00 = per.find((r) => r[2] === 0)[3];
  const curve = []; for (let h = 0; h <= h2; h += 25) curve.push([px(h), py(l00 * Math.exp(-h / A.H))]);
  f.path(poly(curve), { c: C.ink, w: 1.1, dash: "4 3" });
  for (const r of per) f.dot(px(r[2]), py(r[3]), { r: 3, c: AMBER });
  f.note(P0 - 24, Y1 - 10, tr("pr-pe-t", "Périer 1648, lignes"), { size: 9.5, c: AMBER });
  f.note(P0, Y0 + 27, tr("pr-pe-x", "m above the Minimes"), { size: 9.5 });
  f.note(P0 + 4, py(284), tr("pr-pe-c", "dashed: H of"), { size: 8.5 });
  f.note(P0 + 4, py(284) + 11, tr("pr-pe-c2", "the stations"), { size: 8.5 });
  axesStamp(f, tr, tr("pr-st-st", "pressure axis logarithmic"));
  return f;
}

/** Les radiosondages : la pression à chaque kilomètre (médiane, 5 et 95 %), et l'Everest. */
function figProfile(tr, v) {
  const f = FIG.make({ w: 380, h: 270, alt: tr("pr-pf-alt", "The pressure measured by the 2026 radiosondes at every whole kilometre of height from 1 to 40 km, on a logarithmic axis: the median and the band holding 90 per cent of the soundings. The pressure falls smoothly by a factor of about 300 with no edge; the reading on the summit of Everest in 1981 sits on the band") });
  const A = ATMO_PRESS, X0 = 48, X1 = 360, Y0 = 228, Y1 = 34, zMax = 40, lp0 = Math.log10(2), lp1 = Math.log10(1100);
  const x = (p) => X0 + ((Math.log10(p) - lp0) / (lp1 - lp0)) * (X1 - X0), y = (z) => Y0 - (z / zMax) * (Y0 - Y1);
  for (const z of [0, 10, 20, 30, 40]) { f.dash(X0, y(z), X1, y(z), { c: "#e7e3da" }); f.note(X0 - 4, y(z) + 3, `${z}`, { anchor: "end", size: 9 }); }
  for (const p of [2, 10, 100, 1000]) { f.line(x(p), Y0, x(p), Y0 + 4, { c: C.faint, w: 1 }); f.note(x(p), Y0 + 15, `${p}`, { anchor: "middle", size: 9 }); }
  const band = [...A.prof.map((r) => [x(r[3]), y(r[0])]), ...A.prof.slice().reverse().map((r) => [x(r[4]), y(r[0])])];
  f.path(poly(band) + "Z", { c: "none", w: 0, fill: "#dbe4fb" });
  f.path(poly(A.prof.map((r) => [x(r[2]), y(r[0])])), { c: C.globe, w: 1.8 });
  const ev = A.hist.find((r) => r[0] === "everest1981");
  f.dot(x(ev[3]), y(ev[2] / 1000), { r: 4, c: AMBER });
  f.note(x(ev[3]) - 8, y(ev[2] / 1000) + 16, `Everest 1981: ${v.prEvP} hPa`, { size: 9.5, c: AMBER, anchor: "end" });
  for (const [p, lab] of [[500, "½"], [250, "¼"], [125, "⅛"], [62.5, "1/16"], [31.25, "1/32"]]) {
    const r = A.prof.find((q, i) => q[2] < p && (i === 0 || A.prof[i - 1][2] >= p)); if (!r) continue;
    f.line(x(p), y(r[0]) - 3, x(p), y(r[0]) + 3, { c: C.soft, w: 1 });
    f.note(x(p) + 6, y(r[0]) - 5, lab, { size: 9, c: C.soft });
  }
  f.note(X0, Y1 - 12, tr("pr-pf-y", "height (km, geopotential)"), { size: 9.5 });
  f.note(X1, Y0 + 30, `${tr("pr-pf-x", "pressure (hPa)")} · ${v.prSnd} ${tr("pr-pf-n", "soundings")}`, { size: 9.5, anchor: "end" });
  f.note(X1, Y1 + 8, tr("pr-pf-band", "median; band: 90 % of soundings"), { size: 9, anchor: "end", c: C.globe });
  axesStamp(f, tr, tr("pr-pf-st", "pressure axis logarithmic"));
  return f;
}

/** Le baromètre de Torricelli : la colonne de mercure pèse autant que la colonne d'air de même section. */
function figBaro(tr, v) {
  const f = FIG.make({ w: 380, h: 250, alt: tr("pr-bar-alt", "Torricelli's barometer: a glass tube closed at the top, filled with mercury and turned upside down in a dish. The mercury falls until its column is 760 millimetres high, with empty space above it. The air pressing on the dish holds the column up: a column of mercury 0.76 metre high weighs as much as a column of air of the same cross-section reaching to the top of the atmosphere, or as 10.3 metres of water") });
  const g = 212, hg = "#8a94a3";
  // le bac et le tube
  f.path(`M40 ${g - 26} L40 ${g} L150 ${g} L150 ${g - 26}`, { c: C.ink, w: 1.6 });
  f.path(`M41 ${g - 14} L149 ${g - 14} L149 ${g - 1} L41 ${g - 1} Z`, { c: "none", w: 0, fill: hg });
  const tx = 88, tw = 14, top = 34, col = 150;   // col : hauteur du mercure dans le tube (px)
  f.path(`M${tx} ${g - 6} L${tx} ${top} L${tx + tw} ${top} L${tx + tw} ${g - 6}`, { c: C.ink, w: 1.4 });
  f.path(`M${tx + 1} ${g - 14} L${tx + 1} ${g - 14 - col} L${tx + tw - 1} ${g - 14 - col} L${tx + tw - 1} ${g - 14} Z`, { c: "none", w: 0, fill: hg });
  f.note(tx + tw + 6, top + 14, tr("pr-bar-vac", "empty"), { size: 9.5 });
  f.seg(tx - 10, g - 14, tx - 10, g - 14 - col, { label: `${v.hgMm} mm`, c: C.globe, side: -26 });
  for (const ax of [52, 130]) f.arrow(ax, g - 52, ax, g - 16, { c: C.sea, w: 1.6 });
  f.note(156, g - 40, tr("pr-bar-air", "air pushes"), { size: 9.5, c: C.sea });
  f.note(156, g - 28, tr("pr-bar-air2", "on the dish"), { size: 9.5, c: C.sea });
  // la colonne d'air, en parallèle
  const ax0 = 230, aw = 40;
  for (let i = 0; i < 12; i++) { const yy = g - 8 - i * 14, a = Math.exp(-i / 4.2); f.path(`M${ax0} ${yy} L${ax0 + aw} ${yy} L${ax0 + aw} ${yy - 14} L${ax0} ${yy - 14} Z`, { c: "none", w: 0, fill: `rgba(13,118,110,${(0.45 * a).toFixed(3)})` }); }
  f.path(`M${ax0} ${g} L${ax0} ${g - 180} M${ax0 + aw} ${g} L${ax0 + aw} ${g - 180}`, { c: C.sea, w: 1, dash: "3 3" });
  f.note(ax0 + aw / 2, g - 186, tr("pr-bar-col", "the air above, to the top"), { size: 9.5, anchor: "middle", c: C.sea });
  f.note(ax0 + aw + 8, g - 60, `${v.airT} t / m²`, { size: 10, c: C.sea });
  f.note(ax0 + aw + 8, g - 46, `= ${v.wM} m ${tr("pr-bar-w", "of water")}`, { size: 9.5, c: C.soft });
  f.ground(g, 210, 370);
  f.note(8, 244, `p = ρ_Hg g h · ${tr("pr-bar-1", "same weight per m² on both sides")}`, { size: 9.5 });
  stamp(f, tr, tr("pr-bar-st", "schematic"));
  return f;
}

/** Les cerclages d'un réservoir en bois : la poussée de l'eau croît avec la profondeur, les cerclages se resserrent vers le bas. */
function figHoops(tr) {
  const f = FIG.make({ w: 380, h: 264, alt: tr("pr-hp-alt", "A wooden water tank seen from the side, its staves held by steel hoops. The water pushes outwards on the wall with a pressure that grows in proportion to depth, drawn as arrows growing towards the bottom. Each hoop can carry the same force, so the hoops sit far apart near the surface and closer and closer towards the bottom") });
  const top = 36, bot = 226, x0 = 104, x1 = 244, D = bot - top, water = top + 10;
  // douves
  f.path(`M${x0} ${top} L${x0 + 6} ${bot} L${x1 - 6} ${bot} L${x1} ${top}`, { c: C.ground, w: 2 });
  for (let k = 1; k < 7; k++) { const xx = x0 + ((x1 - x0) * k) / 7; f.line(xx, top, xx + (xx < (x0 + x1) / 2 ? 0.6 : -0.6) * 6 * (1 - Math.abs(2 * k / 7 - 1)), bot, { c: "#c9b99a", w: 0.8 }); }
  f.path(`M${x0 + 2} ${water} L${x1 - 2} ${water}`, { c: C.sea, w: 1.4, dash: "5 3" });
  // cerclages à d_i = D √(i/n)
  for (const d of hoopDepths(bot - water, 9)) { const yy = water + d - 2, s = (yy - top) / D * 6; f.line(x0 - 3 + s, yy, x1 + 3 - s, yy, { c: C.ink, w: 2.2 }); }
  // la poussée de l'eau, proportionnelle à la profondeur
  for (let d = 18; d <= bot - water; d += 30) { const yy = water + d, L = d * 0.5; f.arrow(x1 + 8, yy, x1 + 8 + L, yy, { c: C.globe, w: 1.4, head: 5 }); }
  f.path(`M${x1 + 8} ${water} L${x1 + 8 + (bot - water) * 0.5} ${bot}`, { c: C.globe, w: 1, dash: "3 3" });
  f.note(x1 + 14, water + 4, "p = ρ g d", { size: 10.5, c: C.globe });
  f.note(x1 + 10, bot + 14, tr("pr-hp-push", "push on the wall"), { size: 9.5, c: C.globe });
  f.note(x0 - 6, top + 40, tr("pr-hp-far", "hoops far apart"), { size: 9.5, anchor: "end" });
  f.note(x0 - 4, bot - 16, tr("pr-hp-close", "close"), { size: 9.5, anchor: "end" });
  f.note(8, 254, `s = F / (ρ g d r) · ${tr("pr-hp-1", "hoop spacing shrinks as 1/depth")}`, { size: 9.5 });
  stamp(f, tr, tr("pr-hp-st", "schematic; hoops placed by d_i = D √(i/n)"));
  return f;
}

export const PRESS_FIGS = { atmoFigPressSt: figStations, atmoFigPressProf: figProfile, atmoFxBaro: figBaro, atmoFxHoop: figHoops };
