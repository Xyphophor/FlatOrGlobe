// Section « R1, R2, R3 sur de vrais enregistrements » de l'onglet seis (epic40/UC05, 2026-11-29, `fog build seis-orbit`) :
// l'onde de Rayleigh par le petit arc, par le grand arc et après un tour, pointée sur l'enveloppe longue période de chaque
// station, sans table de temps ; l'angle à la source tiré des trois heures seules, Δ = 180°·(1 − (R2 − R1)/(R3 − R1)), face
// au grand cercle des coordonnées ; et l'écho du bord d'un disque plat (vitesse par séisme et centre de carte ajustés).
// Nombres : le pré-calcul ; ici on ne fait que dessiner.
import { setupCanvas } from "../../core/canvas.js";
import { SEIS_ORBIT } from "../../data/presets/seis-orbit.js";

const INK = "#151a21", SOFT = "#5b6470", TEAL = "#0f766e", AMBER = "#b45309";
const QCOL = { sumatra2004: "#7c3aed", nias2005: "#0f766e", maule2010: "#be185d", tohoku2011: "#1d4ed8", illapel2015: "#b45309" };
const fs = (px, w = "") => `${w}${px}px system-ui, sans-serif`;
const num = (lang, x, d = 0) => x.toLocaleString(lang === "fr" ? "fr-FR" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/^-/, "−");
// une ligne : [séisme, station, lat, lon, R1, R2, R3, R4, Δ horloges, Δ coordonnées, écho (meilleure carte), écho (pôle Nord)]
const R = SEIS_ORBIT.recs.map(([q, sta, lat, lon, r1, r2, r3, r4, dc, dg, echo, echoP]) => ({ q, sta, lat, lon, r1, r2, r3, r4, dc, dg, echo, echoP }));
const LEAD = 600;   // s : la fenêtre commence 10 min avant l'heure d'origine de l'ISC
const vFlat = Object.fromEntries(SEIS_ORBIT.quakes.map((q) => [q.key, q.vFlat])), vPole = Object.fromEntries(SEIS_ORBIT.quakes.map((q) => [q.key, q.vPole]));
/** Résidus de R2 − R1 (min) : globe (rien d'ajusté), plat sur la meilleure carte, plat sur la carte du pôle Nord. */
export const orbResid = (r) => ({
  globe: ((r.r2 - r.r1) - (r.r3 - r.r1) * (1 - r.dg / 180)) / 60,
  flat: ((r.r2 - r.r1) - (r.echo / vFlat[r.q]) * 3600) / 60,
  pole: ((r.r2 - r.r1) - (r.echoP / vPole[r.q]) * 3600) / 60,
});

