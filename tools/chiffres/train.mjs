// Entraînement hors ligne du réseau de js/chiffres.js (tfjs-node). Usage : node train.mjs <dossier MNIST .gz> <sortie js/data/chiffres-modele.js> [époques]
// Les chemins absolus vers le dépôt sont à adapter.
import tf from "@tensorflow/tfjs-node";
import fs from "fs"; import zlib from "zlib";
import { rasteriser } from "/home/user/bagaschool/js/chiffres.js";
import { GABARITS } from "./modeles.mjs";
const DL = process.argv[2], OUT = process.argv[3], EPOCHS = +(process.argv[4] || 8);
let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const U = (a, b) => a + (b - a) * rnd();
const idx = (f) => zlib.gunzipSync(fs.readFileSync(`${DL}/${f}.gz`));
const mnist = (img, lab) => { const I = idx(img), L = idx(lab), n = L.readUInt32BE(4); return { n, X: I.subarray(16), Y: L.subarray(8) }; };
const tr = mnist("train-images-idx3-ubyte", "train-labels-idx1-ubyte"), te = mnist("t10k-images-idx3-ubyte", "t10k-labels-idx1-ubyte");
// catmull-rom
const lisser = (p) => { if (p.length < 3) return p; const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < 6; k++) { const t = k / 6, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3))); } } o.push(p[p.length - 1]); return o; };
export function synth(d) {
  const vs = GABARITS[d], v = vs[Math.floor(rnd() * vs.length)];
  const rot = U(-14, 14) * Math.PI / 180, sh = U(-0.3, 0.3), sx = U(0.7, 1.3), sy = U(0.85, 1.15);
  const f1 = U(1, 3), f2 = U(1, 3), ph1 = U(0, 6), ph2 = U(0, 6), amp = U(0, 0.05);
  const traits = v.map((t) => {
    const off = [U(-0.05, 0.05), U(-0.05, 0.05)];
    const pts = t.map(([x, y]) => [x + U(-0.03, 0.03) + off[0], y + U(-0.03, 0.03) + off[1]]);
    return lisser(pts).map(([x, y]) => {
      x += amp * Math.sin(f1 * y * 6 + ph1); y += amp * Math.sin(f2 * x * 6 + ph2);
      x -= 0.5; y -= 0.5; x = (x + sh * y) * sx; y *= sy;
      return [100 * (x * Math.cos(rot) - y * Math.sin(rot)), 100 * (x * Math.sin(rot) + y * Math.cos(rot))];
    });
  });
  return rasteriser(traits, U(1.7, 3.0));
}
// MNIST + petite déformation
const warp = (src) => {
  const a = U(-12, 12) * Math.PI / 180, s = U(0.85, 1.1), sh = U(-0.2, 0.2), tx = U(-1.5, 1.5), ty = U(-1.5, 1.5), o = new Float32Array(784);
  const c = Math.cos(a), si = Math.sin(a);
  for (let j = 0; j < 28; j++) for (let i = 0; i < 28; i++) {
    let x = i - 14 - tx, y = j - 14 - ty; let u = (c * x + si * y) / s, w = (-si * x + c * y) / s; u -= sh * w; u += 14; w += 14;
    const x0 = Math.floor(u), y0 = Math.floor(w), fx = u - x0, fy = w - y0;
    const g = (xx, yy) => (xx < 0 || yy < 0 || xx > 27 || yy > 27 ? 0 : src[yy * 28 + xx] / 255);
    o[j * 28 + i] = g(x0, y0) * (1 - fx) * (1 - fy) + g(x0 + 1, y0) * fx * (1 - fy) + g(x0, y0 + 1) * (1 - fx) * fy + g(x0 + 1, y0 + 1) * fx * fy;
  }
  const m = rnd();
  if (m < 0.2) { const d = new Float32Array(784); for (let j = 0; j < 28; j++) for (let i = 0; i < 28; i++) { let v = o[j * 28 + i]; if (i < 27) v = Math.max(v, o[j * 28 + i + 1]); if (j < 27) v = Math.max(v, o[(j + 1) * 28 + i]); d[j * 28 + i] = v; } return d; }
  return o;
};
function jeu(nM, nS, src, aug) {
  const n = nM + nS, X = new Float32Array(n * 784), Y = new Int32Array(n);
  for (let k = 0; k < nM; k++) { const i = k % src.n; const im = src.X.subarray(i * 784, i * 784 + 784); X.set(aug ? warp(im) : Float32Array.from(im, (v) => v / 255), k * 784); Y[k] = src.Y[i]; }
  for (let k = 0; k < nS; k++) { const d = k % 10; let im; do im = synth(d); while (!im); X.set(im, (nM + k) * 784); Y[nM + k] = d; }
  return { X, Y, n };
}
if (process.argv[5] === "export-synth") { // quelques images pour contrôle visuel
  const { X } = jeu(0, 100, tr, false); fs.writeFileSync(OUT + "/synth.bin", Buffer.from(X.buffer)); process.exit(0);
}
const A = jeu(60000, 50000, tr, true);
const T = jeu(10000, 0, te, false); seed = 999; const TS = jeu(0, 5000, tr, false);
const model = tf.sequential({ layers: [
  tf.layers.conv2d({ inputShape: [28, 28, 1], filters: 16, kernelSize: 3, activation: "relu", name: "c1" }),
  tf.layers.maxPooling2d({ poolSize: 2 }),
  tf.layers.conv2d({ filters: 32, kernelSize: 3, activation: "relu", name: "c2" }),
  tf.layers.maxPooling2d({ poolSize: 2 }),
  tf.layers.flatten(), tf.layers.dropout({ rate: 0.25 }),
  tf.layers.dense({ units: 64, activation: "relu", name: "d1" }), tf.layers.dropout({ rate: 0.3 }),
  tf.layers.dense({ units: 10, activation: "softmax", name: "d2" }) ] });
