// Anglais au tableau : thèmes (images + son en anglais britannique), et jeux :
// flashcards, memory, morpion par équipes, « What's missing? », « Guess who? », mot au hasard.
// CP à CE2 : images et son seulement. CM1-CM2 : le mot écrit est affiché.
import { picto } from "./pictos.js";

const hasard = (n) => Math.floor(Math.random() * n);
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Un élément : [mot anglais, image] ; image = emoji, "#couleur" (pastille), "n:nombre", "fr:texte" (indice écrit)
// ou "i:fichier" (image de img/anglais/ : formes shape-*.svg, illustrations générées ia/<thème>-<mot>.webp, Google Gemini, voir img/anglais/LICENSE).
// Chaque emoji est affiché par son illustration Microsoft Fluent Emoji 3D (img/emoji/<code unicode sans FE0F>.webp, MIT) ;
// si le fichier manque, on retombe sur l'emoji texte du système.
const T = (s) => s.split("|").map((x) => x.split("="));
export const THEMES = {
  colours: { nom: "Colours", items: T("red=#e53935|blue=#1e63d6|yellow=#ffd23f|green=#2e9d4a|orange=#ff8a1f|purple=#8e44ad|pink=#ff8fc7|brown=#8d5a2b|black=#222222|white=#ffffff|grey=#9aa0a6") },
  numbers: { nom: "Numbers", items: Array.from({ length: 20 }, (_, i) => [["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"][i], "n:" + (i + 1)]) },
  days: { nom: "Days", items: T("Monday=fr:lundi|Tuesday=fr:mardi|Wednesday=fr:mercredi|Thursday=fr:jeudi|Friday=fr:vendredi|Saturday=fr:samedi|Sunday=fr:dimanche") },
  emotions: { nom: "Feelings", items: T("happy=i:ia/feelings-happy.webp|sad=i:ia/feelings-sad.webp|angry=i:ia/feelings-angry.webp|scared=i:ia/feelings-scared.webp|tired=i:ia/feelings-tired.webp|surprised=i:ia/feelings-surprised.webp|ill=i:ia/feelings-ill.webp|bored=i:ia/feelings-bored.webp|hungry=i:ia/feelings-hungry.webp|excited=i:ia/feelings-excited.webp|worried=i:ia/feelings-worried.webp|shy=i:ia/feelings-shy.webp|silly=i:ia/feelings-silly.webp") },
  clothes: { nom: "Clothes", items: T("T-shirt=i:ia/clothes-t-shirt.webp|trousers=i:ia/clothes-trousers.webp|dress=i:ia/clothes-dress.webp|shorts=i:ia/clothes-shorts.webp|coat=i:ia/clothes-coat.webp|scarf=i:ia/clothes-scarf.webp|gloves=i:ia/clothes-gloves.webp|socks=i:ia/clothes-socks.webp|cap=i:ia/clothes-cap.webp|hat=i:ia/clothes-hat.webp|shoes=i:ia/clothes-shoes.webp|trainers=i:ia/clothes-trainers.webp|boots=i:ia/clothes-boots.webp|glasses=i:ia/clothes-glasses.webp|shirt=i:ia/clothes-shirt.webp|swimsuit=i:ia/clothes-swimsuit.webp|sunglasses=i:ia/clothes-sunglasses.webp|flip-flops=i:ia/clothes-flip-flops.webp") },
  christmas: { nom: "Christmas", items: T("Christmas tree=i:ia/christmas-christmas-tree.webp|Father Christmas=i:ia/christmas-father-christmas.webp|present=i:ia/christmas-present.webp|star=i:ia/christmas-star.webp|bell=i:ia/christmas-bell.webp|reindeer=i:ia/christmas-reindeer.webp|snowman=i:ia/christmas-snowman.webp|candle=i:ia/christmas-candle.webp|snowflake=i:ia/christmas-snowflake.webp|sleigh=i:ia/christmas-sleigh.webp|elf=i:ia/christmas-elf.webp|angel=i:ia/christmas-angel.webp|stocking=i:ia/christmas-stocking.webp") },
  animals: { nom: "Animals", items: T("dog=i:ia/animals-dog.webp|cat=i:ia/animals-cat.webp|rabbit=i:ia/animals-rabbit.webp|bird=i:ia/animals-bird.webp|fish=i:ia/animals-fish.webp|horse=i:ia/animals-horse.webp|cow=i:ia/animals-cow.webp|pig=i:ia/animals-pig.webp|sheep=i:ia/animals-sheep.webp|chicken=i:ia/animals-chicken.webp|lion=i:ia/animals-lion.webp|elephant=i:ia/animals-elephant.webp|monkey=i:ia/animals-monkey.webp|mouse=i:ia/animals-mouse.webp|frog=i:ia/animals-frog.webp|duck=i:ia/animals-duck.webp|bear=i:ia/animals-bear.webp|tiger=i:ia/animals-tiger.webp|giraffe=i:ia/animals-giraffe.webp|zebra=i:ia/animals-zebra.webp|snake=i:ia/animals-snake.webp|tortoise=i:ia/animals-tortoise.webp|owl=i:ia/animals-owl.webp|fox=i:ia/animals-fox.webp|bee=i:ia/animals-bee.webp|butterfly=i:ia/animals-butterfly.webp|spider=i:ia/animals-spider.webp|shark=i:ia/animals-shark.webp|penguin=i:ia/animals-penguin.webp|dolphin=i:ia/animals-dolphin.webp") },
  food: { nom: "Food", items: T("apple=i:ia/food-apple.webp|banana=i:ia/food-banana.webp|bread=i:ia/food-bread.webp|cheese=i:ia/food-cheese.webp|pizza=i:ia/food-pizza.webp|egg=i:ia/food-egg.webp|milk=i:ia/food-milk.webp|strawberry=i:ia/food-strawberry.webp|orange=i:ia/food-orange.webp|carrot=i:ia/food-carrot.webp|cake=i:ia/food-cake.webp|chocolate=i:ia/food-chocolate.webp|chips=i:ia/food-chips.webp|ice cream=i:ia/food-ice-cream.webp|pasta=i:ia/food-pasta.webp|sandwich=i:ia/food-sandwich.webp|tomato=i:ia/food-tomato.webp|potato=i:ia/food-potato.webp|grapes=i:ia/food-grapes.webp|pear=i:ia/food-pear.webp|cherries=i:ia/food-cherries.webp|lemon=i:ia/food-lemon.webp|rice=i:ia/food-rice.webp|honey=i:ia/food-honey.webp|biscuit=i:ia/food-biscuit.webp|sweets=i:ia/food-sweets.webp|juice=i:ia/food-juice.webp|soup=i:ia/food-soup.webp") },
  body: { nom: "My body", items: T("eye=i:ia/body-eye.webp|ear=i:ia/body-ear.webp|nose=i:ia/body-nose.webp|mouth=i:ia/body-mouth.webp|hand=i:ia/body-hand.webp|foot=i:ia/body-foot.webp|leg=i:ia/body-leg.webp|arm=i:ia/body-arm.webp|tooth=i:ia/body-tooth.webp|tongue=i:ia/body-tongue.webp|bone=i:ia/body-bone.webp|brain=i:ia/body-brain.webp|heart=i:ia/body-heart.webp") },
  weather: { nom: "Weather", items: T("sunny=i:ia/weather-sunny.webp|rainy=i:ia/weather-rainy.webp|snowy=i:ia/weather-snowy.webp|cloudy=i:ia/weather-cloudy.webp|windy=i:ia/weather-windy.webp|stormy=i:ia/weather-stormy.webp|foggy=i:ia/weather-foggy.webp|rainbow=i:ia/weather-rainbow.webp|hot=i:ia/weather-hot.webp|cold=i:ia/weather-cold.webp|lightning=i:ia/weather-lightning.webp") },
  family: { nom: "Family", items: T("mum=i:ia/family-mum.webp|dad=i:ia/family-dad.webp|sister=i:ia/family-sister.webp|brother=i:ia/family-brother.webp|grandma=i:ia/family-grandma.webp|grandpa=i:ia/family-grandpa.webp|baby=i:ia/family-baby.webp|aunt=i:ia/family-tree-aunt.webp|uncle=i:ia/family-tree-uncle.webp|cousin=i:ia/family-tree-cousin.webp") },
  school: { nom: "School", items: T("pencil=i:ia/school-pencil.webp|pen=i:ia/school-pen.webp|ruler=i:ia/school-ruler.webp|book=i:ia/school-book.webp|scissors=i:ia/school-scissors.webp|schoolbag=i:ia/school-schoolbag.webp|notebook=i:ia/school-notebook.webp|crayon=i:ia/school-crayon.webp|chair=i:ia/school-chair.webp|computer=i:ia/school-computer.webp|clock=i:ia/school-clock.webp|map=i:ia/school-map.webp|paintbrush=i:ia/school-paintbrush.webp|paper=i:ia/school-paper.webp|paper clip=i:ia/school-paper-clip.webp|teacher=i:ia/jobs-teacher.webp") },
  months: { nom: "Months", items: T("January=fr:janvier|February=fr:février|March=fr:mars|April=fr:avril|May=fr:mai|June=fr:juin|July=fr:juillet|August=fr:août|September=fr:septembre|October=fr:octobre|November=fr:novembre|December=fr:décembre") },
  seasons: { nom: "Seasons", items: T("spring=i:ia/seasons-spring.webp|summer=i:ia/seasons-summer.webp|autumn=i:ia/seasons-autumn.webp|winter=i:ia/seasons-winter.webp") },
  shapes: { nom: "Shapes", items: T("circle=i:shape-circle.svg|square=i:shape-square.svg|rectangle=i:shape-rectangle.svg|triangle=i:shape-triangle.svg|oval=i:shape-oval.svg|star=i:shape-star.svg|heart=i:shape-heart.svg|diamond=i:shape-diamond.svg|crescent=i:shape-crescent.svg") },
  transport: { nom: "Transport", items: T("car=i:ia/transport-car.webp|bus=i:ia/transport-bus.webp|train=i:ia/transport-train.webp|plane=i:ia/transport-plane.webp|boat=i:ia/transport-boat.webp|bike=i:ia/transport-bike.webp|motorbike=i:ia/transport-motorbike.webp|lorry=i:ia/transport-lorry.webp|taxi=i:ia/transport-taxi.webp|tractor=i:ia/transport-tractor.webp|helicopter=i:ia/transport-helicopter.webp|rocket=i:ia/transport-rocket.webp|scooter=i:ia/transport-scooter.webp|ambulance=i:ia/transport-ambulance.webp|fire engine=i:ia/transport-fire-engine.webp|tram=i:ia/transport-tram.webp") },
  toys: { nom: "Toys", items: T("ball=i:ia/toys-ball.webp|teddy bear=i:ia/toys-teddy-bear.webp|kite=i:ia/toys-kite.webp|robot=i:ia/toys-robot.webp|yo-yo=i:ia/toys-yo-yo.webp|puzzle=i:ia/toys-puzzle.webp|balloon=i:ia/toys-balloon.webp|dice=i:ia/toys-dice.webp|skateboard=i:ia/toys-skateboard.webp|video game=i:ia/toys-video-game.webp|drum=i:ia/toys-drum.webp|guitar=i:ia/toys-guitar.webp") },
  house: { nom: "My house", items: T("house=i:ia/house-house.webp|bed=i:ia/house-bed.webp|chair=i:ia/school-chair.webp|sofa=i:ia/house-sofa.webp|door=i:ia/house-door.webp|window=i:ia/house-window.webp|bath=i:ia/house-bath.webp|shower=i:ia/house-shower.webp|toilet=i:ia/house-toilet.webp|light=i:ia/house-light.webp|key=i:ia/house-key.webp|mirror=i:ia/house-mirror.webp|clock=i:ia/house-clock.webp") },
  actions: { nom: "Actions", items: T("run=i:ia/actions-run.webp|swim=i:ia/actions-swim.webp|dance=i:ia/actions-dance.webp|sing=i:ia/actions-sing.webp|read=i:ia/actions-read.webp|write=i:ia/actions-write.webp|ride a bike=i:ia/actions-ride-a-bike.webp|climb=i:ia/actions-climb.webp|ski=i:ia/actions-ski.webp|sleep=i:ia/actions-sleep.webp|eat=i:ia/actions-eat.webp|wave=i:ia/actions-wave.webp|clap=i:ia/actions-clap.webp") },
  jobs: { nom: "Jobs", items: T("teacher=i:ia/jobs-teacher.webp|doctor=i:ia/jobs-doctor.webp|firefighter=i:ia/jobs-firefighter.webp|police officer=i:ia/jobs-police-officer.webp|cook=i:ia/jobs-cook.webp|farmer=i:ia/jobs-farmer.webp|pilot=i:ia/jobs-pilot.webp|astronaut=i:ia/jobs-astronaut.webp|artist=i:ia/jobs-artist.webp|singer=i:ia/jobs-singer.webp|builder=i:ia/jobs-builder.webp|scientist=i:ia/jobs-scientist.webp|mechanic=i:ia/jobs-mechanic.webp") },
  halloween: { nom: "Halloween", items: T("pumpkin=i:ia/halloween-pumpkin.webp|ghost=i:ia/halloween-ghost.webp|witch=i:ia/halloween-witch.webp|bat=i:ia/halloween-bat.webp|spider=i:ia/animals-spider.webp|skull=i:ia/halloween-skull.webp|black cat=i:ia/halloween-black-cat.webp|spider web=i:ia/halloween-spider-web.webp|broom=i:ia/halloween-broom.webp|sweets=i:ia/food-sweets.webp|owl=i:ia/animals-owl.webp|full moon=i:ia/halloween-full-moon.webp") },
};

