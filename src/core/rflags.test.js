// Les drapeaux « où le rayon pourrait entrer » (2026-11-29) : la règle du propriétaire, « quand un des drapeaux bascule,
// c'est une validation », vérifiée contre les classes de src/data/evidence.js ; tout calcul de rayon classé mesure a ses
// drapeaux ; chaque drapeau a sa note en anglais et en français.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RADIUS_FLAGS, RF_STATES, NO_GLOBE, flagClass, needsNoGlobe } from "../data/radius-flags.js";
import { EVIDENCE } from "../data/evidence.js";

// sections classées mesure qui ne donnent PAS un rayon (rotation Ω, unité astronomique, forme de l'ombre, durée du jour,
// lois de Kepler, orbites ; le signe du dip au sextant, 2026-12-03) : elles n'ont pas de drapeaux de rayon
const NOT_RADIUS = ["rot/rot-h2ring", "rot/rot-h2fall", "orb/orb-h2ab", "orb/orb-h2par", "sat/sat-h2fit", "sat/sat-h2kep", "moon/moon-h2shape", "sun/romer-m-h2", "sun/dl-h2", "seis/sq-horb", "mag/mg-obs-hP", "dip/dip-sx-h2", "moon/moon-h2dust"];   // moon-h2dust : g de la Lune, aucun rayon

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

// epic40 (2026-11-29) : le globe retiré. Tout calcul dont un drapeau bascule, ou qui porte une réduction ◐, dit ce qui
// reste sans le globe, ou pourquoi ce n'est pas faisable ici ; chaque entrée a ses textes en anglais et en français.
test("le globe retiré : chaque validation et chaque ◐ a son « sans le globe »", () => {
  for (const [id, f] of Object.entries(RADIUS_FLAGS)) if (needsNoGlobe(f)) assert.ok(NO_GLOBE[id], `${id} : ni calcul sans le globe, ni raison écrite`);
  for (const [id, kind] of Object.entries(NO_GLOBE)) {
    const [tab, k] = id.split("/");
    assert.ok(["done", "none"].includes(kind), `${id} : ${kind}`);
    assert.ok(RADIUS_FLAGS[id] || EVIDENCE[tab]?.[k]?.cls === "check", `${id} : ni drapeaux ni validation`);
  }
  for (const l of ["en", "fr"]) {
    const d = JSON.parse(readFileSync(new URL(`../i18n/${l}/rflags.json`, import.meta.url), "utf8"));
    for (const s of ["ng-head-done", "ng-head-none", "ng-aria"]) assert.ok(d[s], `${l} ${s}`);
    for (const [id, kind] of Object.entries(NO_GLOBE)) {
      assert.ok(d[`ng.${id}`], `${l} ng.${id}`);
      if (kind === "done") assert.ok(d[`ng.${id}.note`], `${l} ng.${id}.note`);
    }
  }
});
