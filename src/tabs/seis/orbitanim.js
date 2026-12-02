// Animation de la section R1, R2, R3 (epic40/UC05, demande du propriétaire du 2026-11-29 : « focalisé sur une station, on
// montre R1/R2/R3 sur le globe et sur le plan ; on montre visuellement l'usage de l'horloge pour l'angle »).
// Une station, ANMO (Albuquerque), et Tōhoku 2011, tout tiré du pré-calcul seis-orbit :
//   - à gauche, le globe vu dans le plan du grand cercle qui passe par le séisme E et la station S, S placé à l'angle que
//     donnent les horloges ; deux fronts partent de E en sens opposés à la vitesse angulaire 360°/(R3 − R1), celle que
//     donnent les horloges de la station elle-même, et font le tour : R1, R2, R3, R4 à chaque passage en S ;
//   - à droite, le disque plat (la carte que les enregistrements préfèrent, SEIS_ORBIT.best), E et S à leur place : le front
//     direct (calé sur R1 : le meilleur cas) et l'écho du bord, le chemin le plus court par le bord, à la vitesse ajustée
//     pour ce séisme ; rien ne revient après un tour ;
//   - en bas, l'horloge de la station : l'enveloppe mesurée (100-200 s) déroulée avec le temps, les trains pointés, et
//     l'écho prédit par le plan ; à la fin, le calcul de Δ par les trois heures, à côté du grand cercle des coordonnées.
// Angles vrais (le grand cercle est à l'échelle) ; le disque plat est à l'échelle de la carte.
import { anim2d } from "../../core/anim2d.js";
import { SEIS_ORBIT } from "../../data/presets/seis-orbit.js";

