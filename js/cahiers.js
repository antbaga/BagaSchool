// v0.253 (retours de la sœur de Kiara, 2026-12-14) : petits dessins du support d'un devoir (cahier, classeur, trieur,
// porte-vues) dans la couleur choisie, pour que les élèves voient tout de suite où c'est.
// Dessins faits pour l'app (SVG, pas d'emoji). Un devoir porte support: "cahier" | "classeur" | "trieur" | "portevues"
// et couleur: une clé de COULEURS_DV (facultative).
export const SUPPORTS_DV = [["cahier", "Cahier"], ["classeur", "Classeur"], ["trieur", "Trieur"], ["portevues", "Porte-vues"]];
export const COULEURS_DV = [["rouge", "rouge", "#e5484d"], ["bleu", "bleu", "#3b7ddd"], ["vert", "vert", "#2aa55b"], ["jaune", "jaune", "#f2c21b"],
  ["orange", "orange", "#f28c28"], ["violet", "violet", "#8b5cf6"], ["rose", "rose", "#ec6fa8"], ["noir", "noir", "#3a3a44"], ["transparent", "transparent", "#cfe3ef"]];
const hex = (c) => COULEURS_DV.find((x) => x[0] === c)?.[2] ?? "#9aa3b5";
const trait = "#2b2b38";

const DESSINS = {
  // Cahier : couverture, reliure à gauche, étiquette blanche
  cahier: (f) => `<rect x="7" y="3" width="20" height="26" rx="2.5" fill="${f}" stroke="${trait}" stroke-width="1.6"/>
    <path d="M10.5 3v26" stroke="${trait}" stroke-width="1.6" opacity=".55"/>
    <rect x="13.5" y="9" width="10" height="6" rx="1.2" fill="#fff" stroke="${trait}" stroke-width="1.2"/>
    <path d="M15 11.5h7M15 13h5" stroke="${trait}" stroke-width=".9" stroke-linecap="round" opacity=".6"/>`,
  // Classeur : épais, dos large avec trou et étiquette
  classeur: (f) => `<rect x="5" y="3" width="23" height="26" rx="2" fill="${f}" stroke="${trait}" stroke-width="1.6"/>
    <rect x="5" y="3" width="8" height="26" rx="2" fill="${f}" stroke="${trait}" stroke-width="1.6"/>
    <rect x="6.5" y="6" width="5" height="9" rx="1" fill="#fff" stroke="${trait}" stroke-width="1"/>
    <circle cx="9" cy="22" r="2.2" fill="#fff" stroke="${trait}" stroke-width="1.2"/>
    <path d="M17 10h7M17 13h5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`,
  // Trieur : intercalaires qui dépassent en haut, poche devant
  trieur: (f) => `<path d="M6 9h5l1-3h5l1 3h4l1-3h4v20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="${f}" stroke="${trait}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M6 14h21" stroke="${trait}" stroke-width="1.2" opacity=".5"/>
    <path d="M5 16h23v10a2.5 2.5 0 0 1-2.5 2.5h-18A2.5 2.5 0 0 1 5 26z" fill="${f}" stroke="${trait}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M13 20h7" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  // Porte-vues : couverture et pochettes transparentes qui dépassent à droite
  portevues: (f) => `<path d="M10 4h16a2 2 0 0 1 2 2v20a2 2 0 0 1-2 2H10z" fill="#fff" stroke="${trait}" stroke-width="1.2"/>
    <path d="M26 6v20M24.5 5v22" stroke="${trait}" stroke-width=".9" opacity=".45"/>
    <rect x="5" y="3" width="18" height="26" rx="2" fill="${f}" stroke="${trait}" stroke-width="1.6"/>
    <rect x="8" y="7" width="12" height="15" rx="1" fill="#fff" fill-opacity=".55" stroke="${trait}" stroke-width="1" stroke-dasharray="2 1.5"/>`,
};

export const nomSupport = (k, c) => { const s = SUPPORTS_DV.find((x) => x[0] === k)?.[1]; if (!s) return ""; const col = COULEURS_DV.find((x) => x[0] === c)?.[1]; return col ? `${s} ${col}` : s; };
export const supportSVG = (k, c, cls = "dv-sup-ico") => (DESSINS[k] ? `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true">${DESSINS[k](hex(c))}</svg>` : "");
