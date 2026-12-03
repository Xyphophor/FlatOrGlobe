import { test } from "node:test";
import assert from "node:assert/strict";
import { huddartDip, dipArcmin, almanacDip, kFromDip, MAINE } from "./sextant.js";

test("Huddart : la somme réduite dépasse 180° de deux dips, 12′50″", () => {
  const h = huddartDip();
  assert.ok(Math.abs(h.twoD - (12 + 50 / 60)) < 1e-9 && Math.abs(h.D - h.twoD / 2) < 1e-12);
});

test("dip du globe nu, table des almanachs, k retrouvé", () => {
  assert.ok(Math.abs(dipArcmin(10) - Math.sqrt(20 / 6371000) * 180 / Math.PI * 60) < 1e-3);   // √(2h/R), sans réfraction
  assert.ok(Math.abs(almanacDip(100) - 17.6) < 1e-9);
  assert.ok(Math.abs(kFromDip(dipArcmin(MAINE.eye, 0.13), MAINE.eye) - 0.13) < 1e-4);   // inverse aux petits angles
});