// Synthèse vocale en anglais britannique (voix du système ; la qualité dépend de l'appareil).
let voix = null;
const choisirVoix = () => { const v = speechSynthesis.getVoices(); voix = v.find((x) => x.lang === "en-GB") || v.find((x) => /^en[-_]GB/i.test(x.lang)) || v.find((x) => /^en/i.test(x.lang)) || null; };
if (typeof speechSynthesis !== "undefined") { choisirVoix(); speechSynthesis.onvoiceschanged = choisirVoix; }
export const dire = (txt) => {
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt); u.lang = "en-GB"; if (voix) u.voice = voix; u.rate = 0.85;
  speechSynthesis.speak(u);
};

export const emojiSrc = (g) => `img/emoji/${[...g].map((c) => c.codePointAt(0)).filter((c) => c !== 0xfe0f).map((c) => c.toString(16)).join("-")}.webp`;
// Nombres : le chiffre + des « boîtes de dix » (2 rangées de 5 points), comme en classe.
const boites = (n) => Array.from({ length: Math.ceil(n / 10) }, (_, b) => `<span class="en-boite">${Array.from({ length: 10 }, (_, k) => `<i class="${b * 10 + k < n ? "on" : ""}"></i>`).join("")}</span>`).join("");
export const imageHTML = ([mot, img], taille = "", lazy = true) => {
  const charge = lazy ? `loading="lazy" ` : "";
  if (img.startsWith("#")) return `<span class="en-sw ${taille}" style="background:${img}" aria-label="${esc(mot)}"></span>`;
  if (img.startsWith("n:")) { const n = +img.slice(2); return `<span class="en-num ${taille}">${n}<span class="en-boites">${boites(n)}</span></span>`; }
  if (img.startsWith("fr:")) return `<span class="en-fr ${taille}">${esc(img.slice(3))}</span>`;
  if (img.startsWith("i:")) return `<span class="en-emo ${taille}"><img class="en-img" src="img/anglais/${esc(img.slice(2))}" alt="${esc(mot)}" ${charge}decoding="async" draggable="false"></span>`;
  return `<span class="en-emo ${taille}"><img class="en-img" src="${emojiSrc(img)}" alt="${esc(mot)}" ${charge}decoding="async" draggable="false" data-emo="${esc(img)}"></span>`;
};
// Repli : image absente (hors ligne sans cache, fichier manquant) -> emoji texte.
const replier = (e) => { const i = e.target; if (i.tagName !== "IMG" || !i.dataset.emo) return; const s = document.createElement("span"); s.className = "en-emo-txt"; s.textContent = i.dataset.emo; s.setAttribute("aria-label", i.alt); i.replaceWith(s); };

