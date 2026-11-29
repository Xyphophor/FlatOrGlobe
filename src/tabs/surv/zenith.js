// Les distances zénithales réciproques de Schott (USC&GS SP 4, 1900) et de Clarke (Ordnance Survey, 1858), fog build
// surv-zenith : les nombres de la section sv-hsp4 (span.cv[data-v] de la page, {{clé}} des cartes) et ses trois figures
// (l'excès contre la longueur, les boîtes à moustaches de s/E par région, Round Top – Jackson Butte heure par heure).
// Section passée de l'onglet ref à l'onglet surv le 2026-11-29 (propriétaire) ; l'onglet ref en lit encore zenNight et
// zenNoon (section laser) et sa vitrine les lignes.
import { figFlagBox } from "../../core/rflags.js";
import { ZEN_PAIRS, ZEN_GB, ZEN_GB_CHECKS, ZEN_HOURLY, ZEN_HOURLY_DAYS, ZEN_METEO } from "../../data/presets/ref-zenith.js";
import { figFitBox, fbNum } from "../../core/fitbox.js";
import { FIG } from "../../core/fig.js";
import { axesStamp } from "../../core/formfigs.js";
import { stats } from "./logic.js";

const C = FIG.C;

/** Toutes les lignes réciproques : Schott puis Clarke (1858, Grande-Bretagne), au même format
 * [région, de, vers, s km, E ″, s/E km, k, m = k/2 imprimé ou null]. */
export const ZEN_ALL = [...ZEN_PAIRS, ...ZEN_GB.map(([, a, b, s, e, reff, k, m]) => ["Britain", a, b, s, e, reff, k, m])];

/** r de Pearson de E contre s, rayon effectif de la droite E = c s par zéro (″/km → km), écart type des résidus (″). */
export function zenFit(pairs = ZEN_ALL) {
  const x = pairs.map((p) => p[3]), y = pairs.map((p) => p[4]), n = x.length, mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
  let a = 0, b = 0, c = 0, sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; sxy += x[i] * y[i]; sxx += x[i] * x[i]; }
  const k = sxy / sxx, res = y.map((v, i) => v - k * x[i]);
  return { r: a / Math.sqrt(b * c), reff: 206264.806 / k, scatter: Math.sqrt(res.reduce((s, v) => s + v * v, 0) / (n - 1)) };
}
const zenStats = (nf) => { const f = zenFit(); return { zenCorr: nf(f.r, 3), zenFitReff: nf(f.reff), zenScat: nf(f.scatter) }; };

/** Les nombres de la section « Six hundred and thirty-nine lines » (fog build surv-zenith). */
export function zenValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
  const reg = (g) => ZEN_ALL.filter((p) => p[0] === g).map((p) => p[5]);
  const withM = ZEN_PAIRS.filter((p) => p[7] != null), dev = Math.max(...withM.map((p) => Math.abs(p[6] - 2 * p[7])));
  const minP = ZEN_ALL.reduce((a, p) => (p[4] < a[4] ? p : a));
  const night = ZEN_HOURLY.filter((h) => h[0] <= 5 || h[0] >= 20), day = ZEN_HOURLY.filter((h) => h[0] >= 12 && h[0] <= 16);
  const mean = (a) => a.reduce((s, h) => s + h[2], 0) / a.length;
  const maxP = ZEN_ALL.reduce((a, p) => (p[3] > a[3] ? p : a));
  return { zenRows: "735", zenN: String(ZEN_ALL.length), zenUsN: String(ZEN_PAIRS.length), zenGbN: String(ZEN_GB.length),
    zenGbRows: nf(ZEN_GB_CHECKS[0]), zenGbChecked: nf(ZEN_GB_CHECKS[1]), zenGbFailed: nf(ZEN_GB_CHECKS[2]), zenTableN: nf(ZEN_GB_CHECKS[3]), zenTableWithin: nf(ZEN_GB_CHECKS[5]), zenTableMax: nf(ZEN_GB_CHECKS[6], 1),
    zenReffGb: nf(med(reg("Britain"))), zenReffBasin: nf(med(reg("Great Basin"))), zenMaxS: nf(maxP[3]), zenMaxE: nf(maxP[4] / 3600, 1), zenSchott: `±${nf(dev, 3)}`, zenSchottN: String(withM.length),
    zenReff: nf(med(ZEN_ALL.map((p) => p[5]))), zenReffCo: nf(med(reg("Colorado"))), zenReffCa: nf(med(reg("California"))),
    zenMinE: nf(minP[4], 0), zenMinS: nf(minP[3], 1), zenNight: nf(mean(night), 3), zenNoon: nf(mean(day), 3),
    zenPairsH: String(ZEN_HOURLY.reduce((s, h) => s + h[1], 0)),
    // corrélation de l'excès avec la longueur et dispersion autour de la droite par zéro (2026-11-27, règle de kappa :
    // r partout, χ²/ν seulement avec une erreur de lecture indépendante -- Schott n'en imprime pas par ligne)
    ...zenStats(nf), };
}

