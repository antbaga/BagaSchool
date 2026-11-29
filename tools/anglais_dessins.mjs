// Illustrations dessinées des jeux d'anglais (SVG, style plat doux, contour brun) -> img/anglais/d/<thème>-<mot>.svg
// Dessins originaux BagaSchool : aucune source externe, aucune licence à créditer.
// Usage : node tools/anglais_dessins.mjs   (puis référencer "i:d/<thème>-<mot>.svg" dans js/anglais.js)
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SORTIE = path.join(RACINE, "img/anglais/d");

// ---------- Palette et traits ----------
const C = "#4a3426"; // contour
const L = `stroke="${C}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const Lw = (w) => `stroke="${C}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const L2 = `stroke="${C}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const PEAU = ["#f6cfb0", "#e9b48c", "#c98b5e", "#8d5a3b"];
const svg = (inner, fond) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">${fond ? `<rect width="220" height="220" rx="28" fill="${fond}"/>` : ""}${inner}</svg>\n`;

// ---------- Personnages (buste) ----------
const YEUX = {
  normal: `<circle cx="90" cy="116" r="5" fill="${C}"/><circle cx="130" cy="116" r="5" fill="${C}"/><circle cx="92" cy="114" r="1.6" fill="#fff"/><circle cx="132" cy="114" r="1.6" fill="#fff"/>`,
  rieurs: `<path d="M82 116 q8 -9 16 0" fill="none" ${L}/><path d="M122 116 q8 -9 16 0" fill="none" ${L}/>`,
  tristes: `<circle cx="90" cy="118" r="5" fill="${C}"/><circle cx="130" cy="118" r="5" fill="${C}"/><path d="M78 104 l18 -7" ${L}/><path d="M142 104 l-18 -7" ${L}/>`,
  fache: `<circle cx="90" cy="119" r="5" fill="${C}"/><circle cx="130" cy="119" r="5" fill="${C}"/><path d="M78 101 l20 9" ${Lw(5)}/><path d="M142 101 l-20 9" ${Lw(5)}/>`,
  ronds: `<circle cx="90" cy="115" r="9" fill="#fff" ${L}/><circle cx="130" cy="115" r="9" fill="#fff" ${L}/><circle cx="90" cy="116" r="3.5" fill="${C}"/><circle cx="130" cy="116" r="3.5" fill="${C}"/><path d="M78 96 q10 -8 20 -2" fill="none" ${L}/><path d="M142 96 q-10 -8 -20 -2" fill="none" ${L}/>`,
  fermes: `<path d="M82 118 q8 6 16 0" fill="none" ${L}/><path d="M122 118 q8 6 16 0" fill="none" ${L}/>`,
  mous: `<path d="M81 114 h18" ${L}/><path d="M121 114 h18" ${L}/><circle cx="90" cy="118" r="3.5" fill="${C}"/><circle cx="130" cy="118" r="3.5" fill="${C}"/>`,
  inquiets: `<circle cx="90" cy="118" r="5" fill="${C}"/><circle cx="130" cy="118" r="5" fill="${C}"/><path d="M80 100 q8 -8 16 -4" fill="none" ${L}/><path d="M140 100 q-8 -8 -16 -4" fill="none" ${L}/><path d="M80 100 l16 6" ${L} opacity="0"/>`,
  bas: `<path d="M83 120 q7 5 14 0" fill="none" ${L}/><path d="M123 120 q7 5 14 0" fill="none" ${L}/>`,
  etoiles: `<path d="M90 104 l3.5 7 7.5 1 -5.5 5 1.5 7.5 -7 -3.8 -7 3.8 1.5 -7.5 -5.5 -5 7.5 -1 z" fill="#ffc72c" ${L2}/><path d="M130 104 l3.5 7 7.5 1 -5.5 5 1.5 7.5 -7 -3.8 -7 3.8 1.5 -7.5 -5.5 -5 7.5 -1 z" fill="#ffc72c" ${L2}/>`,
  clin: `<path d="M82 117 q8 -7 16 0" fill="none" ${L}/><circle cx="130" cy="115" r="8" fill="#fff" ${L}/><circle cx="133" cy="113" r="3.5" fill="${C}"/>`,
};
const BOUCHES = {
  sourire: `<path d="M98 138 q12 12 24 0" fill="none" ${L}/>`,
  rire: `<path d="M93 136 q17 24 34 0 z" fill="#c94c4c" ${L}/><path d="M100 146 q10 6 20 0" fill="#f08c8c"/>`,
  triste: `<path d="M98 148 q12 -11 24 0" fill="none" ${L}/>`,
  dents: `<rect x="94" y="138" width="32" height="12" rx="4" fill="#fff" ${L}/><path d="M102 138 v12 M110 138 v12 M118 138 v12" ${L2}/>`,
  cri: `<ellipse cx="110" cy="146" rx="10" ry="13" fill="#7a2f2f" ${L}/>`,
  baille: `<ellipse cx="110" cy="144" rx="9" ry="11" fill="#7a2f2f" ${L}/>`,
  o: `<ellipse cx="110" cy="144" rx="7" ry="8" fill="#7a2f2f" ${L}/>`,
  plate: `<path d="M100 144 h20" ${L}/>`,
  vague: `<path d="M97 146 q5 -5 9 0 q5 5 9 0 q4 -5 8 0" fill="none" ${L}/>`,
  petit: `<path d="M103 142 q7 6 14 0" fill="none" ${L}/>`,
  langue: `<path d="M96 138 q14 12 28 0 z" fill="#7a2f2f" ${L}/><path d="M104 142 q0 16 8 16 q8 0 8 -14 z" fill="#f07a8a" ${L}/>`,
  miam: `<path d="M96 138 q14 14 28 0" fill="none" ${L}/><path d="M114 143 q4 10 10 4 q2 -4 -2 -8 z" fill="#f07a8a" ${L2}/>`,
  thermo: `<path d="M100 144 h20" ${L}/><path d="M112 144 l34 -10" stroke="${C}" stroke-width="9" stroke-linecap="round"/><path d="M112 144 l34 -10" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="147" cy="133.5" r="5" fill="#e04848" ${L2}/>`,
};
// Cheveux : [derrière la tête, devant]
const CHEVEUX = {
  court: (c) => ["", `<path d="M62 116 q-4 -50 48 -52 q52 2 48 52 q-14 -30 -48 -30 q-20 0 -30 10 q-8 -6 -18 20 z" fill="${c}" ${L}/>`],
  couettes: (c) => [`<circle cx="54" cy="108" r="16" fill="${c}" ${L}/><circle cx="166" cy="108" r="16" fill="${c}" ${L}/>`, CHEVEUX.court(c)[1]],
  long: (c) => [`<path d="M60 112 q-6 70 -6 76 h112 q0 -6 -6 -76 z" fill="${c}" ${L}/>`, `<path d="M60 120 q-6 -56 50 -56 q56 0 50 56 q-12 -34 -50 -36 q-38 2 -50 36 z" fill="${c}" ${L}/>`],
  chignon: (c) => [`<circle cx="110" cy="62" r="17" fill="${c}" ${L}/>`, `<path d="M62 116 q-4 -48 48 -50 q52 2 48 50 q-10 -26 -48 -28 q-38 2 -48 28 z" fill="${c}" ${L}/>`],
  chauve: (c) => ["", `<path d="M62 120 q-6 -22 6 -32 q4 12 4 24 z M158 120 q6 -22 -6 -32 q-4 12 -4 24 z" fill="${c}" ${L}/>`],
  boucles: (c) => ["", `<path d="M62 118 q-14 -10 -4 -24 q-4 -18 14 -22 q4 -16 22 -12 q10 -12 26 -4 q16 -8 26 6 q18 0 18 18 q12 14 -2 24 q-12 -26 -48 -28 q-38 2 -52 42 z" fill="${c}" ${L}/>`],
  bebe: (c) => ["", `<path d="M104 72 q6 -14 16 -8 q-8 2 -6 10" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`],
  rouxlong: (c) => CHEVEUX.long(c),
};

