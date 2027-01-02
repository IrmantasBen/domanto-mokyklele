// Balso įrašai (Ogg Opus) perpakuojami į kitą „dėžutę“: senesnės iOS versijos tą patį garsą moka, bet Ogg failo neatidaro.
// Pats garsas nekeičiamas – tik aplink jį esantys duomenys. Naudoja js/audio.js, jei įrenginys Ogg neiššifruoja.

const text = s => [...s].map(c => c.charCodeAt(0));
const int = (n, size) => Array.from({ length: size }, (_, i) => Math.floor(n / 2 ** (8 * (size - 1 - i))) % 256);     // didesnysis baitas pirmas
const f64 = n => [...new Uint8Array(new Float64Array([n]).buffer)].reverse();
function join(parts) {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

// Ogg puslapiai -> { head – antraštė, packets – garso paketai po 20 ms }
export function unpack(ab) {
  const d = new Uint8Array(ab), packets = [];
  let at = 0, piece = [];
  while (at + 27 <= d.length) {
    if (d[at] !== 0x4F || d[at + 1] !== 0x67 || d[at + 2] !== 0x67 || d[at + 3] !== 0x53) throw new Error('ne Ogg');
    const n = d[at + 26];
    let q = at + 27 + n;
    for (let i = 0; i < n; i++) {
      const len = d[at + 27 + i];
      piece.push(d.subarray(q, q + len)); q += len;
      if (len < 255) { packets.push(join(piece)); piece = []; }
    }
    at = q;
  }
  const [head, , ...rest] = packets;                      // antras paketas – tik pavadinimai
  return { head, packets: rest.filter(p => p.length), skip: head[10] + head[11] * 256 };
}
const STEP = 960;                                         // 20 ms, kai dažnis 48 kHz

// WebM (Matroska)
function webm({ head, packets, skip }) {
  const size = n => [0x08, ...int(n, 7)].map((b, i) => i ? b : 0x01);       // 8 baitų ilgis
  const box = (id, ...body) => { const b = join(body); return join([id, size(b.length), b]); };
  const num = (id, n, w = 4) => box(id, int(n, w));
  const clusters = [];
  for (let i = 0; i < packets.length; i += 500) {         // po 10 s
    clusters.push(box([0x1F, 0x43, 0xB6, 0x75], num([0xE7], i * 20),
      ...packets.slice(i, i + 500).map((p, k) => box([0xA3], [0x81, ...int(k * 20, 2), 0x80], p))));
  }
  return join([
    box([0x1A, 0x45, 0xDF, 0xA3], num([0x42, 0x86], 1, 1), num([0x42, 0xF7], 1, 1), num([0x42, 0xF2], 4, 1), num([0x42, 0xF3], 8, 1), box([0x42, 0x82], text('webm')), num([0x42, 0x87], 4, 1), num([0x42, 0x85], 2, 1)),
    box([0x18, 0x53, 0x80, 0x67],
      box([0x15, 0x49, 0xA9, 0x66], num([0x2A, 0xD7, 0xB1], 1000000), box([0x44, 0x89], f64(packets.length * 20)), box([0x4D, 0x80], text('dm')), box([0x57, 0x41], text('dm'))),
      box([0x16, 0x54, 0xAE, 0x6B], box([0xAE], num([0xD7], 1, 1), num([0x73, 0xC5], 1, 1), num([0x83], 2, 1), box([0x86], text('A_OPUS')), box([0x63, 0xA2], head),
        num([0x56, 0xAA], Math.round(skip / 48000 * 1e9)), num([0x56, 0xBB], 80000000), box([0xE1], box([0xB5], f64(48000)), num([0x9F], head[9], 1)))),
      ...clusters),
  ]).buffer;
}

// CAF („Apple“ garso failas): iOS jame Opus atpažįsta nuo seno
function caf({ head, packets, skip }) {
  const chunk = (id, ...body) => { const b = join(body); return join([text(id), int(b.length, 8), b]); };
  const sizes = packets.flatMap(p => p.length < 128 ? [p.length] : [0x80 | (p.length >> 7), p.length & 127]);
  const mono = head[9] === 1;
  return join([
    [...text('caff'), 0, 1, 0, 0],
    chunk('desc', f64(48000), text('opus'), int(0, 4), int(0, 4), int(STEP, 4), int(head[9], 4), int(0, 4)),
    chunk('chan', int((mono ? 100 : 101) * 65536 + head[9], 4), int(0, 4), int(0, 4)),
    chunk('pakt', int(packets.length, 8), int(packets.length * STEP - skip, 8), int(skip, 4), int(0, 4), sizes),
    chunk('data', int(0, 4), ...packets),
  ]).buffer;
}

export const WRAPS = { webm: ab => webm(unpack(ab)), caf: ab => caf(unpack(ab)) };
