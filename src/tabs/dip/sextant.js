// Le sextant et le dip (2026-12-03, propriétaire : « une mention qui parle du sextant avec un schéma (une carte) et plus de
// sources empiriques »). Comment un sextant lit un angle (double réflexion), pourquoi toute hauteur prise sur l'horizon de
// mer est corrigée du dip, et deux mesures directes du dip : Huddart (Phil. Trans. 1797), la somme des hauteurs méridiennes
// du Soleil prises sur l'horizon nord et l'horizon sud, et un géomètre au théodolite (The Maine Surveyor, 2019).
import { FIG } from "../../core/fig.js";
import { stamp } from "../../core/formfigs.js";
import { DIP_SEXTANT } from "../../data/presets/dip-sextant.js";

const C = FIG.C, R_KM = 6371, K = 0.13;
/** Dip géométrique (minutes d'arc) pour un œil à h m sur une sphère de rayon R (km), rayon effectif R/(1−k). */
export const dipArcmin = (h, k = 0, R = R_KM) => (Math.acos((R * 1000) / (1 - k) / ((R * 1000) / (1 - k) + h)) * 180 / Math.PI) * 60;
/** La table des almanachs : 1,76′ √h (h en m). */
export const almanacDip = (h) => 1.76 * Math.sqrt(h);
/** k que donne un dip mesuré δ (′) à la hauteur h : δ² = 2h(1−k)/R. */
export const kFromDip = (d, h, R = R_KM) => 1 - ((d / 60) * Math.PI / 180) ** 2 * (R * 1000) / (2 * h);
const dms = (m) => { const s = Math.round(m * 60), mm = Math.floor(s / 60); return `${mm}′${String(s % 60).padStart(2, "0")}″`; };

// Les deux mesures viennent du jeu de données dip-sextant (fog build dip-sextant, data/dip/sextant/) : Huddart 1797 (ses
// distances, ses corrections, sa somme imprimée recontrôlée par le build) et le théodolite du Maine (2019), en secondes d'arc.
export const HUDDART = DIP_SEXTANT.huddart, MAINE = DIP_SEXTANT.maine;
/** Le dip de Huddart : la somme réduite des deux distances moins 180°, divisée par deux (minutes d'arc). */
export function huddartDip() {
  const H = HUDDART;
  return { sum: H.sum / 3600, twoD: H.twoD / 60, D: H.D / 60 };
}

export function sextantValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const hd = huddartDip(), md = MAINE.dip / 60;
  return { sxHudD: dms(hd.D), sxHud2D: dms(hd.twoD), sxHudH: nf((hd.D / 1.76) ** 2, 0),
    sxMeH: nf(MAINE.eye, 3), sxMeD: dms(md), sxMeSd: nf(MAINE.sd), sxMeN: nf(MAINE.n), sxMeAlm: dms(almanacDip(MAINE.eye)), sxMeGeo: dms(dipArcmin(MAINE.eye)), sxMeK13: dms(dipArcmin(MAINE.eye, K)),
    sxMeK: nf(kFromDip(md, MAINE.eye), 2), sxMePct: nf(100 * (1 - md / dipArcmin(MAINE.eye)), 0) };
}

