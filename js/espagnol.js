// Espagnol au collège (6e à 3e) : conjugaison au tableau.
// Deux outils : « Conjugación express » (La bonne forme, ¿Quién?, Écrire, En contexto) et « Tabla de conjugación » (étiquettes).
// La grammaire (ser / estar, apocope, enclise…) est dans js/espagnol-gramatica.js.
// Modèle : js/conjugaison.js (français), avec un moteur propre à l'espagnol.
import { glisser } from "./glisser.js";
import { picto } from "./pictos.js";

const hasard = (n) => Math.floor(Math.random() * n);
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Enlève les accents écrits (á é í ó ú ü), garde le ñ.
export const sansAccent = (s) => String(s).normalize("NFD").replace(/[̀́̈]/g, "").normalize("NFC");

// ---------- niveau (6e à 3e), retenu sur l'appareil ; le profil « Ma classe » le règle aussi ----------
export const NIVEAUX_ES = ["6e", "5e", "4e", "3e"];
export const CLE_NIV_ES = "bagaschool-niveau-espagnol";
export const niveauEspagnol = () => { const n = localStorage.getItem(CLE_NIV_ES); return NIVEAUX_ES.includes(n) ? n : "6e"; };
export const choisirNiveauES = (n) => { if (NIVEAUX_ES.includes(n)) localStorage.setItem(CLE_NIV_ES, n); };
export const segNiveauES = (courant) => `<div class="seg niv-seg" role="group" aria-label="Classe">${NIVEAUX_ES.map((n) => `<button type="button" data-nives="${n}" class="${n === courant ? "on" : ""}">${n}</button>`).join("")}</div>`;
// Options : vosotros affiché (usage en France), accents stricts (« está » et « esta » sont deux mots).
const CLE_OPT = "bagaschool-espagnol-options";
const lireOpt = () => { try { return { vosotros: true, tolere: false, ecrireCtx: false, ...JSON.parse(localStorage.getItem(CLE_OPT)) }; } catch { return { vosotros: true, tolere: false, ecrireCtx: false }; } };
const ecrireOpt = (o) => { try { localStorage.setItem(CLE_OPT, JSON.stringify(o)); } catch {} };

// =====================================================================
// PROGRAMME PAR CLASSE — à relire par une enseignante d'espagnol.
// Source : arrêté du 5 mai 2025 (BO n° 22 du 29 mai 2025), annexe 9, programme d'espagnol au collège.
// Lu pour la 6e et la 5e (listes « indicatives et non exhaustives », une seule liste par classe, LVA et LVB) :
// - 6e : présent des verbes réguliers en -ar/-er/-ir, diphtongue (poder, empezar, volver), alternance
//   (decir, repetir), ser, estar, ir, tener ; futur proche ir a + infinitif ; estar + gérondif ;
//   imparfait en -aba/-ía et era (niveau A1+, donc proposé mais pas coché au départ).
// - 5e : usted / ustedes (ajoutés aux sujets) ; même conjugaison, avec plus de verbes.
// - 4e et 3e : PAS ENCORE LUS dans le programme. On propose les contenus de 5e, en révision.
//   Le passé simple (indefinido), le futur, le conditionnel et le subjonctif ne sont pas proposés.
// =====================================================================
const REG6 = ["hablar", "cantar", "bailar", "escuchar", "mirar", "estudiar", "trabajar", "comer", "beber", "aprender", "vivir", "escribir"];
const DIP6 = ["poder", "querer", "empezar", "volver", "jugar", "dormir"];
const ALT6 = ["pedir", "repetir"];
const IRR6 = ["ser", "estar", "ir", "tener", "hacer", "decir"];
const VERBES5 = [...REG6, "comprar", "desayunar", "viajar", "leer", "comprender", "correr", "abrir", "compartir", "recibir",
  ...DIP6, "pensar", "cerrar", "entender", "preferir", "contar", ...ALT6, "servir", ...IRR6, "venir", "salir", "ver"];
export const TEMPS_ES = { pres: "presente", prox: "futuro próximo", ger: "estar + gerundio", imp: "imperfecto" };
const TEMPS_FR = { pres: "présent", prox: "futur proche (ir a)", ger: "estar + gérondif", imp: "imparfait" };
const CLASSE_TPS = { pres: "t-present", prox: "t-futur", ger: "t-pc", imp: "t-imparfait" };
const TOUS = ["pres", "prox", "ger", "imp"];
export const PROGRAMME_ES = {
  "6e": { verbes: [...REG6, ...DIP6, ...ALT6, ...IRR6], temps: TOUS, defaut: ["pres", "prox"], usted: false, lu: true },
  "5e": { verbes: VERBES5, temps: TOUS, defaut: ["pres", "imp"], usted: true, lu: true },
  "4e": { verbes: VERBES5, temps: TOUS, defaut: ["pres", "imp"], usted: true, lu: false },
  "3e": { verbes: VERBES5, temps: TOUS, defaut: ["pres", "imp"], usted: true, lu: false },
};
export const FAMILLES_ES = { reg: "réguliers", dip: "e → ie, o → ue", alt: "e → i", irr: "irréguliers" };

