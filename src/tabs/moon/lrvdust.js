// La poussière du rover d'Apollo 16 (2026-12-04, propriétaire : « une preuve de l'alunissage… prendre la poussière soulevée
// par le rover et montrer que la trajectoire correspond à un environnement sans atmosphère et avec une moindre gravité, et
// que mettre la vidéo au ralenti ne suffit pas ; notre propre analyse ; l'image du rover avec les points ; carte, animation,
// explication »). Données : fog build moon-lrvdust (src/data/presets/moon-lrvdust.js, photos public/photos/moon-lrvdust-*).
// Ici : dustValues (nombres de la prose et des cartes), trois animations et quatre figures.
import { anim2d, text, disc, stamp2d, INK, SOFT, FAINT, GLOBE, FLAT, PAPER, SEA } from "../../core/anim2d.js";
import { FIG } from "../../core/fig.js";
import { stamp, axesStamp } from "../../core/formfigs.js";
import { MOON_LRVDUST as P } from "../../data/presets/moon-lrvdust.js";
import { cloudTrack, gOf, slowFactor, fpsNeeded, kappaDrag, terminal, grains } from "./lrvdust-logic.js";

const C = FIG.C;
const kept = P.clouds.find((c) => c.kept), mid = kept.levels[Math.floor(kept.levels.length / 2)];
const T = cloudTrack(kept, mid);
const K = P.scale.k, DT = P.dt, S = slowFactor(P.g.near), FPS_NEED = fpsNeeded(P.g.near, P.duke);
const run1 = P.runs[0], run2 = P.runs[1];
// la hauteur du sol sous le nuage, en px au-dessus de l'horizon lointain (négative) : le bas de la roue arrière, image de référence
const Z_GROUND = P.ref.ha + P.ref.hb * P.ref.wx - (P.ref.wy + P.scale.kWheel * P.scale.wheel / 2);
// la vitesse des grains du sommet, en m/s, film à 24 i/s : horizontale par rapport au sol, verticale depuis le sol jusqu'au sommet
const VX = Math.abs(P.air.u0) / K / DT;
const ZMAX = Math.max(...T.t.map((t) => T.at(t)[1]));
const VZ = Math.sqrt(2 * P.g.near * ((ZMAX - Z_GROUND) / K));
const MONOF = "ui-monospace, Menlo, monospace", SANSF = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
// la langue de la page, pour les nombres des figures SVG (qui ne reçoivent que tr)
const LNG = () => (typeof document !== "undefined" && document.documentElement.lang) || "en";
const fmt = (x, d) => x.toLocaleString(LNG(), { minimumFractionDigits: d, maximumFractionDigits: d });
const loadImg = (src, cb) => { if (typeof Image !== "function") return null; const i = new Image(); i.onload = cb; i.src = "/" + src; return i; };

export function dustValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const lv = (c, f) => P.clouds.find((x) => x.id === c).levels.find((l) => l.f === f);
  const dmin = P.air.dMinSlow / 1000, fall = P.air.fall20, B = P.clouds.find((c) => c.id === "B"), Cc = P.clouds.find((c) => c.id === "C");
  return {
    dDuke: nf(P.duke, 0), dRate: nf(P.video.rate, 2), dFps: nf(P.fps, 1), dFpsUnc: nf(P.fpsUnc, 1),
    dR1Film: nf(run1.film, 0), dR1Met: nf(run1.met, 0), dR1Fps: nf(run1.fps, 1), dR1Unc: nf(run1.fpsUnc, 1), dR1Dups: nf(run1.dups, 0),
    dR2Film: nf(run2.film, 0), dR2Met: nf(run2.met, 0), dR2Fps: nf(run2.fps, 1), dR2Unc: nf(run2.fpsUnc, 1),
    dKw: nf(P.scale.kWheel, 1), dKb: nf(P.scale.kBase, 1), dK: nf(K, 1), dKu: nf(P.scale.kUnc, 1), dDt: nf(DT * 1000, 1),
    dG: nf(P.g.near, 2), dGu: nf(P.g.unc, 2), dGfarLo: nf(P.g.farLo, 2), dGfarHi: nf(P.g.farHi, 2),
    dG35: nf(lv("B", 0.35).g, 2), dG50: nf(lv("B", 0.5).g, 2), dG65: nf(lv("B", 0.65).g, 2), dP: nf(B.p, 2),
    dGC35: nf(lv("C", 0.35).g, 1), dGC50: nf(lv("C", 0.5).g, 1), dGC65: nf(lv("C", 0.65).g, 1), dCp: Cc.p < 0.001 ? "< 0.001" : nf(Cc.p, 3),
    dNB: nf(mid.pts.length, 0), dDurB: nf(mid.pts.length * DT, 1), dRatio: nf(P.g.earth / P.g.near, 1),
    dS: nf(S, 2), dFpsNeed: nf(FPS_NEED, 0), dFilmNeed: nf((run1.met * FPS_NEED) / P.duke, 0), dFrNeed: nf(run1.met * FPS_NEED, 0),
    dKmh: nf(P.speed.kmh, 1), dKmhNeed: nf(P.speed.kmh * S, 0), dYoung: nf(P.speed.young, 0), dSpeedPx: nf(P.speed.px, 2), dSpeedSd: nf(P.speed.sd, 2), dSpeedN: nf(P.speed.n, 0),
    dBx: (mid.b >= 0 ? "+" : "−") + nf(Math.abs(mid.b), 3), dBxU: nf(mid.bUnc, 3), dU0: nf(VX, 2),
    dDmin: nf(dmin, 1), dFall: nf(fall * 100, 1), dFallT: nf(1.5 / fall, 0), dFallTs: nf((1.5 / fall) * S, 0),
    dHsu1: nf(1.48, 2), dHsu2: nf(1.47, 2), dMich: nf(2.8, 1), dMoon: nf(P.g.moon, 2), dEarth: nf(P.g.earth, 2),
    dWheelPx: nf(P.scale.kWheel * P.scale.wheel, 1),
  };
}

