// Espagnol au collège : « Gramática », un outil de grammaire au tableau, trois modes.
//  - ¿Cuál es? : une phrase, un trou, on touche la bonne forme (même mécanique que Homophones et Accords).
//    Séries de 10, astuce de la règle, mode équipes (A contre B).
//  - Ordena    : remettre les mots d'une phrase dans l'ordre (mécanique des Mots baladeurs).
//  - Clasifica : ranger des étiquettes en colonnes (mécanique des Mots baladeurs).
// Niveau, voix et notes de programme partagés avec js/espagnol.js.
import { NIVEAUX_ES, niveauEspagnol, choisirNiveauES, segNiveauES, noteNiveau, direES } from "./espagnol.js";

const hasard = (n) => Math.floor(Math.random() * n);
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rangES = (n) => NIVEAUX_ES.indexOf(n);
const couper = () => { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); };

// =====================================================================
// CONTENUS — à relire par une enseignante d'espagnol.
// Source : arrêté du 5 mai 2025 (BO n° 22 du 29 mai 2025), annexe 9, programme d'espagnol au collège.
// Listes « indicatives et non exhaustives ». Lu dans le texte :
// - 6e : ser, estar, ir, tener ; hay que ; enclise (dame, dile) en A1+ ; « Me gusta » dans les exemples.
// - 5e : genre et pluriel des noms courants, pas d'article devant les pays, enclise et double enclise
//   (dámelo), usted / ustedes, apocope, articles, possessifs (1re et 2e personnes du singulier),
//   poco / mucho, ordinaux, démonstratifs (este, esta, estos, estas) ; « tengo que » dans les exemples.
// - L'usage de ser / estar et de hay / está n'est pas écrit comme tel dans la partie lue : ce sont des
//   points classiques de début d'apprentissage, placés en 6e par choix.
// - 4e et 3e : pas encore lus ; on y propose tout le contenu de 6e et de 5e.
// « des » = à partir de quelle classe. Les astuces sont en français : c'est la langue de la classe.
// =====================================================================

