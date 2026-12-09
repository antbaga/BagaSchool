// Tests de js/chiffre.js sous Node : node tools/tests/test-chiffre.mjs
import assert from "node:assert/strict";
import * as C from "../../js/chiffre.js";

const uid = "11111111-2222-3333-4444-555555555555";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };

const K = await C.nouvelleCle();
await t("aller-retour d'un bloc", async () => {
  const v = { eleves: [{ id: 1, prenom: "Zoé" }], n: 3 };
  const b = await C.chiffrer(K, v, { uid, coll: "eleves", v: 4 });
  assert.ok(C.estBloc(b));
  assert.ok(!JSON.stringify(b).includes("Zoé"));
  assert.deepEqual(await C.dechiffrer(K, b, { uid, coll: "eleves", v: 4 }), v);
});
await t("bloc refusé si version, collection, compte ou clé changent", async () => {
  const b = await C.chiffrer(K, [1, 2], { uid, coll: "appel", v: 2 });
  for (const lien of [{ uid, coll: "appel", v: 1 }, { uid, coll: "eleves", v: 2 }, { uid: "x", coll: "appel", v: 2 }])
    await assert.rejects(C.dechiffrer(K, b, lien), /CHIFFRE_ILLISIBLE/);
  await assert.rejects(C.dechiffrer(await C.nouvelleCle(), b, { uid, coll: "appel", v: 2 }), /CHIFFRE_ILLISIBLE/);
  const abime = { ...b, ct: b.ct.slice(0, -2) + (b.ct.endsWith("A") ? "BB" : "AA") };
  await assert.rejects(C.dechiffrer(K, abime, { uid, coll: "appel", v: 2 }), /CHIFFRE_ILLISIBLE/);
});
await t("remplissage par paliers : 20 ou 28 élèves donnent la même taille", async () => {
  const classe = (n) => Array.from({ length: n }, (_, i) => ({ id: i, prenom: "Prénom" + i, fiche: { notes: "x".repeat(40) } }));
  const a = await C.chiffrer(K, classe(20), { uid, coll: "eleves", v: 1 }), b = await C.chiffrer(K, classe(28), { uid, coll: "eleves", v: 1 });
  assert.equal(a.ct.length, b.ct.length);
  assert.equal(C.palier(1000), 1024); assert.equal(C.palier(5000), 5120); assert.ok(C.palier(70000) / 70000 < 1.13);
});
await t("liaison : même code et clé transmise des deux côtés", async () => {
  const q = await C.ephemere(), s = await C.ephemere();
  assert.ok(C.pubValide(q.pub) && C.pubValide(s.pub));
  const aq = await C.accord(q, "q", s.pub), as = await C.accord(s, "s", q.pub);
  assert.equal(aq.code, as.code); assert.match(aq.code, /^[0-9A-Z]{4}$/);
  const env = await C.envelopper(K, aq, uid);
  const K2 = await C.deballerEnveloppe(env, as, uid);
  assert.equal(await C.empreinte(K2), await C.empreinte(K));
});
await t("liaison : un intermédiaire obtient un autre code et ne peut pas ouvrir l'enveloppe", async () => {
  const q = await C.ephemere(), s = await C.ephemere(), m = await C.ephemere();
  const aqm = await C.accord(q, "q", m.pub), as = await C.accord(s, "s", q.pub);
  assert.notEqual(aqm.code, as.code);
  await assert.rejects(C.deballerEnveloppe(await C.envelopper(K, aqm, uid), as, uid), /CHIFFRE_ENVELOPPE/);
});
await t("kit de récupération", async () => {
  const code = C.nouveauCodeKit();
  assert.equal(code.length, 32);
  const affiche = C.formaterKit(code);
  assert.equal(C.lireKit(affiche.toLowerCase().replace(/-/g, " ")), code);
  const kit = await C.fermerKit(K, code, uid);
  assert.equal(await C.empreinte(await C.ouvrirKit(kit, code, uid)), await C.empreinte(K));
  await assert.rejects(C.ouvrirKit(kit, C.nouveauCodeKit(), uid), /CHIFFRE_KIT/);
  await assert.rejects(C.ouvrirKit(kit, code, "autre"), /CHIFFRE_KIT/);
  assert.equal(C.lireKit("trop court"), null);
});
await t("base32", async () => {
  assert.equal(C.base32(new Uint8Array([0, 0, 0, 0, 0])), "00000000");
  assert.equal(C.base32(new Uint8Array([255, 255, 255, 255, 255])), "ZZZZZZZZ");
  assert.equal(C.base32(new Uint8Array(20).fill(171)).length, 32);
});
console.log(`${ok} tests réussis`);
