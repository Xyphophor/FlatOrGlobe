// MP4 fragmenté → MP4 ordinaire (2026-12-03) : un fichier fragmenté fabriqué par mp4-muxer lui-même, irrégulier dans le temps
// comme MediaRecorder, puis réécrit ; la sortie a sa moov en tête, sans moof, et les images recalées à 30 i/s.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Muxer, ArrayBufferTarget } from "mp4-muxer";
import { parseFragmented, remuxFragmented } from "./fmp4-remux.js";

// avcC minimal (Baseline 4.0) : version, profil 66, compat, niveau 40, longueur NAL 4, une SPS et une PPS factices
const avcC = new Uint8Array([1, 66, 0xe0, 40, 0xff, 0xe1, 0, 4, 0x67, 66, 0xe0, 40, 1, 0, 2, 0x68, 0xce]);
const top = (buf) => { const b = new Uint8Array(buf), out = []; for (let o = 0; o + 8 <= b.length;) { const s = new DataView(b.buffer, b.byteOffset + o).getUint32(0); out.push(String.fromCharCode(...b.slice(o + 4, o + 8))); o += s; } return out; };

function fragmented(n) {
  const target = new ArrayBufferTarget();
  const mux = new Muxer({ target, video: { codec: "avc", width: 1080, height: 1920 }, fastStart: "fragmented", minFragmentDuration: 1 });
  let t = 0;
  for (let i = 0; i < n; i++) {
    const dur = 30000 + (i % 3) * 9000;                          // µs, irrégulier
    mux.addVideoChunkRaw(new Uint8Array([0, 0, 0, 2, i & 255, 7]), i % 30 === 0 ? "key" : "delta", t, dur,
      i === 0 ? { decoderConfig: { codec: "avc1.420028", description: avcC, codedWidth: 1080, codedHeight: 1920 } } : undefined);
    t += dur;
  }
  mux.finalize();
  return target.buffer;
}

test("un MP4 fragmenté est relu image par image", () => {
  const P = parseFragmented(fragmented(90));
  assert.equal(P.samples.length, 90);
  assert.equal(P.width, 1080); assert.equal(P.height, 1920); assert.equal(P.codec, "avc1.42e028");   // lu dans l'avcC (compat 0xe0), pas dans la config donnée au muxer
  assert.deepEqual(P.samples.filter((s) => s.key).length, 3);
  assert.deepEqual([...P.samples[5].data], [0, 0, 0, 2, 5, 7]);
});

test("réécrit à plat et recalé à 30 i/s", async () => {
  const f = fragmented(90);
  assert.ok(top(f).includes("moof"));
  const r = await remuxFragmented(new Uint8Array(f), 30, Muxer, ArrayBufferTarget);
  assert.equal(r.frames, 90); assert.equal(r.seconds, 3); assert.ok(r.retimed);
  const t = top(r.buffer);
  assert.ok(!t.includes("moof") && t.indexOf("moov") < t.indexOf("mdat"), t.join(","));
  assert.equal(parseFragmented(r.buffer), null);                // plus rien de fragmenté
});

test("un MP4 déjà à plat est laissé tel quel", async () => {
  assert.equal(await remuxFragmented(new Uint8Array(8), 30, Muxer, ArrayBufferTarget), null);
});