// ¿CUÁL ES? Phrase : {*bonne forme|autre forme|…} (un ou plusieurs trous par phrase).
export const CUAL = [
  { id: "ser-estar", nom: "ser / estar", des: "6e",
    astuce: "Ser : ce que l'on est (identité, origine, métier, caractère, l'heure, la date). Estar : où l'on est et comment on est en ce moment (lieu, état passager).",
    phrases: ["Mi padre {*es|está} médico.", "Hoy {*estoy|soy} muy cansada.", "Sevilla {*está|es} en Andalucía.", "Nosotros {*somos|estamos} de Francia.",
      "¿Dónde {*están|son} mis llaves?", "Mi hermana {*es|está} alta y morena.", "{*Son|Están} las tres de la tarde.", "La sopa {*está|es} fría.",
      "El examen {*es|está} el lunes.", "¿{*Estás|Eres} enfermo hoy?", "Mis abuelos {*están|son} en el jardín.", "Mi profesor de español {*es|está} muy simpático.",
      "Las ventanas {*están|son} abiertas.", "Ana {*está|es} triste porque su gato {*está|es} enfermo.", "Este libro {*es|está} de mi hermano."] },
  { id: "hay-esta", nom: "hay / está", des: "6e",
    astuce: "Hay (il y a) présente quelque chose de nouveau ou d'indéfini : un, una, unos, un nombre, mucho, rien. Está / están situe quelque chose de précis : el, la, mi, tu…",
    phrases: ["En mi calle {*hay|está} una panadería.", "La panadería {*está|hay} al lado del colegio.", "En la clase {*hay|están} veinticinco alumnos.",
      "Los alumnos {*están|hay} en el patio.", "¿Dónde {*está|hay} el baño?", "¿{*Hay|Está} un supermercado cerca de aquí?", "Mis libros {*están|hay} en la mochila.",
      "En la nevera no {*hay|está} leche.", "En el parque {*hay|están} muchos árboles.", "El perro {*está|hay} debajo de la mesa."] },
  { id: "gustar", nom: "gusta / gustan", des: "6e",
    astuce: "Gustar s'accorde avec ce qui plaît : me gusta + un nom singulier ou un verbe, me gustan + un nom pluriel. Le pronom dit à qui ça plaît : me, te, le, nos, os, les.",
    phrases: ["Me {*gusta|gustan} el fútbol.", "Me {*gustan|gusta} los perros.", "¿Te {*gusta|gustan} bailar?", "A mi hermana le {*gustan|gusta} las películas de miedo.",
      "Nos {*gusta|gustan} mucho la paella.", "A mis padres {*les|le} gusta viajar.", "¿A ti {*te|le} gusta el chocolate?", "No me {*gustan|gusta} las matemáticas.",
      "A Pablo {*le|les} gustan los videojuegos.", "¿Os {*gusta|gustan} la música española?", "A mí {*me|mi} gusta leer."] },
  { id: "muy-mucho", nom: "muy / mucho / poco", des: "5e",
    astuce: "Muy (très) se met devant un adjectif ou un adverbe : muy alto, muy bien. Mucho (beaucoup) va avec un nom ou un verbe ; devant un nom, il s'accorde comme poco : mucha gente, pocos amigos.",
    phrases: ["Mi hermano es {*muy|mucho} alto.", "Me gusta {*mucho|muy} el chocolate.", "Tengo {*muchos|muchas|muy} amigos.", "Hoy hace {*mucho|muy} calor.",
      "La película es {*muy|mucho} divertida.", "En verano hay {*mucha|mucho|muy} gente en la playa.", "Hablas español {*muy|mucho} bien.", "Mi padre trabaja {*mucho|muy}.",
      "Tenemos {*muchas|muchos} ganas de ir a España.", "Estoy {*muy|mucho} cansada.", "Hay {*pocos|pocas} alumnos en la clase.", "Bebo {*poca|poco} agua."] },
  { id: "apocope", nom: "buen / bueno (apocope)", des: "5e",
    astuce: "Devant un nom masculin singulier : bueno → buen, malo → mal, primero → primer, tercero → tercer, ninguno → ningún. Grande → gran devant tout nom singulier. Après le nom ou au féminin : pas d'apocope.",
    phrases: ["Hoy hace {*buen|bueno} tiempo.", "Es un chico muy {*bueno|buen}.", "Vivo en el {*primer|primero} piso.", "Es una {*buena|buen} idea.",
      "Madrid es una {*gran|grande} ciudad.", "Mi casa es muy {*grande|gran}.", "Hoy es un {*mal|malo} día.", "Este pastel no está {*malo|mal}.",
      "Es el {*tercer|tercero} ejercicio.", "Enero es el {*primer|primero} mes del año.", "No tengo {*ningún|ninguno} problema.", "Picasso es un {*gran|grande} pintor."] },
  { id: "articulos", nom: "el / la, pays sans article", des: "5e",
    astuce: "Les noms en -o sont souvent masculins et les noms en -a féminins, mais : el día, el mapa, el problema, el programa, la mano, la foto, la radio. Pas d'article devant la plupart des pays et des continents : España, Francia, Europa.",
    phrases: ["Es {*un|una} día muy bonito.", "Tengo {*el|la} mapa de España.", "Me duele {*la|el} mano.", "Mira {*la|el} foto de mi familia.",
      "Escucho {*la|el} radio en el coche.", "No es {*un|una} problema.", "Vivo en {*Francia|la Francia}.", "Viajamos por {*Europa|la Europa}.",
      "{*Las|Los} tijeras están en la mesa.", "{*Los|Las} lápices son de colores.", "{*La|El} pizarra está limpia.", "{*El|La} cuaderno de Ana es azul.",
      "Me encanta {*el|la} programa de la tele.", "Hablo con {*la|el} profesora."] },
  { id: "demostrativos", nom: "este / esta / estos / estas", des: "5e",
    astuce: "Este (masculin), esta (féminin), estos (masculin pluriel), estas (féminin pluriel) : ce, cette, ces, pour ce qui est près de moi. Attention aux noms masculins en -a : este problema.",
    phrases: ["{*Este|Esta} libro es muy interesante.", "{*Esta|Este} chica es mi prima.", "{*Estos|Estas} zapatos son nuevos.", "{*Estas|Estos} flores son para mi madre.",
      "Me gusta {*esta|este} canción.", "¿Cuánto cuesta {*este|esta} bolígrafo?", "{*Estas|Estos} montañas son muy altas.", "{*Este|Esta} año voy a España.",
      "{*Estos|Estas} problemas son difíciles.", "{*Este|Esta} mapa es de 1990."] },
  { id: "posesivos", nom: "mi / mis, tu / tus / tú", des: "5e",
    astuce: "Mi, tu devant un nom singulier ; mis, tus devant un nom pluriel. Ils ne changent pas au féminin : mi madre, mi padre. Tu (ton, ta) n'a pas d'accent ; tú (toi, tu) en a un.",
    phrases: ["{*Mi|Mis} hermano tiene diez años.", "{*Mis|Mi} padres trabajan en Lyon.", "¿Dónde están {*tus|tu} zapatillas?", "{*Tu|Tus} casa es muy bonita.",
      "Te presento a {*mis|mi} amigas.", "{*Mi|Mis} madre es de Valencia.", "¿Es {*tu|tú} mochila?", "{*Tú|Tu} eres mi mejor amigo.",
      "¿Cómo se llaman {*tus|tu} primos?", "Me gusta {*tu|tus} camiseta."] },
  { id: "tu-usted", nom: "tú / usted", des: "5e",
    astuce: "On tutoie un ami, un camarade, quelqu'un de sa famille. On vouvoie avec usted un adulte qu'on ne connaît pas ou à qui on doit le respect : le verbe se conjugue alors comme avec él, ella (ustedes comme ellos).",
    phrases: ["Mamá, ¿{*puedes|puede} ayudarme?", "Señora, ¿{*puede|puedes} repetir, por favor?", "Pablo, ¿{*quieres|quiere} jugar conmigo?",
      "Buenos días, señor director, ¿cómo {*está|estás}?", "Perdone, señor, ¿{*tiene|tienes} hora?", "Oye, Lucía, ¿{*tienes|tiene} un bolígrafo?",
      "Señores, ¿ustedes {*son|sois} de Madrid?", "Abuela, ¿{*vienes|viene} a mi cumpleaños?", "Disculpe, señorita, ¿{*habla|hablas} inglés?",
      "Chicos, ¿{*sois|son} de este colegio?"] },
  { id: "obligacion", nom: "hay que / tener que", des: "5e",
    astuce: "Hay que + infinitif : il faut, pour tout le monde (impersonnel). Tener que + infinitif : devoir, pour une personne précise ; tener se conjugue : tengo que, tienes que, tiene que…",
    phrases: ["Mañana yo {*tengo que|hay que} ir al médico.", "En la biblioteca {*hay que|tiene que} hablar bajo.", "Nosotros {*tenemos que|hay que} hacer los deberes.",
      "¿Tú {*tienes que|hay que} trabajar el sábado?", "En clase {*hay que|tengo que} levantar la mano para hablar.", "Mi hermano {*tiene que|tengo que} limpiar su habitación.",
      "En la piscina {*hay que|tienen que} llevar gorro.", "Mis padres {*tienen que|hay que} trabajar mañana."] },
  { id: "enclisis", nom: "dime, dámelo (enclise)", des: "5e",
    astuce: "À l'impératif, à l'infinitif et au gérondif, le pronom se colle à la fin du verbe : dime, quiero verlo, estoy leyéndolo. Si l'accent tonique ne tombe plus au bon endroit, on écrit un accent : dámelo, escúchame.",
    phrases: ["{*Dime|Me di} tu nombre, por favor.", "Quiero {*verlo|lo ver} esta noche.", "Voy a {*llamarte|te llamar} mañana.", "¡{*Dámelo|Damelo}!",
      "¡{*Escúchame|Escuchame}, por favor!", "¿Puedes {*dármelo|me lo dar}, por favor?", "¡{*Siéntate|Sientate}!", "Estoy {*leyéndolo|leyendolo} ahora.",
      "¡{*Dile|Le di} la verdad a tu madre!", "¡{*Ayúdame|Ayudame} con los deberes!"] },
];

