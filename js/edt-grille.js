// Emploi du temps manipulable (v0.103) : une grille à l'échelle du temps où chaque créneau est une bulle.
// - glisser une bulle : sur un autre cours, elle le remplace (elle prend son horaire) ; entre deux cours ou dans un
//   vide, elle s'insère avec sa durée et pousse les cours suivants, juste ce qu'il faut ;
// - Alt ou Ctrl en lâchant (ou « Dupliquer » dans la barre de la bulle) : une copie au lieu d'un déplacement ;
// - la poignée du bas change la durée ; allonger pousse les suivants, raccourcir laisse un vide ;
// - récréations, pause méridienne, sieste restent en place : un cours poussé passe après elles ;
// - les cours qui sortent des horaires de la journée sont en rouge pointillé.
// Les calculs (appliquer, cibleDepot) sont purs et en minutes ; l'app écrit le résultat dans state.edt.
import { moinsAnim, D, EASE } from "./anim.js";

export const PAS = 5;           // minutes : tout se cale sur 5 min
const DUREE_MIN = 10;
const APPUI_LONG = 320;         // ms au doigt : la page défile tant qu'on n'a pas gardé le doigt appuyé
const BORD = 48;                // px : près d'un bord, la page ou la grille défile pendant le geste
export const NOUVEAU = "__copie";