export function personne(o = {}) {
  const { peau = PEAU[0], cheveux = "#6b3f22", coiffure = "court", haut = "#e8604c", yeux = "normal", bouche = "sourire",
    joues = true, lunettes = false, barbe = false, moustache = false, rides = false, extra = "", corps = true, col = "rond", adulte = false } = o;
  const [derr, dev] = CHEVEUX[coiffure](cheveux);
  // adulte : épaules plus larges, tête plus petite et plus haute, nez et sourcils
  return `${corps ? `<path d="${adulte ? "M22 222 q0 -58 88 -62 q88 4 88 62 z" : "M38 222 q0 -50 72 -54 q72 4 72 54 z"}" fill="${haut}" ${L}/>${col === "rond" ? `<path d="M92 169 q18 14 36 0" fill="none" ${L}/>` : col === "v" ? `<path d="M94 168 l16 22 l16 -22" fill="#fff" ${L}/>` : ""}` : ""}
  ${adulte ? `<rect x="98" y="140" width="24" height="26" fill="${peau}" ${L}/><g transform="translate(110 112) scale(.86) translate(-110 -124)">` : "<g>"}${derr}
  <rect x="98" y="150" width="24" height="22" fill="${peau}" ${L}/>
  <ellipse cx="110" cy="120" rx="48" ry="46" fill="${peau}" ${L}/>
  <ellipse cx="62" cy="124" rx="8" ry="11" fill="${peau}" ${L}/><ellipse cx="158" cy="124" rx="8" ry="11" fill="${peau}" ${L}/>
  ${dev}
  ${joues ? `<ellipse cx="78" cy="134" rx="9" ry="6" fill="#f4a3a3" opacity=".7"/><ellipse cx="142" cy="134" rx="9" ry="6" fill="#f4a3a3" opacity=".7"/>` : ""}
  ${rides ? `<path d="M74 108 q-4 4 -2 9 M146 108 q4 4 2 9 M96 92 h28" fill="none" ${L2} opacity=".6"/>` : ""}
  ${barbe ? `<path d="M64 128 q2 40 46 42 q44 -2 46 -42 q-8 18 -20 18 q-10 -10 -26 -10 q-16 0 -26 10 q-12 0 -20 -18 z" fill="${barbe}" ${L}/>` : ""}
  ${YEUX[yeux]}${BOUCHES[bouche]}
  ${adulte ? `<path d="M110 120 q-5 10 2 12" fill="none" ${L2}/>${yeux === "normal" || yeux === "rieurs" ? `<path d="M80 102 q10 -5 20 0 M120 102 q10 -5 20 0" fill="none" ${L}/>` : ""}` : ""}
  ${moustache ? `<path d="M92 136 q8 -8 18 -2 q10 -6 18 2 q-8 6 -18 2 q-10 4 -18 -2 z" fill="${moustache}" ${L2}/>` : ""}
  ${lunettes ? `<g fill="none" stroke="${C}" stroke-width="3"><circle cx="90" cy="116" r="12"/><circle cx="130" cy="116" r="12"/><path d="M102 116 h16 M78 114 l-14 -4 M142 114 l14 -4"/></g>` : ""}
  </g>${extra}`;
}

