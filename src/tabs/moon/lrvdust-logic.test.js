// La poussière du rover d'Apollo 16 : la logique de la page rejoue les nombres de fog build moon-lrvdust.
import { test } from "node:test";
import assert from "node:assert/strict";
import { quad, cloudTrack, gOf, slowFactor, fpsNeeded, kappaDrag, terminal, grains } from "./lrvdust-logic.js";
import { MOON_LRVDUST as P } from "../../data/presets/moon-lrvdust.js";

test("quad retrouve une parabole exacte", () => {
  const t = [-3, -1, 0, 2, 5], c = quad(t, t.map((x) => 1 + 2 * x - 0.25 * x * x));
  [1, 2, -0.25].forEach((v, i) => assert.ok(Math.abs(c[i] - v) < 1e-9));
});

test("la parabole de la page est celle du Go (même a, même g)", () => {
  for (const c of P.clouds) for (const lv of c.levels) {
    if (lv.pts.length < 6) continue;
    const T = cloudTrack(c, lv);
    assert.ok(Math.abs(T.a - lv.a) < 2e-4, `${c.id} ${lv.f}: ${T.a} vs ${lv.a}`);
    assert.ok(Math.abs(gOf(T.a, P.scale.k, P.dt) - lv.g) < 0.01);
  }
});

test("le ralenti qu'il faudrait, et le résultat gardé", () => {
  const kept = P.clouds.filter((c) => c.kept);
  assert.equal(kept.length, 1);
  assert.ok(P.g.near > 1.3 && P.g.near < 2.1, `g ${P.g.near}`);
  assert.ok(Math.abs(slowFactor(1.6) - Math.sqrt(9.81 / 1.6)) < 1e-12);
  assert.ok(fpsNeeded(P.g.near) > 50 && fpsNeeded(P.g.near) < 65);
  assert.ok(Math.abs(P.fps - 24) < 2 * P.fpsUnc + 0.5, `caméra ${P.fps} ± ${P.fpsUnc}`);
});

test("l'air : freinage plus fort pour les petits grains, chute lente des fines", () => {
  assert.ok(kappaDrag(20e-6, 2) > kappaDrag(1e-3, 2));
  const w = terminal(20e-6);
  assert.ok(Math.abs(w - P.air.fall20) / P.air.fall20 < 0.05, `${w} vs ${P.air.fall20}`);   // Stokes dans le Go
  const g = grains(50, { vx: 1, vz: 2 });
  assert.equal(g.length, 50);
  assert.ok(g.every((x) => x.vx <= 1 && x.vz <= 2 && x.d > 0));
});
