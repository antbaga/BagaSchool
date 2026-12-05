// Mes documents > Éditer : outils PDF, images, ebooks, SVG et tableaux, repris de BagaPDF (même autrice).
// Les outils vivent dans editer/ (page à part, ouverte ici dans un cadre : ils ont leurs styles, leurs variables
// globales et leur routage par #outil). Ce module ne fait que le cadre et le lien avec Mes documents :
// window.bagaEditer, lu par editer/bagaschool.js (même origine).
// Tout se passe sur l'appareil : les fichiers ne quittent pas le navigateur.
import * as res from "./ressources.js";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const pont = {
  // Fichiers importés de Mes documents (pas les numérisations, qui sont des pages HTML).
  async documents() {
    return (await res.lister()).filter((f) => f.blob).map((f) => ({ id: f.id, nom: f.nom, type: f.type || "", taille: f.taille || f.blob?.size || 0, dossierId: f.dossierId || "", dossier: f.dossier || "", cats: res.cats(f), prive: res.dans(f, "prive") }));
  },
  async fichier(id) {
    const f = await res.lire(id);
    if (!f?.blob) throw new Error("document introuvable");
    return new File([f.blob], f.nom, { type: f.type || f.blob.type || "" });
  },
  // Résultat d'un outil : rangé à côté du document d'origine (même dossier, mêmes catégories), sinon à la racine.
  async ajouter({ nom, type, blob, source }) {
    const id = uid();
    await res.enregistrer({ id, nom, type: type || blob.type || "", taille: blob.size, dossierId: source?.dossierId || "", dossier: source?.dossier || "", cats: source?.cats ? [...source.cats] : ["cours"], ajoute: new Date().toISOString(), blob });
    return id;
  },
  ouvrir(id) { location.hash = id ? `#/ressources/${id}` : "#/ressources"; },
};

export function viewEditer(app, id) {
  window.bagaEditer = pont;
  const outil = id && /^[a-z0-9]+$/.test(id) ? `#${id}` : "";
  app.innerHTML = `<iframe class="editer-cadre" src="editer/index.html${outil}" title="Éditer un document" allow="clipboard-write"></iframe>`;
  const cadre = app.querySelector(".editer-cadre");
  // Le cadre prend la hauteur visible sous le haut de page (et au-dessus de la barre d'onglets sur téléphone) : il défile seul.
  const ajuster = () => {
    const tab = document.querySelector("#tabbar");
    const bas = tab && getComputedStyle(tab).display !== "none" ? tab.getBoundingClientRect().height : 0;
    const haut = cadre.getBoundingClientRect().top + window.scrollY;
    cadre.style.height = `${Math.max(360, window.innerHeight - haut - bas - 12)}px`;
  };
  ajuster();
  requestAnimationFrame(ajuster);
  window.addEventListener("resize", ajuster);
  return () => { window.removeEventListener("resize", ajuster); };
}
