// Les drapeaux « où le rayon pourrait entrer » (2026-11-29) : la règle du propriétaire, « quand un des drapeaux bascule,
// c'est une validation », vérifiée contre les classes de src/data/evidence.js ; tout calcul de rayon classé mesure a ses
// drapeaux ; chaque drapeau a sa note en anglais et en français.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RADIUS_FLAGS, RF_STATES, flagClass } from "../data/radius-flags.js";
import { EVIDENCE } from "../data/evidence.js";

// sections classées mesure qui ne donnent PAS un rayon (rotation Ω, unité astronomique, forme de l'ombre, durée du jour,
// lois de Kepler, orbites) : elles n'ont pas de drapeaux de rayon
const NOT_RADIUS = ["rot/rot-h2ring", "rot/rot-h2fall", "orb/orb-h2ab", "orb/orb-h2par", "sat/sat-h2fit", "sat/sat-h2kep", "moon/moon-h2shape", "sun/romer-m-h2", "sun/dl-h2"];

test("un drapeau qui bascule fait une validation, et une mesure n'en a aucun qui bascule", () => {
  for (const [id, f] of Object.entries(RADIUS_FLAGS)) {
    const [tab, k] = id.split("/"), e = EVIDENCE[tab]?.[k];
    assert.ok(e, `${id} : section sans classe dans evidence.js`);
    assert.equal(e.cls, flagClass(f), `${id} : classe ${e.cls}, les drapeaux disent ${flagClass(f)}`);
    for (const w of ["refr", "dist", "other"]) assert.ok(RF_STATES[w].includes(f[w]), `${id}.${w} : état inconnu ${f[w]}`);
    if (f.dist === "reduced") assert.ok(f.size, `${id} : une réduction dit sa taille`);
  }
});

test("chaque calcul de rayon classé mesure a ses drapeaux", () => {
  for (const [tab, secs] of Object.entries(EVIDENCE)) for (const [k, e] of Object.entries(secs)) {
    const id = `${tab}/${k}`;
    if (e.cls === "measure" && !NOT_RADIUS.includes(id)) assert.ok(RADIUS_FLAGS[id], `${id} : mesure sans drapeaux`);
  }
});

test("textes des drapeaux en anglais et en français", () => {
  for (const l of ["en", "fr"]) {
    const d = JSON.parse(readFileSync(new URL(`../i18n/${l}/rflags.json`, import.meta.url), "utf8"));
    for (const [w, S] of Object.entries(RF_STATES)) for (const s of S) assert.ok(d[`s-${w}-${s}`], `${l} s-${w}-${s}`);
    for (const id of Object.keys(RADIUS_FLAGS)) for (const w of ["refr", "dist", "other"]) assert.ok(d[`${id}.${w}`], `${l} ${id}.${w}`);
  }
});
