// Quatre catalogues historiques contre Hipparcos (2026-12-03, propriétaire : « des mesures empiriques de la position des
// étoiles qui changent, avec une compilation de quelques constellations sur des almanachs ou des textes historiques ») :
// fog build star-hist. Le taux de précession mesuré, les constellations de Ptolémée à Hipparcos, les mouvements propres de
// Halley. Figures : FIG (SVG), dessinées au montage ; valeurs : histValues.
import { FIG } from "../../core/fig.js";
import { axesStamp, drawFormulaFigs as drawAll } from "../../core/formfigs.js";
import { STAR_HIST } from "../../data/presets/star-hist.js";

const C = FIG.C;
export const CAT_COL = { ptolemy: "#b45309", ulughbeg: "#7c3aed", tycho: "#0f766e", hevelius: "#1d4ed8" };
const NAMES = { ptolemy: "Ptolemy", ulughbeg: "Ulugh Beg", tycho: "Tycho", hevelius: "Hevelius" };
const poly = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
/** Précession générale en longitude de l'UAI 2006 (degrés, de J2000 à l'année) : Capitaine et al. 2003. */
export const pA = (year) => { const T = (year - 2000) / 100; return (5028.796195 * T + 1.1054348 * T * T + 0.00007964 * T ** 3) / 3600; };
const cat = (id) => STAR_HIST.cats.find((c) => c.id === id);

export function histValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const v = {};
  for (const c of STAR_HIST.cats) {
    const k = c.id.slice(0, 3);
    Object.assign(v, { [`h${k}N`]: nf(c.n), [`h${k}Dl`]: nf(c.dl, 2), [`h${k}Rate`]: nf(c.rate, 1), [`h${k}Iau`]: nf(c.iau, 2),
      [`h${k}Off`]: nf((c.dl - c.iau) * 60, 0), [`h${k}Sep`]: nf(c.sep, 1), [`h${k}Sdb`]: nf(c.sdb, 0), [`h${k}Ep`]: String(c.epoch) });
  }
  const T = cat("tycho"), H = cat("hevelius"), P = cat("ptolemy");
  const mv = (cid, i, j) => nf(cat(cid).movers[i][j], 0);
  Object.assign(v, { hIau: nf(STAR_HIST.iauRate, 2), hN: nf(STAR_HIST.cats.reduce((s, c) => s + c.n, 0)),
    hTyOffS: nf(Math.abs(T.dl - T.iau) * 60, 1), hHeOffS: nf(Math.abs(H.dl - H.iau) * 60, 1),
    hArcP: mv("ptolemy", 0, 0), hArcPm: mv("ptolemy", 0, 2), hSirP: mv("ptolemy", 1, 0), hSirPm: mv("ptolemy", 1, 2), hAldP: mv("ptolemy", 3, 0), hAldPm: mv("ptolemy", 3, 2),
    hProP: mv("ptolemy", 2, 0), hProPm: mv("ptolemy", 2, 2),
    hArcT: mv("tycho", 0, 0), hArcTm: mv("tycho", 0, 2), hSirT: mv("tycho", 1, 0), hSirTm: mv("tycho", 1, 2), hProT: mv("tycho", 2, 0), hProTm: mv("tycho", 2, 2),
    hArcH: mv("hevelius", 0, 0), hArcHm: mv("hevelius", 0, 2),
    hArcMu: nf(STAR_HIST.movers[0][2], 2), hPDeg: nf(P.dl, 1) });
  return v;
}