/** Le sextant : double réflexion, et la hauteur lue sur l'horizon de mer, corrigée du dip. */
function figSextant(tr) {
  const f = FIG.make({ w: 400, h: 250, alt: tr("sx-alt", "Left: a sextant. Light from the Sun strikes the index mirror on the moving arm, goes to the half-silvered horizon mirror and into the telescope, where it is seen beside the horizon seen straight through; when the two meet, the arm has turned by half the angle between Sun and horizon, so the arc is engraved in double degrees. Right: an observer at height h above a curved sea. The sea horizon lies below the true horizontal by the dip D, so the angle measured from the sea horizon, Hs, is larger than the Sun's true altitude Ho by D") });
  // le sextant (gauche)
  const px = 110, py = 70, Rr = 110;
  f.path(`M${px - Rr * Math.sin(0.55)} ${py + Rr * Math.cos(0.55)} A${Rr} ${Rr} 0 0 0 ${px + Rr * Math.sin(0.55)} ${py + Rr * Math.cos(0.55)}`, { c: C.ink, w: 2.4 });
  f.line(px, py, px - Rr * Math.sin(0.55), py + Rr * Math.cos(0.55), { c: C.faint, w: 1.2 });
  f.line(px, py, px + Rr * Math.sin(0.55), py + Rr * Math.cos(0.55), { c: C.faint, w: 1.2 });
  const arm = 0.18; f.line(px, py, px + Rr * Math.sin(arm), py + Rr * Math.cos(arm) + 6, { c: C.ink, w: 2.4 });   // l'alidade
  f.line(px - 12 * Math.cos(0.5), py - 12 * Math.sin(0.5), px + 12 * Math.cos(0.5), py + 12 * Math.sin(0.5), { c: C.globe, w: 3.2 });   // miroir de l'alidade
  const hx = 52, hy = 110; f.line(hx - 9, hy - 9, hx + 9, hy + 9, { c: C.globe, w: 3.2 });   // petit miroir
  f.line(10, hy, hx, hy, { c: C.sea, w: 1.4 }); f.note(10, hy - 6, tr("sx-eye", "eye"), { size: 9 });
  f.line(hx, hy, 190, hy, { c: C.sea, w: 1.2, dash: "4 3" }); f.note(188, hy - 6, tr("sx-hz", "to the horizon"), { size: 9, anchor: "end", c: C.sea });
  f.line(px, py, hx, hy, { c: C.flat, w: 1.4 }); f.arrow(px + 70, py - 46, px + 4, py - 3, { c: C.flat, w: 1.4 }); f.note(px + 76, py - 34, tr("sx-sun", "from the Sun"), { size: 9, c: C.flat });
  f.note(px + 16, py + 6, tr("sx-im", "index mirror"), { size: 8.5, c: C.globe });
  f.note(hx - 4, hy + 22, tr("sx-hm", "horizon mirror"), { size: 8.5, c: C.globe, anchor: "middle" });
  f.note(px, py + Rr + 18, tr("sx-arc", "arc: the arm turns α, the sight turns 2α"), { size: 9, anchor: "middle" });
  // la hauteur et le dip (droite)
  const cx = 300, top = 120, Rs = 300;
  f.path(`M210 ${top + 60} A${Rs} ${Rs} 0 0 1 392 ${top + 64}`, { c: C.sea, w: 2 });
  const ox = 236, oy = top + 8;
  f.line(ox, oy, ox, top + 56, { c: C.ground, w: 2.4 }); f.seg(ox - 10, oy, ox - 10, top + 56, { label: "h", c: C.soft, side: -8 });
  f.dash(ox, oy, 396, oy, { c: C.faint }); f.note(396, oy - 4, tr("sx-true", "true horizontal"), { size: 8.5, anchor: "end" });
  f.line(ox, oy, 392, oy + 24, { c: C.sea, w: 1.4 }); f.note(392, oy + 38, tr("sx-sea", "sea horizon"), { size: 8.5, anchor: "end", c: C.sea });
  f.angle(ox, oy, 120, -8.7, 0, { label: "D", c: C.flat, pad: 10 });
  const sa = 32 * Math.PI / 180; f.line(ox, oy, ox + 150 * Math.cos(sa), oy - 150 * Math.sin(sa), { c: C.flat, w: 1.4 }); f.dot(ox + 150 * Math.cos(sa), oy - 150 * Math.sin(sa), { r: 6, c: "#f59e0b" });
  f.angle(ox, oy, 64, 0, 32, { label: "Ho", c: C.ink, pad: 12 });
  f.angle(ox, oy, 92, -8.7, 32, { label: "Hs", c: C.globe, pad: 12 });
  f.note(8, 244, "Ho = Hs − D · D = 1.76′ √h", { size: 10 });
  stamp(f, tr, tr("sx-st", "schematic; the dip enlarged"));
  return f;
}

/** Huddart : les distances du Soleil aux horizons sud et nord à midi ; leur somme dépasse 180° de deux dips. */
function figHuddart(tr, v) {
  const f = FIG.make({ w: 380, h: 220, alt: tr("hd-alt", "An observer on a ship at noon, the Sun near the zenith. With a sextant he measures the Sun's height above the south horizon and above the north horizon. Each horizon lies below the true horizontal by the dip D, on both sides, so the two angles add up to 180 degrees plus twice the dip. On a flat plane both horizons would be at eye level and the sum would be 180 degrees") });
  const ox = 190, oy = 130, L = 160;
  f.path(`M10 ${oy + 46} Q190 ${oy + 20} 370 ${oy + 46}`, { c: C.sea, w: 2 });
  f.line(ox, oy, ox, oy + 30, { c: C.ground, w: 2.4 });
  f.dash(ox - L, oy, ox + L, oy, { c: C.faint });
  f.line(ox, oy, ox - L, oy + 20, { c: C.sea, w: 1.4 }); f.line(ox, oy, ox + L, oy + 20, { c: C.sea, w: 1.4 });
  f.note(ox - L, oy + 34, tr("hd-n", "north horizon"), { size: 9, c: C.sea }); f.note(ox + L, oy + 34, tr("hd-s", "south horizon"), { size: 9, c: C.sea, anchor: "end" });
  const sa = 78.6 * Math.PI / 180, S = [ox + 110 * Math.cos(sa), oy - 110 * Math.sin(sa)];
  f.line(ox, oy, ...S, { c: C.flat, w: 1.4 }); f.dot(...S, { r: 6, c: "#f59e0b" });
  f.angle(ox, oy, 46, 78.6, 187.1, { label: "α_N", c: C.globe, pad: 10 });
  f.angle(ox, oy, 72, -7.1, 78.6, { label: "α_S", c: C.ink, pad: 12 });
  f.angle(ox, oy, 140, -7.1, 0, { label: "D", c: C.flat, pad: 8 }); f.angle(ox, oy, 140, 180, 187.1, { label: "D", c: C.flat, pad: 8 });
  f.note(8, 196, `α_S + α_N = 180° + 2D · Huddart: 2D = ${v.sxHud2D}`, { size: 10 });
  f.note(8, 212, tr("hd-flat", "on a plane both horizons would sit at eye level: α_S + α_N = 180°"), { size: 9, c: C.flat });
  stamp(f, tr, tr("hd-st", "schematic; the dip enlarged"));
  return f;
}

export const SEXTANT_FIGS = { dipFxSextant: figSextant, dipFxHuddart: figHuddart };