/** Les nombres de la prose (span.cv[data-orb]), calculés depuis le pré-calcul. */
export function orbValues(lang) {
  const lap = SEIS_ORBIT.lap, h = Math.floor(lap / 3600), m = Math.round((lap - 3600 * h) / 60);
  const bad = R.filter((r) => Math.abs(r.dc - r.dg) > 10), edge = bad.filter((r) => r.dg < 30 || r.dg > 150).length;
  const nAll = R.length + SEIS_ORBIT.missing.length;
  return {
    n: num(lang, R.length), all: num(lang, nAll), aside: num(lang, SEIS_ORBIT.missing.length), nq: num(lang, SEIS_ORBIT.quakes.length),
    lap: lang === "fr" ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h ${m} min`, lapsd: num(lang, SEIS_ORBIT.lapSD / 60, 1),
    med: num(lang, SEIS_ORBIT.dc.med, 1), w5: num(lang, 100 * SEIS_ORBIT.dc.within5), w10: num(lang, 100 * SEIS_ORBIT.dc.within10),
    bad: num(lang, bad.length), edge: num(lang, edge),
    gmed: num(lang, SEIS_ORBIT.med.globe, 1), fmed: num(lang, SEIS_ORBIT.med.flat, 1), pmed: num(lang, SEIS_ORBIT.med.pole, 1),
    grms: num(lang, SEIS_ORBIT.rms.globe, 1), frms: num(lang, SEIS_ORBIT.rms.flat, 1), prms: num(lang, SEIS_ORBIT.rms.pole, 1),
    best: `${num(lang, Math.abs(SEIS_ORBIT.best[0]))}° ${SEIS_ORBIT.best[0] >= 0 ? "N" : "S"} ${num(lang, Math.abs(SEIS_ORBIT.best[1]))}° ${SEIS_ORBIT.best[1] >= 0 ? "E" : lang === "fr" ? "O" : "W"}`,
  };
}

/** La ligne de lecture sous le titre des figures. */
export function fillOrbRead(el, t, lang) {
  if (!el) return;
  const v = orbValues(lang);
  el.innerHTML = `<span>${t("orb-read-n", "{n} records, {q} earthquakes", { n: v.n, q: v.nq })}</span>` +
    `<span>${t("orb-read-lap", "one lap: {l}", { l: v.lap })}</span>` +
    `<span class="g">${t("orb-read-g", "Δ from the clocks − great circle: {m}° (median)", { m: v.med })}</span>` +
    `<span class="f">${t("orb-read-f", "flat rim echo misses R2 by {f} min (median), the globe by {g}", { f: v.fmed, g: v.gmed })}</span>`;
}

/** Les enveloppes de Tōhoku à huit stations, de la plus proche à la plus lointaine, avec R1, R2, R3, R4. */
export function drawOrbEnv(cv, t, lang) {
  const { ctx, W, H } = setupCanvas(cv); if (!W) return;
  ctx.fillStyle = "#fdfdfc"; ctx.fillRect(0, 0, W, H);
  const narrow = W < 500, pl = narrow ? 8 : 112, pr = narrow ? 8 : 14, top = 30, bot = 34;
  const rows = R.filter((r) => SEIS_ORBIT.env[`${r.q}/${r.sta}`]).sort((a, b) => a.dg - b.dg);
  const hrs = SEIS_ORBIT.hours, X = (s) => pl + ((s - LEAD) / 3600 / (hrs - LEAD / 3600)) * (W - pl - pr);
  const rh = (H - top - bot) / rows.length, step = SEIS_ORBIT.envStep;
  // échelle logarithmique : 1 = le pic de R1, jusqu'à 1/300
  const LMIN = Math.log10(1 / 300), Y = (y0, v) => y0 + rh - 3 - ((Math.log10(Math.max(v, 1 / 300)) - LMIN) / -LMIN) * (rh - 6);
  ctx.font = fs(9.5); ctx.fillStyle = SOFT; ctx.textAlign = "center";
  for (let h = 0; h <= Math.floor(hrs - LEAD / 3600); h++) {
    const x = X(LEAD + h * 3600); ctx.strokeStyle = "#e3e7ec"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, top - 4); ctx.lineTo(x, H - bot); ctx.stroke();
    ctx.fillText(`${h} h`, x, H - bot + 13);
  }
  ctx.fillText(t("orb-env-x", "hours after the earthquake (ISC origin time; used for nothing else)"), (pl + W - pr) / 2, H - bot + 27);
  const MK = [["r1", "R1", TEAL], ["r2", "R2", "#be185d"], ["r3", "R3", TEAL], ["r4", "R4", "#be185d"]];
  rows.forEach((r, i) => {
    const y0 = top + i * rh, e = SEIS_ORBIT.env[`${r.q}/${r.sta}`];
    ctx.beginPath(); e.forEach((v, k) => { const x = X(k * step), y = Y(y0, v); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
    for (const [k, lab, col] of MK) {
      const x = X(r[k]); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y0 + 2); ctx.lineTo(x, y0 + rh - 2); ctx.stroke();
      if (i === 0) { ctx.font = fs(10, "700 "); ctx.fillStyle = col; ctx.textAlign = "center"; ctx.fillText(lab, x, top - 8); }
    }
    ctx.font = fs(narrow ? 9.5 : 10.5, "600 "); ctx.fillStyle = INK; ctx.textAlign = "left";
    const lab = t("orb-env-row", "{s} · clocks {c}° · map {g}°", { s: r.sta, c: num(lang, r.dc), g: num(lang, r.dg) });
    if (narrow) ctx.fillText(lab, pl + 2, y0 + 10); else { ctx.fillText(r.sta, 8, y0 + rh / 2 - 2); ctx.font = fs(9.5); ctx.fillStyle = SOFT;
      ctx.fillText(t("orb-env-d", "{c}° by the clocks", { c: num(lang, r.dc) }), 8, y0 + rh / 2 + 10); ctx.fillText(t("orb-env-g", "{g}° great circle", { g: num(lang, r.dg) }), 8, y0 + rh / 2 + 21); }
  });
  ctx.font = fs(9.5); ctx.fillStyle = SOFT; ctx.textAlign = "right";
  ctx.fillText(t("orb-env-scale", "envelope, 100–200 s, log scale, R1 = 1"), W - pr, 12);
}

/** En haut : Δ des horloges contre Δ des coordonnées ; en bas : le résidu de R2 − R1, globe et disque plat. */
export function drawOrbDelta(cv, t, lang) {
  const { ctx, W, H } = setupCanvas(cv); if (!W) return;
  ctx.fillStyle = "#fdfdfc"; ctx.fillRect(0, 0, W, H);
  const narrow = W < 500, pl = narrow ? 34 : 50, pr = 14, top = 30;
  const hA = Math.round((H - top) * 0.6), y1 = top + hA, side = Math.min(W - pl - pr, hA);
  const X = (d) => pl + (d / 180) * side, Y = (d) => y1 - (d / 180) * hA;
  // la légende des séismes
  ctx.textAlign = "left"; ctx.font = fs(narrow ? 9.5 : 10, "600 "); let x = pl, yy = 12;
  for (const q of SEIS_ORBIT.quakes) { const w = ctx.measureText(q.name).width + 24; if (x + w > W - 4) { x = pl; yy += 13; } ctx.fillStyle = QCOL[q.key]; ctx.beginPath(); ctx.arc(x + 4, yy - 4, 4, 0, 7); ctx.fill(); ctx.fillText(q.name, x + 11, yy); x += w + 6; }
  ctx.strokeStyle = "#e3e7ec"; ctx.lineWidth = 1;
  for (const d of [0, 45, 90, 135, 180]) { ctx.beginPath(); ctx.moveTo(X(d), Y(0)); ctx.lineTo(X(d), Y(180)); ctx.moveTo(X(0), Y(d)); ctx.lineTo(X(180), Y(d)); ctx.stroke(); }
  ctx.strokeStyle = TEAL; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(180), Y(180)); ctx.stroke(); ctx.setLineDash([]);
  for (const r of R) { ctx.beginPath(); ctx.arc(X(r.dg), Y(r.dc), 2.8, 0, 7); ctx.fillStyle = QCOL[r.q]; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1; }
  ctx.font = fs(9.5); ctx.fillStyle = SOFT; ctx.textAlign = "center";
  for (const d of [0, 90, 180]) ctx.fillText(`${d}°`, X(d), y1 + 12);
  ctx.fillText(t("orb-d-x", "Δ, great circle from the coordinates (angles)"), X(90), y1 + 25);
  ctx.textAlign = "right"; for (const d of [0, 90, 180]) ctx.fillText(`${d}°`, pl - 4, Y(d) + 3);
  ctx.save(); ctx.translate(narrow ? 10 : 14, Y(90)); ctx.rotate(-Math.PI / 2); ctx.textAlign = "center"; ctx.fillText(t("orb-d-y", "Δ from the clocks alone"), 0, 0); ctx.restore();
  const v = orbValues(lang);
  if (!narrow && side < W - pl - pr - 150) {
    const tx = X(180) + 18; ctx.textAlign = "left"; ctx.font = fs(11, "700 "); ctx.fillStyle = TEAL;
    ctx.fillText(t("orb-d-k1", "{m}° median", { m: v.med }), tx, top + 20); ctx.font = fs(10); ctx.fillStyle = SOFT;
    ctx.fillText(t("orb-d-k2", "{w}% within 5°", { w: v.w5 }), tx, top + 35); ctx.fillText(t("orb-d-k3", "dashed: equal", {}), tx, top + 50);
  }
  // les résidus de R2 − R1
  const rows = [["globe", t("orb-r-g", "globe, nothing fitted"), TEAL, v.gmed], ["flat", t("orb-r-f", "flat: rim echo, best map"), AMBER, v.fmed], ["pole", t("orb-r-p", "flat: rim echo, North Pole map"), AMBER, v.pmed]];
  const t0 = y1 + 40, rh = (H - t0 - 30) / rows.length, lim = 60, pl2 = narrow ? 8 : 190, XR = (m) => pl2 + ((Math.max(-lim, Math.min(lim, m)) + lim) / (2 * lim)) * (W - pl2 - pr);
  ctx.strokeStyle = "rgba(21,26,33,.4)"; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(XR(0), t0 - 2); ctx.lineTo(XR(0), t0 + rows.length * rh + 2); ctx.stroke(); ctx.setLineDash([]);
  rows.forEach(([k, name, col, med], ri) => {
    const y = t0 + ri * rh + rh / 2;
    ctx.strokeStyle = "#e3e7ec"; ctx.beginPath(); ctx.moveTo(pl2, y); ctx.lineTo(W - pr, y); ctx.stroke();
    R.forEach((r, i) => { ctx.beginPath(); ctx.arc(XR(orbResid(r)[k]), y + (((i * 7) % 9) - 4) * Math.min(2.4, rh / 16), 2.4, 0, 7); ctx.fillStyle = QCOL[r.q]; ctx.globalAlpha = 0.7; ctx.fill(); ctx.globalAlpha = 1; });
    ctx.font = fs(narrow ? 9.5 : 10.5, "600 "); ctx.fillStyle = col; ctx.textAlign = narrow ? "left" : "right";
    const sub = t("orb-r-med", "median miss {m} min", { m: med });
    if (narrow) ctx.fillText(`${name} · ${sub}`, 8, y - rh / 2 + 10); else { ctx.fillText(name, pl2 - 8, y - 1); ctx.font = fs(9.5); ctx.fillText(sub, pl2 - 8, y + 11); }
  });
  ctx.font = fs(9.5); ctx.fillStyle = SOFT; ctx.textAlign = "center";
  for (const m of [-60, -30, 0, 30, 60]) { ctx.textAlign = m === -60 ? "left" : m === 60 ? "right" : "center"; ctx.fillText(`${m > 0 ? "+" : m < 0 ? "−" : ""}${Math.abs(m)}`, XR(m), H - 18); }
  ctx.textAlign = "center";
  ctx.fillText(t("orb-r-x", "R2 − R1 measured minus predicted, minutes"), (pl2 + W - pr) / 2, H - 5);
}