// ---------- Guess who : personnages dessinés (SVG), attributs simples ----------
const PRENOMS = { girl: ["Emma", "Lily", "Sophie", "Grace", "Amy", "Chloe", "Ruby", "Mia", "Ella", "Kate"], boy: ["Tom", "Jack", "Harry", "Sam", "Ben", "Leo", "Max", "Oscar", "Alfie", "Joe"] };
const CHEVEUX = { blond: "#f2c94c", brown: "#7b4a22", black: "#222", red: "#d35400" };
const YEUX = { blue: "#2f80ed", brown: "#6b3e1e", green: "#27ae60" };
const PEAUX = ["#f6d2b8", "#e8b48f", "#c68a5f", "#8d5a3b"];
function persos() {
  const vus = new Set(), out = [], noms = { girl: melange(PRENOMS.girl), boy: melange(PRENOMS.boy) };
  while (out.length < 12) {
    const p = { g: hasard(2) ? "girl" : "boy", h: Object.keys(CHEVEUX)[hasard(4)], e: Object.keys(YEUX)[hasard(3)], gl: hasard(3) === 0, hat: hasard(4) === 0, peau: PEAUX[hasard(4)] };
    const k = [p.g, p.h, p.e, p.gl, p.hat].join();
    if (vus.has(k) || !noms[p.g].length) continue;
    vus.add(k); p.nom = noms[p.g].pop(); out.push(p);
  }
  return out;
}
const visageSVG = (p) => {
  const hc = CHEVEUX[p.h], ec = YEUX[p.e];
  return `<svg viewBox="0 0 100 110" class="gwho-face">
    ${p.g === "girl" ? `<path d="M18 52 Q14 100 30 104 H70 Q86 100 82 52 Z" fill="${hc}"/>` : ""}
    <ellipse cx="50" cy="56" rx="30" ry="34" fill="${p.peau}"/>
    <path d="M20 50 Q22 18 50 18 Q78 18 80 50 Q70 32 50 32 Q30 32 20 50 Z" fill="${hc}"/>
    <circle cx="39" cy="56" r="4.5" fill="${ec}"/><circle cx="61" cy="56" r="4.5" fill="${ec}"/>
    <circle cx="39" cy="56" r="1.8" fill="#111"/><circle cx="61" cy="56" r="1.8" fill="#111"/>
    ${p.gl ? `<g fill="none" stroke="#333" stroke-width="2.5"><circle cx="39" cy="56" r="9"/><circle cx="61" cy="56" r="9"/><path d="M48 56 H52"/></g>` : ""}
    <path d="M40 74 Q50 82 60 74" fill="none" stroke="#9b3b3b" stroke-width="3" stroke-linecap="round"/>
    ${p.hat ? `<path d="M14 34 H86 V30 H72 Q70 6 50 6 Q30 6 28 30 H14 Z" fill="#3949ab"/>` : ""}
  </svg>`;
};
const QUESTIONS_GW = [
  ["Is it a girl?", (p) => p.g === "girl"], ["Is it a boy?", (p) => p.g === "boy"],
  ...Object.keys(CHEVEUX).map((h) => [`Has your person got ${h} hair?`, (p) => p.h === h]),
  ...Object.keys(YEUX).map((e) => [`Has your person got ${e} eyes?`, (p) => p.e === e]),
  ["Has your person got glasses?", (p) => p.gl], ["Has your person got a hat?", (p) => p.hat],
];

