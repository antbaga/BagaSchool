// Illustrations de contenu générées pour BagaSchool (img/illu/<code unicode sans FE0F>.webp), à la place des emojis :
// les données gardent l'emoji comme clé, l'affichage passe par ces fonctions. Sujets : bagaschool/illustrations/ (fichiers du projet).
const DISPO = new Set("1f976 1f642 1f613 1f975 1f610 1f912 1f92b 1f64a 1f5e3 1f9d2 1f697 2708 1f3ed 1f3e0 1f404 1fa93 26a1 1f5d1 1f525 1f3dc 1f327 1f3d4 1f43b-200d-2744 1f30a 1f98b 1f33e 1fab8 1f6b2 1f4a1 1f34e 1f9f8 1f333 1f956 1fa9f 1f4fa 1f686 1f6b0 1f6cd 1f353 1f321 1f955 2600 1f4f1 26cf 1f3eb 1f3db 1f52c 1f331 1f32b 26ab 1f30d 1f680 1f691 1f9a3 1f40c 1f511 1fa99 1f4ce 1f944 1f4cf 1fab5 1f4c4 1f529 1f9e6 1f4e6 270f 1f50c 1f444 1f4a7 1fa81 267b 1f3f0 26f5 1f4dc 2694 1f451 1f464 1f3a8 1f9ac 1f5ff 1f9f5 1f4f7 1f3ac 1f380 1f4ff 1f3aa 1f3d6 1f9f1 1f938 1f3c3 1f381 1f382 1f4b6 1f3ca 1f9c3 1f9f6 1f514 1f41e 1f4ee 1f97e 1f96b 1faa3 1f964 1f93e 1f95e 1f95b 1f3c5 1f6d7 1f37f 1f389 1f36b 1f4e3 1f388 1f4d5 1f58d 1f6cf 1f3a9 1f338 1f457 1f34c 1f319 1f4d3 1f58a 1f426 2601 1fa91 1f6aa 2b50 1f37d 1f352 26f0 1f308".split(" "));
export const codeEmo = (g) => [...g].map((c) => c.codePointAt(0)).filter((c) => c !== 0xfe0f).map((c) => c.toString(16)).join("-");
export const aIllu = (e) => !!e && DISPO.has(codeEmo(e));
export const illuSrc = (e) => `img/illu/${codeEmo(e)}.webp`;
// HTML : une <img> dimensionnée en em (suit le font-size prévu pour l'emoji). Sans illustration : rien.
export const illu = (e, cls = "") => (aIllu(e) ? `<img class="illu ${cls}" src="${illuSrc(e)}" alt="" draggable="false">` : "");
// SVG : une <image> centrée sur (cx, cy).
export const illuSvg = (e, cx, cy, taille, cls = "") => (aIllu(e) ? `<image href="${illuSrc(e)}" x="${cx - taille / 2}" y="${cy - taille / 2}" width="${taille}" height="${taille}" class="${cls}"/>` : "");
// Texte (déjà échappé) contenant des emojis : chacun devient son illustration.
const RE = /\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*/gu;
export const illuTexte = (s) => String(s).replace(RE, (m) => illu(m));