/** Δλ mesuré par catalogue contre l'âge, et la courbe de l'UAI. */
function figRate(tr, v) {
  const f = FIG.make({ w: 380, h: 250, alt: tr("hs-rt-alt", "For each of four historical catalogues, how far the stars' longitudes lie behind today's, against the catalogue's date: Ptolemy (AD 137) about 27 degrees, Ulugh Beg (1437) 7.7, Tycho Brahe (1601) 5.6, Hevelius (1661) 4.7; the points fall on the curve of the precession adopted by the IAU, Ptolemy's a degree above it") });
  const X0 = 40, X1 = 366, Y0 = 210, Y1 = 34, x = (y) => X0 + (y / 2000) * (X1 - X0), y = (d) => Y0 - (d / 30) * (Y0 - Y1);
  for (const d of [0, 10, 20, 30]) { f.dash(X0, y(d), X1, y(d), { c: "#e7e3da" }); f.note(X0 - 4, y(d) + 3, `${d}°`, { anchor: "end", size: 9 }); }
  for (const yr of [0, 500, 1000, 1500, 2000]) f.note(x(yr), Y0 + 13, `${yr}`, { anchor: "middle", size: 9 });
  const curve = []; for (let yr = 0; yr <= 2000; yr += 25) curve.push([x(yr), y(-pA(yr))]);
  f.path(poly(curve), { c: C.ink, w: 1.2 });
  f.note(x(40), y(12), tr("hs-rt-iau", "line: IAU 2006 precession, 50.3″ a year"), { size: 9 });
  STAR_HIST.cats.forEach((c, i) => {
    f.dot(x(c.epoch), y(c.dl), { r: 4, c: CAT_COL[c.id] });
    const off = Math.round((c.dl - c.iau) * 60), ly = 64 + i * 15;
    f.dot(206, ly - 3, { r: 3.5, c: CAT_COL[c.id] });
    f.note(214, ly, `${NAMES[c.id]} ${c.epoch}: ${c.rate.toFixed(1)}″/yr (${off > 0 ? "+" : off < 0 ? "−" : "±"}${Math.abs(off)}′)`, { size: 9, c: CAT_COL[c.id] });
  });
  f.note(206, 64 + 4 * 15, tr("hs-rt-off", "(′): off the IAU curve"), { size: 8.5 });
  f.note(X0, Y1 - 12, tr("hs-rt-y", "today's longitude minus the catalogue's"), { size: 9.5 });
  f.note(X1, Y0 + 28, tr("hs-rt-x", "date of the catalogue"), { size: 9.5, anchor: "end" });
  axesStamp(f, tr, tr("hs-rt-st", "means of 790 to 1,300 stars"));
  return f;
}

/** Quatre constellations, telles que chaque catalogue les donne, en longitude et latitude écliptiques brutes. */
function figShapes(tr) {
  const f = FIG.make({ w: 400, h: 400, alt: tr("hs-sh-alt", "Orion, the Great Bear, Cassiopeia and Leo drawn from the coordinates printed by Ptolemy, Ulugh Beg, Tycho Brahe and Hevelius and from Hipparcos for the year 2000. In each panel the five figures have the same shape and differ only by a slide in longitude, larger the older the catalogue") });
  const panels = [["ori", "Orion"], ["uma", tr("hs-sh-uma", "Great Bear")], ["cas", "Cassiopeia"], ["leo", tr("hs-sh-leo", "Leo")]];
  const W = 200, Hh = 186;
  panels.forEach(([id, name], k) => {
    const ox = (k % 2) * W, oy = 20 + Math.floor(k / 2) * Hh;
    const sets = [...STAR_HIST.cats.map((c) => [c.id, c.ast[id]]), ["hip", STAR_HIST.asterisms.find((a) => a[0] === id)[3]]];
    const lines = STAR_HIST.asterisms.find((a) => a[0] === id)[2];
    const all = sets.flatMap(([, p]) => p.filter(Boolean)), bm = all.reduce((s, p) => s + p[1], 0) / all.length, cb = Math.cos((bm * Math.PI) / 180);
    const lmin = Math.min(...all.map((p) => p[0])), lmax = Math.max(...all.map((p) => p[0])), bmin = Math.min(...all.map((p) => p[1])), bmax = Math.max(...all.map((p) => p[1]));
    const sc = Math.min((W - 24) / ((lmax - lmin) * cb), (Hh - 46) / (bmax - bmin));
    const cx = ox + W / 2, cy = oy + 18 + (Hh - 40) / 2, lm = (lmin + lmax) / 2, bc = (bmin + bmax) / 2;
    const X = (l) => cx - (l - lm) * cb * sc, Y = (b) => cy - (b - bc) * sc;   // l croissant vers la gauche, comme vu de la Terre
    f.note(ox + 8, oy + 10, name, { size: 10.5, c: C.ink });
    for (const [cid, pts] of sets) {
      const col = cid === "hip" ? C.ink : CAT_COL[cid];
      for (const [a, b] of lines) if (pts[a] && pts[b]) f.line(X(pts[a][0]), Y(pts[a][1]), X(pts[b][0]), Y(pts[b][1]), { c: col, w: cid === "hip" ? 1.4 : 1 });
      for (const p of pts) if (p) f.dot(X(p[0]), Y(p[1]), { r: 1.6, c: col });
    }
    f.note(ox + W - 6, oy + Hh - 14, `λ: ${Math.round(lmax)}° ← → ${Math.round(lmin)}°`, { size: 8.5, anchor: "end" });
  });
  let lx = 8;
  for (const [cid, lab] of [["ptolemy", "137"], ["ulughbeg", "1437"], ["tycho", "1601"], ["hevelius", "1661"], ["hip", "2000"]]) {
    f.dot(lx + 4, 392, { r: 3, c: cid === "hip" ? C.ink : CAT_COL[cid] }); f.note(lx + 10, 395, `${cid === "hip" ? "Hipparcos" : NAMES[cid]} ${lab}`, { size: 8.5, c: cid === "hip" ? C.ink : CAT_COL[cid] }); lx += cid === "ulughbeg" ? 92 : 78;
  }
  axesStamp(f, tr, tr("hs-sh-st", "ecliptic coordinates as printed; east to the left"));
  return f;
}