// ---------- Feelings ----------
const ENFANTS = [ // variété : cheveux, peau, haut
  { cheveux: "#e2a73c", coiffure: "couettes", peau: PEAU[0], haut: "#5b8def" },
  { cheveux: "#6b3f22", coiffure: "court", peau: PEAU[1], haut: "#7a5cc4" },
  { cheveux: "#2b1d16", coiffure: "boucles", peau: PEAU[3], haut: "#2f9e6e" },
  { cheveux: "#c0582c", coiffure: "long", peau: PEAU[0], haut: "#f2b33d" },
  { cheveux: "#3b2a20", coiffure: "court", peau: PEAU[2], haut: "#e8604c" },
];
const zz = `<text x="148" y="70" font-family="Arial,sans-serif" font-weight="900" font-size="26" fill="#3d5a99">z</text><text x="166" y="48" font-family="Arial,sans-serif" font-weight="900" font-size="34" fill="#3d5a99">Z</text>`;
const larme = `<path d="M132 126 q-6 11 0 15 q6 -4 0 -15 z" fill="#7cc4f0" ${L2}/>`;
const sueur = `<path d="M152 84 q-7 11 0 15 q7 -4 0 -15 z" fill="#7cc4f0" ${L2}/>`;
const bulle = (contenu) => `<circle cx="34" cy="74" r="5" fill="#fff" ${L2}/><circle cx="46" cy="58" r="8" fill="#fff" ${L2}/><ellipse cx="56" cy="34" rx="34" ry="24" fill="#fff" ${L2}/>${contenu}`;
const FEELINGS = {
  happy: [0, "#ffd36b", { yeux: "rieurs", bouche: "rire" }],
  sad: [1, "#8fc1e8", { yeux: "tristes", bouche: "triste", extra: larme }],
  angry: [2, "#f08a7e", { yeux: "fache", bouche: "dents", joues: false, extra: `<path d="M150 46 q8 -14 16 0 q8 -14 16 0" fill="none" stroke="#c0392b" stroke-width="5" stroke-linecap="round"/><path d="M38 50 l10 8 M50 38 l6 12" stroke="#c0392b" stroke-width="5" stroke-linecap="round"/>` }],
  scared: [3, "#b39ddb", { yeux: "ronds", bouche: "cri", extra: `<path d="M150 74 l7 9 M162 62 l9 6 M60 72 l-7 9 M48 60 l-9 6" stroke="${C}" stroke-width="3" stroke-linecap="round"/>${sueur}` }],
  tired: [4, "#9fd7c8", { yeux: "fermes", bouche: "baille", extra: zz }],
  surprised: [0, "#ffb38a", { yeux: "ronds", bouche: "o", extra: `<text x="160" y="72" font-family="Arial,sans-serif" font-weight="900" font-size="44" fill="#d9443f">!</text>` }],
  ill: [1, "#b8e0a0", { yeux: "mous", bouche: "thermo", joues: false, extra: `<ellipse cx="80" cy="134" rx="9" ry="6" fill="#9ccc65" opacity=".6"/><ellipse cx="140" cy="134" rx="9" ry="6" fill="#9ccc65" opacity=".6"/>${sueur}` }],
  bored: [2, "#c9c4bd", { yeux: "mous", bouche: "plate", extra: `<text x="146" y="60" font-family="Arial,sans-serif" font-weight="900" font-size="34" fill="#6d6d6d">...</text>` }],
  hungry: [3, "#ffd9a0", { yeux: "normal", bouche: "miam", extra: bulle(`<path d="M42 40 q-2 -14 12 -16 q14 2 12 16 z" fill="#e8604c" ${L2}/><path d="M54 24 q2 -6 6 -8" fill="none" ${L2}/><path d="M72 30 l10 -10 q6 2 4 8 l-10 8" fill="#e9b48c" ${L2}/><circle cx="84" cy="20" r="4" fill="#fff" ${L2}/>`) }],
  excited: [4, "#ff9fc4", { yeux: "etoiles", bouche: "rire", extra: `<path d="M34 50 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z M176 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z M186 112 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3 z" fill="#fff59d" ${L2}/>` }],
  worried: [0, "#a7c7e7", { yeux: "inquiets", bouche: "vague", extra: sueur }],
  shy: [3, "#f8c8d8", { yeux: "bas", bouche: "petit", joues: false, extra: `<ellipse cx="80" cy="134" rx="13" ry="8" fill="#f07a8a" opacity=".75"/><ellipse cx="140" cy="134" rx="13" ry="8" fill="#f07a8a" opacity=".75"/><path d="M72 132 l4 -5 M80 134 l4 -5 M132 132 l4 -5 M140 134 l4 -5" stroke="#d9536a" stroke-width="2" stroke-linecap="round"/>` }],
  silly: [1, "#c5e86c", { yeux: "clin", bouche: "langue" }],
};