// =====================================================================
// LES VERBES. Réguliers générés ; diphtongue et alternance : radical changé écrit en entier (d) ;
// irréguliers : présent écrit en entier. Imparfait irrégulier seulement pour ser, ir, ver.
// =====================================================================
const PRES = { ar: ["o", "as", "a", "amos", "áis", "an"], er: ["o", "es", "e", "emos", "éis", "en"], ir: ["o", "es", "e", "imos", "ís", "en"] };
const IMP_AR = ["aba", "abas", "aba", "ábamos", "abais", "aban"], IMP_ER = ["ía", "ías", "ía", "íamos", "íais", "ían"];
const IRREGULIERS = {
  ser: { pr: ["soy", "eres", "es", "somos", "sois", "son"], imp: ["era", "eras", "era", "éramos", "erais", "eran"], ger: "siendo" },
  estar: { pr: ["estoy", "estás", "está", "estamos", "estáis", "están"] },
  ir: { pr: ["voy", "vas", "va", "vamos", "vais", "van"], imp: ["iba", "ibas", "iba", "íbamos", "ibais", "iban"], ger: "yendo" },
  tener: { pr: ["tengo", "tienes", "tiene", "tenemos", "tenéis", "tienen"] },
  hacer: { pr: ["hago", "haces", "hace", "hacemos", "hacéis", "hacen"] },
  decir: { pr: ["digo", "dices", "dice", "decimos", "decís", "dicen"], ger: "diciendo" },
  venir: { pr: ["vengo", "vienes", "viene", "venimos", "venís", "vienen"], ger: "viniendo" },
  salir: { pr: ["salgo", "sales", "sale", "salimos", "salís", "salen"] },
  ver: { pr: ["veo", "ves", "ve", "vemos", "veis", "ven"], imp: ["veía", "veías", "veía", "veíamos", "veíais", "veían"], ger: "viendo" },
};
// Diphtongue (e → ie, o → ue, u → ue pour jugar) et alternance e → i : partout sauf nosotros et vosotros.
const CHANGEANTS = {
  poder: { g: "dip", d: "pued", ger: "pudiendo" }, querer: { g: "dip", d: "quier" }, empezar: { g: "dip", d: "empiez" },
  volver: { g: "dip", d: "vuelv" }, jugar: { g: "dip", d: "jueg" }, dormir: { g: "dip", d: "duerm", ger: "durmiendo" },
  pensar: { g: "dip", d: "piens" }, cerrar: { g: "dip", d: "cierr" }, entender: { g: "dip", d: "entiend" },
  preferir: { g: "dip", d: "prefier", ger: "prefiriendo" }, contar: { g: "dip", d: "cuent" },
  pedir: { g: "alt", d: "pid", ger: "pidiendo" }, repetir: { g: "alt", d: "repit", ger: "repitiendo" }, servir: { g: "alt", d: "sirv", ger: "sirviendo" },
};
const GER_IRR = { leer: "leyendo" };
export const VERBES_ES = {};
for (const inf of new Set(Object.values(PROGRAMME_ES).flatMap((p) => p.verbes))) {
  const fin = inf.slice(-2), rad = inf.slice(0, -2), irr = IRREGULIERS[inf], ch = CHANGEANTS[inf];
  const pr = irr ? irr.pr : PRES[fin].map((t, i) => (ch && ![3, 4].includes(i) ? ch.d : rad) + t);
  const imp = irr?.imp ?? (fin === "ar" ? IMP_AR : IMP_ER).map((t) => rad + t);
  const ger = irr?.ger ?? ch?.ger ?? GER_IRR[inf] ?? rad + (fin === "ar" ? "ando" : "iendo");
  VERBES_ES[inf] = { inf, fin, rad, g: irr ? "irr" : ch ? ch.g : "reg", d: ch?.d, pr, imp, ger, impIrr: !!irr?.imp, gerIrr: !!(irr?.ger || ch?.ger || GER_IRR[inf]) };
}
// « Estar + gérondif » : seulement des verbes d'action (pas « estoy siendo », « estoy pudiendo »…).
const SANS_GER = new Set(["ser", "estar", "ir", "poder", "querer", "tener", "preferir", "entender"]);

// La forme conjuguée, sans le sujet (0 yo · 1 tú · 2 él · 3 nosotros · 4 vosotros · 5 ellos).
export function formeES(inf, t, i) {
  const v = VERBES_ES[inf];
  if (t === "pres") return v.pr[i];
  if (t === "imp") return v.imp[i];
  if (t === "prox") return `${VERBES_ES.ir.pr[i]} a ${inf}`;
  if (t === "ger") return `${VERBES_ES.estar.pr[i]} ${v.ger}`;
  return null;
}
export const verbesDuES = (niv, t, familles = null) => PROGRAMME_ES[niv].verbes.filter((inf) => (t !== "ger" || !SANS_GER.has(inf)) && (!familles || familles.has(VERBES_ES[inf].g)));
const famillesDuES = (niv) => Object.keys(FAMILLES_ES).filter((g) => PROGRAMME_ES[niv].verbes.some((inf) => VERBES_ES[inf].g === g));

// Sujets. usted / ustedes à partir de la 5e (programme de 5e).
const SUJETS = [["yo"], ["tú"], ["él", "ella"], ["nosotros", "nosotras"], ["vosotros", "vosotras"], ["ellos", "ellas"]];
export const sujetsDe = (i, usted) => (usted && i === 2 ? [...SUJETS[2], "usted"] : usted && i === 5 ? [...SUJETS[5], "ustedes"] : SUJETS[i]);
// Libellés courts (tableau, boutons) : « nosotros/as », « él, ella, usted ».
const LIB = ["yo", "tú", "él, ella", "nosotros/as", "vosotros/as", "ellos/as"];
const libelle = (i, usted) => LIB[i] + (usted && i === 2 ? ", usted" : usted && i === 5 ? ", ustedes" : "");
export const personnesES = (vosotros) => [0, 1, 2, 3, 4, 5].filter((i) => vosotros || i !== 4);
const ligne = (inf, t) => [0, 1, 2, 3, 4, 5].map((i) => formeES(inf, t, i)).join(", ");