const STA = "ANMO", QK = "tohoku2011";
const INK = "#151a21", SOFT = "#5b6470", FAINT = "#c9ced6", TEAL = "#0f766e", MAG = "#be185d", AMBER = "#b45309", SEA = "#eef6f4";
const D2R = Math.PI / 180;
const fs = (px, w = "") => `${w}${px}px system-ui, sans-serif`;
const num = (lang, x, d = 0) => x.toLocaleString(lang === "fr" ? "fr-FR" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/^-/, "−");
const hm = (s, lang) => { const h = Math.floor(s / 3600), m = Math.round((s - 3600 * h) / 60); return lang === "fr" ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h ${String(m).padStart(2, "0")} min`; };

// projection azimutale équidistante en degrés (comme le pré-calcul : rayon du disque = 180)
const vec = (la, lo) => [Math.cos(la * D2R) * Math.cos(lo * D2R), Math.cos(la * D2R) * Math.sin(lo * D2R), Math.sin(la * D2R)];
const gc = (a, b) => { const p = vec(...a), q = vec(...b); return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) / D2R; };
function ae(c, la, lo) {
  const r = gc(c, [la, lo]);
  const y = Math.sin((lo - c[1]) * D2R) * Math.cos(la * D2R);
  const x = Math.cos(c[0] * D2R) * Math.sin(la * D2R) - Math.sin(c[0] * D2R) * Math.cos(la * D2R) * Math.cos((lo - c[1]) * D2R);
  const az = Math.atan2(y, x); return [r * Math.sin(az), r * Math.cos(az)];
}

/** Les nombres de l'animation (testés : l'écho recalculé ici est celui du pré-calcul). */
export function orbAnimData() {
  const row = SEIS_ORBIT.recs.find((r) => r[0] === QK && r[1] === STA), q = SEIS_ORBIT.quakes.find((x) => x.key === QK);
  const [, , lat, lon, r1, r2, r3, r4, dc, dg] = row;
  const vg = 360 / (r3 - r1), t0 = r1 - dc / vg;   // °/s et instant du séisme, tirés des horloges seules
  const E = ae(SEIS_ORBIT.best, ...q.epi), S = ae(SEIS_ORBIT.best, lat, lon), d = Math.hypot(E[0] - S[0], E[1] - S[1]);
  let P = null, L = Infinity;
  for (let i = 0; i < 1440; i++) { const a = (2 * Math.PI * i) / 1440, p = [180 * Math.sin(a), 180 * Math.cos(a)], l = Math.hypot(p[0] - E[0], p[1] - E[1]) + Math.hypot(p[0] - S[0], p[1] - S[1]); if (l < L) { L = l; P = p; } }
  const vf = q.vFlat / 3600, tf0 = r1 - d / vf;   // le plan reçoit R1 : son front direct est calé dessus
  return { lat, lon, r1, r2, r3, r4, dc, dg, vg, t0, E, S, P, d, echo: L - d, vf, tf0, tEcho: tf0 + L / vf,
    env: SEIS_ORBIT.env[`${QK}/${STA}`], step: SEIS_ORBIT.envStep, qname: q.name };
}

export function mountOrbAnim(cv, t, lang) {
  if (!cv) return null;
  const D = orbAnimData();
  const tA = D.t0 - 300, tB = D.r4 + 900, RUN = 0.86;   // la fin de l'animation reste sur le calcul
  const draw = (ctx, W, H, u) => {
    ctx.fillStyle = "#fdfdfc"; ctx.fillRect(0, 0, W, H);
    const tt = tA + Math.min(1, u / RUN) * (tB - tA), done = u >= RUN;
    const narrow = W < 560;
    // cadres : deux panneaux en haut (ou l'un sous l'autre), l'horloge en bas
    const clockH = narrow ? 168 : 152, top = 6, panH = narrow ? (H - clockH - 8) / 2 : H - clockH - 8;
    const pan = narrow ? [[0, top, W, panH], [0, top + panH, W, panH]] : [[0, top, W / 2, panH], [W / 2, top, W / 2, panH]];
    // ---- le globe : le plan du grand cercle E–S, à l'échelle des angles
    {
      const [x0, y0, w, h] = pan[0], R = Math.min(w - 40, h - 76) / 2 - 14, cx = x0 + w / 2, cy = y0 + 54 + R;
      ctx.font = fs(narrow ? 11 : 12, "700 "); ctx.fillStyle = TEAL; ctx.textAlign = "left"; ctx.fillText(t("oa-g-title", "Globe: the great circle through the earthquake and {s}", { s: STA }), x0 + 8, y0 + 14);
      ctx.font = fs(9.5); ctx.fillStyle = SOFT; ctx.fillText(t("oa-g-sub", "angles to scale; S placed at the angle the clock gives"), x0 + 8, y0 + 27);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.fillStyle = SEA; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 1.4; ctx.stroke();
      const aE = -90 * D2R, pt = (a, rr = R) => [cx + rr * Math.cos(aE + a * D2R), cy + rr * Math.sin(aE + a * D2R)];   // E en haut, angles dans le sens horaire
      // les deux arcs : le petit (vers R1, R3) et le grand (vers R2, R4)
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(15,118,110,.35)"; ctx.beginPath(); ctx.arc(cx, cy, R + 7, aE, aE + D.dc * D2R); ctx.stroke();
      ctx.strokeStyle = "rgba(190,24,93,.3)"; ctx.beginPath(); ctx.arc(cx, cy, R + 7, aE, aE + D.dc * D2R, true); ctx.stroke();
      // l'angle au centre
      const [ex, ey] = pt(0), [sx, sy] = pt(D.dc);
      ctx.strokeStyle = FAINT; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(cx, cy); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, R * 0.22, aE, aE + D.dc * D2R); ctx.stroke();
      const [lx, ly] = pt(D.dc / 2, R * 0.22 + 14); ctx.font = fs(11, "700 "); ctx.fillStyle = INK; ctx.textAlign = "center";
      ctx.fillText(done || tt >= D.r3 ? `Δ = ${num(lang, D.dc)}°` : "Δ = ?", lx, ly + 4);
      // les fronts
      const a = (tt - D.t0) * D.vg;
      if (a > 0) for (const [sgn, col] of [[1, TEAL], [-1, MAG]]) { const [fx, fy] = pt(sgn * a); ctx.beginPath(); ctx.arc(fx, fy, 6, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke(); }
      // E et S
      ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 6, sy + 5); ctx.lineTo(sx - 6, sy + 5); ctx.closePath(); ctx.fillStyle = INK; ctx.fill();
      ctx.font = fs(10.5, "600 "); ctx.textAlign = "center"; ctx.fillText(t("oa-e", "E {q}", { q: D.qname }), ex, ey - 9);
      const [slx, sly] = pt(D.dc, R + 20); ctx.textAlign = slx > cx ? "left" : "right"; ctx.fillText(`S ${STA}`, slx, sly);
      ctx.font = fs(9.5); ctx.fillStyle = SOFT; ctx.textAlign = "center";
      if (a > 0) ctx.fillText(t("oa-g-laps", "lap {n}", { n: Math.floor(a / 360) + 1 }), cx, cy + 4);
    }
    // ---- le disque plat : la meilleure carte, E et S à leur place
    {
      const [x0, y0, w, h] = pan[1], R = Math.min(w - 20, h - 64) / 2 - 8, cx = x0 + w / 2, cy = y0 + 40 + R, k = R / 180;
      const P = (p) => [cx + p[0] * k, cy - p[1] * k];
      ctx.font = fs(narrow ? 11 : 12, "700 "); ctx.fillStyle = AMBER; ctx.textAlign = "left"; ctx.fillText(t("oa-f-title", "Flat disc: the best map for these records"), x0 + 8, y0 + 14);
      ctx.font = fs(9.5); ctx.fillStyle = SOFT; ctx.fillText(t("oa-f-sub", "to the map's scale; speed fitted for this earthquake"), x0 + 8, y0 + 27);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.fillStyle = "#f6efe4"; ctx.fill(); ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke();
      const [ex, ey] = P(D.E), [sx, sy] = P(D.S), [px, py] = P(D.P);
      // le front direct, calé sur R1, coupé au bord
      const rf = (tt - D.tf0) * D.vf * k;
      if (rf > 0) { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip(); ctx.beginPath(); ctx.arc(ex, ey, rf, 0, 7); ctx.strokeStyle = "rgba(180,83,9,.55)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
      // les deux chemins
      ctx.setLineDash([4, 3]); ctx.strokeStyle = TEAL; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.strokeStyle = AMBER; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(px, py); ctx.lineTo(sx, sy); ctx.stroke(); ctx.setLineDash([]);
      // le point de l'écho sur son chemin
      const s = (tt - D.tf0) * D.vf, l1 = Math.hypot(D.P[0] - D.E[0], D.P[1] - D.E[1]);
      if (s > 0 && s < D.d + D.echo) {
        const q = s < l1 ? [D.E[0] + (D.P[0] - D.E[0]) * s / l1, D.E[1] + (D.P[1] - D.E[1]) * s / l1] : (() => { const f = (s - l1) / (D.d + D.echo - l1); return [D.P[0] + (D.S[0] - D.P[0]) * f, D.P[1] + (D.S[1] - D.P[1]) * f]; })();
        const [qx, qy] = P(q); ctx.beginPath(); ctx.arc(qx, qy, 5.5, 0, 7); ctx.fillStyle = AMBER; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 6, sy + 5); ctx.lineTo(sx - 6, sy + 5); ctx.closePath(); ctx.fill();
      ctx.font = fs(10.5, "600 "); ctx.fillStyle = INK; ctx.textAlign = "right"; ctx.fillText("E", ex - 9, ey + 4); ctx.textAlign = sx >= ex ? "left" : "right"; ctx.fillText(`S ${STA}`, sx + (sx >= ex ? 10 : -10), sy + 4);
      ctx.font = fs(9.5); ctx.fillStyle = AMBER; ctx.textAlign = px > cx ? "right" : "left"; ctx.fillText(t("oa-f-rim", "echo from the rim"), px + (px > cx ? -8 : 8), py);
      if (tt > D.r3 - 600) { ctx.font = fs(10.5, "700 "); ctx.fillStyle = AMBER; ctx.textAlign = "center"; ctx.fillText(t("oa-f-nor3", "nothing comes back after a lap"), cx, cy + R + 16); }
    }
    // ---- l'horloge de la station
    {
      const y0 = H - clockH, x0 = narrow ? 10 : 18, x1 = W - (narrow ? 10 : 18), yb = y0 + 72, X = (s) => x0 + ((s - tA) / (tB - tA)) * (x1 - x0);
      ctx.strokeStyle = FAINT; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x1, yb); ctx.stroke();
      ctx.font = fs(9.5); ctx.fillStyle = SOFT; ctx.textAlign = "center";
      for (let h = 0; h <= 6; h++) { const s = D.t0 + 3600 * h; if (s > tA && s < tB) { ctx.fillText(`${h} h`, X(s), yb + 12); ctx.beginPath(); ctx.moveTo(X(s), yb); ctx.lineTo(X(s), yb + 3); ctx.stroke(); } }
      ctx.textAlign = "left"; ctx.fillText(t("oa-c-title", "the clock at {s}: ground motion, 100–200 s (log)", { s: STA }), x0, y0 + 2);
      // l'enveloppe mesurée, jusqu'au curseur
      const LMIN = Math.log10(1 / 300), Y = (v) => yb - 2 - ((Math.log10(Math.max(v, 1 / 300)) - LMIN) / -LMIN) * 44;
      ctx.beginPath(); let on = false;
      D.env.forEach((v, i) => { const s = i * D.step; if (s < tA || s > Math.min(tt, tB)) return; const x = X(s), y = Y(v); on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; });
      ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
      // les trains pointés, quand le front les atteint
      for (const [k, lab, col] of [["r1", "R1", TEAL], ["r2", "R2", MAG], ["r3", "R3", TEAL], ["r4", "R4", MAG]]) {
        if (tt < D[k]) continue; const x = X(D[k]);
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, yb - 48); ctx.lineTo(x, yb); ctx.stroke();
        ctx.font = fs(10.5, "700 "); ctx.fillStyle = col; ctx.textAlign = "center"; ctx.fillText(lab, x, yb - 51);
      }
      if (tt >= D.tEcho) { const x = X(D.tEcho); ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.moveTo(x, yb + 16); ctx.lineTo(x, yb - 30); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = fs(9.5, "600 "); ctx.fillStyle = AMBER; ctx.textAlign = "center"; ctx.fillText(t("oa-c-echo", "flat: echo"), x, yb + 26); }
      if (!done) { const x = X(tt); ctx.strokeStyle = "rgba(21,26,33,.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y0 + 14); ctx.lineTo(x, yb + 4); ctx.stroke(); }
      // le calcul
      ctx.textAlign = "left"; const ty = yb + 46;
      if (tt >= D.r3) {
        ctx.font = fs(narrow ? 10.5 : 11.5, "700 "); ctx.fillStyle = TEAL;
        const c1 = "Δ = 180° × (1 − (R2 − R1)/(R3 − R1))", c2 = t("oa-c-calc", "= 180° × (1 − {a}/{b}) = {d}°", { a: hm(D.r2 - D.r1, lang), b: hm(D.r3 - D.r1, lang), d: num(lang, D.dc) });
        if (narrow) { ctx.fillText(c1, x0, ty - 8); ctx.fillText(c2, x0, ty + 8); } else ctx.fillText(`${c1} ${c2}`, x0, ty);
        ctx.font = fs(10); ctx.fillStyle = SOFT;
        ctx.fillText(t("oa-c-cmp", "great circle from the coordinates: {g}° · flat echo {m} min before R2", { g: num(lang, D.dg), m: num(lang, (D.r2 - D.tEcho) / 60) }), x0, ty + (narrow ? 26 : 16));
      } else { ctx.font = fs(10); ctx.fillStyle = SOFT; ctx.fillText(t("oa-c-wait", "one clock: the angle comes out once R3 is in"), x0, ty); }
    }
  };
  return anim2d(cv, { span: 26, draw, u0: 0 });
}
