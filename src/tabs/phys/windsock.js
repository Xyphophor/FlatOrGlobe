// La manche à air (2026-12-03, propriétaire : « comment le manchon qui donne la vitesse du vent fonctionne, pourquoi il se
// lève, avec animation et carte »). Modèle : la partie libre de la manche (au-delà de l'armature rigide, 3/8 de la longueur
// selon la FAA) tourne autour du bout de l'armature ; trois moments s'y équilibrent :
//   - le poids du tissu, m g a cos θ (a : distance du centre de gravité, θ : inclinaison sous l'horizontale) ;
//   - la raideur du tube gonflé : l'air arrêté dans la manche y monte à la pression dynamique q = ½ρv², et un tube gonflé à
//     la pression p porte jusqu'à π p r³ avant de s'effondrer (Comer et Levy 1963) ; ici p ≈ q, au bout de l'armature ;
//   - la poussée transverse : le vent qui frappe le tube incliné de θ a une composante v sin θ perpendiculaire à l'axe,
//     d'où une force q C_n S sin² θ (C_n ≈ 1,2 : cylindre en écoulement transverse, Hoerner), dirigée vers le haut et l'aval.
// Dimensions : FAA taille 1 (2,5 m, gorge 0,45 m) ; diamètre de la queue pris à la moitié de la gorge (supposé, la FAA ne le
// fixe pas). Seul paramètre libre : le poids du tissu au m², calé pour que la manche soit à 5° de l'horizontale à 15 nœuds,
// la règle de la FAA. Le reste (l'angle à 3, 7, 10 nœuds) en découle.
import { anim2d, arrow, text, disc, stamp2d, INK, SOFT, FAINT, GLOBE, FLAT, PAPER, SEA } from "../../core/anim2d.js";
import { FIG } from "../../core/fig.js";
import { stamp } from "../../core/formfigs.js";

const DEG = Math.PI / 180, G = 9.80665;
export const KT = 1852 / 3600;   // m/s par nœud
export const SOCK = { L: 2.5, d0: 0.45, dTail: 0.225, rigid: 3 / 8, Cn: 1.2, rho: 1.225, fullKt: 15, fullDeg: 5, turnKt: 3 };

/** Géométrie de la partie libre : longueur, rayon au bout de l'armature et à la queue, surface latérale vue de côté S,
 *  surface de tissu A, distance a du centre de gravité au bout de l'armature. */
export function geometry(s = SOCK) {
  const Lf = s.L * (1 - s.rigid), r0 = s.d0 / 2, r1 = s.dTail / 2, ra = r0 - (r0 - r1) * s.rigid;
  const S = Lf * (ra + r1), A = Math.PI * (ra + r1) * Lf, a = (Lf * (2 * ra + 4 * r1)) / (3 * (2 * ra + 2 * r1));
  return { Lf, ra, r1, S, A, a };
}
export const qOf = (vKt, rho = SOCK.rho) => 0.5 * rho * (vKt * KT) ** 2;

/** Les trois moments (N·m) au bout de l'armature pour un tissu de sigma kg/m², un vent de vKt nœuds, une inclinaison th (rad). */
export function moments(sigma, vKt, th, s = SOCK) {
  const g = geometry(s), q = qOf(vKt, s.rho), W = sigma * G * g.A;
  return { W, weight: W * g.a * Math.cos(th), stiff: Math.PI * q * g.ra ** 3, push: q * s.Cn * g.S * g.a * Math.sin(th) ** 2, q };
}
/** Inclinaison d'équilibre (rad) : poids = raideur + poussée ; 0 quand la raideur seule porte le poids. */
export function droop(sigma, vKt, s = SOCK, stiff = true) {
  const f = (th) => { const m = moments(sigma, vKt, th, s); return m.weight - (stiff ? m.stiff : 0) - m.push; };
  if (f(0) <= 0) return 0;
  let lo = 0, hi = Math.PI / 2;
  for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** Le poids du tissu (kg/m²) qui met la manche à fullDeg sous l'horizontale à fullKt : le seul réglage, sur la règle FAA. */
export function calibrate(s = SOCK) {
  const g = geometry(s), th = s.fullDeg * DEG, q = qOf(s.fullKt, s.rho);
  return (Math.PI * q * g.ra ** 3 + q * s.Cn * g.S * g.a * Math.sin(th) ** 2) / (G * g.A * g.a * Math.cos(th));
}
/** La vitesse (nœuds) au-delà de laquelle la raideur seule tient la manche droite : π q r³ = m g a. */
export function straightKt(sigma, s = SOCK) {
  const g = geometry(s), q = (sigma * G * g.A * g.a) / (Math.PI * g.ra ** 3);
  return Math.sqrt((2 * q) / s.rho) / KT;
}

export function sockValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const sg = calibrate(), g = geometry(), m15 = moments(sg, 15, 5 * DEG);
  const th = (v) => nf(droop(sg, v) / DEG);
  return { skSigma: nf(sg * 1000), skW: nf(m15.W, 1), skQ3: nf(qOf(3), 1), skQ15: nf(qOf(15)), skTh3: th(3), skTh7: th(7), skTh10: th(10),
    skTh3n: nf(droop(sg, 3, SOCK, false) / DEG), skTh15n: nf(droop(sg, 15, SOCK, false) / DEG), skStraight: nf(straightKt(sg)),
    skStiff15: nf(m15.stiff, 2), skPush15: nf(m15.push, 2), skWa: nf(m15.weight, 2), skLf: nf(g.Lf, 2), skA: nf(g.A, 2), skRa: nf(g.ra * 100, 1) };
}

