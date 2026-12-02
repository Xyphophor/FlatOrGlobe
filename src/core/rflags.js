// Les trois drapeaux « où le rayon pourrait entrer » d'un calcul de rayon (registre src/data/radius-flags.js, textes
// src/i18n/<langue>/rflags.json ; propriétaire, 2026-11-29 : « trop lourd en texte, un code couleur/symbole ; l'encadré
// passe en vert si c'est un check »). Un drapeau = une lettre et un symbole :
//   k réfraction, d distances, m autres entrées (modèle) ;
//   ○ ne bascule pas (couleur de l'encadré), ◐ le rayon entre un peu (réduction au niveau de la mer, orange),
//   ● bascule (rouge) ; un calcul dont un drapeau bascule est une validation et son encadré passe en vert.
// Sous le titre de la section, chaque marque porte aussi son état en clair (propriétaire, 2026-11-29 : « en en-tête des
// sections, du texte en plus de la légende ») ; les figures et les animations gardent les seules marques. Le détail de chaque
// drapeau est dans l'infobulle (title), la légende dans celle de l'encadré.
// Formes : rfHtml (sous le titre de la section, prose.js), rfMarks + drawMarks / figMarks (une ligne dans l'encadré
// d'ajustement, fitbox.js), drawFlagBox / figFlagBox (l'encadré seul, là où il n'y a pas d'ajustement).
import { RADIUS_FLAGS, NO_GLOBE, flips, flagClass } from "../data/radius-flags.js";
import { makeT } from "./i18n.js";

export const RF_WARN = "#b45309", RF_FLIP = "#b91c1c", RF_CHECK = "#15803d";
export const RF_SYM = { refr: "k", dist: "d", other: "m" };
export const RF_GLYPH = { ok: "○", warn: "◐", flip: "●" };
const lang0 = () => (typeof document !== "undefined" && document.documentElement?.lang) || "en";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const WHICH = ["refr", "dist", "other"];

/** Les drapeaux d'un calcul (clé "<onglet>/<section>"), ou null. */
export const rfFlags = (id) => RADIUS_FLAGS[id] ?? null;
/** La couleur de l'encadré : vert pour une validation, sinon celle de la figure. */
export const rfBoxCol = (id, col) => (id && rfFlags(id) && flagClass(rfFlags(id)) === "check" ? RF_CHECK : col);
export const rfColor = (state, col) => (state === "flip" ? RF_FLIP : state === "warn" ? RF_WARN : col);

/** Les trois marques : { w, sym, glyph, state, label (état court), note (détail) }. */
export function rfMarks(id, lang = lang0()) {
  const f = rfFlags(id); if (!f) return [];
  const t = makeT(lang, "rflags");
  return WHICH.map((w) => {
    const flip = flips(w, f[w]), state = flip ? "flip" : w === "dist" && f[w] === "reduced" ? "warn" : "ok";
    return { w, sym: RF_SYM[w], glyph: RF_GLYPH[state], state, label: t(`s-${w}-${f[w]}`).replace("{size}", f.size ?? ""), note: t(`${id}.${w}`) };
  });
}
/** La légende en une ligne (infobulles). */
export const rfLegend = (lang = lang0()) => makeT(lang, "rflags")("legend");

/**
 * Le globe retiré (epic40, src/data/radius-flags.js NO_GLOBE) : { kind: "done"|"none", text (court), note (détail), fit
 * (ligne de l'encadré d'ajustement, ou null) }, ou null quand la section n'en a pas.
 */
export function ngOf(id, lang = lang0()) {
  const kind = NO_GLOBE[id]; if (!kind) return null;
  const t = makeT(lang, "rflags"), opt = (k) => { const v = t(k); return v && v !== k ? v : null; };
  return { kind, text: t(`ng.${id}`), note: opt(`ng.${id}.note`), fit: kind === "done" ? opt(`ng.${id}.fit`) : null };
}
function ngHtml(id, lang) {
  const n = ngOf(id, lang); if (!n) return "";
  const t = makeT(lang, "rflags");
  return `<span class="rf-ng rf-ng-${n.kind}"${n.note ? ` title="${esc(n.note)}"` : ""}><b>${esc(t(`ng-head-${n.kind}`))}</b> ${esc(n.text)}</span>`;
}