// ORDENA : « classe|phrase|autre ordre accepté|… ». La ponctuation (¿ ? ¡ ! .) reste en place ;
// les étiquettes sont en minuscules, sauf les noms propres.
const OR = (s) => s.trim().split("\n").map((l) => { const [des, ...ph] = l.trim().split("|"); return { des, phrases: ph }; });
export const ORDENA = OR(`
6e|Me gusta mucho el chocolate.
6e|¿Cuántos años tienes?
6e|Mi hermano no tiene perro.
6e|Mañana vamos a ir a la playa.|Vamos a ir a la playa mañana.
6e|Los niños están jugando en el patio.|En el patio los niños están jugando.
6e|¿A qué hora empieza la clase?
6e|Hay que hablar bajo en la biblioteca.|En la biblioteca hay que hablar bajo.
6e|Mi madre es profesora de español.
6e|Mis abuelos viven en Madrid.
6e|¿Dónde está el baño?
6e|Nosotros somos de Francia.
6e|Yo me llamo Lucía y tengo doce años.
5e|¿Me lo puedes dar?
5e|¿Puedes dármelo?
5e|Dámelo ahora mismo.
5e|Quiero comprarlo para mi madre.
5e|Usted habla muy bien español.|Usted habla español muy bien.
5e|Este verano voy a viajar a México.|Voy a viajar a México este verano.
5e|A mis padres les gusta mucho viajar.
5e|No me gustan nada los lunes.
5e|Hoy es mi primer día en el colegio.
5e|Cuando era pequeño vivía en Sevilla.|Vivía en Sevilla cuando era pequeño.
5e|Tengo que hacer los deberes esta tarde.|Esta tarde tengo que hacer los deberes.
5e|Estoy leyendo un libro muy interesante.
5e|Estas flores son para mi abuela.
5e|Hace muy buen tiempo en Andalucía.|En Andalucía hace muy buen tiempo.
`);

