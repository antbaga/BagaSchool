// v0.259 : fonction Supabase preparer-site, lancée dans node (node --experimental-strip-types) avec un faux Supabase
// et un faux Gemini : adresses refusées, extraction du texte, redirections, images renvoyées, crédits notés.
// Le vrai Gemini et la fonction déployée ne sont pas testés ici.
import fs from "node:fs";
import assert from "node:assert/strict";
const src = fs.readFileSync(new URL("../../supabase/functions/preparer-site/index.ts", import.meta.url), "utf8")
  .replace(/^import \{ createClient \} from "npm:@supabase\/supabase-js@2";$/m, "const createClient = (globalThis as any).__fauxClient;");
fs.mkdirSync("/tmp/ps", { recursive: true }); fs.writeFileSync("/tmp/ps/index.ts", src);
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };

const ecrit = [];
let admin = true;
globalThis.__fauxClient = () => ({
  auth: { getUser: async (j) => (j === "bon" ? { data: { user: { id: "u1" } }, error: null } : { data: null, error: { message: "x" } }) },
  from: (table) => {
    const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: table === "admins" ? (admin ? { user_id: "u1" } : null) : table === "ia_credits" ? { mois: new Date().toISOString().slice(0, 7), utilises: 10, quota: 300 } : null, error: null }),
      upsert: async (o) => (ecrit.push([table, "upsert", o]), { error: null }), update: (o) => (ecrit.push([table, "update", o]), { eq: async () => ({ error: null }) }), insert: async (o) => (ecrit.push([table, "insert", o]), { error: null }) };
    return q;
  },
});
const ENV = { SUPABASE_URL: "x", SUPABASE_SERVICE_ROLE_KEY: "x", GEMINI_API_KEY: "cle" };
globalThis.Deno = { env: { get: (k) => ENV[k] }, serve: (h) => { globalThis.__h = h; } };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAEAAAAAoCAIAAADBrGu+AAAAS0lEQVR4nO3PQQ3AIADAQEANcpCNrIngcVnSU9DOe/b4s6UDXjWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgfYb+AZD+QWAKAAAAAElFTkSuQmCC", "base64");
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Les volcans | Site de sciences</title><script>var pub=1</script><style>.x{}</style></head>
<body><nav><a href="/">Accueil</a> <a href="/menu">Menu du site</a></nav><header><img src="/logo.png" alt="logo"></header>
<main><h1>Les volcans</h1><p>Un volcan est une montagne d&eacute;bordant de lave&nbsp;: c&#39;est impressionnant.</p>
<img src="/img/volcan.png" alt="Coupe d'un volcan" width="600"><img src="/pixel.gif" width="1" height="1">
<h2>Les parties</h2><ul><li>Le cratère</li><li>La cheminée</li></ul><p>${"Texte utile. ".repeat(40)}</p>
<div class="cookie"><button>Accepter les cookies</button></div></main><footer>Mentions légales</footer></body></html>`;
let vuParGemini = "", reponseGemini = null, envoiGemini = null;
globalThis.fetch = async (u, o = {}) => {
  const url = String(u);
  if (url.startsWith("https://generativelanguage.googleapis.com/")) {
    envoiGemini = JSON.parse(o.body); vuParGemini = envoiGemini.contents[0].parts[0].text;
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reponseGemini) }] } }], usageMetadata: { promptTokenCount: 3000, candidatesTokenCount: 800 } }), { status: 200 });
  }
  if (url === "https://site-classe.fr/volcans") return new Response(PAGE, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
  if (url === "https://site-classe.fr/ancien") return new Response(null, { status: 301, headers: { location: "/volcans" } });
  if (url === "https://site-classe.fr/vers-local") return new Response(null, { status: 302, headers: { location: "http://localhost/admin" } });
  if (url === "https://site-classe.fr/img/volcan.png") return new Response(PNG, { status: 200, headers: { "content-type": "image/png" } });
  if (url === "https://site-classe.fr/vide") return new Response("<html><body><div id=app></div><script src=app.js></script></body></html>", { status: 200, headers: { "content-type": "text/html" } });
  return new Response("non", { status: 404 });
};
const mod = await import("/tmp/ps/index.ts");
const appel = async (corps, jeton = "bon") => { const r = await globalThis.__h(new Request("https://f/preparer-site", { method: "POST", headers: { Authorization: `Bearer ${jeton}` }, body: JSON.stringify(corps) })); return { s: r.status, j: await r.json() }; };

await t("adresses refusées : IP, localhost, ports, autres protocoles, Supabase", async () => {
  for (const u of ["http://127.0.0.1/", "http://10.0.0.1/a", "http://[::1]/", "http://localhost:80/", "https://site.fr:8080/", "ftp://site.fr/", "file:///etc/passwd", "https://user:mdp@site.fr/", "http://intranet/", "https://x.supabase.co/rest", "http://0x7f.1/", "http://2130706433/"])
    assert.equal(mod.adressePublique(u), null, u);
  assert.ok(mod.adressePublique("https://www.lumni.fr/video/les-volcans"));
});
await t("session et accès vérifiés", async () => {
  assert.equal((await appel({ url: "https://site-classe.fr/volcans" }, "faux")).s, 401);
  admin = false; assert.equal((await appel({ url: "https://site-classe.fr/volcans" })).j.erreur, "acces"); admin = true;
  assert.equal((await appel({ url: "http://127.0.0.1/" })).j.erreur, "adresse");
});
await t("extraction : cœur de la page, sans menus, scripts, logo ni pixel ; entités décodées ; repère [photo 1]", async () => {
  const x = mod.extraire(PAGE, new URL("https://site-classe.fr/volcans"));
  assert.equal(x.titre, "Les volcans | Site de sciences");
  assert.match(x.texte, /^# Les volcans/); assert.match(x.texte, /débordant de lave : c'est impressionnant/);
  assert.match(x.texte, /\[photo 1 : Coupe d'un volcan\]/); assert.match(x.texte, /- Le cratère/);
  assert.doesNotMatch(x.texte, /Menu du site|var pub|Mentions légales|logo/);
  assert.deepEqual(x.photos.map((p) => p.src), ["https://site-classe.fr/img/volcan.png"]);
});
await t("page complète : texte envoyé à Gemini, photo renvoyée en base64, crédits et journal notés", async () => {
  reponseGemini = { titre: "Les volcans", presentation: "# Les volcans\n\nUn volcan crache de la lave.\n\n[photo 1]\n\n[saut]\n\n## Les parties\n\n- le cratère", photos: [1, 7] };
  ecrit.length = 0;
  const { s, j } = await appel({ url: "https://site-classe.fr/ancien" });
  assert.equal(s, 200, JSON.stringify(j));
  assert.match(vuParGemini, /Adresse : https:\/\/site-classe\.fr\/volcans/);
  assert.equal(j.titre, "Les volcans"); assert.match(j.contenu, /\[photo 1\]/);
  assert.equal(j.photos.length, 1); assert.equal(j.photos[0].type, "image/png"); assert.equal(Buffer.from(j.photos[0].data, "base64").length, PNG.length);
  assert.ok(j.cout >= 1); assert.equal(j.source, "https://site-classe.fr/volcans");
  assert.ok(ecrit.some(([tb, op, o]) => tb === "ia_journal" && op === "insert" && o.outils[0] === "preparer_site"));
  assert.ok(ecrit.some(([tb, op]) => tb === "ia_credits" && op === "update"));
});
await t("redirection vers une adresse locale refusée ; page vide (contenu par programme) refusée sans appeler Gemini", async () => {
  assert.equal((await appel({ url: "https://site-classe.fr/vers-local" })).j.erreur, "adresse");
  vuParGemini = ""; const r = await appel({ url: "https://site-classe.fr/vide" });
  assert.equal(r.j.erreur, "site_vide"); assert.equal(vuParGemini, "");
});
await t("réponse vide de Gemini : site_vide", async () => {
  reponseGemini = { titre: "", presentation: "", photos: [] };
  assert.equal((await appel({ url: "https://site-classe.fr/volcans" })).j.erreur, "site_vide");
});
await t("v0.263 niveau + les deux : consignes au niveau, schéma presentation + fiche, photo de la fiche gardée", async () => {
  reponseGemini = { titre: "Les volcans", presentation: "# Les volcans\n\n[saut]\n\n## Le cratère", fiche: "[prenom]\n\n# Les volcans\n\n[photo 1]\n\n[lignes 2]", photos: [] };
  const { s, j } = await appel({ url: "https://site-classe.fr/volcans", niveau: "CP", sortie: "deux" });
  assert.equal(s, 200, JSON.stringify(j));
  const consignes = envoiGemini.systemInstruction.parts[0].text;
  assert.match(consignes, /CP \(6-7 ans\)/); assert.match(consignes, /PRÉSENTATION AU TABLEAU/); assert.match(consignes, /FICHE ÉLÈVE/); assert.match(consignes, /accompagne la présentation/);
  assert.deepEqual(envoiGemini.generationConfig.responseSchema.required, ["titre", "ecrans", "fiche"]);
  assert.equal(j.contenu, reponseGemini.presentation); assert.equal(j.fiche, reponseGemini.fiche); assert.equal(j.niveau, "CP"); assert.equal(j.sortie, "deux");
  assert.equal(j.photos.length, 1, "la photo citée dans la fiche est envoyée");
});
await t("fiche seule : pas de présentation demandée ; niveau inconnu ignoré ; fiche vide = site_vide", async () => {
  reponseGemini = { titre: "Les volcans", fiche: "# Les volcans\n\nComplète." };
  const { s, j } = await appel({ url: "https://site-classe.fr/volcans", niveau: "6e", sortie: "fiche" });
  assert.equal(s, 200, JSON.stringify(j));
  const consignes = envoiGemini.systemInstruction.parts[0].text;
  assert.doesNotMatch(consignes, /PRÉSENTATION AU TABLEAU/); assert.doesNotMatch(consignes, /Niveau des élèves/); assert.match(consignes, /d'après la page/);
  assert.deepEqual(envoiGemini.generationConfig.responseSchema.required, ["titre", "fiche"]);
  assert.equal(j.contenu, ""); assert.equal(j.fiche, "# Les volcans\n\nComplète."); assert.equal(j.niveau, "");
  reponseGemini = { titre: "x", fiche: "" };
  assert.equal((await appel({ url: "https://site-classe.fr/volcans", sortie: "fiche" })).j.erreur, "site_vide");
});
await t("ancienne app (sans niveau ni sortie) : présentation seule, comme avant", async () => {
  reponseGemini = { titre: "Les volcans", presentation: "# Les volcans" };
  const { j } = await appel({ url: "https://site-classe.fr/volcans" });
  assert.equal(j.contenu, "# Les volcans"); assert.equal(j.sortie, "tableau");
  assert.deepEqual(envoiGemini.generationConfig.responseSchema.required, ["titre", "ecrans"]);
});
await t("v0.266 options de « Les deux » : écrans, exercices choisis, bilan, numéros d'écran, corrigé", async () => {
  reponseGemini = { titre: "Les volcans", presentation: "# Les volcans", fiche: "[prenom]\n\n# Les volcans", corrige: "# Corrigé : Les volcans" };
  const { s, j } = await appel({ url: "https://site-classe.fr/volcans", niveau: "CM1", sortie: "deux", options: { ecrans: 5, retenir: false, exercices: ["trous", "pirate"], pages: 1, lien: "bilan", numeros: true, corrige: true } });
  assert.equal(s, 200, JSON.stringify(j));
  const c = envoiGemini.systemInstruction.parts[0].text;
  assert.match(c, /5 écrans \(couverture comprise\)/); assert.equal(envoiGemini.generationConfig.responseSchema.properties.ecrans.minItems, 4); assert.match(c, /Pas d'écran de résumé/); assert.match(c, /texte à trous/); assert.doesNotMatch(c, /vrai ou faux/);
  assert.match(c, /fiche bilan/); assert.match(c, /\(écran 3\)/); assert.match(c, /Une page au plus/); assert.match(c, /CORRIGÉ/);
  assert.deepEqual(envoiGemini.generationConfig.responseSchema.required, ["titre", "ecrans", "fiche"]);
  assert.ok(envoiGemini.generationConfig.responseSchema.properties.corrige);
  assert.equal(j.corrige, "# Corrigé : Les volcans");
  // Sans options : comme avant (pas de corrigé, tous les exercices, À retenir).
  await appel({ url: "https://site-classe.fr/volcans", niveau: "CM1", sortie: "deux" });
  const c2 = envoiGemini.systemInstruction.parts[0].text;
  assert.doesNotMatch(c2, /CORRIGÉ/); assert.match(c2, /vrai ou faux/); assert.match(c2, /À retenir/);
});
await t("v0.264 copie hors ligne : sans accès Turing ni Gemini ni crédit, texte entier et images", async () => {
  admin = false; vuParGemini = ""; ecrit.length = 0;
  const { s, j } = await appel({ url: "https://site-classe.fr/volcans", mode: "copie" });
  admin = true;
  assert.equal(s, 200, JSON.stringify(j));
  assert.match(j.texte, /^# Les volcans/); assert.match(j.texte, /\[photo 1 : Coupe d'un volcan\]/);
  assert.equal(j.photos.length, 1); assert.equal(j.photos[0].n, 1);
  assert.equal(vuParGemini, ""); assert.ok(!ecrit.some(([tb]) => tb === "ia_credits" || tb === "ia_journal"));
  assert.equal((await appel({ url: "https://site-classe.fr/volcans", mode: "copie" }, "faux")).s, 401);
  assert.equal((await appel({ url: "https://site-classe.fr/vide", mode: "copie" })).j.erreur, "site_vide");
});
await t("v0.269 test réel Pythagore : écrans structurés assemblés, [saut] collés, entités, exposants, SVG et <sup>", async () => {
  // Forme réelle reçue par Kiara : tout sur une ligne, « [saut] » utilisé comme retour à la ligne, titre avec entités.
  const brut = "# Le théorème de Pythagore[saut]## Qu'est-ce que le théorème ?[saut]C'est une règle.[saut]- c est le plus grand côté.[saut]- a et b sont les autres côtés.";
  const p = mod.propre(brut);
  assert.equal(p, "# Le théorème de Pythagore\n\n[saut]\n\n## Qu'est-ce que le théorème ?\n\nC'est une règle.\n\n- c est le plus grand côté.\n\n- a et b sont les autres côtés.");
  assert.equal(mod.propre("Le th&eacute;or&egrave;me : a^2 + b^2 = c^2"), "Le théorème : a² + b² = c²");
  assert.equal(mod.propre("[prenom] # Les volcans ## Partie 1 **Complète.** Un volcan est une ………… . [lignes 2] ## Partie 2 texte texte texte texte texte texte texte texte texte texte texte texte texte texte texte texte texte"),
    "[prenom]\n\n# Les volcans\n\n## Partie 1\n**Complète.** Un volcan est une ………… .\n[lignes 2]\n\n## Partie 2 texte texte texte texte texte texte texte texte texte texte texte texte texte texte texte texte texte");
  const md = mod.assembler([{ titre: "Le th&eacute;or&egrave;me de Pythagore", lignes: [], photo: 2 }, { titre: "## Les côtés", lignes: ["Dans un triangle rectangle :", "- **c** est l'hypoténuse", "- a et b sont les autres côtés"], photo: 0 }, { titre: "Un exemple", lignes: ["a = 3 et b = 4", "c² = 9 + 16 = 25, donc c = 5"], photo: 1 }]);
  assert.equal(md, "# Le théorème de Pythagore\n\n[photo 2]\n\n[saut]\n\n## Les côtés\n\nDans un triangle rectangle :\n\n- **c** est l'hypoténuse\n- a et b sont les autres côtés\n\n[saut]\n\n## Un exemple\n\na = 3 et b = 4\n\nc² = 9 + 16 = 25, donc c = 5\n\n[photo 1]");
  // Réponse complète : la présentation vient de "ecrans", la photo choisie est renvoyée.
  reponseGemini = { titre: "Le th&eacute;or&egrave;me", ecrans: [{ titre: "Les volcans", lignes: [], photo: 1 }, { titre: "Le cratère", lignes: ["Un trou."], photo: 0 }], fiche: "[prenom]\n\n# Les volcans\n\na2 b^2", photos: [] };
  const { s, j } = await appel({ url: "https://site-classe.fr/volcans", niveau: "CE2", sortie: "deux" });
  assert.equal(s, 200, JSON.stringify(j));
  assert.equal(j.titre, "Le théorème"); assert.match(j.contenu, /^# Les volcans\n\n\[photo 1\]\n\n\[saut\]\n\n## Le cratère/); assert.equal(j.photos.length, 1);
  assert.match(j.fiche, /b²/);
  assert.equal(envoiGemini.generationConfig.thinkingConfig.thinkingLevel, "medium");
  // Extraction : a<sup>2</sup> → a², schéma SVG en ligne gardé comme image, petite icône SVG ignorée.
  const svg = '<svg viewBox="0 0 300 200"><title>Triangle rectangle</title><line x1="0" y1="0" x2="10" y2="10"/><line x1="0" y1="0" x2="10" y2="10"/><text>c</text><script>alert(1)</script></svg>';
  const x = mod.extraire(`<html><body><main><h1>Pythagore</h1><p>a<sup>2</sup> + b<sup>2</sup> = c<sup>2</sup> et H<sub>2</sub>O</p>${svg}<svg width="16" height="16"><path d="M0"/></svg><img src="/f.svg" alt="carrés" width="300"><p>${"Texte. ".repeat(80)}</p></main></body></html>`, new URL("https://site.fr/p"));
  assert.match(x.texte, /a² \+ b² = c² et H₂O/);
  assert.equal(x.photos.length, 2); assert.match(x.texte, /\[photo 1 : Triangle rectangle\]/);
  const dec = Buffer.from(x.photos[0].src.split(",")[1], "base64").toString();
  assert.match(dec, /xmlns="http:\/\/www.w3.org\/2000\/svg"/); assert.match(dec, /width="300"/); assert.doesNotMatch(dec, /script/);
  assert.equal(x.photos[1].src, "https://site.fr/f.svg");
});
console.log(`\n${ok} tests ok`);