export const hm2min = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + (m || 0); };
export const min2hm = (n) => `${String(Math.floor(n / 60) % 24).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const cale = (t) => Math.round(t / PAS) * PAS;
const dureeTxt = (d) => (d >= 60 ? `${Math.floor(d / 60)} h${d % 60 ? String(d % 60).padStart(2, "0") : ""}` : `${d} min`);

// Moments fixés par l'école : on ne les pousse pas, un cours poussé passe après.
export const estAncre = (s) => /r[ée]cr[ée]ation|m[ée]ridienne|^pause|cantine|d[ée]jeuner|sieste/i.test(s.discipline ?? "");
// Deux créneaux se gênent s'ils se chevauchent le même jour, sauf deux niveaux différents en parallèle.
const genent = (a, b) => a !== b && a.jour === b.jour && a.debut < b.fin && b.debut < a.fin && (!a.niveau || !b.niveau || a.niveau === b.niveau);
const parDebut = (a, b) => a.debut - b.debut || a.fin - b.fin;

// Décale s après tout ce qui le gêne dans « places » (il saute par-dessus une récréation).
function sauter(s, places) {
  for (let bouge = true, n = 0; bouge && n < 200; n++) {
    bouge = false;
    for (const p of places) if (genent(s, p)) { const d = s.fin - s.debut; s.debut = p.fin; s.fin = p.fin + d; bouge = true; }
  }
}
// Après avoir posé d : chaque cours qui commence à partir de d et qui gêne recule juste ce qu'il faut.
function pousser(L, d) {
  const jour = L.filter((s) => s.jour === d.jour && s !== d);
  const fixes = jour.filter(estAncre);
  if (!estAncre(d)) sauter(d, fixes);
  const places = [d, ...fixes];
  for (const s of jour.filter((x) => !estAncre(x) && x.debut >= d.debut).sort(parDebut)) { sauter(s, places); places.push(s); }
}

// Liste en minutes (copie) : les autres champs suivent pour estAncre et niveau.
export const enMinutes = (slots) => slots.map((s) => ({ ...s, debut: hm2min(s.debut), fin: hm2min(s.fin) }));

// op = { type: "deplacer" | "copier", id, jour, debut } (insertion, pousse les suivants)
//    | { type: "deplacer" | "copier", id, remplace }    (prend l'horaire du cours visé, qui disparaît)
//    | { type: "deplacer", id, remplace, echange: true } (vue détaillée : les deux cours échangent leurs places)
//    | { type: "duree", id, fin }
export function appliquer(L0, op) {
  const L = L0.map((s) => ({ ...s }));
  const src = L.find((s) => s.id === op.id);
  if (!src) return L;
  if (op.type === "duree") {
    let fin = Math.max(src.debut + DUREE_MIN, cale(op.fin));
    // On bute contre la récréation suivante au lieu de la recouvrir.
    if (!estAncre(src)) for (const a of L) if (estAncre(a) && a.jour === src.jour && a.debut >= src.debut && genent({ ...src, fin }, a)) fin = Math.min(fin, a.debut);
    if (fin <= src.debut) return L;
    src.fin = Math.min(fin, 24 * 60 - PAS);
    pousser(L, src);
    return L;
  }
  const d = op.type === "copier" ? { ...src, id: NOUVEAU } : src;
  if (d !== src) L.push(d);
  if (op.remplace) {
    const i = L.findIndex((s) => s.id === op.remplace);
    if (i < 0) return L;
    const t = L[i];
    if (op.echange && d === src) { const ici = { jour: src.jour, debut: src.debut, fin: src.fin }; Object.assign(d, { jour: t.jour, debut: t.debut, fin: t.fin }); Object.assign(t, ici); return L; }
    Object.assign(d, { jour: t.jour, debut: t.debut, fin: t.fin });
    L.splice(i, 1);
    return L;
  }
  const duree = src.fin - src.debut;
  Object.assign(d, { jour: op.jour, debut: op.debut, fin: op.debut + duree });
  pousser(L, d);
  return L;
}

// Où va la bulle lâchée au temps t (pointeur) d'un jour ? haut = temps du haut de la bulle qu'on tient.
// Milieu d'un cours = le remplacer ; son tiers haut ou bas = s'insérer avant ou après ; un vide = à l'heure du haut,
// calée sur 5 min, aimantée à la fin du cours d'avant, jamais par-dessus lui.
export function cibleDepot(L, { id, jour, t, haut, copie = false, sous = null, echange = false }) {
  const src = L.find((s) => s.id === id), duree = src.fin - src.debut;
  const autres = L.filter((s) => s.jour === jour && s.id !== id);
  const vise = sous ? autres.find((s) => s.id === sous) : autres.find((s) => s.debut <= t && t < s.fin);
  if (vise) {
    const r = (t - vise.debut) / Math.max(1, vise.fin - vise.debut);
    if (r > 0.3 && r < 0.7) return { type: copie ? "copier" : "deplacer", id, remplace: vise.id, ...(echange && !copie && !estAncre(vise) ? { echange: true } : {}) };
    return { type: copie ? "copier" : "deplacer", id, jour, debut: r <= 0.3 ? vise.debut : vise.fin, insere: true };
  }
  let debut = cale(haut);
  const lui = { ...src, jour, debut, fin: debut + duree };
  const avant = autres.filter((s) => s.debut < debut && genent(lui, { ...s })).sort((a, b) => b.fin - a.fin)[0];
  if (avant) debut = avant.fin;
  else { const proche = autres.filter((s) => s.fin <= debut && debut - s.fin <= 10).sort((a, b) => b.fin - a.fin)[0]; if (proche) debut = proche.fin; }
  return { type: copie ? "copier" : "deplacer", id, jour, debut };
}

export const horsJournee = (s, h) => s.debut < h.debut || s.fin > h.fin;

// Colonnes côte à côte des créneaux qui se chevauchent (niveaux en parallèle).
export function disposer(L) {
  const pos = new Map();
  for (const jour of new Set(L.map((s) => s.jour))) {
    let groupe = [], fin = -1;
    const fermer = () => groupe.forEach((s, k) => pos.set(s.id, { k, n: groupe.length }));
    for (const s of L.filter((x) => x.jour === jour).sort(parDebut)) {
      if (groupe.length && s.debut < fin) { groupe.push(s); fin = Math.max(fin, s.fin); } else { fermer(); groupe = [s]; fin = s.fin; }
    }
    fermer();
  }
  return pos;
}

// ---------- affichage ----------
// o = { jours, slots, horaires {debut, fin} (en "hh:mm"), contenu(s) → HTML du corps de la bulle, couleur(s), selection,
//       lecture (vue détaillée : grille plus haute), edition (vue détaillée modifiable : ajout et poignée quand même),
//       zoom (1 = normal : hauteur et largeur des colonnes), entete(jour) → texte de l'en-tête de colonne }
export const ZOOMS = [0.7, 0.85, 1, 1.25, 1.5, 1.8, 2.2];
const outils = (o) => !o.lecture || o.edition;
export function grilleHTML(o) {
  const L = enMinutes(o.slots), h = { debut: hm2min(o.horaires.debut), fin: hm2min(o.horaires.fin) };
  const t0 = Math.floor(Math.min(h.debut, ...L.map((s) => s.debut)) / 30) * 30;
  const t1 = Math.ceil(Math.max(h.fin, ...L.map((s) => s.fin)) / 30) * 30 + 30; // de la place pour lâcher après la fin
  const pos = disposer(L);
  const axe = [];
  for (let t = t0; t < t1; t += 30) axe.push(`<span class="eg-heure${t % 60 ? " demi" : ""}" style="--d:${t}">${t % 60 ? "" : `${Math.floor(t / 60)} h`}</span>`);
  const cols = o.jours.map((j) => `<div class="eg-col" data-jour="${j}">
      <div class="eg-zone-hors" style="--d:${t0};--f:${h.debut}"></div><div class="eg-zone-hors" style="--d:${h.fin};--f:${t1}"></div>
      <div class="eg-limite" style="--d:${h.fin}"><span>${o.horaires.fin}</span></div>
      ${L.filter((s) => s.jour === j).map((s) => bulle(s, pos.get(s.id), h, o)).join("")}
    </div>`).join("");
  const z = o.zoom || 1;
  return `<div class="eg${moinsAnim() ? " eg-calme" : ""}${o.lecture ? " eg-lecture" : ""}${o.edition ? " eg-edition" : ""}${z > 1 ? " eg-grand" : ""}" style="--t0:${t0};--t1:${t1};--n:${o.jours.length};--zoom:${z}" data-hdebut="${h.debut}" data-hfin="${h.fin}" data-zoom="${z}">
    <div class="eg-defil"><div class="eg-int">
      <div class="eg-tete"><span class="eg-coin"></span>${o.jours.map((j) => `<div class="eg-jt"><b><span class="pc-seul">${o.entete ? o.entete(j) : j}</span><span class="tel-seul">${o.entete ? o.entete(j, true) : j.slice(0, 3)}</span></b>${!outils(o) ? "" : `<button type="button" class="ghost small eg-plus" data-add="${j}" title="Ajouter un créneau le ${j.toLowerCase()}" aria-label="Ajouter un créneau le ${j.toLowerCase()}">${o.picto("plus")}</button>`}</div>`).join("")}</div>
      <div class="eg-corps"><div class="eg-axe">${axe.join("")}</div>${cols}</div>
    </div></div>
  </div>`;
}
function bulle(s, p = { k: 0, n: 1 }, h, o) {
  const d = (s.fin - s.debut) * (o.zoom || 1); // agrandie, une bulle courte a la place d'une plus longue
  // Vue détaillée : la grille est plus haute, une bulle de 15 min a déjà la place de deux lignes.
  const taille = o.lecture ? (d < 15 ? " eg-mini" : d < 25 ? " eg-court" : "") : d < 20 ? " eg-mini" : d < 35 ? " eg-court" : "";
  return `<div class="eg-b${taille}${!o.lecture && horsJournee(s, h) ? " hors" : ""}${estAncre(s) ? " ancre" : ""}${o.selection === s.id ? " sel" : ""}" role="button" tabindex="0" data-id="${s.id}"
    style="--d:${s.debut};--f:${s.fin};--k:${p.k};--n:${p.n};--c:${o.couleur(s)}" aria-label="${o.esc(`${s.discipline || "Créneau"} ${min2hm(s.debut)} à ${min2hm(s.fin)}`)}">
    <span class="eg-h">${min2hm(s.debut)}–${min2hm(s.fin)} · ${dureeTxt(s.fin - s.debut)}</span>${o.contenu({ ...s, debut: min2hm(s.debut), fin: min2hm(s.fin) })}
    ${outils(o) && !s.ferie ? `<span class="eg-poignee" title="Glisser pour changer la durée"></span>` : ""}
  </div>`;
}

// ---------- gestes ----------
// o = { slots (format app), modifier(id), dupliquer(id), supprimer(id), ajouter(jour, debut), valider(liste en minutes, op),
//       selection: () => id, choisir(id|null), barre(id) → HTML de la barre d'actions,
//       ouvrir(id) (facultatif : un toucher ouvre au lieu de choisir), echange (lâcher sur un cours = échanger les places) }
export function brancherGrille(root, o) {
  const eg = root.querySelector(".eg");
  if (!eg) return () => {};
  const defil = eg.querySelector(".eg-defil");
  const H = { debut: +eg.dataset.hdebut, fin: +eg.dataset.hfin };
  const base = enMinutes(o.slots), posBase = disposer(base);
  const ppm = () => parseFloat(getComputedStyle(eg).getPropertyValue("--ppm")) || 1.5;
  const t0 = () => parseFloat(getComputedStyle(eg).getPropertyValue("--t0"));
  const colDe = (jour) => eg.querySelector(`.eg-col[data-jour="${jour}"]`);
  const bulleDe = (id) => eg.querySelector(`.eg-b[data-id="${CSS.escape(id)}"]`);
  const t1 = () => parseFloat(getComputedStyle(eg).getPropertyValue("--t1"));
  // Temps sous un y d'écran, borné à la grille : lâcher sous la colonne ne l'envoie pas au milieu de la nuit.
  const tempsA = (col, y) => Math.min(t1(), Math.max(t0(), t0() + (y - col.getBoundingClientRect().top) / ppm()));
  const colSous = (x) => [...eg.querySelectorAll(".eg-col")].find((c) => { const r = c.getBoundingClientRect(); return x >= r.left && x < r.right; });

  // Montre une liste (en minutes) : les bulles glissent vers leur nouvelle place.
  const montrer = (L, op = null) => {
    const pos = disposer(L);
    const ids = new Set(L.map((s) => s.id));
    for (const el of eg.querySelectorAll(".eg-b")) {
      const id = el.dataset.id;
      el.classList.toggle("eg-remplace", !ids.has(id));
      const s = L.find((x) => x.id === id);
      if (!s) continue;
      const col = colDe(s.jour);
      if (col && el.parentElement !== col) col.appendChild(el);
      majBulle(el, s, pos.get(id));
    }
    // copie : une bulle provisoire
    const c = L.find((s) => s.id === NOUVEAU);
    let fant = eg.querySelector(".eg-b.eg-copie");
    if (c) {
      if (!fant) { fant = bulleDe(op.id).cloneNode(true); fant.classList.add("eg-copie", "eg-place"); fant.classList.remove("sel", "eg-parti"); fant.dataset.id = NOUVEAU; fant.querySelector(".eg-barre")?.remove(); }
      const col = colDe(c.jour); if (col && fant.parentElement !== col) col.appendChild(fant);
      majBulle(fant, c, pos.get(NOUVEAU));
    } else fant?.remove();
    const n = L.filter((s) => horsJournee(s, H)).length;
    eg.classList.toggle("eg-a-hors", n > 0);
  };
  const majBulle = (el, s, p = { k: 0, n: 1 }) => {
    el.style.setProperty("--d", s.debut); el.style.setProperty("--f", s.fin);
    el.style.setProperty("--k", p.k); el.style.setProperty("--n", p.n);
    const d = s.fin - s.debut, dz = d * (+eg.dataset.zoom || 1), lect = eg.classList.contains("eg-lecture");
    el.classList.toggle("eg-mini", lect ? dz < 15 : dz < 20); el.classList.toggle("eg-court", lect ? dz >= 15 && dz < 25 : dz >= 20 && dz < 35);
    if (!lect) el.classList.toggle("hors", horsJournee(s, H));
    const t = el.querySelector(".eg-h"); if (t) t.textContent = `${min2hm(s.debut)}–${min2hm(s.fin)} · ${dureeTxt(d)}`;
  };

  // Barre d'actions de la bulle choisie.
  const choisir = (id) => {
    eg.querySelectorAll(".eg-b.sel").forEach((b) => { b.classList.remove("sel"); b.querySelector(".eg-barre")?.remove(); });
    o.choisir(id);
    const b = id && bulleDe(id);
    if (!b) return;
    b.classList.add("sel");
    b.insertAdjacentHTML("beforeend", o.barre(id));
    // Pas de place sous la bulle (fin de journée) : la barre passe au-dessus.
    const barre = b.querySelector(".eg-barre"), col = b.closest(".eg-col");
    if (barre && col && barre.getBoundingClientRect().bottom > col.getBoundingClientRect().bottom) barre.classList.add("dessus");
  };

  let g = null, rafDefil = 0;
  const finir = () => {
    if (g) { clearTimeout(g.minuteur); g.fant?.remove(); g.el.classList.remove("eg-pret", "eg-parti", "eg-place", "eg-tire"); }
    g = null;
    cancelAnimationFrame(rafDefil); rafDefil = 0;
    eg.classList.remove("eg-geste", "eg-copie-on");
    document.documentElement.classList.remove("glisse-actif");
    window.removeEventListener("pointermove", bouge);
    window.removeEventListener("pointerup", lache);
    window.removeEventListener("pointercancel", annuler);
    window.removeEventListener("keydown", clavierGeste);
    window.removeEventListener("keyup", clavierGeste);
    window.removeEventListener("blur", annuler);
  };
  const annuler = () => { if (g?.lance) montrer(base); finir(); };
  const avaleClic = () => {
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
    window.addEventListener("click", stop, true);
    setTimeout(() => window.removeEventListener("click", stop, true), 150);
  };

  const lancer = () => {
    g.lance = true;
    document.documentElement.classList.add("glisse-actif");
    eg.classList.add("eg-geste");
    getSelection?.()?.removeAllRanges();
    if (g.mode === "duree") { g.el.classList.add("eg-tire"); return; }
    const r = g.el.getBoundingClientRect();
    const f = g.el.cloneNode(true);
    f.querySelector(".eg-barre")?.remove();
    f.classList.remove("sel", "eg-pret");
    f.classList.add("eg-fantome"); f.setAttribute("aria-hidden", "true"); f.setAttribute("data-mv-ignore", "");
    f.style.width = r.width + "px"; f.style.height = r.height + "px";
    g.ox = g.x0 - r.left; g.oy = g.y0 - r.top;
    document.body.appendChild(f); g.fant = f;
    try { eg.setPointerCapture(g.id); } catch {} // le lâcher arrive même hors de la fenêtre
    g.el.classList.add("eg-place");
    if (!moinsAnim() && f.animate) f.animate([{ transform: `translate(${r.left}px,${r.top}px)` }, { transform: `translate(${r.left}px,${r.top}px) rotate(-2deg) scale(1.05)` }], { duration: D.rapide, easing: EASE.ressort });
  };
  const calculer = () => {
    if (g.mode === "duree") {
      const col = colDe(g.s.jour);
      g.op = { type: "duree", id: g.s.id, fin: tempsA(col, g.y - g.dy) };
      g.res = appliquer(base, g.op);
    } else {
      const col = colSous(g.x);
      if (!col) { g.op = null; g.res = base; }
      else {
        const t = tempsA(col, g.y), haut = tempsA(col, g.y - g.oy);
        // Sous le doigt : le cours tel qu'il était avant le geste (les bulles poussées ne comptent pas),
        // deux niveaux en parallèle se départagent par la position dans la colonne.
        const r = col.getBoundingClientRect(), fx = (g.x - r.left) / r.width;
        const sousS = base.filter((s) => s.jour === col.dataset.jour && s.id !== g.s.id && s.debut <= t && t < s.fin)
          .find((s) => { const p = posBase.get(s.id) ?? { k: 0, n: 1 }; return fx >= p.k / p.n && fx < (p.k + 1) / p.n; });
        const sous = sousS?.id ?? null;
        g.op = cibleDepot(base, { id: g.s.id, jour: col.dataset.jour, t, haut, copie: g.copie, sous, echange: !!o.echange });
        g.res = appliquer(base, g.op);
      }
    }
    montrer(g.res, g.op);
    eg.classList.toggle("eg-copie-on", !!g.copie);
  };
  const placerFantome = () => { if (g.fant) g.fant.style.transform = `translate(${g.x - g.ox}px, ${g.y - g.oy}px) rotate(-2deg) scale(1.05)`; };
  const defiler = () => {
    rafDefil = 0;
    if (!g?.lance) return;
    let bouge = false;
    const vh = window.innerHeight, v = g.y < BORD ? -(BORD - g.y) / 3 : g.y > vh - BORD ? (g.y - (vh - BORD)) / 3 : 0;
    if (v) { window.scrollBy(0, v); bouge = true; }
    const r = defil.getBoundingClientRect();
    const hx = g.x < r.left + BORD ? -(r.left + BORD - g.x) / 3 : g.x > r.right - BORD ? (g.x - (r.right - BORD)) / 3 : 0;
    if (hx && defil.scrollWidth > defil.clientWidth) { defil.scrollLeft += hx; bouge = true; }
    if (bouge) { calculer(); rafDefil = requestAnimationFrame(defiler); }
  };
  const bouge = (e) => {
    if (!g || e.pointerId !== g.id) return;
    // v0.257 : le bouton a été relâché sans que la page le voie (hors de la fenêtre, Alt qui ouvre le menu du navigateur…) :
    // la bulle se pose là où elle était, au lieu de suivre la souris jusqu'au clic suivant.
    if (e.pointerType === "mouse" && !(e.buttons & 1)) return g.lance ? lache(e) : finir();
    g.x = e.clientX; g.y = e.clientY;
    if (!g.lance) {
      const loin = Math.hypot(g.x - g.x0, g.y - g.y0) > (e.pointerType === "mouse" ? 5 : 9);
      if (!loin) return;
      if (g.attente) { finir(); return; } // le doigt a bougé avant l'appui long : la page défile
      lancer();
    }
    e.preventDefault();
    g.copie = g.mode !== "duree" && (e.altKey || e.ctrlKey || e.metaKey);
    placerFantome();
    if (!g.raf) g.raf = requestAnimationFrame(() => { if (g) { g.raf = 0; calculer(); } });
    if (!rafDefil) rafDefil = requestAnimationFrame(defiler);
  };
  const clavierGeste = (e) => {
    if (!g) return;
    if (e.key === "Escape") return annuler();
    if (g.lance && g.mode !== "duree" && ["Alt", "Control", "Meta"].includes(e.key)) { e.preventDefault(); g.copie = e.type === "keydown"; calculer(); }
  };
  const lache = (e) => {
    if (!g || e.pointerId !== g.id) return;
    if (!g.lance) {
      const { s, mode } = g; finir();
      if (mode === "duree") return;
      // simple toucher : choisir la bulle ; une bulle déjà choisie s'ouvre
      if (o.ouvrir) return o.ouvrir(s.id);
      if (o.selection() === s.id) return o.modifier(s.id);
      return choisir(s.id);
    }
    if (g.raf) { cancelAnimationFrame(g.raf); g.raf = 0; calculer(); }
    const { op, res, fant, el } = g;
    g.fant = null;
    avaleClic();
    // Le fantôme se pose à la place calculée, puis l'app enregistre et redessine.
    const cible = op && (op.type === "copier" ? eg.querySelector(".eg-b.eg-copie") : el);
    const fin = () => { finir(); if (op && changement(base, res)) o.valider(res, op); else montrer(base); };
    if (fant && cible && !moinsAnim() && fant.animate) {
      const r = cible.getBoundingClientRect();
      const a = fant.animate([{ transform: fant.style.transform, opacity: 1 }, { transform: `translate(${r.left}px,${r.top}px)`, opacity: .4, width: r.width + "px", height: r.height + "px" }], { duration: D.rapide, easing: EASE.sortie, fill: "forwards" });
      a.onfinish = a.oncancel = () => { fant.remove(); fin(); };
    } else { fant?.remove(); fin(); }
  };

  const appui = (e) => {
    if (g || !e.isPrimary || e.button > 0) return;
    if (e.target.closest(".eg-barre")) return;
    const el = e.target.closest(".eg-b");
    if (!el || el.classList.contains("eg-copie") || el.classList.contains("eg-ferie")) return;
    const s = base.find((x) => x.id === el.dataset.id); if (!s) return;
    const mode = e.target.closest(".eg-poignee") ? "duree" : "deplacer";
    g = { id: e.pointerId, el, s, mode, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, lance: false, attente: false };
    if (e.pointerType === "touch" && mode !== "duree") {
      g.attente = true;
      g.minuteur = setTimeout(() => { if (!g) return; g.attente = false; el.classList.add("eg-pret"); navigator.vibrate?.(15); }, APPUI_LONG);
    }
    if (mode === "duree") { e.preventDefault(); g.dy = e.clientY - el.getBoundingClientRect().bottom; } // la fin suit le bas de la bulle, pas le doigt
    window.addEventListener("pointermove", bouge, { passive: false });
    window.addEventListener("pointerup", lache);
    window.addEventListener("pointercancel", annuler);
    window.addEventListener("keydown", clavierGeste);
    window.addEventListener("keyup", clavierGeste);
    window.addEventListener("blur", annuler);
  };
  const touche = (e) => { if (g && (g.lance || !g.attente)) e.preventDefault(); };
  const menu = (e) => { if (e.target.closest?.(".eg-b")) e.preventDefault(); };

  // Clic dans un vide : nouveau créneau à cette heure. Barre d'actions. Double-clic : modifier.
  const clic = (e) => {
    const a = e.target.closest("[data-egact]");
    if (a) { const id = o.selection(); if (!id) return; e.stopPropagation(); return o[a.dataset.egact](id); }
    if (e.target.closest(".eg-b")) return;
    const col = e.target.closest(".eg-col");
    if (o.selection()) return choisir(null);
    if (col) o.ajouter(col.dataset.jour, Math.max(0, Math.floor(tempsA(col, e.clientY) / 15) * 15));
  };
  const dbl = (e) => { const b = e.target.closest(".eg-b"); if (b && !o.ouvrir && !b.classList.contains("eg-copie")) o.modifier(b.dataset.id); };
  // Clavier : Entrée choisit puis ouvre, flèches haut/bas décalent de 5 min (en poussant), Suppr supprime.
  const clavier = (e) => {
    const b = e.target.closest?.(".eg-b"); if (!b || e.target.closest(".eg-barre") || b.classList.contains("eg-ferie")) return;
    const id = b.dataset.id, s = base.find((x) => x.id === id); if (!s) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return o.ouvrir ? o.ouvrir(id) : o.selection() === id ? o.modifier(id) : choisir(id); }
    if (e.key === "Delete" || e.key === "Backspace") { if (!o.supprimer) return; e.preventDefault(); return o.supprimer(id); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const op = e.shiftKey ? { type: "duree", id, fin: s.fin + (e.key === "ArrowDown" ? PAS : -PAS) } : { type: "deplacer", id, jour: s.jour, debut: Math.max(0, s.debut + (e.key === "ArrowDown" ? PAS : -PAS)) };
      const res = appliquer(base, op);
      if (changement(base, res)) o.valider(res, op, { focus: id });
    }
  };
  const ailleurs = (e) => { if (o.selection() && !eg.contains(e.target) && !e.target.closest(".modal, .eg-annul")) choisir(null); };

  eg.addEventListener("pointerdown", appui);
  eg.addEventListener("touchmove", touche, { passive: false });
  eg.addEventListener("contextmenu", menu);
  eg.addEventListener("dragstart", (e) => e.preventDefault());
  eg.addEventListener("click", clic);
  eg.addEventListener("dblclick", dbl);
  eg.addEventListener("keydown", clavier);
  document.addEventListener("pointerdown", ailleurs, true);
  if (o.selection()) choisir(o.selection());
  return () => { finir(); document.removeEventListener("pointerdown", ailleurs, true); };
}

const changement = (a, b) => a.length !== b.length || b.some((s) => { const x = a.find((y) => y.id === s.id); return !x || x.jour !== s.jour || x.debut !== s.debut || x.fin !== s.fin; });