/** Toutes les valeurs, pour les cartes (card.values). */
export function zenValueLookup(lang = "en") { const v = zenValues(lang); return (k) => v[k] ?? k; }

// Les lignes réciproques de Schott (2026-10-28, epic34/UC02) : l'excès E = ζ₁ + ζ₂ − 180° contre la longueur s, une couleur
// par région ; la droite du globe vue à travers l'air (s/7 323 km, le R/(1 − k) du site), celle sans air (s/6 371 km) et le
// zéro du plan (au plus 0 : plan et lumière droite ou courbée vers le sol).
const ZEN_COL = { Colorado: "#b45309", California: "#1d4ed8", Hamilton: "#0f766e", "Great Basin": "#7e22ce", Britain: "#be123c" };
function figZen(tr) {
  const f = FIG.make({ w: 380, h: 342, alt: tr("fx-zen-alt", "The excess of the two zenith angles over 180 degrees against the length of the line, for 639 lines in the United States and Great Britain, up to 294 kilometres: every point lies above zero and they rise with the distance, along the line of a sphere seen through the air; the flat model's zero runs along the bottom") });
  const X0 = 50, X1 = 368, Y0 = 210, Y1 = 26, sMax = 300, eMax = 9000;
  const x = (s) => X0 + s / sMax * (X1 - X0), y = (e) => Y0 - e / eMax * (Y0 - Y1);
  for (const e of [0, 3000, 6000, 9000]) { f.dash(X0, y(e), X1, y(e), { c: "#e7e3da" }); f.note(X0 - 4, y(e) + 4, `${e / 60}′`, { anchor: "end", size: 9 }); }
  for (const s of [0, 100, 200, 300]) f.note(x(s), Y0 + 13, String(s), { anchor: "middle", size: 9.5 });
  const AS = 206264.806;
  f.line(x(0), y(0), x(sMax), y(sMax / 6371 * AS), { c: C.soft, w: 1.2, dash: "4 3" });
  f.line(x(0), y(0), x(sMax), y(sMax / 7323 * AS), { c: C.globe, w: 1.6 });
  f.line(X0, y(0), X1, y(0), { c: C.flat, w: 2 });
  for (const p of ZEN_ALL) f.dot(x(p[3]), y(p[4]), { r: 2, c: ZEN_COL[p[0]] || C.ink });
  f.note(x(222), y(222 / 6371 * AS) - 8, tr("fx-zen-1", "sphere, no air"), { size: 9, c: C.soft, anchor: "end" });
  f.note(x(296), y(296 / 7323 * AS) + 28, "R/(1−k)", { size: 9.5, c: C.globe, anchor: "end" });
  f.note(X1, y(0) - 6, tr("fx-zen-2", "plane: at most 0"), { size: 9.5, c: C.flat, anchor: "end" });
  f.note(X0 + 4, Y1 + 4, tr("fx-zen-3", "Colorado"), { size: 9.5, c: ZEN_COL.Colorado });
  f.note(X0 + 64, Y1 + 4, tr("fx-zen-4", "California"), { size: 9.5, c: ZEN_COL.California });
  f.note(X0 + 132, Y1 + 4, "Mt Hamilton", { size: 9.5, c: ZEN_COL.Hamilton });
  f.note(X0 + 4, Y1 + 18, tr("fx-zen-7", "Great Basin"), { size: 9.5, c: ZEN_COL["Great Basin"] });
  f.note(X0 + 80, Y1 + 18, tr("fx-zen-8", "Britain"), { size: 9.5, c: ZEN_COL.Britain });
  f.note(X1, 250, tr("fx-zen-5", "length of the line s (km) · excess E = ζ₁ + ζ₂ − 180°"), { size: 9.5, anchor: "end" });
  // l'encadré de l'ajustement (core/fitbox.js), sous le graphe : la droite par zéro donne R/(1 − k) ; pas de χ²/ν (aucune erreur
  // de lecture par ligne à part de la compensation)
  const Z = zenFit();
  figFitBox(f, X1, 262, { flags: "surv/sv-hsp4", R: Z.reff, r: Z.r, scatter: `${fbNum(Z.scatter)}″`, chi2nu: null, title: `${fbNum(ZEN_ALL.length)} ${tr("fx-zen-6", "lines")} · R/(1−k)`, col: C.globe, align: "right" });
  axesStamp(f, tr, tr("fx-zen-st", "639 lines, Clarke 1858 and Schott 1900"));
  return f;
}