/** Le déplacement en latitude d'Arcturus, Sirius, Procyon et Aldébaran depuis chaque catalogue, contre le mouvement propre. */
function figPM(tr) {
  const f = FIG.make({ w: 400, h: 274, alt: tr("hs-pm-alt", "For Arcturus, Sirius, Procyon and Aldebaran, how far north of the star's present place each old catalogue puts it, once precession is taken out, against the catalogue's age; the straight line is the displacement the star's proper motion measured by Hipparcos predicts. Arcturus has moved more than a degree since Ptolemy, Sirius two thirds of a degree, Aldebaran hardly at all") });
  const W = 200, Hh = 116;
  STAR_HIST.movers.forEach(([, name], i) => {
    const ox = (i % 2) * W + 34, oy = 22 + Math.floor(i / 2) * (Hh + 10), w = W - 46, h = Hh - 30;
    const x = (age) => ox + (age / 1900) * w, y = (m) => oy + h - ((m + 20) / 100) * h;
    f.line(ox, oy + h, ox + w, oy + h, { c: C.faint, w: 1 }); f.line(ox, oy, ox, oy + h, { c: C.faint, w: 1 });
    for (const m of [0, 40, 80]) f.note(ox - 3, y(m) + 3, `${m}′`, { anchor: "end", size: 8 });
    for (const a of [0, 1000]) f.note(x(a), oy + h + 10, `${a}`, { anchor: "middle", size: 8 });
    f.dash(ox, y(0), ox + w, y(0), { c: "#e7e3da" });
    const P = cat("ptolemy"), rate = P.movers[i][2] / (2000 - P.epoch);   // ′ par an : le mouvement propre en latitude
    f.line(x(0), y(0), x(1900), y(rate * 1900), { c: C.ink, w: 1.2 });
    for (const c of STAR_HIST.cats) {
      const age = 2000 - c.epoch, m = c.movers[i][0];
      f.line(x(age), y(m - c.sdb), x(age), y(m + c.sdb), { c: CAT_COL[c.id], w: 1 });
      f.dot(x(age), y(m), { r: 2.8, c: CAT_COL[c.id] });
    }
    f.note(ox + 4, oy + 9, name, { size: 10, c: C.ink });
  });
  f.note(8, 254, tr("hs-pm-1", "how far north the old catalogue puts the star (′), against years before 2000"), { size: 9 });
  f.note(8, 266, tr("hs-pm-2", "line: what Hipparcos's proper motion predicts"), { size: 9 });
  axesStamp(f, tr, tr("hs-pm-st", "bars: each catalogue's own scatter"));
  return f;
}

export const HIST_FIGS = { starFigHistRate: figRate, starFigHistShape: figShapes, starFigHistPM: figPM };
export function drawHistFigs(root, tr, vals = {}) { return drawAll(root, HIST_FIGS, tr, vals, "star"); }