/* ---- 1. vitrine : le film, la trajectoire, l'échelle, puis la comparaison depuis la roue ---------------------------- */
// (2026-12-04, propriétaire : la photo, les points, la taille de la roue, la photo enlevée ; abscisse en mètres, origine sur
// la roue ; en dernière phase les courbes déplacées à l'origine ; les courbes de gravité avec l'angle de départ de la
// régression et la même vitesse horizontale ; expliqué en vitrine, sans interruption.) Un texte en bas dit chaque phase.
//   1 le film (3806-3840, recadré sur la roue et l'horizon) : un point par image sur le sommet du nuage B ;
//   2 la roue, 81,8 cm, donne l'échelle ; 3 les axes en mètres, origine au moyeu ; 4 la parabole ajustée ;
//   5 la photo s'efface ; 6 points et parabole glissent jusqu'à l'origine ; 7 du même départ (même angle, même vitesse
//   horizontale que la parabole à sa première image) : la Lune (1,62, vide), la Terre (9,81, vide), la Terre avec l'air
//   (grain de 70 µm, freiné par rapport au sol, donc emporté vers l'arrière du rover qui avance) ; 8 le résultat.
export function mountDustFrame(canvas, tr, lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const SP = P.sprite, N0 = kept.first - 7, N1 = kept.last + 2;
  const idx = (n) => SP.frames.findIndex((f) => f[0] === n);
  const PH = [0, 0.3, 0.38, 0.46, 0.58, 0.64, 0.86, 1];   // bornes des phases 1 à 7
  const sm = (a, b, u) => Math.min(1, Math.max(0, (u - a) / (b - a)));
  const ease = (x) => x * x * (3 - 2 * x);
  // la régression : X(t) en droite (l'écart horizontal moyen d'une image à l'autre, ū), Z(t) en parabole ; prolongée vers
  // l'arrière jusqu'à la roue (le cercle de la roue arrière, ou le sol) : c'est le départ S de la poussière
  const tc = T.t, n_ = tc.length, mt = tc.reduce((a, b) => a + b, 0) / n_, mX = T.X.reduce((a, b) => a + b, 0) / n_;
  const UB = tc.reduce((a, t, i) => a + (t - mt) * (T.X[i] - mX), 0) / tc.reduce((a, t) => a + (t - mt) ** 2, 0), XB = mX - UB * mt;
  const reg = (t) => [XB + UB * t, T.cz[0] + T.cz[1] * t + T.cz[2] * t * t];   // px, Z au-dessus de l'horizon
  const fr0 = SP.frames[idx(N1)], ZHUB = fr0[3] + fr0[4] * fr0[1] - fr0[2], RW = (P.scale.kWheel * P.scale.wheel) / 2;
  let tS = tc[0];
  for (let t = tc[0]; t > tc[0] - 200; t -= 0.05) { const [x, z] = reg(t); if (Math.hypot(x, z - ZHUB) <= RW || z - ZHUB <= -RW) { tS = t; break; } tS = t; }
  const [XS, ZS] = reg(tS), WSv = T.cz[1] + 2 * T.cz[2] * tS;   // départ (px) et vitesse verticale (px par image)
  const tE = (() => { for (let t = tc[n_ - 1]; t < tc[n_ - 1] + 200; t += 0.05) if (reg(t)[1] - ZHUB <= -RW) return t; return tc[n_ - 1] + 30; })();
  const ANG = (Math.atan2(WSv, UB) * 180) / Math.PI, US = UB / K / DT, WS = WSv / K / DT;   // angle, m/s
  const SPAN_S = (tE - tS) * 1.05;
  const vac = (g) => Array.from({ length: 121 }, (_, q) => { const s = (SPAN_S * q) / 120, a = g * K * DT * DT; return [XS + UB * s, ZS + WSv * s - 0.5 * a * s * s]; });
  const AIR = (() => {   // depuis S : vitesse par rapport au sol (ū − V) freinée, plus le recul du rover V t ; pas de 1 ms
    const V = P.speed.px, out = []; let ux = (UB - V) / K / DT, uz = WS, x = 0, z = 0, t = 0; const h = 0.001;
    for (let q = 0; q <= 120; q++) {
      const target = ((SPAN_S * q) / 120) * DT;
      while (t < target - 1e-12) { const v = Math.hypot(ux, uz), kk = kappaDrag(70e-6, v); ux -= kk * ux * h; uz -= (P.g.earth + kk * uz) * h; x += ux * h; z += uz * h; t += h; }
      out.push([XS + x * K + V * (target / DT), ZS + z * K]);
    }
    return out;
  })();
  const GRAV = [
    { pts: vac(P.g.moon), c: "#0f766e", w: 2.2, dash: [2, 3], lab: () => tr("an-dust-moonth", "Moon, 1.62 m/s², no air") },
    { pts: vac(P.g.earth), c: "#b45309", w: 2.2, dash: [6, 4], lab: () => tr("an-dust-earth", "Earth, 9.81 m/s², no air") },
    { pts: AIR, c: "#7c3aed", w: 2.4, dash: [1, 3], lab: () => tr("an-dust-air", "Earth with air, 70 µm grain") },
  ];
  const STEPS = [
    () => tr("an-dv-1", "The 1972 film, cropped on the rear wheel. In every frame the program puts a point on the top of the dust cloud thrown by the wheel."),
    () => tr("an-dv-2", "The scale: the wheel is 81.8 cm across, {px} px on the film, {k} px per metre.").replace("{px}", nf(P.scale.kWheel * P.scale.wheel, 1)).replace("{k}", nf(P.scale.kWheel, 1)),
    () => tr("an-dv-4", "The regression through the points is a parabola, g = {g} m/s². Traced back, it starts {d} cm behind the wheel, at {a}°, moving back {u} m/s from the rover.").replace("{g}", nf(mid.g, 2)).replace("{d}", nf(Math.max(0, (XS - RW) / K * 100), 0)).replace("{a}", nf(ANG, 0)).replace("{u}", nf(US, 2)),
    () => tr("an-dv-3", "Axes in metres, with their origin where the dust left the ground, along the far skyline (the level)."),
    () => tr("an-dv-5", "Without the photo: the measured path, to scale."),
    () => tr("an-dv-6", "From the same starting point, with the same angle and horizontal speed: the Moon's gravity follows the dust; the Earth's drops it near the wheel; in air a dust grain stops and falls straight."),
    () => `${tr("an-dv-8", "Measured")}: g = ${nf(P.g.near, 2)} ± ${nf(P.g.unc, 2)} m/s² · ${tr("an-dust-moon", "Moon")} ${nf(P.g.moon, 2)} · ${tr("an-dust-earthg", "Earth")} ${nf(P.g.earth, 2)}`,
  ];
  const SC = [
    { k: tr("an-ds-1-k", "The film"), a: tr("an-ds-1-a", "Apollo 16, 21 April 1972: the rover throws dust behind its wheels."), b: tr("an-ds-1-b", "In every frame the program puts a point on the top of one cloud of dust: the method of Hsu and Horányi (Am. J. Phys., 2012), redone frame by frame.") },
    { k: tr("an-ds-2-k", "The scale"), a: tr("an-ds-2-a", "The wheel is 81.8 cm across: {px} px on the film.").replace("{px}", nf(P.scale.kWheel * P.scale.wheel, 1)), b: tr("an-ds-2-b", "{k} pixels per metre at the rover; the far skyline gives the level.").replace("{k}", nf(P.scale.kWheel, 1)) },
    { k: tr("an-ds-3-k", "The parabola"), a: tr("an-ds-3-a", "The points lie on a parabola: g = {g} m/s².").replace("{g}", nf(mid.g, 2)), b: tr("an-ds-3-b", "Traced back, it leaves the ground {d} cm behind the wheel, at {a}°.").replace("{d}", nf(Math.max(0, (XS - RW) / K * 100), 0)).replace("{a}", nf(ANG, 0)) },
    { k: tr("an-ds-4-k", "The axes"), a: tr("an-ds-4-a", "Metres, from where the dust left the ground."), b: tr("an-ds-4-b", "Level with the far skyline, at the same scale on both axes.") },
    { k: tr("an-ds-5-k", "The path"), a: tr("an-ds-5-a", "Without the photo, the measured path remains."), b: tr("an-ds-5-b", "Moving back {u} m/s from the rover, it rises 1.5 m and falls.").replace("{u}", nf(US, 2)) },
    { k: tr("an-ds-6-k", "Three worlds"), a: tr("an-ds-6-a", "Same start, same angle, same horizontal speed."), b: tr("an-ds-6-b", "Moon, no air: it follows the dust. Earth: a hop of 25 cm. Earth with air: the dust stops at once.") },
    { k: tr("an-ds-7-k", "Result"), a: `g = ${nf(P.g.near, 2)} ± ${nf(P.g.unc, 2)} m/s²`, b: tr("an-ds-7-b", "The Moon's gravity is 1.62 m/s², the Earth's 9.81: the dust fell on the Moon.") },
  ];
  // une étiquette et deux phrases à la manière des vitrines (core/reel.js) : numéro · nom en capitales ambre, la phrase forte
  // en gras, la seconde en gris ; mot à mot à l'entrée de la phase (us : secondes depuis son début)
  const reelCap = (ctx, box, i, us, fs, over = false, dry = false) => {   // dry : mesure la hauteur sans rien dessiner
    const S = SC[i]; let y = box.y; const e = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    if (!dry) { ctx.globalAlpha = e(us / 0.3); ctx.font = `700 ${Math.round(fs * 0.62)}px ${MONOF}`; ctx.fillStyle = over ? "#fbbf24" : FLAT;
      ctx.fillText(`0${i + 1} / 0${SC.length} · ${S.k.toUpperCase()}`, box.x, y);
      ctx.fillRect(box.x, y + fs * 0.85, fs * 2.2 * e(us / 0.5), Math.max(2, fs * 0.09)); ctx.globalAlpha = 1; }
    y += fs * 1.5;
    [[S.a, 0.25, true], [S.b, 1.2, false]].forEach(([txt, t0, big]) => {
      const f = Math.round(fs * (big ? 1.18 : 0.92)), lh = f * 1.22; ctx.font = `${big ? 800 : 500} ${f}px ${SANSF}`;
      const words = txt.split(" "), lines = []; let cur = "";
      for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > box.w && cur) { lines.push(cur); cur = w; } else cur = t; }
      if (cur) lines.push(cur);
      let wi = 0;
      if (dry) { y += lines.length * lh + f * 0.45; return; }
      for (const line of lines) {
        const ws = line.split(" "), col = over ? (big ? "#fff" : "#d1d5db") : big ? INK : SOFT;
        if (e((us - t0 - (wi + ws.length - 1) * 0.055) / 0.22) >= 1) { ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillText(line, box.x, y); wi += ws.length; y += lh; continue; }   // ligne entière : un seul texte
        let x = box.x; for (const w of ws) { const a = e((us - t0 - wi * 0.055) / 0.22); if (a > 0) { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillText(w, x, y + (1 - a) * f * 0.45); } x += ctx.measureText(w + " ").width; wi++; } y += lh; }
      ctx.globalAlpha = 1; y += f * 0.45;
    });
    ctx.textBaseline = "alphabetic";
    return y;
  };
  let im = null;
  const a = anim2d(canvas, { span: 34, u0: 0.95, draw(ctx, W, H, u) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const phone = W < 480, ph = PH.findIndex((b, i) => i > 0 && u < b) - 1, step = ph < 0 ? 6 : ph;
    const style = globalThis.__dustStyle || "mix", land = W >= H * 1.15, pad = Math.round(Math.min(W, H) * 0.06);
    const fs = land ? Math.min(34, Math.max(12, W * 0.022)) : Math.min(24, Math.max(11, W * 0.035));
    // la boîte du dessin (A) et celle du texte (Tx) selon le style
    let A, Tx;
    if (style === "reel") { A = land ? { x: W * 0.42, y: pad * 0.6, w: W * 0.58 - pad * 0.6, h: H - pad * 1.6 } : { x: pad * 0.5, y: pad * 0.4, w: W - pad, h: H * 0.55 };
      Tx = land ? { x: pad, y: pad * 1.3, w: W * 0.38 - pad } : { x: pad, y: H * 0.58 + pad * 0.3, w: W - 2 * pad }; }
    else if (style === "lower") { A = { x: pad * 0.5, y: pad * 0.3, w: W - pad, h: H * (land ? 0.6 : 0.5) }; Tx = { x: pad, y: A.y + A.h + pad * 0.35, w: land ? W * 0.8 : W - 2 * pad }; }
    else { A = { x: 0, y: 0, w: W, h: H - pad * 1.1 }; Tx = { x: pad * 0.9, y: pad * 0.8, w: land ? W * 0.34 : W - 2 * pad }; }
    // « mix » (propriétaire, 2026-12-04) : le style superposé tant que le film se voit, puis celui des vitrines (texte à côté) ;
    // pendant que la photo s'efface, le dessin glisse du plein cadre à sa colonne et passe de « couvrir » à « contenir »
    let over = style === "overlay", blend = 0;
    // en portrait (téléphone), « couvrir » rognerait les côtés de la vignette et la poussière sortirait du cadre :
    // le style des vitrines (dessin en haut, texte dessous) d'un bout à l'autre
    if (style === "mix" && !land) { A = { x: pad * 0.5, y: pad * 0.4, w: W - pad, h: H * 0.5 }; Tx = { x: pad, y: H * 0.62 + pad * 0.3, w: W - 2 * pad }; }
    else if (style === "mix") {
      const C = { x: 0, y: 0, w: W, h: H - pad * 1.1 }, R = land ? { x: W * 0.42, y: pad * 0.6, w: W * 0.58 - pad * 0.6, h: H - pad * 1.6 } : { x: pad * 0.5, y: pad * 0.4, w: W - pad, h: H * 0.55 };
      blend = ease(sm(PH[4], PH[5], u)); A = { x: C.x + (R.x - C.x) * blend, y: C.y + (R.y - C.y) * blend, w: C.w + (R.w - C.w) * blend, h: C.h + (R.h - C.h) * blend };
      over = step < 4;
      Tx = over ? { x: pad * 0.9, y: pad * 0.8, w: land ? W * 0.34 : W - 2 * pad } : land ? { x: pad, y: pad * 1.3, w: W * 0.38 - pad } : { x: pad, y: H * 0.58 + pad * 0.3, w: W - 2 * pad };
    }
    const aw = A.w, ah = A.h, cover = Math.max(aw / SP.w, ah / SP.h), contain = Math.min(aw / SP.w, ah / SP.h);
    const sc = style === "overlay" ? cover : style === "mix" && land ? cover + (contain - cover) * blend : contain, ox = A.x + (aw - SP.w * sc) / 2, oy = A.y + (ah - SP.h * sc) / 2;
    const n = Math.min(N1, N0 + Math.floor(sm(0, PH[1], u) * (N1 - N0 + 1))), k = idx(n), fr = SP.frames[k];
    // la scène redressée par cisaillement : l'horizon lointain (y = A + B x dans la vignette) mis à l'horizontale à la roue, les verticales restent verticales
    const base = (Xp, Zp) => { const x = fr[1] + Xp; return [ox + x * sc, oy + (fr[3] + fr[4] * fr[1] - Zp) * sc]; };
    const zHub = fr[3] + fr[4] * fr[1] - fr[2], rW = (P.scale.kWheel * P.scale.wheel) / 2, zGround = zHub - rW;
    // le zoom de la phase 6 (même facteur sur les deux axes : l'échelle reste vraie), centré pour X −0,5…2,3 m et Z −0,45…0,75 m
    const mv = 0, PW = SP.w * sc, PHt = SP.h * sc;
    const zT = Math.min(PW / (2.8 * K * sc), PHt / (1.3 * K * sc)), zf = 1 + (zT - 1) * mv;
    const hub0 = base(0, zHub), hubT = [ox + PW * (0.5 / 2.8), oy + PHt * (0.78 / 1.3)];
    // la scène redressée : l'horizon lointain (pente fr[4]) mis à l'horizontale, rotation autour du centre du dessin
    const XR = ox + fr[1] * sc;   // l'abscisse écran où le cisaillement est nul (la roue)
    const toT = (Xp, Zp) => { const p = base(Xp, Zp), cx = hub0[0] + (hubT[0] - hub0[0]) * mv, cy = hub0[1] + (hubT[1] - hub0[1]) * mv; return [cx + (p[0] - hub0[0]) * zf, cy + (p[1] - hub0[1]) * zf]; };
    const CL = [Math.max(ox, A.x), Math.max(oy, A.y), Math.min(SP.w * sc, A.w), Math.min(SP.h * sc, A.h)];
    const alpha = 1 - sm(PH[4], PH[5], u), dark = alpha > 0.5;
    if (alpha > 0) {
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.transform(1, -fr[4], 0, 1, 0, fr[4] * XR);
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, (k % SP.cols) * SP.w, Math.floor(k / SP.cols) * SP.h, SP.w, SP.h, ox, oy, SP.w * sc, SP.h * sc);
      else { ctx.fillStyle = "#222"; ctx.fillRect(ox, oy, SP.w * sc, SP.h * sc); }
      ctx.restore();
      if (style === "mix" && over) { ctx.save(); ctx.globalAlpha = alpha; text(ctx, `${tr("an-dust-frame", "frame")} ${n}`, W - pad * 0.5, H - pad * 1.5, { size: Math.max(10, fs * 0.5), c: "#fff", mono: true, align: "right" }); ctx.restore(); }
      if (!over && style !== "mix") { ctx.save(); ctx.globalAlpha = alpha; text(ctx, `${tr("an-dust-frame", "frame")} ${n}`, CL[0] + 6, CL[1] + 14, { size: 10, c: "#fff", mono: true }); ctx.restore(); }
    }
    ctx.save(); ctx.beginPath(); ctx.rect(...CL); ctx.clip();
    const ink = dark ? "rgba(255,255,255,0.9)" : INK, soft = dark ? "rgba(255,255,255,0.75)" : SOFT, grid = dark ? "rgba(255,255,255,0.18)" : "#e5e7eb";
    // la roue (accentuée pendant la phase 2)
    const hl = u >= PH[1] && u < PH[2], legend = [];
    { const [cx, cy] = toT(0, zHub), R = rW * sc * zf;
      ctx.strokeStyle = dark ? "#fde68a" : "#a16207"; ctx.lineWidth = hl ? 3 : 1.8; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke();
      if (u >= PH[1]) { ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
        if (u < PH[5]) text(ctx, `81.8 cm = ${nf(2 * rW, 1)} px`, cx, cy + R + 15, { size: phone ? 9.5 : 10.5, c: dark ? "#fde68a" : "#a16207", bold: true, align: "center" }); } }
    // les axes en mètres, origine au moyeu
    // les axes en mètres, origine au point de départ S (où la parabole prolongée touche le sol), après la régression
    const ax = sm(PH[3], PH[3] + 0.04, u);
    if (ax > 0) {
      ctx.save(); ctx.globalAlpha = ax; ctx.lineWidth = 1;
      const x0 = XS, z0 = ZS, xMax = SP.w - 60 - 4 - x0, zMax = SP.h - 80 - z0 - 4, st = 0.5;
      for (let m = st; m * K < xMax; m += st) { const p = toT(x0 + m * K, z0); ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...toT(x0 + m * K, z0 + zMax)); ctx.stroke(); text(ctx, nf(m, 1), p[0], p[1] + 13, { size: 9.5, c: soft, align: "center" }); }
      for (let m = st; m * K < zMax; m += st) { const p = toT(x0, z0 + m * K); ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...toT(x0 + xMax, z0 + m * K)); ctx.stroke(); text(ctx, nf(m, 1), p[0] - 5, p[1] + 3, { size: 9.5, c: soft, align: "right" }); }
      ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(...toT(x0, z0 + zMax)); ctx.lineTo(...toT(x0, z0)); ctx.lineTo(...toT(x0 + xMax, z0)); ctx.stroke();
      const xa = toT(x0 + xMax, z0); text(ctx, tr("an-dust-ax", "m from where the dust left the ground"), Math.min(xa[0], ox + PW - 4), xa[1] - 6, { size: 10, c: soft, align: "right" });
      const za = toT(x0, z0 + zMax); text(ctx, tr("an-dust-az", "m above the ground"), za[0] + 6, za[1] + 10, { size: 10, c: soft });
      ctx.restore();
    }
    // le sol (toujours, une fois la régression tracée)
    if (u >= PH[2]) { ctx.strokeStyle = dark ? "rgba(255,255,255,0.35)" : "#9b8f7a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...toT(-60, zGround)); ctx.lineTo(...toT(SP.w - 64, zGround)); ctx.stroke(); }
    // les points et la parabole ajustée, glissés vers l'origine en phase 6
    const dX = 0, dZ = 0, fitOn = sm(PH[2], PH[2] + 0.07, u);
    if (fitOn > 0) {
      ctx.strokeStyle = dark ? "#93c5fd" : GLOBE; ctx.lineWidth = 2.4; ctx.beginPath();
      let head = null;
      for (let q = 0; q <= 100; q++) { const t = tS + (tE - tS) * fitOn * (q / 100), p = toT(...reg(t)); q ? ctx.lineTo(...p) : ctx.moveTo(...p); head = p; }
      ctx.stroke();
      if (fitOn < 1 && head) disc(ctx, ...head, 5, dark ? "#93c5fd" : GLOBE, "#fff", 1.4);
      // le départ S sur la roue, et son angle
      const pS = toT(XS, ZS); disc(ctx, ...pS, 4.5, dark ? "#fde047" : "#a16207", "#fff", 1.2);
      if (u >= PH[2] + 0.04) {
        const L = 34, aR = (ANG * Math.PI) / 180;
        ctx.strokeStyle = dark ? "#fde047" : "#a16207"; ctx.lineWidth = 1.3; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(...pS); ctx.lineTo(pS[0] + L, pS[1]); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(pS[0], pS[1], L * 0.7, -aR, 0); ctx.stroke();
        text(ctx, `${nf(ANG, 0)}°`, pS[0] + L * 0.75, pS[1] - 8, { size: 10.5, c: dark ? "#fde047" : "#a16207", bold: true });
        if (u < PH[3]) text(ctx, tr("an-dust-S", "leaves the ground behind the wheel"), pS[0] + 8, pS[1] + 16, { size: 10, c: dark ? "#fde047" : "#a16207", bold: true });
      }
      if (u >= PH[2] + 0.04) legend.push([GLOBE, 2.4, [], `${tr("an-dust-fit", "measured")}, g = ${nf(mid.g, 2)}`, true]);
    }
    mid.pts.forEach((p) => {
      if (p[0] > n) return;
      const [x, y] = toT(p[1] + dX, p[2] + dZ), cur = p[0] === n && u < PH[1];
      disc(ctx, x, y, cur ? 4.5 : phone ? 2.8 : 3.3, cur ? "#93c5fd" : "#3b82f6", "#fff", 1);
      if (cur) { const right = x > CL[0] + CL[2] - 120; text(ctx, tr("an-dust-B", "top of the cloud"), x + (right ? -8 : 8), y + 20, { size: 10, c: "#bfdbfe", bold: true, align: right ? "right" : "left" }); }
    });
    // les courbes de pesanteur, depuis l'origine, une à une (phase 7)
    if (u >= PH[5]) {
      const span = (PH[6] - PH[5]) * 0.75;
      GRAV.forEach((C, j) => {
        const f = sm(PH[5] + (j * span) / 3, PH[5] + ((j + 1) * span) / 3, u); if (f <= 0) return;
        ctx.strokeStyle = C.c; ctx.lineWidth = C.w; ctx.setLineDash(C.dash); ctx.beginPath();
        const np = Math.max(2, Math.round(C.pts.length * f)); let pts = [];
        for (let q = 0; q < np; q++) { const [Xp, Zp] = C.pts[q]; if (q > 2 && Zp < zGround) break; pts.push(toT(Xp, Zp)); }
        pts.forEach((p, q) => (q ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); ctx.setLineDash([]);
        if (f < 1 && pts.length) disc(ctx, ...pts[pts.length - 1], 4.5, C.c, "#fff", 1.2);
        legend.push([C.c, C.w, C.dash, C.lab(), false]);
      });
    }
    ctx.restore();
    // la légende : en haut à droite du cadre, sous le cadre sur téléphone
    legend.forEach(([c, w, dash, lab, dots], j) => {
      // en portrait : deux colonnes sous le dessin ; sinon en haut à droite du dessin, sur fond clair
      const col2 = !land, lx = col2 ? pad + (j % 2) * ((W - 2 * pad) / 2) : CL[0] + CL[2] - 222, ly = col2 ? A.y + A.h + 18 + Math.floor(j / 2) * 16 : CL[1] + 22 + j * 16;
      if (j === 0 && !col2) { ctx.fillStyle = "rgba(253,253,252,0.88)"; ctx.fillRect(lx - 8, ly - 16, 218, legend.length * 16 + 8); }
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(lx, ly - 4); ctx.lineTo(lx + 22, ly - 4); ctx.stroke(); ctx.setLineDash([]);
      if (dots) disc(ctx, lx + 11, ly - 4, 3, "#3b82f6", "#fff", 1);
      text(ctx, lab, lx + 28, ly, { size: !land ? 9 : 10.5, c, bold: true, maxW: !land ? (W - 2 * pad) / 2 - 32 : undefined });
    });
    // le texte de la scène, à la manière des vitrines
    const us = (u - (PH[step] ?? 0)) * 34;
    if (over) {
      ctx.save(); const card = { x: Tx.x - pad * 0.45, y: Tx.y - pad * 0.4, w: Tx.w + pad * 0.9 };
      ctx.fillStyle = "rgba(10,12,16,0.62)"; const yEnd = reelCap(ctx, Tx, step, 99, fs, true, true);
      ctx.fillRect(card.x, card.y, card.w, yEnd - card.y + pad * 0.1); reelCap(ctx, Tx, step, us, fs, true); ctx.restore();
    } else reelCap(ctx, Tx, step, us, fs);
    // la frise des scènes
    const bw = (land && (style === "reel" || (style === "mix" && !over)) ? W * 0.38 - pad : (W - 2 * pad) * 0.5) / SC.length, by = H - pad * 0.45;
    for (let j = 0; j < SC.length; j++) {
      const f = j < step ? 1 : j > step ? 0 : sm(PH[j], PH[j + 1], u);
      ctx.fillStyle = "rgba(21,26,33,0.12)"; ctx.fillRect(pad + j * bw, by - 1.5, bw - 4, 3);
      ctx.fillStyle = INK; ctx.fillRect(pad + j * bw, by - 1.5, (bw - 4) * f, 3);
    }
    text(ctx, land ? tr("an-dust-st", "true scale in the rover's frame (wheel 81.8 cm); film at 24 frames/s · method after Hsu & Horányi 2012") : tr("an-dust-stp", "true scale (wheel 81.8 cm) · 24 frames/s · after Hsu & Horányi 2012"), W - pad * 0.5, H - pad * (land ? 0.3 : 1.1), { size: Math.max(9, fs * 0.45), c: over ? "rgba(255,255,255,0.85)" : FAINT, align: "right", maxW: land ? undefined : W - pad, up: !land });
  } });
  im = loadImg(SP.src, () => a.redraw && a.redraw());
  return a;
}

