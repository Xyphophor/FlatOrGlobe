// epic40/UC02 (2026-11-29) : la section « sans le modèle de référence » de mag. L'axe du dipôle ajusté sur les seules
// inclinaisons mesurées (MAG_OBS_FIT.pole, scripts/fit_mag_obs.mjs), latitudes et longitudes prises comme angles, aucun
// IGRF ; les deux plats reçoivent le même pôle libre et leur profondeur. Nombres : obs-logic.js (analysePole) ; ici on
// dessine (boîtes, même convention que la section des observatoires) et on remplit le texte (span[data-pole]).
import { FIG } from "../../core/fig.js";
import { MAG_OBS } from "../../data/presets/mag-obs.js";
import { MAG_OBS_FIT } from "../../data/presets/mag-obs-fit.js";
import { analysePole, obsFromPreset, dipolePole } from "./obs-logic.js";
import { magSgn } from "./shared.js";

const M = ["globe", "flat1", "flat2"];
let _a = null;
/** L'analyse des trois modèles à pôle libre (mémoïsée). */
export function poleAnalysis() { return (_a ??= analysePole(obsFromPreset(MAG_OBS), MAG_OBS_FIT.pole)); }

const D2R = Math.PI / 180;
const gc = (a, b) => Math.acos(Math.min(1, Math.sin(a.lat * D2R) * Math.sin(b.lat * D2R) + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.cos((a.lon - b.lon) * D2R))) / D2R;
const fmt = (lang, x, d = 0) => x.toLocaleString(lang === "fr" ? "fr-FR" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/^-/, "−");
const sg = (lang, x, d = 1) => (x < 0 ? "−" : "+") + fmt(lang, Math.abs(x), d);
const pos = (lang, p) => `${fmt(lang, Math.abs(p.lat), 1)}° ${p.lat >= 0 ? "N" : "S"} ${fmt(lang, Math.abs(p.lon), 1)}° ${p.lon >= 0 ? "E" : lang === "fr" ? "O" : "W"}`;

/** Les nombres du texte. */
export function poleValues(lang) {
  const A = poleAnalysis(), P = MAG_OBS_FIT.pole, ig = dipolePole(2010), v = { n: fmt(lang, A.globe.rows.length), igrf: pos(lang, ig) };
  for (const m of M) {
    const s = A[m].stats;
    Object.assign(v, { [`${m}Pole`]: pos(lang, P[m]), [`${m}Rms`]: fmt(lang, P[m].rms, 1), [`${m}Med`]: sg(lang, s.med), [`${m}W5`]: fmt(lang, 100 * s.within5),
      [`${m}N`]: sg(lang, A[m].north), [`${m}S`]: sg(lang, A[m].south), [`${m}Fw10`]: fmt(lang, 100 * A[m].statsF.within10), [`${m}Off`]: fmt(lang, gc(P[m], ig), 1),
      [`${m}Q`]: `${sg(lang, s.q1)} … ${sg(lang, s.q3)}` });
    if (P[m].depth != null) v[`${m}Depth`] = fmt(lang, P[m].depth);
  }
  return v;
}

/** Les trois boîtes des résidus de I. */
export function drawPoleBox(host, t) {
  if (!host) return;
  const A = poleAnalysis(), C = FIG.C, rowH = 38, topY = 40, VMIN = -70, VMAX = 70;
  const lastY = topY + (M.length - 1) * rowH, gridBottom = lastY + 22, tickY = gridBottom + 16, H = tickY + 30;
  const f = FIG.make({ w: 380, h: H, alt: t("pole-box-alt").replace("{n}", A.globe.rows.length) });
  const X0 = 132, X1 = 356, bx = (v) => Math.max(X0 - 4, Math.min(X1 + 4, X0 + ((v - VMIN) / (VMAX - VMIN)) * (X1 - X0)));
  for (const v of [-60, -30, 0, 30, 60]) { if (v) f.dash(bx(v), 22, bx(v), gridBottom, { c: "#e7e3da", dash: "3 3" }); f.note(bx(v), tickY, (v ? magSgn(v) : "0") + "°", { anchor: "middle" }); }
  f.line(bx(0), 18, bx(0), gridBottom + 4, { c: C.globe, w: 1.4 });
  M.forEach((m, i) => {
    const y = topY + i * rowH, s = A[m].stats, col = m === "globe" ? C.globe : C.flat;
    f.note(X0 - 8, y - 1, t(`pole-m-${m}`), { anchor: "end", c: col });
    f.note(X0 - 8, y + 10, t(`pole-p-${m}`), { anchor: "end", size: 9 });
    f.line(bx(s.lo), y, bx(s.q1), y, { c: col, w: 1.2 }); f.line(bx(s.q3), y, bx(s.hi), y, { c: col, w: 1.2 });
    f.line(bx(s.lo), y - 6, bx(s.lo), y + 6, { c: col, w: 1.2 }); f.line(bx(s.hi), y - 6, bx(s.hi), y + 6, { c: col, w: 1.2 });
    f.path(`M${bx(s.q1)} ${y - 9} H${bx(s.q3)} V${y + 9} H${bx(s.q1)} Z`, { c: col, w: m === "globe" ? 2 : 1.4 });
    f.line(bx(s.med), y - 9, bx(s.med), y + 9, { c: col, w: 2.6 });
    for (const o of s.out) f.dot(bx(o), y, { r: 2, c: col });
    const past = s.out.filter((o) => o > VMAX).length, below = s.out.filter((o) => o < VMIN).length;
    if (past) f.note(X1 + 8, y + 4, `+${past}`, { c: col, size: 9 });
    if (below) f.note(X0 - 4, y + 22, `${below}←`, { c: col, size: 9, anchor: "end" });
  });
  f.note(4, H - 6, t("obs-boxI-axis"));
  f.notToScale(t("obs-stamp").replace("{n}", A.globe.rows.length));
  f.mountIn(host);
}

/** Le tableau. */
export function fillPoleTable(tb, t, lang) {
  if (!tb) return;
  const v = poleValues(lang);
  tb.innerHTML = M.map((m) => `<tr><td>${t(`pole-m-${m}`)}</td><td>${t(`pole-p-${m}`)}${v[`${m}Depth`] ? ` (${v[`${m}Depth`]} km)` : ""}</td><td>${v[`${m}Pole`]}</td>` +
    `<td class="num"><b>${v[`${m}Med`]}°</b></td><td class="num">${v[`${m}Q`]}°</td><td class="num">${v[`${m}W5`]} %</td><td class="num">${v[`${m}N`]}° / ${v[`${m}S`]}°</td><td class="num">${v[`${m}Fw10`]} %</td></tr>`).join("");
}

/** Monte la section : nombres, figure, tableau. */
export function mountPoleSection(container, t, lang) {
  const v = poleValues(lang);
  for (const el of container.querySelectorAll("[data-pole]")) el.textContent = v[el.dataset.pole] ?? "?";
  drawPoleBox(container.querySelector("#magPoleBox"), t);
  fillPoleTable(container.querySelector("#magPoleRows"), t, lang);
}
