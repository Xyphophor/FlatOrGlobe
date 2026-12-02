import { test } from "node:test";
import assert from "node:assert/strict";
import { fold, matchWord, fuzzyScore, fuzzySearch, highlight } from "./fuzzy.js";

test("fold: case and accents, same length", () => {
  assert.equal(fold("Éclipse Ω"), "eclipse ω");
  assert.equal(fold("Rømer"), "romer");
  for (const s of ["Rømer", "Gaußhoff", "naïve", "Dôme"]) assert.equal(fold(s).length, s.length);
});

test("matchWord: letters in order, not necessarily adjacent", () => {
  assert.ok(matchWord("hdn", "hidden height"));
  assert.equal(matchWord("xyz", "hidden height"), null);
  assert.equal(matchWord("tnh", "hint"), null);   // order matters
  assert.deepEqual(matchWord("hh", "hidden height").pos, [0, 7]);   // both word starts beat "hidden"'s inner letters
});

test("contiguous and word-start matches score higher", () => {
  const a = fuzzyScore("seis", "Seismology").score, b = fuzzyScore("seis", "Some eclipse issues").score;
  assert.ok(a > b);
});

test("several words, any order, accents ignored", () => {
  assert.ok(fuzzyScore("radius eclipse", "The Earth's shadow on the Moon: éclipses give the radius"));
  assert.equal(fuzzyScore("radius zzz", "radius"), null);
});

test("fuzzySearch ranks the obvious answer first", () => {
  const items = [
    { title: "Foucault pendulum" }, { title: "Flight times" }, { title: "Pressure wave of Hunga Tonga" }, { title: "Horizon dip" },
  ];
  assert.equal(fuzzySearch("tonga", items)[0].item.title, "Pressure wave of Hunga Tonga");
  assert.equal(fuzzySearch("fouc", items)[0].item.title, "Foucault pendulum");
  assert.equal(fuzzySearch("dip", items)[0].item.title, "Horizon dip");
  assert.equal(fuzzySearch("", items).length, 0);
});

test("fuzzySearch falls back on the extra words", () => {
  const r = fuzzySearch("krakatoa", [{ title: "Pressure waves", more: "Krakatoa 1883" }, { title: "Tides" }]);
  assert.equal(r.length, 1); assert.deepEqual(r[0].pos, []);
});

test("highlight escapes and marks", () => {
  assert.equal(highlight("a<b", [0, 2]), "<mark>a</mark>&lt;<mark>b</mark>");
  assert.equal(highlight("abc", [0, 1]), "<mark>ab</mark>c");
});
