// À imprimer (maternelle) : Coloriages (v0.252), banque de dessins au trait épais rangés par thème de l'année.
// Dessins : img/coloriages/<id>.svg (Gemini puis tools/coloriages.py), liste dans js/data/coloriages.js.
// Le SVG est lu dans prepare() et mis en ligne dans la fiche : net à l'impression, rien à attendre au moment d'imprimer.
// Thème « De saison » : celui du mois en cours. Plusieurs feuilles = dessins différents, sans répétition.
import { THEMES_COL, NIVEAU_COL } from "./data/coloriages.js";
import { feuille, f2, W, melange } from "./imprimer-exos-mat.js";

const cache = new Map();
function charger(k) {
  if (!cache.has(k)) cache.set(k, fetch(`img/coloriages/${k}.svg`).then((r) => { if (!r.ok) throw new Error("Dessin introuvable, vérifie la connexion puis réessaie."); return r.text(); })
    .then((t) => { const vb = t.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number), d = t.match(/ d="([^"]+)"/)[1]; return { w: vb[2], h: vb[3], d }; })
    .catch((e) => { cache.delete(k); throw e; }));
  return cache.get(k);
}

// Thème du mois (septembre = rentrée … juillet-août = été).
const SAISON = { 8: "rentree", 9: "halloween", 10: "automne", 11: "noel", 0: "hiver", 1: "carnaval", 2: "printemps", 3: "printemps", 4: "jardin", 5: "ete", 6: "ete", 7: "ete" };
const themeDe = (p, now = new Date()) => (p.theme === "saison" ? SAISON[now.getMonth()] : p.theme);
const dessinsDe = (th) => (th === "tout" ? THEMES_COL.flatMap((t) => t[2]) : THEMES_COL.find((t) => t[0] === th)?.[2] ?? []);
const nomDe = (k) => THEMES_COL.flatMap((t) => t[2]).find((d) => d[0] === k)?.[1] ?? "";
const majuscule = (s) => s.replace(/^./, (c) => c.toUpperCase());

function fiche(p, k, d, esc) {
  const corps = (h) => {
    if (!d || d.erreur) return `<p class="ws-empty">${esc(d?.erreur ?? "Dessin indisponible.")}</p>`;
    // Le dessin au plus grand dans la place qui reste, centré, avec une petite marge.
    const m = 3, e = Math.min((W - 2 * m) / d.w, (h - 2 * m) / d.h), w = d.w * e, hh = d.h * e;
    return `<svg class="xm-svg" viewBox="0 0 ${W} ${f2(h)}" width="${W}mm" height="${f2(h)}mm"><g transform="translate(${f2((W - w) / 2)} ${f2((h - hh) / 2)}) scale(${e.toFixed(5)})"><path d="${d.d}" fill="#000" fill-rule="evenodd"/></g></svg>`;
  };
  return { titre: p.titre?.trim() || majuscule(nomDe(k)), consigne: p.consigne?.trim() || "Colorie le dessin.", ico: "palette", corps };
}

const OPT_THEMES = [["saison", "De saison (selon le mois)"], ...THEMES_COL.map(([id, nom]) => [id, nom]), ["tout", "Tous les thèmes"]];
export const GEN_COLORIAGES = [
  {
    id: "coloriages", nom: "Coloriages", couleur: "#ffe3ef", cat: "autres", niveaux: ["PS", "MS", "GS", "CP"], aleatoire: true,
    desc: "Des dessins au trait épais à colorier, pour tous les thèmes de l'année",
    motsCles: "coloriage coloriages colorier dessin maternelle thème saison rentrée automne halloween hiver noël carnaval printemps été ferme animaux mer transports contes jardin anniversaire galette",
    params: [
      { key: "theme", label: "Thème", type: "select", options: OPT_THEMES, def: "saison" },
      // Les dessins du thème choisi (un dessin d'un autre thème resté choisi compte comme « Au hasard »).
      { key: "dessin", label: "Dessin", type: "select", options: (p) => [["hasard", "Au hasard"], ...(themeDe(p) === "tout" ? [] : dessinsDe(themeDe(p)).map(([k, n]) => [k, majuscule(n)]))], def: "hasard", si: (p) => themeDe(p) !== "tout" },
      { key: "niveau", label: "Niveau", type: "seg", options: [["simple", "Simples"], ["tous", "Tous"], ["detail", "Plus détaillés"]], def: "tous", aide: "Simples : grandes zones, pour les petits. Plus détaillés : davantage de zones, pour les grands.", si: (p) => !dessinsDe(themeDe(p)).some((d) => d[0] === p.dessin) || themeDe(p) === "tout" },
      { key: "format", label: "Mise en page", type: "seg", options: [["pleine", "1 par page"], ["demi", "2 par page"]], def: "pleine" },
      { key: "pages", label: "Nombre de feuilles", type: "seg", options: [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["6", "6"]], def: "1" },
      { key: "titre", label: "Titre", type: "text", def: "", aide: "Vide : le nom du dessin." },
      { key: "consigne", label: "Consigne", type: "text", def: "" },
    ],
    // Nouveau thème : retour à « Au hasard » ; les champs montrés dépendent du thème et du dessin.
    change(p, k) { if (k === "theme") p.dessin = "hasard"; return k === "theme" || k === "dessin"; },
    async prepare(p, ctx) {
      const th = themeDe(p), rnd = ctx?.rnd ?? Math.random, nb = (+p.pages || 1) * (p.format === "demi" ? 2 : 1);
      const choix = p.dessin;
      let liste;
      if (th !== "tout" && choix && choix !== "hasard" && dessinsDe(th).some((d) => d[0] === choix)) liste = Array(nb).fill(choix);
      else {
        let ok = dessinsDe(th);
        // Simples : grandes zones (niveau 1, puis 2 s'il en faut) ; plus détaillés : niveau 3, puis 2.
        if (p.niveau === "simple" || p.niveau === "detail") {
          const a = p.niveau === "simple" ? 1 : 3;
          const f = ok.filter((d) => NIVEAU_COL[d[0]] === a);
          ok = f.length >= Math.min(nb, 3) ? f : ok.filter((d) => NIVEAU_COL[d[0]] !== (p.niveau === "simple" ? 3 : 1));
        }
        const m = melange(ok.map((d) => d[0]), rnd);
        liste = Array.from({ length: nb }, (_, i) => m[i % m.length]);
      }
      const data = {};
      await Promise.all([...new Set(liste)].map((k) => charger(k).then((d) => { data[k] = d; }, (e) => { data[k] = { erreur: e.message }; })));
      return { liste, data };
    },
    render(p, { esc, prep }) {
      if (!prep?.liste) return [`<div class="page xm-page"><p class="ws-empty">Chargement des dessins…</p></div>`];
      const fiches = prep.liste.map((k) => fiche(p, k, prep.data[k], esc)), pas = p.format === "demi" ? 2 : 1, pages = [];
      for (let i = 0; i < fiches.length; i += pas) pages.push(feuille(fiches.slice(i, i + pas), p.format === "demi", esc));
      return pages;
    },
  },
];
