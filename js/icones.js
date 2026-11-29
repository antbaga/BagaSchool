// Logos de l'interface (img/ico/*.webp, générés pour BagaSchool). Rendu en <img> dimensionnée
// en em : la taille suit le font-size prévu pour l'ancien emoji à cet endroit.
export const ico = (cle, alt = "") => `<img class="ico" src="img/ico/${cle}.webp" alt="${alt}" draggable="false">`;
// Générateurs « À imprimer » : même logo que l'outil équivalent, ou logo propre si l'id existe déjà côté outils.
const ICO_GEN = { droite: "droite", "mots-meles": "motsmeles", "calcul-pose": "pose", conjugaison: "gen-conjugaison", etiquettes: "gen-etiquettes", "anglais-cartes": "flashcards" };
export function appliquerIcones(outils, generateurs) {
  for (const o of outils) o.icone = ico(o.id);
  for (const g of generateurs) g.icone = ico(ICO_GEN[g.id] ?? g.id);
}