/* ---- 2. le film recadré sur le rover, et la hauteur du sommet ------------------------------------------------------ */
// Les images 3796-3848, chacune recadrée sur la roue arrière et l'horizon (planche de fog), au quart de la vitesse ; le
// sommet du nuage B suivi au contour de 50 % ; à droite (en bas sur téléphone), sa hauteur au-dessus de l'horizon contre
// le temps (24 images/s), la parabole ajustée et, en ambre, la même montée sous la pesanteur de la Terre.
export function mountDustFilm(canvas, tr, lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const SP = P.sprite, NF = SP.frames.length, SLOW = 4, SPAN = NF * DT * SLOW + 3;
  let im = null;
  const a = anim2d(canvas, { span: SPAN, u0: 0.62, draw(ctx, W, H, u) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const side = W >= 600, phone = W < 480;
    const TT = 8 + 17 * text(ctx, tr("an-dfilm-t", "The film, a quarter of real speed, cropped on the rear wheel: the top of one cloud"), 10, 16, { size: phone ? 12 : 13, bold: true, maxW: W - 20 });
    const foot = 30, h = H - TT - foot;
    const A = side ? { x: 8, y: TT, w: W * 0.55 - 12, h } : { x: 8, y: TT, w: W - 16, h: h * 0.5 }, B = side ? { x: W * 0.55, y: TT, w: W * 0.45 - 8, h } : { x: 8, y: TT + h * 0.5 + 6, w: W - 16, h: h * 0.5 - 6 };
    const k = Math.min(NF - 1, Math.floor((u * SPAN) / ((SPAN - 3) / NF))), fr = SP.frames[k], n = fr[0];
    const sc = Math.min(A.w / SP.w, A.h / SP.h), ox = A.x + (A.w - SP.w * sc) / 2, oy = A.y + (A.h - SP.h * sc) / 2;
    if (im && im.complete && im.naturalWidth) ctx.drawImage(im, (k % SP.cols) * SP.w, Math.floor(k / SP.cols) * SP.h, SP.w, SP.h, ox, oy, SP.w * sc, SP.h * sc);
    else { ctx.fillStyle = "#222"; ctx.fillRect(ox, oy, SP.w * sc, SP.h * sc); }
    const toT = ([Xp, Zp]) => { const x = fr[1] + Xp; return [ox + x * sc, oy + (fr[3] + fr[4] * x - Zp) * sc]; };
    // la trace du sommet jusqu'à l'image courante
    const done = mid.pts.filter((p) => p[0] <= n);
    ctx.strokeStyle = "rgba(96,165,250,0.85)"; ctx.lineWidth = 1.4; ctx.beginPath();
    done.forEach((p, i) => { const [x, y] = toT([p[1], p[2]]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
    const cur = mid.pts.find((p) => p[0] === n);
    if (cur) { const [x, y] = toT([cur[1], cur[2]]); disc(ctx, x, y, 4, "#60a5fa", "#fff", 1.2); }
    text(ctx, `${tr("an-dust-frame", "frame")} ${n}`, ox + 6, oy + 14, { size: 10, c: "#fff", mono: true });
    // le graphe : Z (m au-dessus de l'horizon) contre t (s, 24 images/s)
    const tA = T.t[0] - 2, tB = T.t[T.t.length - 1] + 2, zs = T.Z.map((z) => z / K), zA = Math.min(...zs) - 0.15, zB = Math.max(...zs) + 0.12;
    const gx0 = B.x + 40, gx1 = B.x + B.w - 8, gy0 = B.y + B.h - 22, gy1 = B.y + 18;
    const X = (t) => gx0 + ((t - tA) / (tB - tA)) * (gx1 - gx0), Y = (z) => gy0 - ((z - zA) / (zB - zA)) * (gy0 - gy1);
    ctx.strokeStyle = FAINT; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy1); ctx.lineTo(gx0, gy0); ctx.lineTo(gx1, gy0); ctx.stroke();
    for (let z = Math.ceil(zA * 10) / 10; z <= zB; z += 0.1) text(ctx, nf(z, 1), gx0 - 4, Y(z) + 3, { size: 9, c: SOFT, align: "right" });
    for (let s = 0; s <= (tB - tA) * DT; s += 0.25) text(ctx, nf(s, 2), X(tA + s / DT), gy0 + 12, { size: 9, c: SOFT, align: "center" });
    text(ctx, tr("an-dfilm-y", "height of the top above the skyline, m"), gx0 - 34, gy1 - 6, { size: 9.5, c: SOFT, maxW: gx1 - gx0 + 30 });
    text(ctx, tr("an-dfilm-x", "s (24 frames/s)"), gx1, gy0 + 22, { size: 9, c: SOFT, align: "right" });
    ctx.strokeStyle = GLOBE; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let q = 0; q <= 50; q++) { const t = T.t[0] + ((T.t[T.t.length - 1] - T.t[0]) * q) / 50; const p = [X(t), Y(T.at(t)[1] / K)]; q ? ctx.lineTo(...p) : ctx.moveTo(...p); } ctx.stroke();
    const aE = P.g.earth * K * DT * DT, t0 = T.t[0], z0 = T.at(t0)[1], vz = T.cz[1] + 2 * T.cz[2] * t0;
    ctx.strokeStyle = FLAT; ctx.setLineDash([5, 3]); ctx.beginPath();
    for (let q = 0; q <= 50; q++) { const s = ((T.t[T.t.length - 1] - t0) * q) / 50, z = (z0 + vz * s - 0.5 * aE * s * s) / K; if (z < zA) break; const p = [X(t0 + s), Y(z)]; q ? ctx.lineTo(...p) : ctx.moveTo(...p); } ctx.stroke(); ctx.setLineDash([]);
    for (const p of done) disc(ctx, X(p[0] - T.mid), Y(p[2] / K), 2.6, GLOBE, "#fff", 0.8);
    text(ctx, `g = ${nf(mid.g, 2)} m/s²`, gx1, gy1 + 10, { size: 10.5, c: GLOBE, bold: true, align: "right" });
    text(ctx, tr("an-dfilm-earth", "Earth's g, same start"), gx1, gy1 + 24, { size: 9.5, c: FLAT, align: "right" });
    stamp2d(ctx, W, tr("an-dfilm-st", "film frames; heights to scale at the rover (wheel 81.8 cm)"), false, H);
  } });
  im = loadImg(SP.src, () => a.redraw && a.redraw());
  return a;
}

