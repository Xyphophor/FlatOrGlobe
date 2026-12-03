import { test } from "node:test";
import assert from "node:assert/strict";
import { calibrate, droop, moments, straightKt, geometry, qOf, SOCK, KT } from "./windsock.js";

const DEG = Math.PI / 180;

test("calibration puts the sock 5° below horizontal at the FAA's 15 knots", () => {
  const sg = calibrate();
  assert.ok(Math.abs(droop(sg, 15) / DEG - 5) < 0.01);
  assert.ok(sg > 0.03 && sg < 0.3, `fabric ${sg} kg/m²`);
});

test("the moments balance at the equilibrium droop", () => {
  const sg = calibrate();
  for (const v of [2, 5, 9, 13]) {
    const th = droop(sg, v), m = moments(sg, v, th);
    assert.ok(Math.abs(m.weight - m.stiff - m.push) < 1e-6 * m.weight, `v = ${v}`);
  }
});

test("the droop falls monotonically with the wind; straight once the stiffness alone carries the weight", () => {
  const sg = calibrate();
  let prev = 91;
  for (let v = 0.5; v <= 20; v += 0.5) { const d = droop(sg, v) / DEG; assert.ok(d <= prev + 1e-9); prev = d; }
  const vs = straightKt(sg);
  assert.equal(droop(sg, vs + 0.01), 0);
  assert.ok(droop(sg, vs - 0.5) > 0);
});

test("dynamic pressure and geometry", () => {
  assert.ok(Math.abs(qOf(15) - 0.5 * 1.225 * (15 * KT) ** 2) < 1e-12);
  const g = geometry();
  assert.ok(Math.abs(g.Lf - SOCK.L * 5 / 8) < 1e-12);
  assert.ok(g.a > 0 && g.a < g.Lf / 2, "centre of gravity nearer the wide end");
});
