// Calendrier de l'avent (v0.251), idée d'une enseignante : chaque jour de décembre, la classe ouvre une case et fait
// ensemble une petite activité de son niveau (contenu dans js/data/avent.js).
// - 24 cases dans un ordre mélangé (le même chaque année), celle du jour brille ;
// - en décembre, une case s'ouvre à partir de son jour : celles du week-end s'ouvrent le lundi, et le dernier jour
//   de classe avant les vacances (calendrier officiel, js/data/calendrier.js) toutes les cases restantes s'ouvrent ;
// - hors décembre (pour préparer) et avec le cadenas de la prof, toutes les cases s'ouvrent ;
// - cases ouvertes retenues par année sur l'appareil (localStorage), niveau retenu aussi.
import { picto } from "./pictos.js";
import { FX } from "./anim.js";
import { CALENDRIERS } from "./data/calendrier.js";
import { IMAGES_AVENT, NIVEAUX_AVENT, ACTIVITES_AVENT } from "./data/avent.js";

const CLE = "bagaschool-avent";
// Ordre des cases à l'écran : mélangé, mais aucune case voisine de la suivante.
export const ORDRE_AVENT = [7, 15, 2, 20, 11, 23, 4, 18, 13, 1, 22, 9, 17, 6, 24, 3, 10, 19, 14, 21, 5, 12, 16, 8];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const typo = (h) => h.replace(/ ([?!;:»])/g, " $1").replace(/« /g, "« ");
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || "null") ?? {}; } catch { return {}; } };
const ecrire = (v) => { try { localStorage.setItem(CLE, JSON.stringify(v)); } catch { /* stockage plein */ } };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const img = (nom) => `img/anglais/ia/${nom}.webp`;

// Niveau de départ : celui choisi sur la page des outils s'il parle de la classe, sinon CE1.
function niveauDepart() {
  const n = localStorage.getItem("bagaschool-niveau-outils") || localStorage.getItem("bagaschool-niveau-jeux") || "";
  return { PS: "psms", MS: "psms", GS: "gs", CP: "cp", CE1: "ce1", CE2: "ce2", CM1: "cm", CM2: "cm" }[n] ?? "ce1";
}

// Dernier jour de classe avant les vacances de Noël de l'année a (veille du début, en sautant le week-end).
export function dernierJourClasse(a) {
  const cal = CALENDRIERS[`${a}-${a + 1}`];
  const noel = cal?.vacances.find((v) => v.nom === "Noël");
  let d = noel ? new Date(`${noel.A[0]}T12:00:00`) : null;
  if (!d) { d = new Date(a, 11, 17, 12); while (d.getDay() !== 6) d.setDate(d.getDate() + 1); } // sans calendrier : 1er samedi après le 16
  d.setDate(d.getDate() - 1);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1);
  return iso(d);
}

// Ce qu'on peut ouvrir aujourd'hui : { annee, jour (0 hors décembre), tout (toutes les cases ouvrables) }.
export function etatAvent(maintenant = new Date()) {
  const annee = maintenant.getFullYear();
  if (maintenant.getMonth() !== 11) return { annee, jour: 0, tout: true };
  const jour = maintenant.getDate();
  return { annee, jour, tout: jour > 24 || iso(maintenant) >= dernierJourClasse(annee) };
}