// CLASIFICA : « Titre de colonne : étiquette, étiquette » une ligne par colonne.
const CL = (des, nom, texte) => ({ des, nom, cols: texte.trim().split("\n").map((l) => { const i = l.indexOf(":"); return { nom: l.slice(0, i).trim(), ms: l.slice(i + 1).split(",").map((x) => x.trim()).filter(Boolean) }; }) });
export const CLASIFICA = [
  CL("6e", "ser ou estar ?", `ser : alto, de México, profesor, simpático, las cinco, francés
estar : cansado, en Madrid, enfermo, contento, en casa, de pie`),
  CL("6e", "me gusta ou me gustan ?", `me gusta : el chocolate, bailar, la música, leer, el fútbol, el verano
me gustan : los perros, las fresas, los videojuegos, las vacaciones, los deportes, las películas`),
  CL("6e", "Présent, futur proche ou imparfait ?", `presente : hablo, comemos, vives, tiene
futuro próximo : voy a jugar, vas a ver, van a salir, vamos a comer
imperfecto : jugaba, comíamos, era, vivían`),
  CL("5e", "el ou la ?", `el : cuaderno, día, problema, mapa, lápiz, árbol, coche, sol
la : pizarra, mano, foto, radio, mochila, ciudad, flor, leche`),
  CL("5e", "muy ou mucho ?", `muy : alto, bien, cansado, pronto, simpático, rápido
mucho : calor, dinero, tiempo, frío, trabajo, ruido`),
  CL("5e", "tú ou usted ?", `tú : tu mejor amigo, tu hermana, un compañero de clase, tu primo, tu perro
usted : la directora del colegio, un señor en la calle, el médico, una señora mayor, el policía`),
  CL("5e", "un, una, unos ou unas ?", `un : día, libro, problema, perro
una : mano, casa, foto, flor
unos : zapatos, lápices, amigos
unas : tijeras, gafas, fresas`),
];

const MODES = [
  { id: "cual", nom: "¿Cuál es?", icone: "👆" },
  { id: "ordena", nom: "Ordena", icone: "🔀" },
  { id: "clasifica", nom: "Clasifica", icone: "🗂️" },
];
const CLE_GRAM = "bagaschool-espagnol-gramatica";
const lireCfg = () => { try { return { mode: "cual", equipes: false, ...JSON.parse(localStorage.getItem(CLE_GRAM)) }; } catch { return { mode: "cual", equipes: false }; } };
const ecrireCfg = (c) => { try { localStorage.setItem(CLE_GRAM, JSON.stringify(c)); } catch {} };
const duNiv = (liste, niv) => liste.filter((x) => rangES(x.des) <= rangES(niv));