// Round Top – Jackson Butte, 1879 : k heure par heure (chaque paire simultanée, la moyenne), et le k prédit par les seules
// températures moyennes des deux bouts (P ≈ 703 et 937 hPa, Δh = 2 459 m).
export function zenPredicted(tRT, tJB) {
  const K = (F) => (F - 32) / 1.8 + 273.15, T = (K(tRT) + K(tJB)) / 2, P = (703 + 937) / 2;
  return 503 * P / (T * T) * (0.0342 + (K(tRT) - K(tJB)) / 2459);
}
function figZenHour(tr) {
  const f = FIG.make({ w: 380, h: 240, alt: tr("fx-zenh-alt", "The refraction coefficient k on the 72-kilometre line from Round Top to Jackson Butte, hour by hour over fourteen days in 1879: about 0.145 at night, falling to 0.113 between noon and four in the afternoon and rising again at dusk. The value predicted from the temperatures at the two ends stays near 0.14 all day") });
  const X0 = 46, X1 = 368, Y0 = 196, Y1 = 26, k0 = 0.095, k1 = 0.17;
  const x = (h) => X0 + (h - 1) / 23 * (X1 - X0), y = (k) => Y0 - (k - k0) / (k1 - k0) * (Y0 - Y1);
  for (const k of [0.10, 0.12, 0.14, 0.16]) { f.dash(X0, y(k), X1, y(k), { c: "#e7e3da" }); f.note(X0 - 4, y(k) + 4, k.toFixed(2), { anchor: "end", size: 9 }); }
  for (const h of [1, 6, 12, 18, 24]) f.note(x(h), Y0 + 13, h === 12 ? tr("fx-zenh-noon", "noon") : `${h} h`, { anchor: "middle", size: 9.5 });
  for (const d of ZEN_HOURLY_DAYS) f.dot(x(d[1]), y(d[2]), { r: 1.8, c: "#93b4f0" });
  f.path(ZEN_HOURLY.map((h, i) => `${i ? "L" : "M"}${x(h[0]).toFixed(1)} ${y(h[2]).toFixed(1)}`).join(""), { c: C.globe, w: 2.2 });
  f.path(ZEN_METEO.map((m, i) => `${i ? "L" : "M"}${x(m[0]).toFixed(1)} ${y(zenPredicted(m[1], m[2])).toFixed(1)}`).join(""), { c: C.ink, w: 1.4, dash: "5 3" });
  f.note(X0 + 4, Y1 + 4, tr("fx-zenh-1", "measured: each dot a simultaneous pair, line the mean"), { size: 9.5, c: C.globe });
  f.note(X0 + 4, Y1 + 18, tr("fx-zenh-2", "dashed: predicted from the two ends' air"), { size: 9.5 });
  f.note(X1, 232, tr("fx-zenh-3", "local hour · Round Top–Jackson Butte, 72.4 km, 1879"), { size: 9.5, anchor: "end" });
  axesStamp(f, tr, tr("fx-zenh-st", "k axis from 0.095"));
  return f;
}