// =====================================================================
// PIÈGES (jeu « La bonne forme ») : vraies confusions d'élèves.
// =====================================================================
const PIEGES_YO = { tener: ["teno", "tieno"], venir: ["veno", "vieno"], hacer: ["haco"], decir: ["deco", "dico"], salir: ["salo"], estar: ["esto"], ir: ["vo"], ser: ["so"] };
const IRR_D = { tener: "tien", venir: "vien", decir: "dic" };
export function piegesES(inf, t, i) {
  const v = VERBES_ES[inf], f = formeES(inf, t, i), out = [];
  if (sansAccent(f) !== f) out.push(sansAccent(f)); // está → esta, comíamos → comiamos
  if (t === "pres") {
    if (v.g === "dip" || v.g === "alt") {
      if (i === 3 || i === 4) out.push(v.d + PRES[v.fin][i]); // puedemos
      else if (v.g === "dip") out.push(v.rad + PRES[v.fin][i]); // podo, volvo
    }
    if (v.g === "reg") out.push(v.rad + (v.fin === "ar" ? PRES.er : PRES.ar)[i]);
    if (v.g === "reg" && v.fin === "ir" && (i === 3 || i === 4)) out.push(v.rad + PRES.er[i]); // vivemos
    if (v.g === "irr") {
      if (i === 0) out.push(...(PIEGES_YO[inf] || []));
      if (IRR_D[inf]) out.push((i === 3 || i === 4 ? IRR_D[inf] : v.rad) + PRES[v.fin][i]); // tienemos, tenes
      if (inf === "ser") out.push(VERBES_ES.estar.pr[i]);
      if (inf === "estar") out.push(VERBES_ES.ser.pr[i]);
    }
  }
  if (t === "imp" && !v.impIrr) out.push(v.rad + (v.fin === "ar" ? IMP_ER : IMP_AR)[i]); // hablía, comaba
  if (t === "prox") { const a = VERBES_ES.ir.pr[i]; out.push(`${a} ${inf}`, `${a} a ${v.pr[i]}`); }
  if (t === "ger") {
    const e = VERBES_ES.estar.pr[i];
    out.push(`${VERBES_ES.ser.pr[i]} ${v.ger}`, `${e} ${v.rad}${v.fin === "ar" ? "iendo" : "ando"}`, `${e} ${inf}`);
    if (v.gerIrr) out.push(`${e} ${v.rad}${v.fin === "ar" ? "ando" : "iendo"}`); // pediendo, dormiendo
  }
  return out.filter((x) => x !== f);
}
export function questionFormeES(inf, t, i, temps, nb = 4) {
  const bonne = formeES(inf, t, i);
  const groupes = [
    [0, 1, 2, 3, 4, 5].map((k) => formeES(inf, t, k)),
    piegesES(inf, t, i),
    temps.filter((x) => x !== t && (x !== "ger" || !SANS_GER.has(inf))).map((x) => formeES(inf, x, i)),
  ].map((g) => melange(g));
  const choix = new Set([bonne]);
  for (let tour = 0; choix.size < nb && tour < 30; tour++) {
    const g = groupes[tour % 3], f = g.shift();
    if (f && !choix.has(f)) choix.add(f);
    if (groupes.every((x) => !x.length)) break;
  }
  return { inf, t, i, bonne, options: melange([...choix]) };
}

// Explication montrée après une erreur (et sur demande). En français : c'est la langue de la classe.
export function explicationES(inf, t, i) {
  const v = VERBES_ES[inf], f = formeES(inf, t, i), l = [];
  if (t === "pres") {
    if (v.g === "irr") l.push(`« ${inf} » est irrégulier au présent : ${ligne(inf, "pres")}.`);
    else {
      l.push(`Au présent, les verbes en -${v.fin} se terminent par ${PRES[v.fin].map((x) => "-" + x).join(", ")}.`);
      if (v.g === "dip") l.push(`« ${inf} » diphtongue (${inf === "jugar" ? "u → ue" : /ie/.test(v.d) ? "e → ie" : "o → ue"}) sauf avec nosotros et vosotros : ${v.pr[0]}, ${v.pr[3]}.`);
      if (v.g === "alt") l.push(`« ${inf} » : e → i sauf avec nosotros et vosotros : ${v.pr[0]}, ${v.pr[3]}.`);
    }
  }
  if (t === "imp") l.push(v.impIrr ? `« ${inf} » est irrégulier à l'imparfait : ${ligne(inf, "imp")}.` : v.fin === "ar"
    ? "À l'imparfait, les verbes en -ar se terminent par -aba, -abas, -aba, -ábamos, -abais, -aban."
    : "À l'imparfait, les verbes en -er et en -ir se terminent par -ía, -ías, -ía, -íamos, -íais, -ían.");
  if (t === "prox") l.push("Futur proche : ir au présent (voy, vas, va, vamos, vais, van) + a + infinitif.");
  if (t === "ger") {
    l.push("Estar au présent (estoy, estás, está, estamos, estáis, están) + gérondif.");
    l.push(v.gerIrr ? `Le gérondif de « ${inf} » est irrégulier : ${v.ger}.` : `Gérondif : -ando pour les verbes en -ar, -iendo pour les verbes en -er et en -ir : ${v.ger}.`);
  }
  if (/[áéíóú]/.test(f)) l.push(`N'oublie pas l'accent écrit : ${f}.`);
  return l;
}

// Saisie au clavier : la forme seule, ou précédée d'un sujet. Accents stricts, sauf option « accents tolérés ».
const propre = (s) => String(s ?? "").toLowerCase().replace(/[¿?¡!.,;:]/g, " ").replace(/\s+/g, " ").trim();
export function saisieJusteES(saisie, inf, t, i, tolere = false) {
  let s = propre(saisie);
  const n = (x) => (tolere ? sansAccent(x) : x);
  for (const p of [...sujetsDe(i, true)].sort((a, b) => b.length - a.length)) {
    if (sansAccent(s).startsWith(sansAccent(p) + " ")) { s = s.slice(p.length + 1); break; }
  }
  return !!s && n(s) === n(formeES(inf, t, i));
}