/* ---- 3. la Lune, la Terre, la Terre au ralenti ------------------------------------------------------------------- */
// Le même jet (la vitesse du sommet du nuage B, mesurée) en trois mondes, à la même échelle et sur la même horloge du
// FILM : la Lune (vide, le g mesuré) ; la Terre en temps réel (9,81 m/s², l'air au niveau de la mer) ; la Terre filmée à
// la cadence qui donnerait ce g une fois projetée à 24 images/s (temps réel = temps du film / s, vitesses × s). 240 grains
// aux tailles du régolithe (médiane 70 µm) : dans le vide tous suivent la même parabole ; dans l'air les fins s'arrêtent et
// flottent, seuls les gros (au-dessus de quelques dixièmes de mm) retombent en parabole.
export function mountDustEarth(canvas, tr, lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const G = grains(240, { vx: VX, vz: VZ, spread: 0.3 });
  const TF = (2 * VZ) / P.g.near + 0.9, NS = 90, SPAN = 14;
  const worlds = [
    { key: "moon", g: P.g.near, air: false, slow: 1, col: GLOBE, name: tr("an-de-moon", "The Moon: no air, the g measured"), fps: P.duke },
    { key: "earth", g: P.g.earth, air: true, slow: 1, col: FLAT, name: tr("an-de-earth", "The Earth, at the camera's speed"), fps: P.duke },
    { key: "slow", g: P.g.earth, air: true, slow: S, col: SEA, name: tr("an-de-slow", "The Earth, filmed fast, shown slowed"), fps: FPS_NEED },
  ];
  // trajectoires échantillonnées sur l'horloge du film (NS pas), intégrées une fois (1 ms réel)
  for (const w of worlds) {
    w.paths = G.map((gr) => {
      const out = [], vx = gr.vx * w.slow, vz = gr.vz * w.slow, Treal = TF / w.slow, h = 0.001;
      let x = 0, z = 0, ux = vx, uz = vz, t = 0;
      for (let i = 0; i <= NS; i++) {
        const target = (Treal * i) / NS;
        while (t < target - 1e-12) {
          if (w.air) { const v = Math.hypot(ux, uz), kk = kappaDrag(gr.d, v); ux -= kk * ux * h; uz -= (w.g + kk * uz) * h; } else uz -= w.g * h;
          x += ux * h; z += uz * h; t += h;
          if (z < 0) { z = 0; ux = 0; uz = 0; }
        }
        out.push([x, z]);
      }
      return out;
    });
  }
  return anim2d(canvas, { span: SPAN, u0: 0.55, draw(ctx, W, H, u) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const side = W >= 600, phone = W < 480;
    const TT = 8 + 17 * text(ctx, tr("an-de-t", "The same throw on the Moon, on the Earth, and on the Earth in slow motion"), 10, 16, { size: phone ? 12 : 13, bold: true, maxW: W - 20 });
    const foot = phone ? 66 : 32, h = H - TT - foot, tf = Math.min(1, u / 0.8) * TF, i = Math.round((tf / TF) * NS);
    const zTop = (VZ * VZ) / (2 * P.g.near) * 1.15, xR = VX * TF * 1.35;
    worlds.forEach((w, j) => {
      const A = side ? { x: 6 + (j * (W - 12)) / 3, y: TT, w: (W - 12) / 3 - 6, h } : { x: 8, y: TT + (j * h) / 3, w: W - 16, h: h / 3 - 4 };
      if (side) { const hh = Math.min(h, ((A.w - 12) * zTop) / (xR + 0.4) + 74); A.y += (h - hh) / 2; A.h = hh; }
      const sc = Math.min((A.w - 12) / (xR + 0.4), (A.h - 46) / zTop), gx = A.x + 10, gy = A.y + A.h - 12;
      ctx.fillStyle = "#f1f2f4"; ctx.fillRect(A.x, A.y, A.w, A.h);
      ctx.save(); ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
      ctx.strokeStyle = "#9b8f7a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(A.x, gy); ctx.lineTo(A.x + A.w, gy); ctx.stroke();
      for (let q = 0; q < G.length; q++) {
        const [x, z] = w.paths[q][i], d = G[q].d, r = d > 300e-6 ? 1.8 : d > 60e-6 ? 1.2 : 0.8;
        ctx.fillStyle = `rgba(70,60,50,${d > 60e-6 ? 0.75 : 0.45})`; ctx.fillRect(gx + x * sc - r / 2, gy - z * sc - r / 2, r, r);
      }
      // la parabole mesurée (sommet du nuage B), pour comparer
      ctx.strokeStyle = "rgba(29,78,216,0.5)"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1; ctx.beginPath();
      for (let q = 0; q <= 40; q++) { const t = (TF * q) / 40, x = VX * t, z = VZ * t - 0.5 * P.g.near * t * t; if (z < 0) break; q ? ctx.lineTo(gx + x * sc, gy - z * sc) : ctx.moveTo(gx + x * sc, gy - z * sc); }
      ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      text(ctx, w.name, A.x + 6, A.y + 14, { size: phone ? 10 : 10.5, bold: true, c: w.col, maxW: A.w - 12 });
      text(ctx, `${tr("an-de-film", "film")} ${nf(tf, 2)} s · ${tr("an-de-real", "real")} ${nf(tf / w.slow, 2)} s · ${tr("an-de-cam", "camera")} ${nf(w.fps, 0)} ${tr("an-de-fps", "frames/s")}`, A.x + 6, A.y + 28, { size: 9.5, c: SOFT, mono: true, maxW: A.w - 12 });
      if (w.air && u > 0.15) {
        const flying = G.filter((gr, q) => w.paths[q][i][1] > 0.02).length;
        text(ctx, `${tr("an-de-fly", "grains in flight")}: ${flying}/${G.length} · ${tr("an-de-fines", "the fine ones stop within centimetres")}`, A.x + 6, A.y + (w.key === "slow" ? 56 : 42), { size: 9.5, c: w.col, maxW: A.w - 12 });
      }
      if (w.key === "slow" && u > 0.55) text(ctx, `${nf(run1.met, 0)} s ${tr("an-de-drive", "of driving")} → ${nf((run1.met * FPS_NEED) / P.duke, 0)} s ${tr("an-de-offilm", "of film")}`, A.x + 6, A.y + 42, { size: 9.5, c: SEA, maxW: A.w - 12 });
    });
    text(ctx, tr("an-de-foot", "dashed: top of the measured cloud · 240 grains of lunar-soil sizes · in air, what the wheel's wake lifts hangs (20 µm: {v} cm/s)").replace("{v}", nf(P.air.fall20 * 100, 1)), 10, H - foot + 12, { size: 9.5, c: SOFT, maxW: W - 20 });
    stamp2d(ctx, W, tr("an-de-st", "true scale, metres; sea-level air"), false, H);
  } });
}