// Les boîtes à moustaches (propriétaire, 2026-11-29) : s/E = R/(1 − k) ligne par ligne, une boîte par région puis toutes
// ensemble ; quartiles, médiane, moustaches de Tukey (1,5 IQR, stats de logic.js, comme la boîte des paires plus haut) et
// les lignes au-delà, une par une. Repères : 6 371 km (la sphère sans air), 7 323 km (R/(1 − k) à k = 0,13, le standard du
// site) ; un plan n'a pas de rayon (s/E infini : l'excès devrait être nul).
export const ZEN_REGIONS = ["Colorado", "Great Basin", "California", "Hamilton", "Britain"];
export function zenBoxes(pairs = ZEN_ALL) {
  return [...ZEN_REGIONS.map((g) => [g, pairs.filter((p) => p[0] === g).map((p) => p[5])]), ["all", pairs.map((p) => p[5])]]
    .map(([g, v]) => ({ g, ...stats(v) }));
}
function figZenBox(tr) {
  const B = zenBoxes(), lang = (typeof document !== "undefined" && document.documentElement.lang) || "en";
  const nf = (x) => Math.round(x).toLocaleString(lang);
  const f = FIG.make({ w: 380, h: 282, alt: tr("fx-zenb-alt", "Box plots of the effective radius s over E, line by line, for each region and for all 639 lines together: every box lies between about 7,000 and 7,700 kilometres, around the 7,323 kilometres of a 6,371-kilometre sphere seen through standard air; the plane has no finite radius") });
  const X0 = 128, X1 = 360, V0 = 6000, V1 = 9000, top = 52, dy = 30;
  const bx = (v) => X0 + (Math.max(V0, Math.min(V1, v)) - V0) / (V1 - V0) * (X1 - X0);
  const yb = top + B.length * dy;
  for (const v of [6000, 7000, 8000, 9000]) { f.dash(bx(v), top - 8, bx(v), yb - 10, { c: "#e7e3da", dash: "3 3" }); f.note(bx(v), yb + 4, nf(v), { anchor: "middle", size: 9.5 }); }
  f.line(bx(6371), top - 8, bx(6371), yb - 10, { c: C.soft, w: 1.2, dash: "4 3" });
  f.line(bx(7323), top - 8, bx(7323), yb - 10, { c: C.globe, w: 1.6 });
  f.note(bx(6371) - 3, top - 12, tr("fx-zen-1", "sphere, no air"), { size: 9, c: C.soft, anchor: "end" });
  f.note(bx(7323) + 3, top - 12, tr("fx-zenb-k", "R/(1−k), k = 0.13"), { size: 9, c: C.globe });
  const name = { Colorado: tr("fx-zen-3", "Colorado"), California: tr("fx-zen-4", "California"), Hamilton: "Mt Hamilton",
    "Great Basin": tr("fx-zen-7", "Great Basin"), Britain: tr("fx-zen-8", "Britain"), all: tr("fx-zenb-all", "all") };
  B.forEach((s, i) => {
    const y = top + i * dy + 6, col = ZEN_COL[s.g] || C.ink, w = s.g === "all" ? 2 : 1.4;
    f.note(X0 - 6, y + 4, `${name[s.g]} · ${s.n}`, { anchor: "end", size: 9, c: col });
    f.line(bx(s.lo), y, bx(s.q1), y, { c: col, w: 1.2 }); f.line(bx(s.q3), y, bx(s.hi), y, { c: col, w: 1.2 });
    f.line(bx(s.lo), y - 5, bx(s.lo), y + 5, { c: col, w: 1.2 }); f.line(bx(s.hi), y - 5, bx(s.hi), y + 5, { c: col, w: 1.2 });
    f.path(`M${bx(s.q1).toFixed(1)} ${y - 8}H${bx(s.q3).toFixed(1)}V${y + 8}H${bx(s.q1).toFixed(1)}Z`, { c: col, w: w, fill: "none" });
    f.line(bx(s.med), y - 8, bx(s.med), y + 8, { c: col, w: 2.6 });
    for (const o of s.out) f.dot(bx(o), y, { r: 1.6, c: col });
  });
  f.note(X1, yb + 20, tr("fx-zenb-1", "s/E = R/(1 − k), km, one value per line"), { anchor: "end", size: 9.5 });
  f.note(X1, yb + 34, tr("fx-zenb-2", "a plane: no finite radius (s/E = ∞)"), { anchor: "end", size: 9.5, c: C.flat });
  figFlagBox(f, 6, yb + 44, { flags: "surv/sv-hsp4" });   // où le rayon pourrait entrer
  axesStamp(f, tr, tr("fx-zenb-st", "axis from 6,000 km"));
  return f;
}

export const ZEN_FIGS = { svFxZen: figZen, svFigZenBox: figZenBox, svFigZenHour: figZenHour };
