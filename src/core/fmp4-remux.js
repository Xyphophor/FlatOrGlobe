// MP4 fragmenté → MP4 ordinaire (2026-12-03, propriétaire : « sur X ou certains lecteurs la vidéo est estimée à 1 s voire 0 s,
// comme si le fichier était corrompu »). MediaRecorder (le repli de export-video.js quand WebCodecs ne donne pas de H.264) écrit
// un MP4 FRAGMENTÉ : une boîte moov aux tables d'échantillons vides, puis des paires moof/mdat. Chrome, Firefox, VLC et ffprobe
// lisent les fragments ; X et les lecteurs stricts lisent la table vide : 0 image, 0 s. Ici on lit les fragments (ISO/IEC
// 14496-12 : trex, tfhd, tfdt, trun) et on réécrit les mêmes images, sans réencoder, dans un MP4 à table complète (mp4-muxer,
// moov en tête). MediaRecorder capture en temps réel : les images arrivent à intervalles irréguliers et la vidéo dure plus que
// l'animation ; sans réordonnancement (pas d'images B, décalages de composition nuls) on les recale à `fps` images par seconde.
// H.264 seulement (avc1/avc3) ; autre chose : null, et l'appelant garde le fichier tel quel.

const u32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u64 = (b, o) => u32(b, o) * 2 ** 32 + u32(b, o + 4);
const typ = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

/** Les boîtes entre o et e : [{ type, start, head, end }]. */
function boxes(b, o, e) {
  const out = [];
  while (o + 8 <= e) {
    let size = u32(b, o), head = 8;
    if (size === 1) { size = u64(b, o + 8); head = 16; } else if (size === 0) size = e - o;
    if (size < head || o + size > e) break;
    out.push({ type: typ(b, o + 4), start: o, head, end: o + size });
    o += size;
  }
  return out;
}
const child = (b, box, type) => boxes(b, box.start + box.head, box.end).find((x) => x.type === type);
const path = (b, box, ...types) => types.reduce((x, t) => x && child(b, x, t), box);

/**
 * Lit un MP4 fragmenté H.264. Renvoie { width, height, codec, description, timescale, samples: [{ data, key, dts, dur, cto }] },
 * ou null si le fichier n'est pas fragmenté (rien à faire) ou pas en H.264.
 */