model.compile({ optimizer: tf.train.adam(0.002), loss: "sparseCategoricalCrossentropy", metrics: ["accuracy"] });
const xs = tf.tensor4d(A.X, [A.n, 28, 28, 1]), ys = tf.tensor1d(A.Y, "float32");
await model.fit(xs, ys, { epochs: EPOCHS, batchSize: 128, shuffle: true, verbose: 0, callbacks: { onEpochEnd: (e, l) => console.log("epoch", e, l.loss.toFixed(4), l.acc.toFixed(4)) } });
const ev = (D, nom) => { const p = model.predict(tf.tensor4d(D.X, [D.n, 28, 28, 1])).argMax(1).dataSync(); let ok = 0; const conf = {}; for (let i = 0; i < D.n; i++) { if (p[i] === D.Y[i]) ok++; else conf[`${D.Y[i]}>${p[i]}`] = (conf[`${D.Y[i]}>${p[i]}`] || 0) + 1; } console.log(nom, (ok / D.n * 100).toFixed(2) + "%", Object.entries(conf).sort((a, b) => b[1] - a[1]).slice(0, 8).join(" ")); };
ev(T, "mnist test"); ev({ X: T.X.subarray(0, 3000 * 784), Y: T.Y.subarray(0, 3000), n: 3000 }, "mnist 3000");
await model.save("file://" + process.cwd() + "/modele"); ev(TS, "synth test");
// export int8
const noms = { c1: ["c1k", "c1b"], c2: ["c2k", "c2b"], d1: ["d1k", "d1b"], d2: ["d2k", "d2b"] };
const tenseurs = [], blocs = [];
for (const [ln, [kn, bn]] of Object.entries(noms)) {
  const [k, b] = model.getLayer(ln).getWeights();
  for (const [nom, t] of [[kn, k], [bn, b]]) { const f = t.dataSync(), O = t.shape[t.shape.length - 1], E = Array.from({ length: O }, (_, o) => { let m = 0; for (let i = o; i < f.length; i += O) m = Math.max(m, Math.abs(f[i])); return +((m || 1) / 127).toPrecision(5); }); blocs.push(Int8Array.from(f, (v, i) => Math.round(v / E[i % O]))); tenseurs.push({ nom, forme: t.shape, echelle: E }); }
}
const tot = blocs.reduce((s, b) => s + b.length, 0), all = new Int8Array(tot); let o = 0; for (const b of blocs) { all.set(b, o); o += b.length; }
fs.writeFileSync(OUT, `// Poids du réseau de reconnaissance des chiffres (js/chiffres.js), int8 par tenseur, encodés en base64.\n// Entraîné hors ligne sur MNIST (Yann LeCun, Corinna Cortes, Christopher Burges, licence CC BY-SA 3.0) et sur des chiffres\n// d'écriture scolaire française générés à partir de traits (1 à crochet, 7 barré, 4 ouvert…). ${tot} poids.\nexport const MODELE = ${JSON.stringify({ tenseurs, donnees: Buffer.from(all.buffer).toString("base64") })};\n`);
// contrôle : même résultat en JS int8 sur 2000 images de test
const { probabilites } = await import("/home/user/bagaschool/js/chiffres.js?" + Date.now());