// Synthèse vocale en espagnol d'Espagne (voix du système ; la qualité dépend de l'appareil).
let voix = null;
const choisirVoix = () => { const v = speechSynthesis.getVoices(); voix = v.find((x) => x.lang === "es-ES") || v.find((x) => /^es[-_]ES/i.test(x.lang)) || v.find((x) => /^es/i.test(x.lang)) || null; };
if (typeof speechSynthesis !== "undefined") { choisirVoix(); speechSynthesis.addEventListener?.("voiceschanged", choisirVoix); }
export const direES = (txt) => {
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt); u.lang = "es-ES"; if (voix) u.voice = voix; u.rate = 0.85;
  speechSynthesis.speak(u);
};
const couper = () => { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); };

const ACCENTS_ES = ["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"];
export const noteNiveau = (niv) => (PROGRAMME_ES[niv].lu ? "" : `<p class="hint cj-note">Programme de ${niv} pas encore relu dans le texte officiel : on révise les contenus de 5e.</p>`);

// =====================================================================
// PHRASES EN CONTEXTE (jeu « En contexto ») : « temps|personne|infinitif|phrase », le trou est « _ ».
// Personne : 0 yo · 1 tú · 2 él, ella · 3 nosotros · 4 vosotros · 5 ellos ; « 2u » / « 5u » = usted / ustedes
// (proposées à partir de la 5e). Le sujet ou un indice (mi hermano, nosotros…) est toujours dans la phrase.
// Une phrase n'est proposée que si son verbe est au programme de la classe choisie.
// =====================================================================
const PH = (s) => s.trim().split("\n").map((l) => { const [t, p, inf, phrase] = l.trim().split("|"); return { t, i: parseInt(p, 10), usted: p.endsWith("u"), inf, phrase }; });
export const PHRASES_ES = PH(`
pres|2|tener|Mi hermano _ doce años.
pres|0|tener|Yo _ dos hermanas y un hermano.
pres|0|vivir|Yo _ en un piso pequeño en Lyon.
pres|3|comer|Los domingos, nosotros _ en casa de los abuelos.
pres|1|jugar|¿Tú _ al fútbol con tus amigos?
pres|5|estudiar|Mis primos _ inglés en el colegio.
pres|2|estar|Madrid _ en el centro de España.
pres|1|estar|¿Cómo _ tú hoy?
pres|2|ser|Mi madre _ profesora de música.
pres|3|ser|Nosotros _ de Marsella.
pres|0|ir|Todos los días, yo _ al colegio en autobús.
pres|4|hablar|¿Vosotros _ francés en casa?
pres|0|poder|Lo siento, yo no _ salir esta tarde.
pres|2|querer|Mi hermana _ un perro para su cumpleaños.
pres|3|empezar|Nosotros _ las clases a las ocho.
pres|5|volver|Mis padres _ del trabajo a las siete.
pres|1|dormir|¿Cuántas horas _ tú por la noche?
pres|2|pedir|En el restaurante, mi padre _ una paella.
pres|0|hacer|Yo _ los deberes después de la merienda.
pres|2|decir|Cada mañana, el profesor _ «¡Buenos días!».
pres|2|escribir|Ana _ una carta a su abuela.
pres|5|beber|Los niños _ zumo de naranja.
pres|0|escuchar|Yo _ música en mi habitación.
pres|2|trabajar|Mi tío _ en un hospital.
pres|3|aprender|Nosotros _ una canción en español.
pres|1|repetir|Tú _ la frase en voz alta.
pres|5|bailar|En la fiesta, mis amigas _ flamenco.
pres|2|mirar|El gato _ por la ventana.
pres|3|cantar|En clase, nosotros _ una canción mexicana.
pres|0|salir|Yo _ de casa a las ocho menos cuarto.
pres|0|venir|Yo _ de una ciudad pequeña del norte.
pres|3|preferir|Nosotros _ la playa a la montaña.
pres|2|pensar|Mi amiga _ que el español es fácil.
pres|0|ver|Por la noche, yo _ la tele con mi hermano.
pres|5|leer|Mis amigos _ cómics en el recreo.
pres|2|cerrar|La tienda _ a las nueve.
pres|1|entender|¿Tú _ la pregunta?
pres|2|contar|El abuelo _ historias divertidas.
pres|0|desayunar|Yo _ cereales con leche.
pres|5|viajar|En verano, mis padres _ a México.
pres|2|servir|El camarero _ la comida.
pres|0|comprar|Yo _ el pan en la panadería.
pres|3|compartir|Mi hermano y yo _ la habitación.
pres|2|recibir|Lucía _ muchos regalos para su cumpleaños.
pres|5|correr|Los perros _ en el parque.
pres|2|abrir|El profesor _ la ventana.
pres|2u|vivir|Señora, ¿usted _ en Madrid?
pres|2u|querer|Señor García, ¿usted _ un café?
pres|5u|ser|Señores, ¿ustedes _ de Barcelona?
prox|0|ver|Esta noche, yo _ una película.
prox|3|viajar|El verano que viene, nosotros _ a Andalucía.
prox|5|jugar|Mañana, mis amigos _ al baloncesto.
prox|1|comer|¿Qué _ tú esta noche?
prox|2|estudiar|Mañana, Pablo _ para el examen.
prox|0|hacer|Esta tarde, yo _ los deberes.
prox|4|bailar|¿Vosotros _ en la fiesta del sábado?
prox|3|cantar|En la fiesta, nosotros _ una canción.
prox|2|escribir|Mañana, mi hermana _ un correo a su amiga.
prox|0|trabajar|El sábado, yo _ en el jardín con mi padre.
prox|5|salir|Esta noche, mis padres _ al cine.
prox|2|venir|El domingo, mi abuela _ a comer a casa.
ger|2|hablar|Ahora mismo, la profesora _ con un alumno.
ger|0|escuchar|En este momento, yo _ música.
ger|5|jugar|Mira, los niños _ en el patio.
ger|3|comer|En este momento, nosotros _ en el comedor.
ger|1|hacer|¿Qué _ tú ahora?
ger|2|dormir|¡Silencio! El bebé _.
ger|0|leer|En este momento, yo _ un libro muy bueno.
ger|2|escribir|Marta _ un mensaje a su madre.
ger|5|ver|Mis padres _ las noticias en la tele.
ger|2|pedir|En el restaurante, el cliente _ la cuenta.
ger|4|estudiar|¿Vosotros _ para el examen de mañana?
imp|0|vivir|Cuando era pequeño, yo _ en Sevilla.
imp|3|jugar|De niños, nosotros _ en la calle.
imp|2|ser|Antes, mi abuela _ maestra.
imp|5|tener|Antes, mis padres _ un gato.
imp|2|ir|Todos los veranos, mi familia _ a la playa.
imp|0|ver|Cuando era niña, yo _ dibujos animados por la mañana.
imp|1|estudiar|Antes, ¿tú _ alemán?
imp|2|trabajar|Antes, mi abuelo _ en el campo.
imp|3|vivir|Antes, nosotros _ en un piso pequeño.
imp|5|comer|Antes, mis abuelos _ en casa todos los días.
imp|2|estar|El cielo _ gris y hacía frío.
imp|0|querer|De pequeño, yo _ ser futbolista.
imp|2|escuchar|Antes, mi padre siempre _ la radio.
imp|4|hablar|De pequeños, ¿vosotros _ español en casa?
`);