// ---------- Clothes ----------
const vet = (inner) => svg(inner);
const CLOTHES = {
  "T-shirt": vet(`<path d="M76 46 l-44 20 l16 36 l20 -8 v84 h84 v-84 l20 8 l16 -36 l-44 -20 q-12 14 -34 14 q-22 0 -34 -14 z" fill="#5bbf8a" ${L}/><path d="M76 46 q34 30 68 0" fill="none" ${L}/><path d="M68 120 h84" stroke="#fff" stroke-width="10" opacity=".6"/>`),
  trousers: vet(`<path d="M66 30 h88 l10 160 h-40 l-14 -112 l-14 112 h-40 z" fill="#3f6fc4" ${L}/><path d="M66 30 h88 v14 h-88 z" fill="#3561ad" ${L}/><path d="M110 44 v30" ${L}/><path d="M74 58 q12 6 18 -14 M146 58 q-12 6 -18 -14" fill="none" ${L2}/>`),
  dress: vet(`<path d="M86 28 l-6 34 q-10 10 -12 24 l-34 104 h152 l-34 -104 q-2 -14 -12 -24 l-6 -34 q-12 10 -24 10 q-12 0 -24 -10 z" fill="#ef6f8f" ${L}/><path d="M68 92 h84" ${L}/><path d="M70 96 l-6 4 M150 96 l6 4" ${L2}/><circle cx="80" cy="140" r="5" fill="#fff"/><circle cx="110" cy="160" r="5" fill="#fff"/><circle cx="140" cy="136" r="5" fill="#fff"/><circle cx="100" cy="120" r="5" fill="#fff"/><circle cx="130" cy="176" r="5" fill="#fff"/><circle cx="66" cy="176" r="5" fill="#fff"/><circle cx="160" cy="166" r="5" fill="#fff"/>`),
  shorts: vet(`<path d="M56 56 h108 l14 104 h-54 l-14 -56 l-14 56 h-54 z" fill="#f2a33d" ${L}/><path d="M56 56 h108 v16 h-108 z" fill="#e2902a" ${L}/><path d="M100 64 h20" stroke="#fff" stroke-width="3"/><path d="M104 72 q-4 14 -10 16 M116 72 q4 14 10 16" fill="none" ${L2}/>`),
  coat: vet(`<path d="M78 40 l-30 14 q-14 8 -16 26 l-8 92 q0 8 8 8 h18 l6 -70 v86 h108 v-86 l6 70 h18 q8 0 8 -8 l-8 -92 q-2 -18 -16 -26 l-30 -14 q-14 14 -32 14 q-18 0 -32 -14 z" fill="#c98a4b" ${L}/><path d="M110 54 v142" ${L}/><path d="M78 40 l14 30 l18 -16 l18 16 l14 -30" fill="#a86a32" ${L}/><rect x="64" y="186" width="92" height="12" rx="3" fill="#5a3b28" ${L}/><rect x="74" y="126" width="22" height="16" rx="3" fill="#b07436" ${L}/><rect x="124" y="126" width="22" height="16" rx="3" fill="#b07436" ${L}/><circle cx="118" cy="90" r="3.5" fill="${C}"/><circle cx="118" cy="114" r="3.5" fill="${C}"/><circle cx="118" cy="160" r="3.5" fill="${C}"/>`),
  scarf: vet(`<path d="M56 150 q-6 -90 54 -96 q60 6 54 96 h-24 q4 -64 -30 -68 q-34 4 -30 68 z" fill="#f2b6c6" ${L}/><path d="M66 96 l22 10 M60 122 l26 4 M154 96 l-22 10 M160 122 l-26 4" stroke="#c9c2bd" stroke-width="12"/><path d="M56 150 q-6 -90 54 -96 q60 6 54 96 h-24 q4 -64 -30 -68 q-34 4 -30 68 z" fill="none" ${L}/><path d="M58 152 v20 M64 152 v22 M70 152 v20 M76 152 v22 M144 152 v22 M150 152 v20 M156 152 v22 M162 152 v20" stroke="#e48aa3" stroke-width="3" stroke-linecap="round"/>`),
  gloves: vet(`<g><path d="M36 182 v-40 q-14 -16 -10 -24 q6 -6 16 6 v-48 q0 -8 7 -8 q7 0 7 8 v-8 q0 -8 7 -8 q7 0 7 8 v4 q0 -8 7 -8 q7 0 7 8 v8 q0 -6 6 -6 q7 0 7 8 v68 q0 10 -6 16 v24 z" fill="#d9443f" ${L}/><rect x="34" y="176" width="64" height="18" rx="5" fill="#f4efe6" ${L}/></g><g transform="translate(220 0) scale(-1 1)"><path d="M36 182 v-40 q-14 -16 -10 -24 q6 -6 16 6 v-48 q0 -8 7 -8 q7 0 7 8 v-8 q0 -8 7 -8 q7 0 7 8 v4 q0 -8 7 -8 q7 0 7 8 v8 q0 -6 6 -6 q7 0 7 8 v68 q0 10 -6 16 v24 z" fill="#d9443f" ${L}/><rect x="34" y="176" width="64" height="18" rx="5" fill="#f4efe6" ${L}/></g>`),
  socks: vet(`<g><path d="M52 30 h40 v90 q0 8 6 14 l20 22 q10 14 -4 26 q-14 10 -28 -2 l-34 -34 q-8 -8 -8 -20 z" fill="#ffd36b" ${L}/><path d="M52 30 h40 v18 h-40 z" fill="#5b8def" ${L}/><path d="M52 70 h40 M52 90 h40" stroke="#5b8def" stroke-width="7"/></g><g transform="translate(76 10)"><path d="M52 30 h40 v90 q0 8 6 14 l20 22 q10 14 -4 26 q-14 10 -28 -2 l-34 -34 q-8 -8 -8 -20 z" fill="#8fd0a8" ${L}/><path d="M52 30 h40 v18 h-40 z" fill="#ef6f8f" ${L}/><path d="M52 70 h40 M52 90 h40" stroke="#ef6f8f" stroke-width="7"/></g>`),
  cap: vet(`<path d="M44 132 q0 -70 66 -72 q66 2 66 72 z" fill="#3f6fc4" ${L}/><path d="M110 60 v72 M80 66 q-12 30 -12 66 M140 66 q12 30 12 66" fill="none" ${L2}/><circle cx="110" cy="58" r="7" fill="#3561ad" ${L2}/><path d="M40 132 h140 q34 0 30 18 q-4 10 -36 8 h-134 q-8 -12 0 -26 z" fill="#3561ad" ${L}/>`),
  hat: vet(`<ellipse cx="110" cy="150" rx="94" ry="26" fill="#e8c27a" ${L}/><path d="M60 146 q-2 -78 50 -80 q52 2 50 80 q-50 14 -100 0 z" fill="#f0d08e" ${L}/><path d="M62 124 q48 14 96 0 l2 18 q-50 14 -100 0 z" fill="#d9443f" ${L}/><path d="M150 132 q22 4 26 20 q-14 -2 -22 -8 z" fill="#d9443f" ${L2}/>`),
  shoes: vet(`<g><path d="M22 150 q-4 -30 14 -34 q14 0 26 -10 q16 14 36 18 q22 4 22 26 z" fill="#8b5a3c" ${L}/><path d="M20 150 h102 v10 q0 6 -6 6 h-90 q-6 0 -6 -6 z" fill="#3b2a20" ${L}/><path d="M60 110 q8 10 20 12" fill="none" ${L2}/></g><g transform="translate(78 -14)"><path d="M22 150 q-4 -30 14 -34 q14 0 26 -10 q16 14 36 18 q22 4 22 26 z" fill="#8b5a3c" ${L}/><path d="M20 150 h102 v10 q0 6 -6 6 h-90 q-6 0 -6 -6 z" fill="#3b2a20" ${L}/><path d="M60 110 q8 10 20 12" fill="none" ${L2}/></g>`),
  trainers: vet(`<g><path d="M20 150 q0 -40 18 -52 l24 -6 q10 18 34 26 q20 6 22 22 v10 z" fill="#d9443f" ${L}/><path d="M18 150 h102 q4 14 -6 16 h-88 q-10 -2 -8 -16 z" fill="#f4efe6" ${L}/><path d="M50 100 l8 10 M58 96 l8 10 M66 102 l8 10" ${Lw(2.5)}/><path d="M96 130 q12 2 20 10" fill="none" ${L2}/></g><g transform="translate(86 -10)"><path d="M20 150 q0 -40 18 -52 l24 -6 q10 18 34 26 q20 6 22 22 v10 z" fill="#d9443f" ${L}/><path d="M18 150 h102 q4 14 -6 16 h-88 q-10 -2 -8 -16 z" fill="#f4efe6" ${L}/><path d="M50 100 l8 10 M58 96 l8 10 M66 102 l8 10" ${Lw(2.5)}/><path d="M96 130 q12 2 20 10" fill="none" ${L2}/></g>`),
  boots: vet(`<g><path d="M30 40 h50 v96 q30 4 36 24 v16 h-90 z" fill="#f2c94c" ${L}/><path d="M24 170 h94 v10 q0 6 -6 6 h-82 q-6 0 -6 -6 z" fill="#3b2a20" ${L}/><path d="M30 40 h50 v14 h-50 z" fill="#e2b33a" ${L}/></g><g transform="translate(84 0)"><path d="M30 40 h50 v96 q30 4 36 24 v16 h-90 z" fill="#f2c94c" ${L}/><path d="M24 170 h94 v10 q0 6 -6 6 h-82 q-6 0 -6 -6 z" fill="#3b2a20" ${L}/><path d="M30 40 h50 v14 h-50 z" fill="#e2b33a" ${L}/></g>`),
  glasses: vet(`<g fill="#e6f4ff" stroke="${C}" stroke-width="7"><circle cx="66" cy="116" r="40"/><circle cx="154" cy="116" r="40"/></g><path d="M104 110 q6 -8 12 0" fill="none" stroke="${C}" stroke-width="7"/><path d="M26 108 l-14 -14 M194 108 l14 -14" stroke="${C}" stroke-width="7" stroke-linecap="round"/><path d="M48 98 l12 -8 M136 98 l12 -8" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  shirt: vet(`<path d="M80 38 l-44 18 q-10 6 -10 20 l-6 96 h28 l6 -66 v98 h112 v-98 l6 66 h28 l-6 -96 q0 -14 -10 -20 l-44 -18 z" fill="#f4f7fb" ${L}/><path d="M80 38 l30 26 l30 -26" fill="none" ${L}/><path d="M80 38 l-4 26 l20 -2 l14 2 M140 38 l4 26 l-20 -2 l-14 2" fill="#fff" ${L}/><path d="M110 64 v136" ${L2}/><circle cx="116" cy="90" r="3" fill="${C}"/><circle cx="116" cy="120" r="3" fill="${C}"/><circle cx="116" cy="150" r="3" fill="${C}"/><circle cx="116" cy="180" r="3" fill="${C}"/><path d="M58 70 v120 M162 70 v120" stroke="#8fc1e8" stroke-width="4" opacity=".7"/><path d="M134 92 h18 v14 h-18 z" fill="none" ${L2}/>`),
  swimsuit: vet(`<path d="M80 30 v30 q-20 30 -18 60 q2 30 18 60 h20 q4 -20 10 -20 q6 0 10 20 h20 q16 -30 18 -60 q2 -30 -18 -60 v-30 h-10 v26 q-10 10 -20 10 q-10 0 -20 -10 v-26 z" fill="#2ec4c4" ${L}/><path d="M66 120 h88" stroke="#ffd36b" stroke-width="10"/><path d="M66 120 h88" fill="none" ${L2} opacity="0"/>`),
  sunglasses: vet(`<path d="M24 100 h76 q4 44 -36 44 q-36 0 -40 -44 z M120 100 h76 q-4 44 -40 44 q-40 0 -36 -44 z" fill="#2b2b3a" ${L}/><path d="M100 104 q10 -8 20 0" fill="none" stroke="${C}" stroke-width="6"/><path d="M24 100 l-12 -10 M196 100 l12 -10" stroke="${C}" stroke-width="6" stroke-linecap="round"/><path d="M38 110 l18 0 M134 110 l18 0" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`),
  "flip-flops": vet(`<g><path d="M40 40 q30 -6 36 30 q6 50 -2 90 q-6 24 -24 22 q-18 -2 -20 -26 q-6 -60 10 -116 z" fill="#ffb02e" ${L}/><path d="M44 98 q12 -40 14 -46 q6 10 14 46" fill="none" stroke="#3f6fc4" stroke-width="7" stroke-linecap="round"/></g><g transform="translate(220 0) scale(-1 1) translate(-6 12)"><path d="M40 40 q30 -6 36 30 q6 50 -2 90 q-6 24 -24 22 q-18 -2 -20 -26 q-6 -60 10 -116 z" fill="#ffb02e" ${L}/><path d="M44 98 q12 -40 14 -46 q6 10 14 46" fill="none" stroke="#3f6fc4" stroke-width="7" stroke-linecap="round"/></g>`),
};

// ---------- Family : arbre généalogique dessiné, la personne demandée est en couleur et entourée ----------
const MEMBRES = { // tête dessinée + position (centre) dans l'arbre 1000×1000
  grandpa: [{ adulte: true, coiffure: "chauve", cheveux: "#d8d8d8", rides: true, lunettes: true, moustache: "#e6e6e6", haut: "#8d6e63", peau: PEAU[0] }, 390, 130],
  grandma: [{ adulte: true, coiffure: "chignon", cheveux: "#d8d8d8", rides: true, lunettes: true, haut: "#ab47bc", peau: PEAU[0] }, 610, 130],
  aunt: [{ adulte: true, coiffure: "long", cheveux: "#c0582c", haut: "#26a69a", peau: PEAU[0] }, 120, 480],
  uncle: [{ adulte: true, coiffure: "court", cheveux: "#2b1d16", barbe: "#2b1d16", haut: "#5c6bc0", peau: PEAU[1] }, 320, 480],
  mum: [{ adulte: true, coiffure: "long", cheveux: "#6b3f22", haut: "#ef6f8f", peau: PEAU[0] }, 680, 480],
  dad: [{ adulte: true, coiffure: "court", cheveux: "#6b3f22", haut: "#3f6fc4", peau: PEAU[0], col: "v" }, 880, 480],
  cousin: [{ coiffure: "boucles", cheveux: "#c0582c", haut: "#ffb02e", peau: PEAU[0] }, 220, 850],
  sister: [{ coiffure: "couettes", cheveux: "#6b3f22", haut: "#ab47bc", peau: PEAU[0] }, 520, 850],
  me: [{ coiffure: "court", cheveux: "#6b3f22", haut: "#5bbf8a", peau: PEAU[0] }, 700, 850],
  brother: [{ coiffure: "court", cheveux: "#e2a73c", haut: "#e8604c", peau: PEAU[0] }, 880, 850],
};
const LIENS = [[390, 130, 610, 130], [500, 130, 500, 310], [220, 310, 780, 310], [220, 310, 220, 480], [780, 310, 780, 480],
  [120, 480, 320, 480], [680, 480, 880, 480], [220, 480, 220, 850], [780, 480, 780, 690], [520, 690, 880, 690], [520, 690, 520, 850], [880, 690, 880, 850]];
function famille(cible) {
  const tete = (role, s, gris) => { let [o, x, y] = MEMBRES[role]; const m = 100 * s; x = Math.min(Math.max(x, m), 1000 - m); y = Math.min(Math.max(y, m), 1000 - m); return `<g transform="translate(${x - 110 * s} ${y - 125 * s}) scale(${s})"${gris ? ' filter="url(#gris)" opacity=".7"' : ""}><clipPath id="c-${role}"><circle cx="110" cy="125" r="96"/></clipPath><circle cx="110" cy="125" r="96" fill="${gris ? "#fff" : "#fff1c4"}" ${gris ? "" : 'stroke="#ffaa00" stroke-width="10"'}/><g clip-path="url(#c-${role})">${personne(o)}</g></g>`; };
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><defs><filter id="gris"><feColorMatrix type="saturate" values="0"/></filter></defs>`;
  s += LIENS.map(([a, b, c, d]) => `<path d="M${a} ${b} L${c} ${d}" stroke="#c8ccd6" stroke-width="10"/>`).join("");
  for (const r of Object.keys(MEMBRES)) if (r !== cible) s += tete(r, 0.9, true);
  const [, mx, my] = MEMBRES.me;
  s += `<path transform="translate(${mx + 50} ${my - 80}) scale(1.6)" d="M0 -20 l6 13 14 2 -10 10 2.5 14 -12.5 -7 -12.5 7 2.5 -14 -10 -10 14 -2 z" fill="#ffc72c" stroke="${C}" stroke-width="2"/>`;
  s += tete(cible, 1.5, false);
  return s + "</svg>\n";
}

// ---------- Écriture ----------
const fichiers = {};
for (const [mot, [e, fond, expr]] of Object.entries(FEELINGS)) fichiers[`feelings-${mot}`] = svg(personne({ ...ENFANTS[e], ...expr }), fond);
for (const [mot, s] of Object.entries(CLOTHES)) fichiers[`clothes-${mot}`] = s;
// Famille proche : portrait sur fond coloré (comme les émotions) ; aunt, uncle, cousin : arbre (la relation ne se voit pas sur un visage seul).
const FONDS_FAMILLE = { mum: "#ffc4d6", dad: "#a9c8f5", sister: "#e2c6f2", brother: "#ffd0a8", grandma: "#d9c8f0", grandpa: "#cfe3b8" };
for (const [r, fond] of Object.entries(FONDS_FAMILLE)) fichiers[`family-${r}`] = svg(personne({ ...MEMBRES[r][0], yeux: "rieurs", bouche: "rire" }), fond);
for (const r of ["aunt", "uncle", "cousin"]) fichiers[`family-${r}`] = famille(r);
fichiers["family-baby"] = svg(personne({ coiffure: "bebe", cheveux: "#c0582c", haut: "#8fc1e8", yeux: "rieurs", bouche: "rire", extra: `<path d="M86 172 q24 18 48 0 l-6 22 q-18 8 -36 0 z" fill="#fff" ${L}/>` }), "#ffe7a8");

const slug = (k) => k.toLowerCase().replace(/[^a-z0-9]+/g, "-");
fs.mkdirSync(SORTIE, { recursive: true });
for (const [k, s] of Object.entries(fichiers)) fs.writeFileSync(path.join(SORTIE, slug(k) + ".svg"), s.replace(/\s*\n\s*/g, ""));
console.log(Object.keys(fichiers).length, "dessins ->", path.relative(RACINE, SORTIE));
export { slug };