// Une phrase « ¿Cuál es? » découpée : texte et trous { formes, bonne }.
export function decoupe(p) {
  const parts = []; let last = 0;
  for (const m of p.matchAll(/\{([^}]+)\}/g)) {
    parts.push({ txt: p.slice(last, m.index) });
    const opts = m[1].split("|");
    parts.push({ trou: true, bonne: opts.find((o) => o.startsWith("*")).slice(1), formes: opts.map((o) => o.replace(/^\*/, "")) });
    last = m.index + m[0].length;
  }
  parts.push({ txt: p.slice(last) });
  return parts;
}
const phraseJuste = (p) => p.replace(/\{([^}]+)\}/g, (_, x) => x.split("|").find((o) => o.startsWith("*")).slice(1));
// Ordena : les mots, sans la ponctuation d'ouverture et de fin, en minuscules (sauf noms propres).
const PROPRES = /^(Madrid|México|Sevilla|Andalucía|Lucía|Francia|España|Europa|Pablo|Ana)$/;
export function motsOrdena(ph) {
  const m = ph.match(/^([¿¡]?)(.*?)([?!.]?)$/);
  const mots = m[2].split(/\s+/).filter(Boolean).map((w) => (PROPRES.test(w) ? w : w.toLowerCase()));
  return { ouv: m[1], fin: m[3], mots };
}
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function gramatica(el) {
  const cfg = lireCfg();
  let niv = niveauEspagnol(), mode = MODES.some((m) => m.id === cfg.mode) ? cfg.mode : "cual";
  // ¿Cuál es?
  let choix = new Set(), serie = [], qi = 0, score = 0, scoreEq = [0, 0], reponses = [], astuce = false, fini = false;
  // Ordena
  let oListe = [], oi = 0, oMots = [], oBanque = [], oPlace = [], oSel = null, oVerif = false, oSol = false, oScore = 0, oFaits = new Set();
  // Clasifica
  let cIdx = 0, cBanque = [], cPlace = {}, cSel = null, cVerif = false;

  // ---------- ¿Cuál es? ----------
  const sujets = () => duNiv(CUAL, niv);
  const defautCual = () => {
    const d = sujets(), du = d.filter((s) => s.des === niv);
    choix = new Set((du.length ? du : d).slice(0, 2).map((s) => s.id));
  };
  const nouvelleSerie = () => {
    const pool = melange(sujets().filter((s) => choix.has(s.id)).flatMap((s) => s.phrases.map((p) => ({ s, p }))));
    serie = pool.slice(0, 10).map(({ s, p }) => ({ s, p, parts: decoupe(p), faits: [] }));
    qi = 0; score = 0; scoreEq = [0, 0]; reponses = []; astuce = false; fini = false;
  };
  const equipe = () => qi % 2;
  const NOMS_EQ = ["Equipo A", "Equipo B"];
  const cualHTML = () => {
    const d = sujets();
    const tete = `<div class="tool-top wrap homo-choix gr-choix">${d.map((s) => `<button class="pill ${choix.has(s.id) ? "on" : ""}" data-s="${s.id}">${esc(s.nom)}</button>`).join("")}</div>
      <div class="tool-top wrap"><button class="pill ${cfg.equipes ? "on" : ""}" id="eq">👥 Équipes</button><button class="pill" id="go">🔀 Nouvelle série</button></div>`;
    if (!serie.length) return tete + `<div class="tool-center"><p class="hint">Choisis au moins un point de grammaire.</p></div>`;
    const tableau = cfg.equipes ? `<div class="gr-eq">${NOMS_EQ.map((n, j) => `<span class="gr-eq-${j ? "b" : "a"} ${!fini && equipe() === j ? "actif" : ""}">${n} · ${scoreEq[j]}</span>`).join("")}</div>` : "";
    if (fini) {
      const err = reponses.filter((r) => !r.ok);
      const gagne = scoreEq[0] === scoreEq[1] ? "Égalité ! 🤝" : `${NOMS_EQ[scoreEq[0] > scoreEq[1] ? 0 : 1]} gagne ! 🏆`;
      return tete + `<div class="tool-center rc-board">
        ${cfg.equipes ? `${tableau}<div class="banner ok" data-fete>${gagne}</div>` : `<div class="calc-q homo-score">⭐ ${score} / ${reponses.length}</div>`}
        ${err.length ? `<p class="homo-revoir-t">À revoir :</p><div class="homo-revoir">${err.map((r) => `<p>${esc(r.p).replace(/\{([^}]+)\}/g, (_, x) => `<b>${esc(x.split("|").find((o) => o.startsWith("*")).slice(1))}</b>`)}</p>`).join("")}</div>`
          : cfg.equipes ? "" : `<div class="banner ok" data-fete>¡Perfecto! Aucune erreur 🎉</div>`}
        <button class="big-btn" id="go">Rejouer</button></div>`;
    }
    const q = serie[qi], trous = q.parts.filter((x) => x.trou), k = q.faits.length;
    let n = 0;
    const phrase = q.parts.map((x) => {
      if (!x.trou) return esc(x.txt);
      const j = n++, f = q.faits[j];
      if (f) return f.ok ? `<span class="homo-mot good">${esc(x.bonne)}</span>` : `<span class="homo-mot bad"><s>${esc(f.m)}</s> ${esc(x.bonne)}</span>`;
      return `<span class="homo-trou ${j === k ? "actif" : ""}">${j === k ? "?" : "…"}</span>`;
    }).join("");
    const fin = k >= trous.length, tout = fin && q.faits.every((f) => f.ok), dernier = q.faits[k - 1];
    return tete + `
      <div class="tool-center homo-zone rc-board">
        ${tableau}
        <div class="homo-prog">${serie.map((_, j) => `<span class="${j < qi ? "fait" : j === qi ? "cour" : ""}"></span>`).join("")}</div>
        ${cfg.equipes && !fin ? `<p class="gr-tour gr-eq-${equipe() ? "b" : "a"}">À l'${NOMS_EQ[equipe()].replace("Equipo", "équipe")} de jouer</p>` : ""}
        <p class="homo-phrase">${phrase}</p>
        ${!fin ? `<div class="homo-choix-mots">${melangeFixe(trous[k].formes, qi * 7 + k).map((m) => `<button class="homo-btn" data-m="${esc(m)}">${esc(m)}</button>`).join("")}</div>`
          : `<div class="banner ${tout ? "ok" : "ko"}">${tout ? ["¡Muy bien!", "¡Genial!", "¡Eso es!", "¡Perfecto!"][qi % 4] : "Oups ! Regarde la bonne réponse."}</div>`}
        <div class="pills rc-keep"><button class="pill" id="ast">💡 Astuce</button>${fin ? `<button class="pill" id="ecoute">🔊 Escuchar</button><button class="big-btn" id="suiv">${qi < serie.length - 1 ? "Siguiente ➜" : "Voir le score"}</button>` : ""}</div>
        ${astuce || (dernier && !dernier.ok) ? `<p class="homo-astuce">💡 ${esc(q.s.astuce)}</p>` : ""}
        <p class="hint">${esc(q.s.nom)} · ${qi + 1} / ${serie.length}${cfg.equipes ? "" : ` · ⭐ ${score}`}</p>
      </div>`;
  };
  // Ordre des boutons stable pour une question (pas de re-mélange à chaque rendu).
  const ordres = new Map();
  const melangeFixe = (formes, cle) => { const c = cle + formes.join("|"); if (!ordres.has(c)) ordres.set(c, melange(formes)); return ordres.get(c); };
  const repondre = (m) => {
    const q = serie[qi], trous = q.parts.filter((x) => x.trou), k = q.faits.length; if (k >= trous.length) return;
    q.faits.push({ ok: trous[k].bonne === m, m });
    if (q.faits.length === trous.length) {
      const tout = q.faits.every((f) => f.ok);
      if (tout) { score++; if (cfg.equipes) scoreEq[equipe()]++; }
      reponses.push({ p: q.p, ok: tout });
    }
  };

  // ---------- Ordena ----------
  const oDispo = () => duNiv(ORDENA, niv);
  const oPreparer = (melanger = false) => {
    if (melanger || !oListe.length) { oListe = melange(oDispo()); oi = 0; oScore = 0; oFaits = new Set(); }
    const item = oListe[oi % oListe.length], d = motsOrdena(item.phrases[0]);
    oMots = d; oBanque = melange(d.mots.map((txt, k) => ({ k, txt }))); oPlace = d.mots.map(() => null); oSel = null; oVerif = false; oSol = false;
  };
  const oItem = () => oListe[oi % oListe.length];
  const oReponse = () => oPlace.map((k) => (k == null ? null : oBanque.find((b) => b.k === k).txt));
  const oJuste = () => { const r = oReponse(); return r.every(Boolean) && oItem().phrases.some((ph) => motsOrdena(ph).mots.join(" ") === r.join(" ")); };
  const oPoser = (k, slot) => { const i = oPlace.indexOf(k); if (i >= 0) oPlace[i] = null; oPlace[slot] = k; oSel = null; oVerif = false; };
  const ordenaHTML = () => {
    if (!oListe.length) return `<div class="tool-center"><p class="hint">Pas de phrase pour cette classe.</p></div>`;
    const juste = oJuste(), sol = oSol ? motsOrdena(oItem().phrases[0]).mots : null;
    const slots = oPlace.map((k, j) => {
      const txt = sol ? sol[j] : k == null ? "" : oBanque.find((b) => b.k === k).txt;
      const aff = j === 0 && txt ? maj(txt) : txt;
      return `<button class="etq-slot ${txt ? "plein" : ""} ${oVerif || oSol ? (juste || oSol ? "good" : "bad") : ""}" data-slot="${j}" aria-label="Case ${j + 1}">${esc(aff) || "&nbsp;"}</button>`;
    }).join(" ");
    return `<div class="tool-top wrap"><button class="pill" id="overif">✅ Vérifier</button><button class="pill" id="osol">👀 Solution</button><button class="pill" id="oraz">↺ Recommencer</button><button class="pill" id="osuiv">Siguiente ➜</button><span class="hint">${(oi % oListe.length) + 1} / ${oListe.length} · ⭐ ${oScore}</span></div>
      <div class="etq-board rc-board">
        <p class="etq-consigne">Remets les mots dans l'ordre pour retrouver la phrase.</p>
        <div class="etq-lignes"><p class="etq-ligne">${oMots.ouv ? `<b class="gr-ponct">${oMots.ouv}</b> ` : ""}${slots}${oMots.fin ? ` <b class="gr-ponct">${oMots.fin}</b>` : ""}</p></div>
        <div class="etq-banque">${oSol ? "" : oBanque.filter((b) => !oPlace.includes(b.k)).map((b) => `<button class="etq ${oSel === b.k ? "on" : ""}" data-k="${b.k}">${esc(b.txt)}</button>`).join("")}</div>
        ${oVerif && !oSol ? `<p class="etq-res ${juste ? "good" : "bad"}">${juste ? "¡Muy bien! La phrase est juste." : oPlace.includes(null) ? "Il reste des mots à placer." : "Pas encore : essaie un autre ordre."}</p>` : ""}
        ${oSol || (oVerif && juste) ? `<div class="pills rc-keep"><button class="pill" id="ecoute">🔊 Escuchar</button></div>` : ""}
        <p class="hint">Touche un mot puis une case, ou fais-le glisser.</p>
      </div>`;
  };

  // ---------- Clasifica ----------
  const cDispo = () => duNiv(CLASIFICA, niv);
  const cAct = () => cDispo()[cIdx] || cDispo()[0];
  const cPreparer = () => {
    const a = cAct(); if (!a) { cBanque = []; return; }
    cBanque = melange(a.cols.flatMap((c, ci) => c.ms.map((txt) => ({ txt, ci })))).map((b, k) => ({ ...b, k }));
    cPlace = {}; cSel = null; cVerif = false;
  };
  const cJuste = () => cBanque.length && cBanque.every((b) => cPlace[b.k] === b.ci);
  const clasificaHTML = () => {
    const a = cAct(); if (!a) return `<div class="tool-center"><p class="hint">Pas d'activité pour cette classe.</p></div>`;
    const juste = cJuste();
    return `<div class="tool-top wrap">
        <select id="cact" aria-label="Activité">${cDispo().map((x, j) => `<option value="${j}" ${x === a ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select>
        <button class="pill" id="cverif">✅ Vérifier</button><button class="pill" id="csol">👀 Solution</button><button class="pill" id="craz">↺ Recommencer</button></div>
      <div class="etq-board rc-board">
        <p class="etq-consigne">Range chaque étiquette dans la bonne colonne.</p>
        <div class="etq-cols" style="--n:${a.cols.length}">${a.cols.map((c, ci) => `
          <button class="etq-col" data-col="${ci}"><span class="etq-col-t">${esc(c.nom)}</span>
            <span class="etq-col-in">${cBanque.filter((b) => cPlace[b.k] === ci).map((b) => `<span class="etq mini-etq ${cVerif ? (b.ci === ci ? "good" : "bad") : ""}" data-k="${b.k}" data-pris="1">${esc(b.txt)}</span>`).join("")}</span></button>`).join("")}</div>
        <div class="etq-banque">${cBanque.filter((b) => cPlace[b.k] == null).map((b) => `<button class="etq ${cSel === b.k ? "on" : ""}" data-k="${b.k}">${esc(b.txt)}</button>`).join("")}</div>
        ${cVerif ? `<p class="etq-res ${juste ? "good" : "bad"}">${juste ? "¡Muy bien! Tout est bien rangé 🎉" : "Il reste des erreurs ou des étiquettes à placer."}</p>` : ""}
        <p class="hint">Touche une étiquette puis une colonne, ou fais-la glisser.</p>
      </div>`;
  };

  // ---------- rendu commun ----------
  const render = () => {
    const tete = `<div class="tool-top wrap">${segNiveauES(niv)}<div class="seg cj-jeux">${MODES.map((m) => `<button data-mode="${m.id}" class="${mode === m.id ? "on" : ""}">${m.icone} ${m.nom}</button>`).join("")}</div></div>${noteNiveau(niv)}`;
    el.innerHTML = tete + (mode === "cual" ? cualHTML() : mode === "ordena" ? ordenaHTML() : clasificaHTML());
  };
  const toutPreparer = () => { defautCual(); nouvelleSerie(); oListe = []; oPreparer(true); cIdx = 0; cPreparer(); };

  // Glisser-déposer (doigt, stylet, souris) pour Ordena et Clasifica ; le « toucher puis toucher » reste possible.
  let drag = null, dragFini = false;
  const down = (e) => { const b = e.target.closest("[data-k]"); if (!b || mode === "cual") return; drag = { k: +b.dataset.k, x: e.clientX, y: e.clientY, ghost: null, src: b }; };
  const move = (e) => {
    if (!drag) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) {
      drag.ghost = drag.src.cloneNode(true); drag.ghost.classList.add("etq-ghost"); drag.ghost.classList.remove("on"); document.body.appendChild(drag.ghost); drag.src.style.opacity = ".3";
    }
    if (drag.ghost) { e.preventDefault(); drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px"; }
  };
  const up = (e) => {
    if (!drag) return;
    const d = drag; drag = null; if (!d.ghost) return;
    d.ghost.remove(); d.src.style.opacity = "";
    const c = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-slot],[data-col],.etq-banque");
    dragFini = true; setTimeout(() => { dragFini = false; }, 0);
    if (mode === "ordena" && !oSol) { if (c?.dataset.slot != null) oPoser(d.k, +c.dataset.slot); else if (c?.classList.contains("etq-banque")) { const i = oPlace.indexOf(d.k); if (i >= 0) oPlace[i] = null; oVerif = false; } }
    if (mode === "clasifica") { if (c?.dataset.col != null) cPlace[d.k] = +c.dataset.col; else if (c?.classList.contains("etq-banque")) delete cPlace[d.k]; cVerif = false; }
    render();
  };
  el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);

  el.onclick = (e) => {
    if (dragFini) { dragFini = false; return; }
    const pris = e.target.closest("[data-pris]");
    if (pris && mode === "clasifica") { const k = +pris.dataset.k; if (cSel != null) { cPlace[cSel] = cPlace[k]; cSel = null; } else delete cPlace[k]; cVerif = false; return render(); }
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.nives) { niv = b.dataset.nives; choisirNiveauES(niv); toutPreparer(); return render(); }
    if (b.dataset.mode) { mode = b.dataset.mode; cfg.mode = mode; ecrireCfg(cfg); couper(); return render(); }
    if (b.id === "ecoute") {
      if (mode === "cual") return direES(phraseJuste(serie[qi].p));
      if (mode === "ordena") return direES(oItem().phrases[0]);
    }
    // ¿Cuál es?
    if (b.dataset.s) { choix.has(b.dataset.s) ? choix.delete(b.dataset.s) : choix.add(b.dataset.s); nouvelleSerie(); return render(); }
    if (b.id === "eq") { cfg.equipes = !cfg.equipes; ecrireCfg(cfg); nouvelleSerie(); return render(); }
    if (b.id === "go") { nouvelleSerie(); return render(); }
    if (b.dataset.m != null) { repondre(b.dataset.m); return render(); }
    if (b.id === "ast") { astuce = !astuce; return render(); }
    if (b.id === "suiv") { astuce = false; if (qi < serie.length - 1) qi++; else fini = true; return render(); }
    // Ordena
    if (mode === "ordena") {
      if (b.dataset.k != null) { const k = +b.dataset.k; oSel = oSel === k ? null : k; return render(); }
      if (b.dataset.slot != null && !oSol) { const j = +b.dataset.slot; if (oSel != null) oPoser(oSel, j); else if (oPlace[j] != null) { oPlace[j] = null; oVerif = false; } return render(); }
      if (b.id === "overif") { oVerif = true; if (oJuste() && !oFaits.has(oi)) { oFaits.add(oi); oScore++; } }
      if (b.id === "osol") { oSol = true; oFaits.add(oi); }
      if (b.id === "oraz") oPreparer();
      if (b.id === "osuiv") { oi++; if (oi >= oListe.length) oPreparer(true); else oPreparer(); }
      return render();
    }
    // Clasifica
    if (mode === "clasifica") {
      if (b.dataset.k != null) { const k = +b.dataset.k; cSel = cSel === k ? null : k; return render(); }
      if (b.dataset.col != null) { if (cSel != null) { cPlace[cSel] = +b.dataset.col; cSel = null; cVerif = false; } return render(); }
      if (b.id === "cverif") cVerif = true;
      if (b.id === "csol") { cBanque.forEach((x) => { cPlace[x.k] = x.ci; }); cVerif = true; }
      if (b.id === "craz") cPreparer();
      return render();
    }
  };
  el.onchange = (e) => { if (e.target.id === "cact") { cIdx = +e.target.value; cPreparer(); render(); } };
  toutPreparer(); render();
  return () => {
    el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
    drag?.ghost?.remove(); el.onclick = null; el.onchange = null; couper();
  };
}

export const GRAMATICA = [
  { id: "es-gramatica", nom: "Gramática", icone: "🧩", couleur: "#c9ecd4", desc: "Espagnol : ser / estar, gustar, apocope, enclise… choisir, ordonner, classer", mount: gramatica },
];