// =====================================================================
// OUTIL 1 : CONJUGACIÓN EXPRESS
// =====================================================================
const JEUX_ES = [
  { id: "forme", nom: "La bonne forme", icone: picto("target") },
  { id: "qui", nom: "¿Quién?", icone: picto("message-circle") },
  { id: "ecrire", nom: "Écrire", icone: "⌨️" },
  { id: "contexto", nom: "En contexto", icone: picto("square-pen") },
];

function express(el) {
  let niv = niveauEspagnol(), jeu = "forme", temps = new Set(), familles = new Set(), serie = [], k = 0, score = 0, rep = null, aide = false, fini = false, err = [];
  const opt = lireOpt();
  const P = () => PROGRAMME_ES[niv];
  const defaut = () => { temps = new Set(P().defaut); familles = new Set(famillesDuES(niv)); };
  // Saisie au clavier : jeu « Écrire », ou « En contexto » avec l'option « Écrire la réponse ».
  const tape = () => jeu === "ecrire" || (jeu === "contexto" && opt.ecrireCtx);
  const nouvelleSerie = () => {
    if (jeu === "contexto") {
      const tps = P().temps.filter((x) => temps.has(x) || x === "pres");
      serie = melange(PHRASES_ES.filter((p) => temps.has(p.t) && P().verbes.includes(p.inf) && familles.has(VERBES_ES[p.inf].g)
        && (opt.vosotros || p.i !== 4) && (!p.usted || P().usted))).slice(0, 10)
        .map((p) => ({ ...questionFormeES(p.inf, p.t, p.i, tps), phrase: p.phrase }));
      k = 0; score = 0; rep = null; aide = false; fini = false; err = [];
      return;
    }
    let cand = [];
    P().temps.filter((t) => temps.has(t)).forEach((t) => verbesDuES(niv, t, familles).forEach((inf) => personnesES(opt.vosotros).forEach((i) => cand.push({ inf, t, i }))));
    cand = melange(cand);
    const pris = [], vus = new Set();
    for (const c of cand) { if (pris.length >= 10) break; const cle = c.inf + c.t; if (!vus.has(cle) || cand.length < 25) { pris.push(c); vus.add(cle); } }
    for (const c of cand) { if (pris.length >= 10) break; if (!pris.includes(c)) pris.push(c); }
    serie = pris.map((c) => {
      const sujets = sujetsDe(c.i, P().usted), sujet = sujets[hasard(sujets.length)];
      if (jeu === "forme") return { ...questionFormeES(c.inf, c.t, c.i, P().temps.filter((x) => temps.has(x) || x === "pres")), sujet };
      if (jeu === "qui") {
        const f = formeES(c.inf, c.t, c.i), pers = personnesES(opt.vosotros);
        const justes = pers.filter((j) => formeES(c.inf, c.t, j) === f);
        const autres = melange(pers.filter((j) => !justes.includes(j))).slice(0, Math.max(1, 4 - justes.length));
        return { inf: c.inf, t: c.t, i: c.i, f, justes, options: melange([...justes, ...autres]) };
      }
      return { inf: c.inf, t: c.t, i: c.i, sujet, bonne: formeES(c.inf, c.t, c.i) };
    });
    k = 0; score = 0; rep = null; aide = false; fini = false; err = [];
  };
  const Q = () => serie[k];
  const reponseLue = (q) => (jeu === "qui" ? `${sujetsDe(q.justes[0], P().usted)[0]} ${q.f}` : q.phrase ? q.phrase.replace("_", q.bonne) : `${q.sujet} ${q.bonne}`);
  const trou = (q) => (!rep ? `<span class="cj-trou">?</span>` : rep.ok ? `<span class="cj-mot good">${esc(q.bonne)}</span>` : `<span class="cj-mot bad">${rep.choix ? `<s>${esc(rep.choix)}</s> ` : ""}${esc(q.bonne)}</span>`);
  const carte = (q) => {
    if (jeu === "qui") {
      const r = !rep ? `<span class="cj-trou">?</span>` : `<span class="cj-mot ${rep.ok ? "good" : "bad"}">${rep.ok ? "" : `<s>${esc(libelle(rep.choix, P().usted))}</s> `}${esc(q.justes.map((j) => libelle(j, P().usted)).join(" · "))}</span>`;
      return `<p class="cj-phrase">${r} <b class="cj-verbe">${esc(q.f)}</b></p>`;
    }
    if (q.phrase) { const [av, ap] = q.phrase.split("_"); return `<p class="cj-phrase cj-ctx">${esc(av)}${trou(q)} <span class="cj-inf">(${esc(q.inf)})</span>${esc(ap)}</p>`; }
    return `<p class="cj-phrase"><b class="cj-pronom">${esc(q.sujet)}</b> ${trou(q)} <span class="cj-inf">(${esc(q.inf)})</span></p>`;
  };
  const consigne = (q) => (jeu === "qui" ? "¿Quién? Qui fait l'action ? Choisis le bon sujet."
    : `Conjugue <b>${esc(q.inf)}</b> : <b>${TEMPS_ES[q.t]}</b> <span class="hint">(${TEMPS_FR[q.t]})</span>.`);
  const explic = (q) => {
    if (jeu !== "qui") return explicationES(q.inf, q.t, q.i);
    const l = [q.justes.length > 1 ? `« ${q.f} » va avec ${q.justes.map((j) => `« ${libelle(j, P().usted)} »`).join(" ou ")} : la forme est la même.` : `« ${q.f} » va avec « ${libelle(q.justes[0], P().usted)} ».`];
    if (P().usted && (q.justes.includes(2) || q.justes.includes(5))) l.push("Usted et ustedes se conjuguent comme él et ellos.");
    return l;
  };
  const filtres = () => {
    const fd = famillesDuES(niv);
    return `<div class="tool-top wrap cj-filtres">
      <span class="cj-lab">Temps</span><span class="colle">${P().temps.map((t) => `<button class="pill ${temps.has(t) ? "on" : ""}" data-t="${t}">${TEMPS_ES[t]}</button>`).join("")}</span>
      <span class="cj-lab">Verbes</span><span class="colle">${fd.map((g) => `<button class="pill ${familles.has(g) ? "on" : ""}" data-g="${g}">${FAMILLES_ES[g]}</button>`).join("")}</span>
      <span class="colle"><button class="pill ${opt.vosotros ? "on" : ""}" id="vos">vosotros</button>${jeu === "contexto" ? `<button class="pill ${opt.ecrireCtx ? "on" : ""}" id="ectx">${picto("keyboard")} Écrire la réponse</button>` : ""}${tape() ? `<button class="pill ${opt.tolere ? "on" : ""}" id="tol">Accents tolérés</button>` : ""}</span>
      <button class="pill" id="go">${picto("shuffle")} Nouvelle série</button></div>`;
  };
  const render = () => {
    const tete = `<div class="tool-top wrap">${segNiveauES(niv)}<div class="seg cj-jeux">${JEUX_ES.map((j) => `<button data-jeu="${j.id}" class="${jeu === j.id ? "on" : ""}">${j.icone} ${j.nom}</button>`).join("")}</div></div>${filtres()}${noteNiveau(niv)}`;
    if (!serie.length) { el.innerHTML = tete + `<div class="tool-center"><p class="cj-vide">${jeu === "contexto" && temps.size && familles.size ? "Pas de phrase pour ces temps et ces verbes : coche d'autres filtres." : "Choisis au moins un temps et une famille de verbes."}</p></div>`; return; }
    if (fini) {
      el.innerHTML = tete + `<div class="tool-center rc-board cj-zone">
        <div class="cj-score">${picto("star")} ${score} / ${serie.length}</div>
        ${err.length ? `<p class="cj-revoir-t">À revoir :</p><div class="cj-revoir">${err.map((r) => `<p>${r}</p>`).join("")}</div>` : `<div class="banner ok" data-fete>¡Perfecto! Aucune erreur ${picto("party-popper")}</div>`}
        <button class="big-btn" id="go">Rejouer</button></div>`;
      return;
    }
    const q = Q();
    const zoneRep = tape()
      ? (!rep ? `<div class="cj-c-ecrire"><input class="cj-saisie" type="text" lang="es" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Le verbe conjugué" data-mv-ignore>
          <button type="button" class="big-btn" id="valide" data-garde>${picto("check")}</button></div>
          <div class="cj-accents" role="group" aria-label="Accents">${ACCENTS_ES.map((a) => `<button type="button" data-acc="${a}" data-garde>${a}</button>`).join("")}<button type="button" class="cj-c-passe" id="passe" data-garde>Je ne sais pas</button></div>` : "")
      : !rep ? `<div class="cj-options n${q.options.length}">${q.options.map((o, j) => `<button class="cj-opt" data-o="${j}">${esc(jeu === "qui" ? libelle(o, P().usted) : o)}</button>`).join("")}</div>` : "";
    el.innerHTML = tete + `
      <div class="tool-center rc-board cj-zone">
        <div class="cj-prog">${serie.map((_, j) => `<span class="${j < k ? "fait" : j === k ? "cour" : ""}"></span>`).join("")}</div>
        <p class="cj-consigne">${consigne(q)}</p>
        <div class="cj-carte"><span class="cj-tps ${CLASSE_TPS[q.t]}">${TEMPS_ES[q.t]}</span>${carte(q)}</div>
        ${zoneRep}
        ${rep ? `<div class="banner ${rep.ok ? "ok" : "ko"}">${rep.ok ? ["¡Muy bien!", "¡Genial!", "¡Eso es!", "¡Perfecto!"][k % 4] : "Oups ! Regarde la bonne réponse."}</div>` : ""}
        <div class="pills rc-keep">${!rep ? `<button class="pill" id="aide">${picto("lightbulb")} Aide</button>` : `<button class="pill" id="ecoute">${picto("volume-2")} Écouter</button><button class="big-btn" id="suiv">${k < serie.length - 1 ? "Suivant " + picto("arrow-right") + "" : "Voir le score"}</button>`}</div>
        ${(aide && !rep) || (rep && !rep.ok) ? `<div class="cj-aide">${explic(q).map((x) => `<p>${picto("lightbulb")} ${esc(x)}</p>`).join("")}</div>` : ""}
        <p class="hint">${k + 1} / ${serie.length} · ${picto("star")} ${score}</p>
      </div>`;
    if (tape() && !rep) el.querySelector(".cj-saisie")?.focus({ preventScroll: true });
  };
  const noter = (ok, choix) => {
    const q = Q(); rep = { ok, choix };
    if (ok) score++;
    else err.push(jeu === "qui" ? `<b>${esc(q.justes.map((j) => libelle(j, P().usted)).join(" · "))}</b> ${esc(q.f)}`
      : q.phrase ? q.phrase.split("_").map(esc).join(`<b>${esc(q.bonne)}</b>`) : `${esc(q.inf)}, ${TEMPS_ES[q.t]} : ${esc(q.sujet)} <b>${esc(q.bonne)}</b>`);
    render();
  };
  const ecrire = (passe) => {
    const inp = el.querySelector(".cj-saisie"); if (!inp || rep) return;
    const v = inp.value.trim(); if (!passe && !v) return inp.focus();
    const q = Q(); noter(!passe && saisieJusteES(v, q.inf, q.t, q.i, opt.tolere), passe ? "" : v);
  };
  const accent = (a) => {
    const inp = el.querySelector(".cj-saisie"); if (!inp) return;
    const d = inp.selectionStart ?? inp.value.length, f = inp.selectionEnd ?? d;
    inp.value = inp.value.slice(0, d) + a + inp.value.slice(f);
    inp.focus(); inp.setSelectionRange(d + a.length, d + a.length);
  };
  const garde = (e) => { if (e.target.closest("[data-garde]")) e.preventDefault(); };
  const entree = (e) => { if (e.key === "Enter" && e.target.classList?.contains("cj-saisie")) { e.preventDefault(); ecrire(false); } };
  el.addEventListener("pointerdown", garde); el.addEventListener("keydown", entree);
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.nives) { niv = b.dataset.nives; choisirNiveauES(niv); defaut(); nouvelleSerie(); return render(); }
    if (b.dataset.jeu) { jeu = b.dataset.jeu; nouvelleSerie(); return render(); }
    if (b.dataset.t) { temps.has(b.dataset.t) ? temps.delete(b.dataset.t) : temps.add(b.dataset.t); nouvelleSerie(); return render(); }
    if (b.dataset.g) { familles.has(b.dataset.g) ? familles.delete(b.dataset.g) : familles.add(b.dataset.g); nouvelleSerie(); return render(); }
    if (b.id === "vos") { opt.vosotros = !opt.vosotros; ecrireOpt(opt); nouvelleSerie(); return render(); }
    if (b.id === "tol") { opt.tolere = !opt.tolere; ecrireOpt(opt); return render(); }
    if (b.id === "ectx") { opt.ecrireCtx = !opt.ecrireCtx; ecrireOpt(opt); rep = null; return render(); }
    if (b.id === "go") { nouvelleSerie(); return render(); }
    if (b.dataset.acc) return accent(b.dataset.acc);
    if (b.id === "valide") return ecrire(false);
    if (b.id === "passe") return ecrire(true);
    if (b.id === "aide") { aide = !aide; return render(); }
    if (b.id === "ecoute") return direES(reponseLue(Q()));
    if (b.dataset.o != null && !rep) {
      const q = Q(), o = q.options[+b.dataset.o];
      return noter(jeu === "qui" ? q.justes.includes(o) : o === q.bonne, o);
    }
    if (b.id === "suiv") { if (k < serie.length - 1) { k++; rep = null; aide = false; } else fini = true; return render(); }
  };
  defaut(); nouvelleSerie(); render();
  return () => { el.removeEventListener("pointerdown", garde); el.removeEventListener("keydown", entree); el.onclick = null; couper(); };
}