export function parseFragmented(buf) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const top = boxes(b, 0, b.length), moov = top.find((x) => x.type === "moov");
  if (!moov || !top.some((x) => x.type === "moof")) return null;
  const trak = child(b, moov, "trak"), mdhd = path(b, trak, "mdia", "mdhd"), stsd = path(b, trak, "mdia", "minf", "stbl", "stsd");
  if (!mdhd || !stsd) return null;
  const timescale = b[mdhd.start + mdhd.head] === 1 ? u32(b, mdhd.start + mdhd.head + 20) : u32(b, mdhd.start + mdhd.head + 12);
  // stsd : version/flags (4), nombre d'entrées (4), puis l'entrée visuelle : 8 octets de boîte, 78 octets fixes, puis ses boîtes
  const ent = stsd.start + stsd.head + 8, kind = typ(b, ent + 4);
  if (kind !== "avc1" && kind !== "avc3") return null;
  const width = (b[ent + 32] << 8) | b[ent + 33], height = (b[ent + 34] << 8) | b[ent + 35];
  const avcC = boxes(b, ent + 86, ent + u32(b, ent)).find((x) => x.type === "avcC");
  if (!avcC) return null;
  const description = b.slice(avcC.start + avcC.head, avcC.end), hex = (v) => v.toString(16).padStart(2, "0");
  const codec = `avc1.${hex(description[1])}${hex(description[2])}${hex(description[3])}`;
  const trex = path(b, moov, "mvex", "trex"), T = trex ? trex.start + trex.head : 0;
  const defs = trex ? { dur: u32(b, T + 12), size: u32(b, T + 16), flags: u32(b, T + 20) } : { dur: 0, size: 0, flags: 0 };
  const samples = [];
  let dts = 0;
  for (const moof of top.filter((x) => x.type === "moof")) {
    for (const traf of boxes(b, moof.start + moof.head, moof.end).filter((x) => x.type === "traf")) {
      const tfhd = child(b, traf, "tfhd"), tfdt = child(b, traf, "tfdt");
      if (!tfhd) continue;
      let p = tfhd.start + tfhd.head;
      const ff = u32(b, p) & 0xffffff; p += 8;                      // drapeaux, track_ID
      let base = moof.start, dDur = defs.dur, dSize = defs.size, dFlags = defs.flags;
      if (ff & 0x1) { base = u64(b, p); p += 8; }
      if (ff & 0x2) p += 4;
      if (ff & 0x8) { dDur = u32(b, p); p += 4; }
      if (ff & 0x10) { dSize = u32(b, p); p += 4; }
      if (ff & 0x20) { dFlags = u32(b, p); p += 4; }
      if (tfdt) { const q = tfdt.start + tfdt.head; dts = b[q] === 1 ? u64(b, q + 4) : u32(b, q + 4); }
      let next = base;                                             // un trun sans data_offset suit le précédent
      for (const trun of boxes(b, traf.start + traf.head, traf.end).filter((x) => x.type === "trun")) {
        let q = trun.start + trun.head;
        const v = b[q], tf = u32(b, q) & 0xffffff, n = u32(b, q + 4); q += 8;
        let off = next, first = null;
        if (tf & 0x1) { off = base + (u32(b, q) | 0); q += 4; }
        if (tf & 0x4) { first = u32(b, q); q += 4; }
        for (let i = 0; i < n; i++) {
          let dur = dDur, size = dSize, flags = i === 0 && first !== null ? first : dFlags, cto = 0;
          if (tf & 0x100) { dur = u32(b, q); q += 4; }
          if (tf & 0x200) { size = u32(b, q); q += 4; }
          if (tf & 0x400) { flags = u32(b, q); q += 4; }
          if (tf & 0x800) { cto = v === 0 ? u32(b, q) : u32(b, q) | 0; q += 4; }
          if (off + size > b.length) return null;
          samples.push({ data: b.subarray(off, off + size), key: !(flags & 0x10000), dts, dur, cto });
          off += size; dts += dur;
        }
        next = off;
      }
    }
  }
  return samples.length ? { width, height, codec, description, timescale, samples } : null;
}

/**
 * Réécrit un MP4 fragmenté H.264 en MP4 ordinaire (moov en tête, tables complètes), recalé à `fps` quand c'est possible.
 * Renvoie { buffer, frames, seconds, retimed } ou null (pas fragmenté, pas H.264 : garder l'original).
 */
export async function remuxFragmented(buf, fps = 30, Muxer = null, ArrayBufferTarget = null) {
  const P = parseFragmented(buf);
  if (!P) return null;
  if (!Muxer) ({ Muxer, ArrayBufferTarget } = await import("mp4-muxer"));
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, video: { codec: "avc", width: P.width, height: P.height }, fastStart: "in-memory", firstTimestampBehavior: "offset" });
  const retime = P.samples.every((s) => s.cto === 0);
  const us = (t) => Math.round((t * 1e6) / P.timescale), step = 1e6 / fps;
  const meta = { decoderConfig: { codec: P.codec, description: P.description, codedWidth: P.width, codedHeight: P.height } };
  P.samples.forEach((s, i) => {
    const ts = retime ? Math.round(i * step) : us(s.dts), dur = retime ? Math.round((i + 1) * step) - ts : us(s.dur);
    muxer.addVideoChunkRaw(s.data, s.key ? "key" : "delta", ts, dur, i === 0 ? meta : undefined, retime ? 0 : us(s.cto));
  });
  muxer.finalize();
  return { buffer: target.buffer, frames: P.samples.length, seconds: retime ? P.samples.length / fps : null, retimed: retime };
}