/** L'encadré de la page (HTML), ou "" quand la section n'a ni drapeaux ni « sans le globe ». */
export function rfHtml(tab, k, lang = lang0()) {
  const id = `${tab}/${k}`, f = rfFlags(id), ng = ngHtml(id, lang); if (!f && !ng) return "";
  const t = makeT(lang, "rflags");
  if (!f) return `<aside class="rflags rf-ngonly" aria-label="${esc(t("ng-aria"))}">${ng}</aside>`;
  const cls = flagClass(f);
  const chips = rfMarks(id, lang).map((m) => `<span class="rf-chip rf-${m.state}" title="${esc(`${m.label}. ${m.note}`)}"><b>${m.sym}</b> ${m.glyph} <span class="rf-t">${esc(m.label)}</span></span>`).join("");
  return `<aside class="rflags rf-${cls}" title="${esc(`${t("head")}. ${rfLegend(lang)}`)}" aria-label="${esc(t("head"))}">${chips}<span class="rf-v">${esc(t(`verdict-${cls}`))}</span>${ng}</aside>`;
}

// largeur d'une marque « k ○ » en unités de taille de police (lettre, espace fine, symbole, intervalle)
const MARK_EM = 2.3;
export const marksWidth = (n, size) => n * MARK_EM * size;

/** Une ligne de marques sur un canvas, à partir de (x, y) (ligne de base). */
export function drawMarks(ctx, x, y, marks, size, col) {
  ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  marks.forEach((m, i) => {
    const xx = x + i * MARK_EM * size;
    ctx.font = `700 ${size}px system-ui, sans-serif`; ctx.fillStyle = col; ctx.fillText(m.sym, xx, y);
    ctx.font = `${size}px system-ui, sans-serif`; ctx.fillStyle = rfColor(m.state, col); ctx.fillText(m.glyph, xx + size * 0.9, y);
  });
  ctx.restore();
}
/** La même ligne dans une figure FIG (SVG). */
export function figMarks(f, x, y, marks, size, col) {
  marks.forEach((m, i) => {
    const xx = x + i * MARK_EM * size;
    f.note(xx, y, m.sym, { size, c: col })?.setAttribute?.("font-weight", "700");
    f.note(xx + size * 0.9, y, m.glyph, { size, c: rfColor(m.state, col) });
  });
}

/** L'encadré seul sur un canvas : (x, y) coin haut gauche (haut droit si o.align = "right", bas si o.valign = "bottom"). */
export function drawFlagBox(ctx, x, y, o) {
  const M = rfMarks(o.flags, o.lang), size = o.size ?? 11, pad = size * 0.5, col = rfBoxCol(o.flags, o.col ?? "#1d4ed8");
  const w = marksWidth(M.length, size) + 2 * pad - size * 0.4, h = size * 1.2 + 2 * pad;
  const x0 = o.align === "right" ? x - w : x; if (o.valign === "bottom") y -= h;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y, w, h); ctx.fillStyle = o.fill ?? "rgba(253,253,252,.94)"; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
  drawMarks(ctx, x0 + pad, y + pad + size * 0.95, M, size, col);
  return { w, h };
}
/** L'encadré seul dans une figure FIG (SVG) ; agrandit la figure s'il le faut. */
export function figFlagBox(f, x, y, o) {
  const M = rfMarks(o.flags, o.lang), size = o.size ?? 10.5, pad = size * 0.5, col = rfBoxCol(o.flags, o.col ?? "#1d4ed8");
  const w = marksWidth(M.length, size) + 2 * pad - size * 0.4, h = size * 1.2 + 2 * pad;
  const x0 = o.align === "right" ? x - w : x; if (o.valign === "bottom") y -= h;
  f.path(`M${x0} ${y}H${x0 + w}V${y + h}H${x0}Z`, { c: col, w: 1.2, fill: o.fill ?? "#fdfdfc" });
  figMarks(f, x0 + pad, y + pad + size * 0.95, M, size, col);
  f.grow?.(y + h + 4);
  return { w, h };
}