// =====================================================================
// OUTIL 2 : TABLA DE CONJUGACIÓN (étiquettes à placer : glisser, ou toucher une étiquette puis une case)
// =====================================================================
function tableau(el) {
  let niv = niveauEspagnol(), inf = "hablar", t = "pres", cache = "tout", intrus = false;
  let cases = [], banque = [], sel = null, verif = false, sol = false;
  const opt = lireOpt();
  const P = () => PROGRAMME_ES[niv];
  const verbes = () => P().verbes;
  const tempsVerbe = () => P().temps.filter((x) => x !== "ger" || !SANS_GER.has(inf));
  const preparer = () => {
    if (!verbes().includes(inf)) inf = verbes()[0];
    if (!tempsVerbe().includes(t)) t = tempsVerbe()[0];
    const pers = personnesES(opt.vosotros);
    const nbCache = cache === "tout" ? pers.length : Math.max(2, Math.ceil(pers.length / 2));
    const caches = new Set(melange(pers).slice(0, nbCache));
    cases = pers.map((i) => ({ i, lab: libelle(i, P().usted), cible: formeES(inf, t, i), cache: caches.has(i), place: null }));
    const toutes = cases.map((c) => c.cible);
    let extra = [];
    if (intrus) extra = melange([...new Set(cases.flatMap((c) => piegesES(inf, t, c.i)).filter((f) => !toutes.includes(f)))]).slice(0, 2);
    banque = melange([...cases.filter((c) => c.cache).map((c) => c.cible), ...extra]).map((txt) => ({ txt, pris: false }));
    sel = null; verif = false; sol = false;
  };
  const place = (e, c) => {
    if (sol || !cases[c]?.cache || !banque[e]) return;
    cases.forEach((x) => { if (x.place === e) x.place = null; });
    if (cases[c].place != null) banque[cases[c].place].pris = false;
    cases[c].place = e; banque[e].pris = true; sel = null; verif = false;
  };
  const retirer = (c) => { const x = cases[c]; if (x.place == null || sol) return; banque[x.place].pris = false; x.place = null; verif = false; };
  const render = () => {
    const tous = cases.filter((c) => c.cache), justes = tous.filter((c) => c.place != null && banque[c.place].txt === c.cible).length;
    const moitie = Math.ceil(cases.length / 2);
    el.innerHTML = `
      <div class="tool-top wrap">${segNiveauES(niv)}
        <label class="cj-sel">Verbe <select id="tv">${verbes().map((x) => `<option value="${x}" ${x === inf ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>
        <button class="pill" id="hasard">${picto("dices")} Au hasard</button></div>
      <div class="tool-top wrap">
        <div class="seg">${tempsVerbe().map((x) => `<button data-t="${x}" class="${x === t ? "on" : ""}">${TEMPS_ES[x]}</button>`).join("")}</div>
        <div class="seg"><button data-cache="tout" class="${cache === "tout" ? "on" : ""}">Tout cacher</button><button data-cache="partiel" class="${cache === "partiel" ? "on" : ""}">Quelques cases</button></div>
        <button class="pill ${intrus ? "on" : ""}" id="intrus">${picto("eye-off")} Intrus</button>
        <button class="pill ${opt.vosotros ? "on" : ""}" id="vos">vosotros</button>
      </div>
      ${noteNiveau(niv)}
      <div class="tool-center rc-board cj-tab-zone">
        <div class="cj-tab-titre"><b>${esc(inf)}</b><span class="cj-tps ${CLASSE_TPS[t]}">${TEMPS_ES[t]}</span></div>
        <div class="cj-tab">${[0, 1].map((col) => `<div class="cj-col">${cases.map((c, j) => {
          if ((j < moitie) !== (col === 0)) return "";
          const txt = sol ? c.cible : c.place != null ? banque[c.place].txt : "";
          const etat = (verif || sol) && c.cache ? (c.place != null && banque[c.place].txt === c.cible ? "good" : sol ? "sol" : "bad") : "";
          const fente = c.cache ? `<button class="cj-case ${txt ? "plein" : ""} ${etat} ${sel != null && !txt ? "attend" : ""}" data-c="${j}">${esc(txt) || "&nbsp;"}</button>` : `<span class="cj-fixe">${esc(c.cible)}</span>`;
          return `<span class="cj-pr">${esc(c.lab)}</span><span class="cj-f">${fente}</span>`;
        }).join("")}</div>`).join("")}</div>
        <div class="cj-banque">${banque.map((b, j) => (b.pris || sol ? "" : `<button class="cj-etq ${sel === j ? "sel" : ""}" data-e="${j}">${esc(b.txt)}</button>`)).join("") || (sol ? "" : `<span class="hint">Toutes les étiquettes sont placées.</span>`)}</div>
        ${verif && !sol ? `<div class="banner ${justes === tous.length ? "ok" : "ko"}">${justes === tous.length ? "¡Muy bien! Le tableau est juste " + picto("party-popper") + "" : `${justes} / ${tous.length} : regarde les cases en rouge.`}</div>` : ""}
        <div class="pills rc-keep"><button class="pill" id="verif">${picto("circle-check")} Vérifier</button><button class="pill" id="sol">${picto("eye")} Solution</button><button class="pill" id="ecoute">${picto("volume-2")} Écouter</button><button class="pill" id="eff">${picto("rotate-ccw")} Recommencer</button></div>
        <p class="hint aide-outil">Touche une étiquette puis une case, ou fais-la glisser.</p>
      </div>`;
  };
  const finGlisse = glisser(el, {
    source: ".cj-etq", cible: ".cj-case", cle: (b) => +b.dataset.e, actif: () => !sol,
    deposer: (k, c) => { if (c) place(k, +c.dataset.c); render(); },
  });
  el.onchange = (e) => { if (e.target.id === "tv") { inf = e.target.value; preparer(); render(); } };
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.nives) { niv = b.dataset.nives; choisirNiveauES(niv); preparer(); return render(); }
    if (b.dataset.e != null) { sel = sel === +b.dataset.e ? null : +b.dataset.e; return render(); }
    if (b.dataset.c != null) { const c = +b.dataset.c; if (sel != null) place(sel, c); else retirer(c); return render(); }
    if (b.dataset.t) { t = b.dataset.t; preparer(); }
    if (b.dataset.cache) { cache = b.dataset.cache; preparer(); }
    if (b.id === "intrus") { intrus = !intrus; preparer(); }
    if (b.id === "vos") { opt.vosotros = !opt.vosotros; ecrireOpt(opt); preparer(); }
    if (b.id === "hasard") { const vs = verbes().filter((x) => x !== inf); inf = vs[hasard(vs.length)]; const ts = tempsVerbe(); t = ts[hasard(ts.length)]; preparer(); }
    if (b.id === "verif") verif = true;
    if (b.id === "sol") { sol = true; sel = null; }
    if (b.id === "eff") preparer();
    if (b.id === "ecoute") return direES(cases.map((c) => `${sujetsDe(c.i, false)[0]} ${c.cible}`).join(". "));
    render();
  };
  preparer(); render();
  return () => { finGlisse(); el.onclick = null; el.onchange = null; couper(); };
}

export const ESPAGNOL = [
  { id: "es-conjugacion", nom: "Conjugación express", icone: picto("flag"), couleur: "#ffe3a3", desc: "Espagnol, 6e à 3e : bonne forme, ¿Quién?, écrire, phrases en contexte", mount: express },
  { id: "es-tabla", nom: "Tabla de conjugación", icone: picto("clipboard-list"), couleur: "#ffd0dc", desc: "Espagnol : compléter le tableau avec des étiquettes", mount: tableau },
];
