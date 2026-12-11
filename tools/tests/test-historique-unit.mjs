import assert from "node:assert/strict";
import { creerHistorique } from "../../js/historique.js";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let state = { fiches: [{ id: "a", titre: "Angles" }, { id: "b", titre: "Fractions" }], journal: { "2026-12-10": { s: 1 } }, reglages: { prefs: {}, _x: 1, imprimer: { a: 1 } } };
const docs = new Map(); let stock = null;
const h = creerHistorique({
  collections: ["fiches", "journal", "reglages"], valeur: (c) => state[c], appliquer: (c, v) => { state[c] = v; },
  lireDoc: async (st, id) => docs.get(st + id) ?? null, ecrireDoc: async (st, id, o) => { if (o) docs.set(st + id, o); else docs.delete(st + id); },
  reglage: () => ({ max: 5, garder: true }), stock: { get: async () => stock, set: async (k, v) => { stock = v; } }, change: () => {},
});
h.init(null);
let ok = 0; const t = async (n, f) => { await f(); ok++; console.log("ok -", n); };
await t("suppression puis annuler", async () => {
  state.fiches = state.fiches.filter((x) => x.id !== "a"); h.noter("fiches"); await wait(700);
  assert.equal(h.liste()[0].label, "Fiche « Angles » supprimée");
  await h.annuler(); assert.deepEqual(state.fiches.map((x) => x.id), ["a", "b"]);
  await h.retablir(); assert.deepEqual(state.fiches.map((x) => x.id), ["b"]);
  await h.annuler();
});
await t("frappe regroupée + deux collections dans un retour", async () => {
  const f = state.fiches[0]; f.titre = "Ang"; h.noter("fiches"); await wait(100); f.titre = "Angles droits"; h.noter("fiches");
  state.journal["2026-12-11"] = { s: 2 }; h.noter("journal"); await wait(700);
  assert.match(h.liste()[0].label, /2 changements/);
  await h.annuler(); assert.equal(state.fiches[0].titre, "Angles"); assert.equal(state.journal["2026-12-11"], undefined);
  await h.retablir(); assert.equal(state.fiches[0].titre, "Angles droits");
});
await t("modifs du même élément à la suite : un seul retour", async () => {
  const n = h.liste().length;
  state.fiches[1].titre = "F1"; h.noter("fiches"); await wait(700);
  state.fiches[1].titre = "F2"; h.noter("fiches"); await wait(700);
  assert.equal(h.liste().length, n + 1);
  await h.annuler(); assert.equal(state.fiches[1].titre, "Fractions");
});
await t("réglages techniques ignorés", async () => {
  const n = h.liste().length;
  state.reglages._x = 2; state.reglages.imprimer.a = 3; h.noter("reglages"); await wait(700);
  assert.equal(h.liste().length, n);
  state.reglages.prefs = { police: "dys" }; state.reglages._x = 3; h.noter("reglages"); await wait(700);
  assert.equal(h.liste()[0].label, "Mes préférences modifié");
  await h.annuler(); assert.deepEqual(state.reglages.prefs, {}); assert.equal(state.reglages._x, 3);
});
await t("limite de 5", async () => {
  for (let i = 0; i < 8; i++) { state.journal["d" + i] = i; h.noter("journal"); await wait(650); }
  assert.equal(h.liste().length, 5);
});
await t("Turing : tout défaire sans écraser la prof", async () => {
  h.origine({ conv: "c1", titre: "Ma semaine" });
  state.fiches.push({ id: "t1", titre: "Fiche Turing" }); h.noter("fiches"); await wait(700);
  state.journal["2026-12-12"] = { s: "turing" }; h.noter("journal"); await wait(700);
  await h.noterDoc("num", "doc1", null, { id: "doc1", titre: "Évaluation" }); docs.set("numdoc1", { id: "doc1", titre: "Évaluation" }); await wait(700);
  h.origine(null);
  assert.equal(h.nbIA("c1"), 3);
  assert.match(h.liste()[1].label, /^Turing : /);
  state.journal["2026-12-12"] = { s: "prof" }; h.noter("journal"); await wait(700);
  assert.equal(await h.conflitsIA("c1"), 1);
  const r = await h.annulerIA("c1");
  assert.equal(r.n, 3); assert.equal(r.conflits, 1);
  assert.ok(!state.fiches.some((x) => x.id === "t1")); assert.deepEqual(state.journal["2026-12-12"], { s: "prof" }); assert.ok(!docs.has("numdoc1"));
  assert.equal(h.nbIA("c1"), 0);
  await h.annuler(); assert.ok(state.fiches.some((x) => x.id === "t1")); assert.ok(docs.has("numdoc1"));
});
await t("gardé puis relu", async () => {
  await wait(900); assert.ok(stock.pile.length);
  const h2 = creerHistorique({ collections: ["fiches", "journal", "reglages"], valeur: (c) => state[c], appliquer: (c, v) => { state[c] = v; }, lireDoc: async () => null, ecrireDoc: async () => {}, reglage: () => ({ max: 5, garder: true }), stock: { set: async () => {} } });
  h2.init(JSON.parse(JSON.stringify(stock)));
  assert.equal(h2.liste().length, stock.pile.length); assert.ok(h2.taille() > 0);
});
console.log(ok, "tests");