/* ---- l'animation ------------------------------------------------------------------------------------------------------ */
// Le vent monte de 0 à 18 nœuds en 16 s, tient 3 s, retombe en 5 s. À gauche (en haut sur téléphone), la manche de côté,
// à l'échelle (2,5 m) ; le tissu ridé tant que la pression intérieure est faible ; sur la partie libre, le poids (ambre) et la
// poussée du vent (bleu), à une même échelle ; l'arc vert, le moment que porte le tube gonflé. À droite, l'inclinaison
// d'équilibre en fonction du vent, avec et sans la raideur du tube, et les deux repères de la FAA.
export function mountSock(canvas, tr, lang = "en") {
  const sg = calibrate(), geo = geometry(), SPAN = 26, VMAX = 18;
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const curve = [], curveN = [];
  for (let v = 0; v <= 20.001; v += 0.25) { curve.push([v, droop(sg, v) / DEG]); curveN.push([v, droop(sg, v, SOCK, false) / DEG]); }
  const wind = (t) => (t < 16 ? (VMAX * t) / 16 : t < 19 ? VMAX : Math.max(0, VMAX * (1 - (t - 19) / 5)));
  // lissage de l'inclinaison : la manche suit l'équilibre avec un léger retard (dessin seulement)
  let thPrev = Math.PI / 2, tPrev = -1;
  return anim2d(canvas, { span: SPAN, u0: 0, draw(ctx, W, H, u) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const t = u * SPAN, v = wind(t), side = W >= 560;
    const thEq = droop(sg, v);
    if (t < tPrev || tPrev < 0) thPrev = thEq;
    const th = thPrev + (thEq - thPrev) * Math.min(1, (t - Math.max(tPrev, 0)) * 4); thPrev = th; tPrev = t;
    const TT = 8 + 17 * text(ctx, tr("an-sk-t", "Why a windsock lifts: the wind inflates it, then pushes it up"), 10, 16, { size: W < 560 ? 12 : 13, bold: true, maxW: W - 20 });
    const foot = side ? 44 : 96, h = H - TT - foot;
    const A = side ? { x: 0, y: TT, w: W * 0.56, h } : { x: 0, y: TT, w: W, h: h * 0.55 }, B = side ? { x: W * 0.56, y: TT, w: W * 0.44, h } : { x: 0, y: TT + h * 0.55, w: W, h: h * 0.45 };
    // --- la manche, à l'échelle
    const s = Math.min((A.w - 60) / 2.9, (A.h - 30) / 2.7), px = A.x + 28, py = A.y + 34 + 0.15 * s;   // haut du mât
    ctx.strokeStyle = SOFT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px, A.y + A.h - 4); ctx.stroke();
    const r0 = (SOCK.d0 / 2) * s, Lr = SOCK.L * SOCK.rigid * s, ra = geo.ra * s, r1 = geo.r1 * s, Lf = geo.Lf * s;
    const hx = px + 6 + Lr, hy = py;   // bout de l'armature
    const ax = Math.cos(th), ay = Math.sin(th);   // axe de la partie libre (y vers le bas)
    const q = qOf(v), full = Math.min(1, q / qOf(SOCK.fullKt));   // gonflement, pour le dessin du tissu
    // vent : particules
    ctx.fillStyle = "rgba(29,78,216,0.35)";
    for (let k = 0; k < 40; k++) { const yy = A.y + 26 + (Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1) * Math.max(20, A.h - 40), xx = A.x + ((k * 53 + t * v * 9) % A.w); ctx.fillRect(xx, yy, 6 + v * 0.6, 1.4); }
    // l'armature (rigide)
    ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(px + 6, py - r0); ctx.lineTo(hx, hy - ra); ctx.lineTo(hx, hy + ra); ctx.lineTo(px + 6, py + r0); ctx.closePath(); ctx.fill(); ctx.stroke();
    // la partie libre : tronc de cône incliné de th, rayé, ridé quand le gonflement est faible
    const nx = -ay, ny = ax, wob = (1 - full) * 0.35;
    const edge = (sgn) => { const pts = []; for (let i = 0; i <= 20; i++) { const f = i / 20, r = (ra + (r1 - ra) * f) * (1 - wob * Math.abs(Math.sin(f * 9 + t * 3))), cx = hx + ax * Lf * f, cy = hy + ay * Lf * f; pts.push([cx + sgn * nx * r, cy + sgn * ny * r]); } return pts; };
    const up = edge(-1), dn = edge(1);
    for (let k = 0; k < 5; k++) {   // cinq bandes, orange et blanc
      const i0 = k * 4, i1 = (k + 1) * 4;
      ctx.beginPath(); ctx.moveTo(...up[i0]); for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(...up[i]); for (let i = i1; i >= i0; i--) ctx.lineTo(...dn[i]); ctx.closePath();
      ctx.fillStyle = k % 2 ? "#ffffff" : "#f97316"; ctx.fill();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(...up[0]); for (const p of up) ctx.lineTo(...p); ctx.lineTo(...dn[20]); for (let i = 20; i >= 0; i--) ctx.lineTo(...dn[i]); ctx.stroke();
    // forces au centre de gravité, à une même échelle (px par newton)
    const m = moments(sg, v, th), gx = hx + ax * geo.a * s, gy = hy + ay * geo.a * s, kN = 36;
    arrow(ctx, gx, gy, gx, gy + m.W * kN, FLAT, 2.2, 7);
    const Np = q * SOCK.Cn * geo.S * Math.sin(th) ** 2;   // poussée transverse (N), perpendiculaire à l'axe, vers le haut et l'aval
    if (Np * kN > 2) arrow(ctx, gx, gy, gx + ay * Np * kN, gy - ax * Np * kN, GLOBE, 2.2, 7);
    // le moment porté par le tube gonflé : un arc au bout de l'armature, épaisseur ∝ moment
    const frac = Math.min(1, m.stiff / (m.W * geo.a));
    if (frac > 0.02) { ctx.strokeStyle = SEA; ctx.lineWidth = 1 + 4 * frac; ctx.beginPath(); ctx.arc(hx, hy, 16, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI); ctx.stroke(); }
    disc(ctx, hx, hy, 3, INK);
    text(ctx, `v = ${nf(v, 1)} ${tr("an-sk-kt", "kt")} (${nf(v * KT, 1)} m/s) · q = ${nf(q, 1)} Pa · θ = ${nf(th / DEG, 0)}°`, A.x + 10, A.y + 14, { size: 11, mono: true, maxW: A.w - 20 });
    // --- la courbe θ(v)
    const gx0 = B.x + 40, gx1 = B.x + B.w - 14, gy0 = B.y + B.h - 26, gy1 = B.y + 30, X = (vv) => gx0 + (vv / 20) * (gx1 - gx0), Y = (d) => gy0 - (d / 90) * (gy0 - gy1);
    ctx.strokeStyle = FAINT; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy1); ctx.lineTo(gx0, gy0); ctx.lineTo(gx1, gy0); ctx.stroke();
    for (const d of [0, 30, 60, 90]) text(ctx, `${d}°`, gx0 - 4, Y(d) + 4, { size: 9.5, c: SOFT, align: "right" });
    for (const vv of [0, 5, 10, 15, 20]) text(ctx, `${vv}`, X(vv), gy0 + 13, { size: 9.5, c: SOFT, align: "center" });
    text(ctx, tr("an-sk-x", "wind (knots)"), gx1, gy0 + 24, { size: 9.5, c: SOFT, align: "right" });
    text(ctx, tr("an-sk-y", "droop below horizontal"), gx0 - 30, gy1 - 12, { size: 9.5, c: SOFT });
    for (const [vv, lab] of [[SOCK.turnKt, tr("an-sk-faa3", "FAA: turns")], [SOCK.fullKt, tr("an-sk-faa15", "FAA: full")]]) {
      ctx.strokeStyle = FAINT; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(vv), gy0); ctx.lineTo(X(vv), gy1); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, lab, X(vv) + 3, gy1 + 10, { size: 9, c: SOFT });
    }
    const plot = (P, col, dash) => { ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.setLineDash(dash); ctx.beginPath(); P.forEach(([vv, d], i) => (i ? ctx.lineTo(X(vv), Y(d)) : ctx.moveTo(X(vv), Y(d)))); ctx.stroke(); ctx.setLineDash([]); };
    plot(curveN, FAINT, [5, 4]); plot(curve, INK, []);
    disc(ctx, X(v), Y(thEq / DEG), 4, FLAT, INK, 1);
    text(ctx, tr("an-sk-nostiff", "dashed: without the tube's stiffness"), gx1, Y(62), { size: 9, c: SOFT, align: "right" });
    // légende
    text(ctx, tr("an-sk-key", "amber: weight of the fabric · blue: the wind's push across the tube · green arc: the moment the inflated tube carries"), 10, H - foot + 16, { size: 10, c: SOFT, maxW: W - 20 });
    stamp2d(ctx, W, tr("an-sk-st", "sock at true scale (FAA size 1, 2.5 m); forces at one scale; model calibrated on the FAA's 15 kt"), false, H);
  } });
}

