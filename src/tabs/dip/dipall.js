// Tous les dips mesurés dans un graphe (2026-12-03, propriétaire : « le plus simple c'est de faire un graphe avec tous les
// horizon dip qu'on a, contrib + sourcé + la photo ») : le géomètre du Maine et Huddart (jeu dip-sextant), la photo de
// Caussols (dip-caussols, ses six décisions de mesure en fourchette) et les contributions publiées qui fournissent un
// crochet `dip` (src/tabs/contrib/<clé>/dip.js), sans les nommer ici. Échelles logarithmiques : dip contre hauteur de l'œil.
import { FIG } from "../../core/fig.js";
import { axesStamp } from "../../core/formfigs.js";
import { DIP_SEXTANT } from "../../data/presets/dip-sextant.js";
import { DIP_CAUS } from "../../data/presets/dip-caussols.js";
import { dipArcmin } from "./sextant.js";

const C = FIG.C, COL = { maine: "#0f766e", caus: "#7c3aed", contrib: "#1d4ed8", huddart: "#b45309" };
const poly = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");

/** Les points des sources du site (sans les contributions). */
export function ownDipPoints() {
  const M = DIP_SEXTANT.maine, cd = DIP_CAUS.fits.map((f) => f.dipArcmin);
  return [
    { id: "maine", h: M.eye, dip: M.dip / 60, lo: (M.dip - M.sd) / 60, hi: (M.dip + M.sd) / 60 },
    { id: "caus", h: DIP_CAUS.h, dip: DIP_CAUS.fits[0].dipArcmin, lo: Math.min(...cd), hi: Math.max(...cd) },
  ];
}

/** Les modules `dip` des contributions affichées qui en ont un. */
export async function loadContribDips() {
  const { CONTRIBUTIONS } = await import("../contrib/registry.js");
  return Promise.all(CONTRIBUTIONS.filter((c) => typeof c.dip === "function").map((c) => c.dip()));
}

export function figAll(tr, lang = "en", contrib = []) {
  const f = FIG.make({ w: 400, h: 300, alt: tr("da-alt", "Every dip of the horizon this site has, against the height of the eye, on logarithmic scales: a surveyor's theodolite in Maine at 22 metres, the author's photograph from Caussols at 1,210 metres, eleven readings from airliner windows between 400 and 8,300 metres, and Huddart's sextant measurement of 1797, whose height is not printed, as a horizontal line. All lie on or near the globe's curve, which rises as the square root of the height; a plane predicts no dip at any height") });
  const X0 = 46, X1 = 390, Y0 = 236, Y1 = 30, h0 = Math.log10(5), h1 = Math.log10(20000), d0 = Math.log10(2), d1 = Math.log10(400);
  const x = (h) => X0 + ((Math.log10(h) - h0) / (h1 - h0)) * (X1 - X0), y = (d) => Y0 - ((Math.log10(d) - d0) / (d1 - d0)) * (Y0 - Y1);
  for (const d of [2, 5, 10, 20, 60, 120, 240]) { f.dash(X0, y(d), X1, y(d), { c: "#ece8df" }); f.note(X0 - 4, y(d) + 3, d >= 60 ? `${d / 60}°` : `${d}′`, { anchor: "end", size: 9 }); }
  for (const h of [10, 100, 1000, 10000]) { f.line(x(h), Y0, x(h), Y0 + 4, { c: C.faint, w: 1 }); f.note(x(h), Y0 + 15, h >= 1000 ? `${h / 1000} km` : `${h} m`, { anchor: "middle", size: 9 }); }
  f.line(X0, Y0, X1, Y0, { c: C.faint, w: 1 }); f.line(X0, Y0, X0, Y1, { c: C.faint, w: 1 });
  const curve = (k) => { const P = []; for (let e = h0; e <= h1 + 1e-9; e += 0.05) P.push([x(10 ** e), y(dipArcmin(10 ** e, k))]); return P; };
  f.path(poly(curve(0)), { c: C.ink, w: 1.4 }); f.path(poly(curve(0.13)), { c: C.ink, w: 1, dash: "4 3" });
  f.note(x(60) + 6, y(dipArcmin(60)) + 16, tr("da-globe", "globe"), { size: 9, c: C.ink });
  // Huddart : un dip sans hauteur, une ligne
  const hd = DIP_SEXTANT.huddart.D / 60;
  f.line(X0, y(hd), X1, y(hd), { c: COL.huddart, w: 1.2, dash: "6 3" });
  f.note(X1, y(hd) + 12, tr("da-hud", "Huddart 1797, sextant at sea: 6′25″ (height not printed)"), { size: 8.5, c: COL.huddart, anchor: "end" });
  const pt = (p, col, r = 3.2) => { if (p.hi > p.lo) f.line(x(p.h), y(Math.max(p.lo, 2.1)), x(p.h), y(p.hi), { c: col, w: 1 }); f.dot(x(p.h), y(p.dip), { r, c: col }); };
  for (const m of contrib) for (const p of m.points()) pt(p, COL.contrib, 2.8);
  for (const p of ownDipPoints()) pt(p, COL[p.id], 4);
  // le plan : aucun dip, à toute hauteur (hors de l'axe logarithmique)
  f.line(X0, Y0 + 26, X1, Y0 + 26, { c: C.flat, w: 2 });
  f.note(X0, Y0 + 40, tr("da-plane", "plane: no dip at any height (0, off the logarithmic axis)"), { size: 9, c: C.flat });
  // légende
  const L = [[COL.maine, tr("da-maine", "theodolite, Maine 2019")], [COL.caus, tr("da-caus", "photo, Caussols 2026")], ...contrib.map((m) => [COL.contrib, m.label(lang)])];
  L.forEach(([c, s], i) => { f.dot(X0 + 10, Y1 + 6 + i * 13, { r: 3, c }); f.note(X0 + 18, Y1 + 9 + i * 13, s, { size: 8.5, c }); });
  f.note(X0 + 10, Y1 + 9 + L.length * 13, tr("da-curves", "solid: bare globe; dashed: with k = 0.13"), { size: 8.5 });
  f.note(X1, Y0 - 6, tr("da-x", "height of the eye above the horizon's ground"), { size: 8.5, anchor: "end" });
  axesStamp(f, tr, tr("da-st", "logarithmic axes; bars: each measurement's range"));
  return f;
}

/** Dessine le graphe dans son hôte une fois les contributions chargées. */
export function drawDipAll(root, tr, lang) {
  const host = root.querySelector("#dipFigAll");
  if (!host) return Promise.resolve();
  figAll(tr, lang, []).mountIn(host);   // tout de suite, sans les contributions ; puis avec elles
  return loadContribDips().then((mods) => { figAll(tr, lang, mods).mountIn(host); }).catch((e) => console.warn("[dip] contributions:", e.message));
}