// Mots choisis par thème (on introduit les mots par petits groupes) : { thème: [mots] }, absent = tout le thème.
// Mémorisé sur l'appareil ; vaut pour tous les jeux du thème (flashcards, memory, morpion, What's missing, mot au hasard).
const CLE_CHOIX = "bagaschool-en-choix";
const lireChoix = () => { try { return JSON.parse(localStorage.getItem(CLE_CHOIX)) || {}; } catch { return {}; } };

function anglais(el, ctx = {}) {
  let theme = localStorage.getItem("bagaschool-en-theme") || "colours", jeu = "flash";
  let mots = localStorage.getItem("bagaschool-en-mots") === "1"; // afficher les mots écrits (CM)
  let st = {}, choisir = false, choix = lireChoix();
  if (!THEMES[theme]) theme = "colours";
  const tous = () => THEMES[theme].items;
  const items = () => { const c = choix[theme], f = c ? tous().filter((it) => c.includes(it[0])) : []; return f.length ? f : tous(); };
  const nbChoisis = () => (choix[theme] ? items().length : tous().length);
  const majChoix = (mots) => { // mots = liste à garder ; vide ou tout le thème = pas de sélection
    if (!mots.length || mots.length === tous().length) delete choix[theme]; else choix[theme] = mots;
    localStorage.setItem(CLE_CHOIX, JSON.stringify(choix));
  };
  const motHTML = (it, force = false) => (mots || force) ? `<span class="en-mot">${esc(it[0])}</span>` : "";
  const init = () => {
    const its = items();
    its.forEach(([, g]) => { if (g.startsWith("i:")) new Image().src = "img/anglais/" + g.slice(2); else if (!/^(#|n:|fr:)/.test(g)) new Image().src = emojiSrc(g); }); // précharge le thème (memory, morpion…)
    if (jeu === "flash") st = { ordre: melange(its.map((_, k) => k)), i: 0, voir: mots };
    if (jeu === "memory") { const pick = melange(its).slice(0, Math.min(8, its.length)); st = { cartes: melange(pick.flatMap((it, k) => [{ k, it, face: "img" }, { k, it, face: mots ? "mot" : "img" }])), ouv: [], trouve: new Set(), bloc: false, coups: 0 }; }
    if (jeu === "morpion") { const base = melange(its); st = { cases: melange(Array.from({ length: 9 }, (_, k) => base[k % base.length])).map((it) => ({ it, eq: null })), tour: 0, sel: null, gagne: null }; } // moins de 9 mots choisis : ils reviennent plusieurs fois
    if (jeu === "kim") { const n = Math.min(6, its.length); st = { vis: melange(its).slice(0, n), cache: null, phase: "voir" }; }
    if (jeu === "gw") { const ps = persos(); st = { ps, secret: hasard(ps.length), bas: new Set(), rep: null, auto: true, revele: false }; }
    if (jeu === "tirage") st = { it: null, voir: mots, deja: [] };
  };
  const ligne3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const vue = () => {
    const its = items();
    if (jeu === "flash") {
      const it = its[st.ordre[st.i]];
      return `<div class="en-flash">${imageHTML(it, "xl")}${st.voir ? `<span class="en-mot xl">${esc(it[0])}</span>` : ""}</div>
        <div class="pills"><button class="big-btn soft" id="prev">‹</button><button class="big-btn" id="say">${picto("volume-2")} Écouter</button><button class="big-btn soft" id="voir">${st.voir ? "Cacher" : "Montrer"} le mot</button><button class="big-btn soft" id="next">›</button></div>
        <p class="muted center">${st.i + 1} / ${its.length}</p>`;
    }
    if (jeu === "memory") {
      const fini = st.trouve.size === st.cartes.length / 2;
      return `<div class="en-mem rc-board">${st.cartes.map((c, k) => { const ouvert = st.ouv.includes(k) || st.trouve.has(c.k); return `<button class="en-carte ${ouvert ? "ouv" : ""} ${st.trouve.has(c.k) ? "ok" : ""}" data-c="${k}">${ouvert ? (c.face === "mot" ? `<span class="en-mot">${esc(c.it[0])}</span>` : imageHTML(c.it)) : "?"}</button>`; }).join("")}</div>
        <p class="center">${fini ? `<b data-fete>Well done!</b> ${st.coups} coups.` : `<span class="muted">${st.coups} coups. Chaque carte retournée dit son mot.</span>`}</p>`;
    }
    if (jeu === "morpion") {
      const eqs = [picto("circle-x"), picto("circle")];
      return `<p class="center en-tour" ${st.gagne && st.gagne !== "nul" ? "data-fete" : ""}>${st.gagne ? (st.gagne === "nul" ? "Match nul !" : `L'équipe ${eqs[st.gagne - 1]} a gagné !`) : `À l'équipe ${eqs[st.tour]} de choisir une case et de dire le mot.`}</p>
        <div class="en-morpion">${st.cases.map((c, k) => `<button class="en-case ${st.sel === k ? "sel" : ""} ${c.eq != null ? "eq" + c.eq : ""}" data-m="${k}" ${c.eq != null || st.gagne ? "disabled" : ""}>${c.eq != null ? `<span class="en-pion">${eqs[c.eq]}</span>` : ""}${imageHTML(c.it)}${motHTML(c.it)}</button>`).join("")}</div>
        ${st.sel != null && !st.gagne ? `<div class="pills"><button class="big-btn soft" id="msay">${picto("volume-2")} Écouter</button><button class="big-btn" id="mok">${picto("check")} Bonne réponse</button><button class="big-btn soft" id="mko">${picto("x")} Raté, équipe suivante</button></div>` : ""}`;
    }
    if (jeu === "kim") {
      // phase : voir (les élèves regardent) → choix (l'enseignant touche l'image à cacher, yeux fermés) → q → rep
      const avant = st.phase === "voir" || st.phase === "choix";
      const liste = avant ? st.vis : st.vis.filter((it) => it !== st.cache);
      // En mode choix, les images sont des boutons (rc-keep : visibles au tableau et aussi proposés sur le téléphone-télécommande).
      const tuile = (it, k) => st.phase === "choix" ? `<button class="en-kim-it choix rc-keep" data-kc="${k}" aria-label="Cacher : ${esc(it[0])}">${imageHTML(it)}${motHTML(it)}</button>` : `<div class="en-kim-it">${imageHTML(it)}${motHTML(it)}</div>`;
      return `${st.phase === "choix" ? `<p class="en-tour">Touchez l'image à cacher.</p>` : ""}
        <div class="en-kim">${liste.map(tuile).join("")}${!avant ? `<div class="en-kim-it trou">${st.phase === "rep" ? imageHTML(st.cache) + motHTML(st.cache, true) : "?"}</div>` : ""}</div>
        <div class="pills">${st.phase === "voir" ? `<button class="big-btn" id="kchoix">${picto("hand")} Je choisis l'image à cacher</button><button class="big-btn soft" id="kcache">${picto("shuffle")} Au hasard</button>`
          : st.phase === "choix" ? `<button class="big-btn soft" id="kannule">Annuler</button>`
          : st.phase === "q" ? `<p class="en-tour">What's missing?</p><button class="big-btn" id="krep">Montrer la réponse</button>` : `<button class="big-btn soft" id="ksay">${picto("volume-2")} Écouter</button><button class="big-btn" id="krejouer">Rejouer</button>`}</div>
        ${st.phase === "voir" ? `<p class="muted center">Faites fermer les yeux aux élèves, puis cachez une image : vous la choisissez, ou le hasard choisit.</p>` : ""}`;
    }
    if (jeu === "gw") {
      return `<div class="en-gw rc-board">${st.ps.map((p, k) => `<button class="gwho ${st.bas.has(k) ? "bas" : ""} ${st.revele && k === st.secret ? "secret" : ""}" data-p="${k}">${visageSVG(p)}<span>${p.nom}</span></button>`).join("")}</div>
        ${st.rep ? `<p class="center en-tour">${esc(st.rep[0])} <b>${st.rep[1] ? "Yes!" : "No!"}</b></p>` : `<p class="muted center">L'ordinateur a choisi un personnage. Posez une question en anglais, touchez-la pour entendre la réponse.</p>`}
        <div class="pills en-q">${QUESTIONS_GW.map(([q], k) => `<button class="pill" data-q="${k}">${esc(q)}</button>`).join("")}</div>
        <div class="pills"><label class="inline"><input type="checkbox" id="gwauto" ${st.auto ? "checked" : ""}> Baisser les personnages automatiquement</label><button class="pill" id="gwrev">${st.revele ? "Nouvelle partie" : "Révéler"}</button></div>`;
    }
    if (jeu === "tirage") {
      return `<div class="en-flash">${st.it ? imageHTML(st.it, "xl") + (st.voir ? `<span class="en-mot xl">${esc(st.it[0])}</span>` : "") : `<span class="muted">Touche « Tirer un mot ».</span>`}</div>
        <div class="pills"><button class="big-btn" id="tirer">${picto("dices")} Tirer un mot</button>${st.it ? `<button class="big-btn soft" id="tsay">${picto("volume-2")} Écouter</button><button class="big-btn soft" id="tvoir">${st.voir ? "Cacher" : "Montrer"} le mot</button>` : ""}</div>
        <p class="muted center">${st.deja.length} / ${items().length} mots tirés${st.deja.length === items().length ? " : on recommence au prochain tirage" : ""}.</p>`;
    }
    return "";
  };
  const vueChoix = () => {
    const c = new Set(items().map((it) => it[0])), n = nbChoisis(), N = tous().length;
    return `<p class="center en-choix-aide">${n === N ? `Tout le thème : ${N} mots.` : `<b>${n}</b> mot${n > 1 ? "s" : ""} choisi${n > 1 ? "s" : ""} sur ${N}.`} Touchez les images pour choisir les mots à travailler. Tous les jeux de ce thème n'utiliseront que ceux-là.</p>
      <div class="pills separes">${n < N ? `<button class="big-btn soft" id="ctous">Tout le thème</button>` : ""}<button class="big-btn" id="cok">${n < N ? `Jouer avec ces ${n} mots` : "Jouer avec tout le thème"}</button></div>
      <div class="en-choix ${n < N ? "partiel" : ""}">${tous().map((it) => `<button class="en-choix-it rc-keep ${n < N && c.has(it[0]) ? "on" : ""}" data-w="${esc(it[0])}" aria-label="${esc(it[0])}" aria-pressed="${n < N && c.has(it[0])}">${imageHTML(it)}<span class="en-mot">${esc(it[0])}</span></button>`).join("")}</div>`;
  };
  const render = () => {
    const n = nbChoisis(), N = tous().length;
    el.innerHTML = `
      <div class="tool-top wrap">
        <select id="theme">${Object.entries(THEMES).map(([k, v]) => `<option value="${k}" ${k === theme ? "selected" : ""}>${v.nom}</option>`).join("")}</select>
        <div class="seg"><button data-mots="0" class="${mots ? "" : "on"}">CP-CE2 : images + son</button><button data-mots="1" class="${mots ? "on" : ""}">CM : avec les mots</button></div>
        ${jeu !== "gw" ? `<button class="pill ${choisir ? "on" : ""}" id="choisir" aria-pressed="${choisir}">${picto("image")} ${n < N ? `Mots choisis : ${n} / ${N}` : "Choisir les mots"}</button>` : ""}
        ${ctx.imprimer ? `<button class="pill" id="imprimer" title="Imprimer les images de ce thème">${picto("printer")} Imprimer</button>` : ""}
      </div>
      <div class="tool-top wrap"><div class="seg">${[["flash", "🃏 Flashcards"], ["memory", "" + picto("brain") + " Memory"], ["morpion", "" + picto("circle") + " Morpion"], ["kim", "" + picto("eye-off") + " What's missing?"], ["gw", "" + picto("venetian-mask") + " Guess who?"], ["tirage", "" + picto("dices") + " Mot au hasard"]].map(([k, v]) => `<button data-jeu="${k}" class="${jeu === k ? "on" : ""}">${v}</button>`).join("")}</div></div>
      <div class="en-jeu en-th-${theme}">${choisir && jeu !== "gw" ? vueChoix() : vue()}</div>
      ${items().some(([, g]) => !/^(#|n:|fr:|i:)/.test(g)) ? `<p class="en-credit">Illustrations : Microsoft Fluent Emoji (MIT)</p>` : ""}`;
  };
  el.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    const its = items();
    if (t.dataset.jeu) { jeu = t.dataset.jeu; choisir = false; init(); }
    // choix des mots du thème
    if (t.id === "choisir") { choisir = !choisir; if (!choisir) init(); }
    if (t.dataset.w != null) {
      const N = tous().length, avant = nbChoisis() < N ? items().map((it) => it[0]) : []; // « tout le thème » : on part de zéro
      const w = t.dataset.w, sel = avant.includes(w) ? avant.filter((x) => x !== w) : [...avant, w];
      majChoix(tous().map((it) => it[0]).filter((x) => sel.includes(x))); // garde l'ordre du thème
      if (avant.length === 0 || !avant.includes(w)) dire(w);
    }
    if (t.id === "ctous") majChoix([]);
    if (t.id === "cok") { choisir = false; init(); }
    if (t.id === "imprimer") { ctx.imprimer("anglais-cartes", { theme, mots: items().map((it) => it[0]) }); return; }
    if (t.dataset.mots) { mots = t.dataset.mots === "1"; localStorage.setItem("bagaschool-en-mots", mots ? "1" : "0"); init(); }
    // flashcards
    if (t.id === "next") { st.i = (st.i + 1) % its.length; st.voir = mots; dire(its[st.ordre[st.i]][0]); }
    if (t.id === "prev") { st.i = (st.i - 1 + its.length) % its.length; st.voir = mots; dire(its[st.ordre[st.i]][0]); }
    if (t.id === "say") dire(its[st.ordre[st.i]][0]);
    if (t.id === "voir") st.voir = !st.voir;
    // memory
    if (t.dataset.c != null && !st.bloc) {
      const k = +t.dataset.c, c = st.cartes[k];
      if (st.ouv.includes(k) || st.trouve.has(c.k)) return;
      st.ouv.push(k); dire(c.it[0]);
      if (st.ouv.length === 2) {
        st.coups++;
        const [a, b] = st.ouv.map((x) => st.cartes[x]);
        if (a.k === b.k) { st.trouve.add(a.k); st.ouv = []; }
        else { st.bloc = true; setTimeout(() => { st.ouv = []; st.bloc = false; if (el.isConnected) render(); }, 1300); }
      }
    }
    // morpion
    if (t.dataset.m != null) st.sel = +t.dataset.m;
    if (t.id === "msay") dire(st.cases[st.sel].it[0]);
    if (t.id === "mok" || t.id === "mko") {
      if (t.id === "mok") st.cases[st.sel].eq = st.tour;
      dire(st.cases[st.sel].it[0]);
      st.sel = null;
      const w = ligne3.find((l) => l.every((k) => st.cases[k].eq === st.tour));
      if (w) st.gagne = st.tour + 1; else if (st.cases.every((c) => c.eq != null)) st.gagne = "nul";
      st.tour = 1 - st.tour;
    }
    // kim
    if (t.id === "kcache") { st.cache = st.vis[hasard(st.vis.length)]; st.vis = melange(st.vis); st.phase = "q"; }
    if (t.id === "kchoix") st.phase = "choix";
    if (t.id === "kannule") st.phase = "voir";
    if (t.dataset.kc != null) { st.cache = st.vis[+t.dataset.kc]; st.vis = melange(st.vis); st.phase = "q"; }
    if (t.id === "krep") { st.phase = "rep"; dire(st.cache[0]); }
    if (t.id === "ksay") dire(st.cache[0]);
    if (t.id === "krejouer") init();
    // guess who
    if (t.dataset.p != null) { const k = +t.dataset.p; st.bas.has(k) ? st.bas.delete(k) : st.bas.add(k); }
    if (t.dataset.q != null) {
      const [q, f] = QUESTIONS_GW[+t.dataset.q], oui = f(st.ps[st.secret]);
      st.rep = [q, oui]; dire(oui ? "Yes!" : "No!");
      if (st.auto) st.ps.forEach((p, k) => { if (f(p) !== oui) st.bas.add(k); });
    }
    if (t.id === "gwrev") { if (st.revele) init(); else { st.revele = true; dire(`It's ${st.ps[st.secret].nom}!`); } }
    // tirage
    if (t.id === "tirer") {
      if (st.deja.length >= its.length) st.deja = [];
      const libres = its.filter((it) => !st.deja.includes(it[0]));
      st.it = libres[hasard(libres.length)]; st.deja.push(st.it[0]); st.voir = mots; dire(st.it[0]);
    }
    if (t.id === "tsay") dire(st.it[0]);
    if (t.id === "tvoir") st.voir = !st.voir;
    render();
  };
  el.onchange = (e) => {
    if (e.target.id === "theme") { theme = e.target.value; localStorage.setItem("bagaschool-en-theme", theme); init(); render(); } // reste en mode choix si on y était
    if (e.target.id === "gwauto") st.auto = e.target.checked;
  };
  el.addEventListener("error", replier, true);
  init(); render();
  return () => { el.removeEventListener("error", replier, true); if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); };
}

export const ANGLAIS = [
  { id: "anglais", nom: "English games", icone: picto("flag"), couleur: "#cfe6ff", desc: "Flashcards, memory, morpion, Guess who…", mount: anglais },
];