/* ---- les figures ---------------------------------------------------------------------------------------------- */
/** Formule : un nuage lancé d'un coup s'étale comme t et tombe de ½gt² en bloc ; le contour à fraction fixe suit une parabole. */
function figFxDust(tr) {
  const f = FIG.make({ w: 380, h: 230, alt: tr("fx-dust-alt", "A cloud of dust thrown at once from a point on the ground, drawn at three times. Each grain has its own launch velocity, so the cloud is the set of launch velocities stretched by the time t and lowered by one half g t squared as a block. Its outline at a fixed fraction of its brightest point is the same set of velocities at every time; the top of that outline rises and falls on a parabola of the same g.") });
  const gx = 40, gy = 200, vx = 60, hgt = (t) => 110 * t - 30 * t * t;
  f.ground(gy, 10, 370);
  f.dot(gx, gy, { r: 3.5 }); f.note(gx - 4, gy + 15, tr("fx-dust-0", "thrown at t = 0"), { size: 9.5, anchor: "start" });
  let d = "";
  for (let k = 0; k <= 40; k++) { const t = (k / 40) * 3.6; d += (k ? "L" : "M") + (gx + vx * t).toFixed(1) + " " + (gy - hgt(t)).toFixed(1); }
  f.path(d, { c: C.globe, w: 1.6, dash: "5 3" });
  for (const [t, lab] of [[0.7, "t₁"], [1.5, "t₂"], [2.6, "t₃"]]) {
    const px = gx + vx * t, py = gy - hgt(t), r = 14 * t;
    f.ellipse(px, py + r, r, r, { c: C.soft, w: 1, fill: "rgba(120,110,95,0.15)" });
    f.dot(px, py, { r: 3, c: C.globe });
    f.note(px + r + 3, py + r + 4, lab, { size: 10 });
  }
  f.arrow(300, 40, 300, 74, { c: C.flat, w: 1.6 }); f.note(306, 60, "−½ g t²", { size: 10.5, c: C.flat });
  f.note(10, 16, tr("fx-dust-1", "r = r₀ + v t − ½ g t² for every grain"), { size: 10 });
  f.note(10, 30, tr("fx-dust-2", "blue: the top of the 50 % outline, a parabola"), { size: 9.5, c: C.globe });
  stamp(f, tr, tr("fx-sch", "schematic"));
  return f;
}
/** Les g trouvés : les trois contours du nuage B, les nuages rejetés, Hsu et Horányi, Michelotti et Simon ; la Lune, la Terre. */
function figG(tr) {
  const f = FIG.make({ w: 380, h: 270, alt: tr("fx-dustg-alt", "The acceleration of the falling dust found by each method, on a scale from 0 to 11 metres per second squared. Cloud B at its three outlines gives about 1.6 to 1.7; allowing that the dust came from the far rear wheel raises it to about 2. The rejected clouds scatter from below zero to 10 because their outlines disagree. Hsu and Horányi in 2012 found 1.48 and 1.47; Michelotti and Simon in 2024 found 2.8. The Moon's gravity, 1.62, and the Earth's, 9.81, are marked.") });
  const ox = 132, w = 236, X = (g) => ox + (Math.max(-0.5, Math.min(11, g)) / 11) * w, top = 34, dy = 22;
  f.axes(ox, 236, w + 4, 210, {});
  for (const g of [0, 2, 4, 6, 8, 10]) { f.line(X(g), top - 6, X(g), 236, { c: "#eef0f3", w: 1 }); f.note(X(g), 250, String(g), { size: 9.5, anchor: "middle" }); }
  f.note(ox + w, 264, "m/s²", { size: 9.5, anchor: "end" });
  f.line(X(P.g.moon), top - 10, X(P.g.moon), 236, { c: C.sea, w: 1.4, dash: "4 3" }); f.note(X(P.g.moon) + 3, top - 12, tr("fx-dustg-moon", "Moon 1.62"), { size: 9.5, c: C.sea });
  f.line(X(P.g.earth), top - 10, X(P.g.earth), 236, { c: C.flat, w: 1.4, dash: "4 3" }); f.note(X(P.g.earth) - 3, top - 12, tr("fx-dustg-earth", "Earth 9.81"), { size: 9.5, c: C.flat, anchor: "end" });
  const row = (i, label, pts, o = {}) => {
    const y = top + i * dy;
    f.note(ox - 6, y + 4, label, { size: 9.5, anchor: "end", c: o.c || C.ink });
    for (const [g, u, hollow] of pts) {
      if (u) f.line(X(g - u), y, X(g + u), y, { c: o.c || C.globe, w: 1.2 });
      if (g > 11) { f.arrow(X(10.4), y, X(11), y, { c: o.c || C.soft, w: 1.2 }); continue; }
      if (g < -0.5) { f.arrow(X(0.9), y, X(0.1), y, { c: o.c || C.soft, w: 1.2 }); continue; }
      f.circle(X(g), y, 3.2, { c: o.c || C.globe, w: 1.3, fill: hollow ? "#fff" : (o.c || C.globe) });
    }
  };
  const B = P.clouds.find((c) => c.id === "B"), Cc = P.clouds.find((c) => c.id === "C"), B1 = P.clouds.find((c) => c.id === "B1");
  row(0, tr("fx-dustg-b", "cloud B, 3 outlines"), B.levels.map((l) => [l.g, l.gUnc]));
  row(1, tr("fx-dustg-bm", "cloud B, near wheel"), [[P.g.near, P.g.unc]]);
  { const y = top + 2 * dy; f.note(ox - 6, y + 4, tr("fx-dustg-far", "if from the far wheel"), { size: 9.5, anchor: "end" }); f.line(X(P.g.farLo), y, X(P.g.farHi), y, { c: C.globe, w: 3 }); }
  row(3, tr("fx-dustg-c", "cloud C (rejected)"), Cc.levels.map((l) => [l.g, l.gUnc, true]), { c: C.soft });
  row(4, tr("fx-dustg-b1", "cloud B1 (rejected)"), B1.levels.map((l) => [l.g, 0, true]), { c: C.soft });
  row(5, tr("fx-dustg-hsu", "Hsu & Horányi 2012"), [[1.48, 0.29], [1.47, 0.27]], { c: "#6d28d9" });
  row(6, tr("fx-dustg-mich", "Michelotti & Simon 2024"), [[2.8, 0.08]], { c: "#6d28d9" });
  f.note(ox + 4, top + 7 * dy + 6, tr("fx-dustg-note", "this page: 24 frames/s; theirs as published"), { size: 9, c: C.soft });
  axesStamp(f, tr, tr("fx-dustg-st", "error bars ±1σ"));
  return f;
}
/** Formule du ralenti : g_film = g/s², s = cadence de prise de vue / 24 ; les images comptées contre celles qu'il faudrait. */
function figSlow(tr) {
  const f = FIG.make({ w: 380, h: 250, alt: tr("fx-dslow-alt", "Bars of film frames for the two runs of the camera. Counted on the film: about 1,625 and 1,703 frames. At the 24 frames per second Duke set, the 65 and 72 seconds between his marks make 1,560 and 1,728 frames. A camera running about 59 frames per second, which slowed to 24 would turn the Earth's gravity into the measured one, would have made about 3,800 and 4,200. Below, the rover's speed measured on the film, 8.3 km/h, against the 20 km/h the slowed film would need, and the 10 km/h Young read on the speedometer.") });
  const ox = 96, w = 270, F = 5000, X = (n) => ox + (n / F) * w;
  f.axes(ox, 172, w + 4, 150, {});
  for (const n of [0, 1000, 2000, 3000, 4000, 5000]) { f.line(X(n), 26, X(n), 172, { c: "#eef0f3", w: 1 }); f.note(X(n), 186, fmt(n, 0), { size: 9, anchor: "middle" }); }
  f.note(ox + w, 198, tr("fx-dslow-x", "film frames in the run"), { size: 9.5, anchor: "end" });
  [run1, run2].forEach((r, j) => {
    const y = 40 + j * 66;
    f.note(ox - 6, y + 14, `${tr("fx-dslow-run", "run")} ${j + 1} · ${r.met} s`, { size: 10, anchor: "end" });
    f.add(rect(X(0), y, X(r.film) - X(0), 11, C.globe)); f.note(X(r.film) + 4, y + 9, tr("fx-dslow-c", "counted"), { size: 9, c: C.globe });
    f.add(rect(X(0), y + 14, X(r.met * 24) - X(0), 11, "#93c5fd")); f.note(X(r.met * 24) + 4, y + 23, tr("fx-dslow-24", "24 /s"), { size: 9, c: C.soft });
    f.add(rect(X(0), y + 28, X(r.met * FPS_NEED) - X(0), 11, C.flat)); f.note(Math.min(X(r.met * FPS_NEED) + 4, 330), y + 37, `${Math.round(FPS_NEED)} /s`, { size: 9, c: C.flat });
  });
  const y = 214, V = (kmh) => ox + (kmh / 24) * w;
  f.note(ox - 6, y + 4, tr("fx-dslow-v", "rover km/h"), { size: 10, anchor: "end" });
  f.line(V(0), y, V(24), y, { c: C.faint, w: 1 });
  f.circle(V(P.speed.kmh), y, 4, { c: C.globe, fill: C.globe }); f.note(V(P.speed.kmh), y + 16, `${fmt(P.speed.kmh, 1)} ${tr("fx-dslow-film", "film")}`, { size: 9, anchor: "middle", c: C.globe });
  f.circle(V(P.speed.young), y, 4, { c: C.sea, fill: "#fff", w: 1.4 }); f.note(V(P.speed.young), y - 8, `10 ${tr("fx-dslow-young", "Young's dial")}`, { size: 9, anchor: "middle", c: C.sea });
  f.circle(V(P.speed.kmh * S), y, 4, { c: C.flat, fill: C.flat }); f.note(V(P.speed.kmh * S), y + 16, `${fmt(P.speed.kmh * S, 0)} ${tr("fx-dslow-need", "if slowed")}`, { size: 9, anchor: "middle", c: C.flat });
  axesStamp(f, tr, tr("fx-dslow-st", "counted on the transfer; Duke's marks ±2 s"));
  return f;
}
function rect(x, y, w, h, fill) { const e = document.createElementNS("http://www.w3.org/2000/svg", "rect"); e.setAttribute("x", x); e.setAttribute("y", y); e.setAttribute("width", Math.max(0, w)); e.setAttribute("height", h); e.setAttribute("fill", fill); return e; }
/** Formule de l'air : X(t) du sommet dans le repère du rover, mesuré, contre ce que l'air ferait si le film était ralenti. */
function figDrag(tr) {
  const f = FIG.make({ w: 380, h: 250, alt: tr("fx-ddrag-alt", "How far the top of cloud B lies behind the rear wheel, minus a straight line in time, frame by frame: the measured points scatter within about a pixel, a centimetre or two at the rover, with no curve. Air would slow the dust over the ground, and seen from the rover the dust would drift back faster and faster: the curves show it for grains of 0.1, 0.3 and 1 mm if the film were the Earth slowed down, and for 1 mm without slowing.") });
  const pts = mid.pts, n0 = pts[0][0], U0 = P.air.u0, V = P.speed.px;
  // résidus de la droite X = X0 + (V + u0) t (le vide), et les courbes de l'air
  const tt = pts.map((p) => p[0] - n0), lin = (() => { const n = tt.length, sx = tt.reduce((a, b) => a + b, 0), sy = pts.reduce((a, p) => a + p[1], 0), sxx = tt.reduce((a, b) => a + b * b, 0), sxy = tt.reduce((a, b, i) => a + b * pts[i][1], 0); const b = (n * sxy - sx * sy) / (n * sxx - sx * sx); return [(sy - b * sx) / n, b]; })();
  const res = pts.map((p, i) => (p[1] - (lin[0] + lin[1] * tt[i])) / K * 100);
  const curve = (d, slow) => tt.map((t) => { const v = (Math.abs(U0) / K / DT) * slow, kr = kappaDrag(d, v), kv = (kr * DT) / slow; const dx = kv > 0 ? U0 * ((1 - Math.exp(-kv * t)) / kv - t) : 0; return dx / K * 100; });
  const ox = 46, oy = 200, w = 316, hh = 160, T1 = tt[tt.length - 1], lim = 12;
  const X = (t) => ox + (t / T1) * w, Y = (cm) => oy - hh / 2 - (Math.max(-lim, Math.min(lim, cm)) / lim) * (hh / 2);
  f.axes(ox, oy, w + 4, hh + 8, {});
  for (const v of [-10, -5, 0, 5, 10]) { f.line(ox, Y(v), ox + w, Y(v), { c: v ? "#eef0f3" : C.faint, w: 1 }); f.note(ox - 4, Y(v) + 3, String(v), { size: 9.5, anchor: "end" }); }
  for (let s = 0; s <= T1 * DT + 1e-9; s += 0.2) f.note(X(s / DT), oy + 14, fmt(s, 1), { size: 9.5, anchor: "middle" });
  f.note(ox + w, oy + 28, tr("fx-ddrag-x", "s since frame ") + n0 + tr("fx-ddrag-x2", " (24 frames/s)"), { size: 9.5, anchor: "end" });
  f.note(ox - 40, oy - hh - 6, tr("fx-ddrag-y", "behind the wheel, minus a straight line (cm)"), { size: 9.5 });
  const pathOf = (ys) => ys.map((y, i) => (i ? "L" : "M") + X(tt[i]).toFixed(1) + " " + Y(y).toFixed(1)).join("");
  [[1e-4, S, "#fca5a5", tr("fx-ddrag-01", "0.1 mm grains")], [3e-4, S, "#f87171", tr("fx-ddrag-03", "0.3 mm")], [1e-3, S, C.flat, tr("fx-ddrag-1", "1 mm")], [1e-3, 1, "#a16207", tr("fx-ddrag-1n", "1 mm, film not slowed")]].forEach(([d, slow, col, lab], j) => {
    const ys = curve(d, slow); f.path(pathOf(ys), { c: col, w: 1.5, dash: slow === 1 ? "4 3" : undefined });
    f.line(ox + 10, Y(-6) + 8 + j * 12, ox + 28, Y(-6) + 8 + j * 12, { c: col, w: 1.8, dash: slow === 1 ? "4 3" : undefined }); f.note(ox + 32, Y(-6) + 11 + j * 12, lab, { size: 9, c: col });
  });
  res.forEach((r, i) => f.dot(X(tt[i]), Y(r), { r: 2.6, c: C.globe }));
  f.note(ox + w - 4, Y(-6) + 11, tr("fx-ddrag-vac", "blue: measured, straight as in a vacuum"), { size: 9.5, c: C.globe, anchor: "end" });
  axesStamp(f, tr, tr("fx-ddrag-st", "air curves: the Earth slowed ×") + fmt(S, 2));
  return f;
}
export const DUST_FIGS = { moonFxDust: figFxDust, moonFigDustG: figG, moonFxSlow: figSlow, moonFxDrag: figDrag };