/* ---- la figure de la formule ------------------------------------------------------------------------------------------- */
export function figSock(tr) {
  const f = FIG.make({ w: 380, h: 230, alt: tr("fx-sk-alt", "A windsock seen from the side: a rigid frame holds the mouth open, the free part hangs at an angle theta below the horizontal from the end of the frame. Three moments about that point: the fabric's weight m g at its centre of gravity, a distance a along the sock, pulls it down; the air stopped inside raises the pressure to q and the inflated tube resists bending with up to pi q r cubed; the wind meets the tilted tube and pushes it across, up and downwind, with q C_n S sin squared theta"), });
  const C = FIG.C, hx = 140, hy = 70, th = 28 * DEG, Lf = 190, a = 0.46 * Lf, ax = Math.cos(th), ay = Math.sin(th);
  f.line(30, 60, 30, 210, { c: C.soft, w: 3 });
  f.path(`M36 46 L${hx} 56 L${hx} 84 L36 94 Z`, { c: C.ink, w: 1.4, fill: "#f1f5f9" });
  f.note(40, 112, tr("fx-sk-frame", "rigid frame (3/8)"), { size: 9.5 });
  const nx = -ay, ny = ax, r0 = 14, r1 = 8, tx = hx + ax * Lf, ty = hy + ay * Lf;
  f.path(`M${hx + nx * -r0} ${hy + ny * -r0} L${tx + nx * -r1} ${ty + ny * -r1} L${tx + nx * r1} ${ty + ny * r1} L${hx + nx * r0} ${hy + ny * r0} Z`, { c: C.ink, w: 1.4, fill: "#fed7aa" });
  f.dash(hx, hy, hx + 210, hy, { c: C.faint });
  f.angle(hx, hy, 150, -28, 0, { label: "θ", c: C.ink, pad: 10 });
  const gx = hx + ax * a, gy = hy + ay * a;
  f.dot(gx, gy, { r: 3 });
  f.arrow(gx, gy, gx, gy + 46, { c: C.flat, w: 2 }); f.note(gx + 6, gy + 44, "m g", { size: 11, c: C.flat });
  f.arrow(gx, gy, gx + ay * 46, gy - ax * 46, { c: C.globe, w: 2 }); f.note(gx + ay * 46 + 4, gy - ax * 46 - 2, "q Cₙ S sin²θ", { size: 10.5, c: C.globe });
  f.seg(hx + nx * -22, hy + ny * -22, gx + nx * -22, gy + ny * -22, { label: "a", c: C.soft, side: -10 });
  f.path(`M${hx - 4} ${hy - 18} A18 18 0 0 1 ${hx + 16} ${hy + 6}`, { c: C.sea, w: 2.4 }); f.note(hx - 10, hy - 30, "π q r³", { size: 10.5, c: C.sea, anchor: "end" });
  for (const yy of [52, 70, 88]) f.arrow(4, yy, 24, yy, { c: C.globe, w: 1.2, head: 5 });
  f.note(6, 40, "v", { size: 11, c: C.globe });
  f.note(8, 224, "m g a cos θ = π q r³ + q Cₙ S a sin²θ", { size: 10 });
  stamp(f, tr, tr("fx-sk-st", "schematic"));
  return f;
}