function calendrierAvent(el) {
  const sv = lire();
  let niv = NIVEAUX_AVENT.some(([k]) => k === sv.niv) ? sv.niv : niveauDepart();
  let libre = false; // cadenas de la prof : toutes les cases ouvrables
  let ouverte = null, autre = 0, indices = 0, voirRep = false;
  const etat = etatAvent();
  const cleAnnee = String(etat.annee);
  const ouvertes = () => new Set(lire().ouvertes?.[cleAnnee] ?? []);
  const garder = (extra = {}) => { const v = lire(); ecrire({ ...v, niv, ...extra }); };
  const ouvrable = (n) => libre || etat.tout || n <= etat.jour;

  const porte = (n, deja) => {
    const auj = n === etat.jour && !deja;
    if (deja) return `<button type="button" class="av-porte av-ouv" data-n="${n}" aria-label="Case ${n}, déjà ouverte"><span class="av-n">${n}</span><img src="${img(IMAGES_AVENT[n - 1])}" alt="" draggable="false"></button>`;
    const peut = ouvrable(n);
    return `<button type="button" class="av-porte av-c${n % 6}${auj ? " av-auj" : ""}${peut ? "" : " av-plus-tard"}" data-n="${n}" aria-label="Case ${n}${peut ? "" : ", pas encore"}"><span class="av-n">${n}</span>${auj ? `<span class="av-lab">Aujourd'hui</span>` : ""}</button>`;
  };

  const activite = () => {
    const L = ACTIVITES_AVENT[niv];
    return L[(ouverte - 1 + autre) % L.length];
  };
  const fenetre = () => {
    const a = activite(), nIndices = a.i?.length ?? 0;
    const total = (a.v ?? []).reduce((t, [, nb]) => t + nb, 0);
    const base = total <= 3 ? 9 : total <= 6 ? 7 : total <= 10 ? 5.4 : 4.2; // taille des images (cqw) selon leur nombre
    const visuel = a.v?.length ? `<div class="av-visuel" style="--b:${base}">${a.v.map(([im, nb, lib, t]) => `<div class="av-groupe"${t ? ` style="--t:${t}"` : ""}>${`<img src="${img(im)}" alt="" draggable="false">`.repeat(nb)}${lib ? `<span>${esc(lib)}</span>` : ""}</div>`).join("")}</div>` : "";
    return `<div class="av-voile" data-a="fermer"><div class="av-fen" role="dialog" aria-modal="true" aria-label="Case ${ouverte}">
      <button type="button" class="ghost av-fermer" data-a="fermer" aria-label="Fermer">${picto("x")}</button>
      <div class="av-ill"><span class="av-jour">${ouverte}</span><img src="${img(IMAGES_AVENT[ouverte - 1])}" alt="" draggable="false"></div>
      <div class="av-corps">
        <span class="av-tag">${esc(a.d)}</span>
        <h3>${typo(esc(a.t))}</h3>
        <p class="av-enonce">${typo(esc(a.e))}</p>
        ${visuel}
        ${nIndices ? `<div class="av-indices">${a.i.map((t, k) => (k < indices ? `<p class="av-indice vu">${typo(esc(t))}</p>` : k === indices ? `<button type="button" class="av-indice" data-a="indice">${picto("lightbulb")} Indice${nIndices > 1 ? ` ${k + 1}` : ""}</button>` : "")).join("")}</div>` : ""}
        <div class="av-bas">
          ${a.r ? (voirRep ? `<p class="av-rep" data-fete>${typo(esc(a.r))}</p>` : `<button type="button" class="primary av-voir" data-a="rep">${picto("eye")} Voir la réponse</button>`) : ""}
          <span class="colle av-actions"><button type="button" class="pill" data-a="autre" title="Une autre activité pour ce jour" aria-label="Une autre activité pour ce jour">${picto("shuffle")}</button></span>
        </div>
      </div>
    </div></div>`;
  };

  const dessiner = () => {
    const deja = ouvertes();
    const nivSeg = `<div class="seg niv-seg" role="group" aria-label="Niveau">${NIVEAUX_AVENT.map(([k, l]) => `<button type="button" data-niv="${k}" class="${k === niv ? "on" : ""}">${l}</button>`).join("")}</div>`;
    el.innerHTML = `<div class="tool-top">${nivSeg}
        <button type="button" class="pill${libre ? " on" : ""}" data-a="libre" aria-pressed="${libre}" title="${libre ? "Seules les cases du jour et d'avant s'ouvrent" : "Pouvoir ouvrir toutes les cases"}" aria-label="Pouvoir ouvrir toutes les cases">${picto(libre ? "lock-open" : "lock")}</button>
        ${deja.size ? `<button type="button" class="pill" data-a="refermer" title="Refermer toutes les cases" aria-label="Refermer toutes les cases">${picto("rotate-ccw")}</button>` : ""}
      </div>
      <div class="av-zone"><div class="av-cal"><div class="av-neige"></div>${ORDRE_AVENT.map((n) => porte(n, deja.has(n))).join("")}</div>${ouverte ? fenetre() : ""}</div>`;
    if (ouverte) { const f = el.querySelector(".av-fen"); FX.entre(f); f.querySelector(".av-voir, .av-fermer")?.focus({ preventScroll: true }); }
  };

  const ouvrir = (n, bouton) => {
    const deja = ouvertes();
    const finir = () => {
      if (!deja.has(n)) { deja.add(n); garder({ ouvertes: { ...(lire().ouvertes ?? {}), [cleAnnee]: [...deja] } }); }
      ouverte = n; autre = 0; indices = 0; voirRep = false; dessiner();
    };
    if (!deja.has(n) && bouton && !document.documentElement.classList.contains("anim-reduites") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      bouton.classList.add("av-ouvre"); setTimeout(finir, 420);
    } else finir();
  };

  el.onclick = (e) => {
    const nb = e.target.closest("[data-niv]");
    if (nb) { niv = nb.dataset.niv; garder(); autre = 0; indices = 0; voirRep = false; return dessiner(); }
    const p = e.target.closest(".av-porte");
    if (p && !ouverte) {
      const n = +p.dataset.n;
      if (!ouvertes().has(n) && !ouvrable(n)) { FX.faux(p); return; }
      return ouvrir(n, p);
    }
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "fermer" && (e.target.closest(".av-fermer") || e.target.classList.contains("av-voile"))) { ouverte = null; return dessiner(); }
    if (a === "indice") { indices++; return dessiner(); }
    if (a === "rep") { voirRep = true; return dessiner(); }
    if (a === "autre") { autre = (autre + 1) % 24 || 1; indices = 0; voirRep = false; return dessiner(); }
    if (a === "libre") { libre = !libre; return dessiner(); }
    if (a === "refermer") {
      if (!confirm("Refermer toutes les cases du calendrier ?")) return;
      const o = { ...(lire().ouvertes ?? {}) }; delete o[cleAnnee]; garder({ ouvertes: o }); return dessiner();
    }
  };
  const clavier = (e) => { if (e.key === "Escape" && ouverte) { ouverte = null; dessiner(); } };
  document.addEventListener("keydown", clavier);
  dessiner();
  return () => document.removeEventListener("keydown", clavier);
}

export const AVENT = {
  id: "avent", nom: "Calendrier de l'avent", couleur: "#ffd6dc",
  desc: "Une case par jour en décembre, une petite activité collective par niveau",
  motsCles: "calendrier de l'avent décembre noël hiver fêtes rituel case du jour activité collective vacances",
  mount: calendrierAvent,
};
