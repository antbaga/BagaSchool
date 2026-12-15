// Encre du tableau : écrire et dessiner au stylet de TBI, au doigt ou à la souris.
// Partagée par le cahier au tableau, l'ardoise et l'annotation par-dessus les outils.
//
// - Tracé lissé (les TBI tremblent un peu) et sensible à la pression quand le stylet la donne.
// - Stylo, surligneur (redressé s'il est presque droit), trait à la règle (souligner, barrer),
//   entourer, encadrer, flèche, texte tapé (plusieurs écritures, taille, gras), gomme qui efface un trait entier.
// - Tout est vectoriel, en « unités de page » (largeur = 1000) : rien ne bave à l'agrandissement
//   et un dessin fait sur l'ordinateur garde ses proportions au tableau.
// - Annuler / rétablir (aussi Ctrl+Z / Ctrl+Y).
import { picto } from "./pictos.js";

export const COULEURS = [["#1f2a44", "Noir"], ["#2448b8", "Bleu"], ["#d0342c", "Rouge"], ["#1f8a4c", "Vert"], ["#f29a12", "Orange"], ["#8a3fd1", "Violet"], ["#ffffff", "Blanc"]];
export const SURLIGNEURS = [["#ffe14d", "Jaune"], ["#7ee08a", "Vert"], ["#ff9ec7", "Rose"], ["#7cc8ff", "Bleu"], ["#ffb35c", "Orange"], ["#d6b8ff", "Violet"]];
const EPAISSEURS = [["Fin", 2.5], ["Moyen", 4.5], ["Épais", 8], ["Très épais", 14]];
export const POLICES = [
  ["cursive", "Cursive", '"Marelle", cursive'],
  ["script", "Script", '"Andika", "Nunito", sans-serif'],
  ["capitales", "CAPITALES", '"Andika", "Nunito", sans-serif'],
  ["arrondie", "Arrondie", '"Nunito", sans-serif'],
];
const TAILLES_TEXTE = [["Petite", 26], ["Moyenne", 38], ["Grande", 56], ["Très grande", 80]];
const FORMES = [["trait", picto("ruler"), "Trait à la règle (souligner, barrer)"], ["ellipse", picto("circle"), "Entourer"], ["rect", "▭", "Encadrer"], ["fleche", picto("arrow-right"), "Flèche"]];
const REF = 1000;

const r1 = (v) => Math.round(v * 10) / 10;
const escE = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// HTML tapé : on ne garde que la mise en forme utile (gras, souligné, barré, couleur, surligné).
const BALISES = new Set(["B", "STRONG", "I", "EM", "U", "S", "STRIKE", "SPAN", "FONT", "BR", "DIV", "P"]);
const STYLES = ["color", "background-color", "font-weight", "font-style", "text-decoration-line", "text-decoration"];
const FAMILLES = ["Marelle", "Playwrite FR Trad", "Andika", "Nunito", "Patrick Hand", "Atkinson Hyperlegible", "Lexend", "OpenDyslexic", "Comic Neue", "Fredoka", "Playpen Sans", "Lato", "Arial", "Verdana", "Times New Roman"]; // Playwrite : textes écrits avant la v0.108
export function nettoyerHTML(html) {
  const tpl = document.createElement("template"); tpl.innerHTML = String(html ?? "");
  const propre = (n) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) continue;
      if (c.nodeType !== 1 || !BALISES.has(c.tagName)) { if (c.nodeType === 1) { propre(c); c.replaceWith(...c.childNodes); } else c.remove(); continue; }
      const garde = STYLES.map((k) => [k, c.style?.getPropertyValue(k)]).filter(([, v]) => v && !/url|expression/i.test(v));
      // écriture et taille choisies pour une partie du texte (cahier) : seulement nos polices, tailles en em
      const ff = c.style?.getPropertyValue("font-family"), fs = c.style?.getPropertyValue("font-size");
      if (ff && FAMILLES.some((f) => ff.replace(/["']/g, "").startsWith(f))) garde.push(["font-family", ff]);
      if (fs && /^\d(\.\d+)?em$/.test(fs)) garde.push(["font-size", fs]);
      const couleur = c.tagName === "FONT" ? c.getAttribute("color") : null;
      for (const a of [...c.attributes]) c.removeAttribute(a.name);
      garde.forEach(([k, v]) => c.style.setProperty(k, v));
      if (couleur && /^#?[\w]+$/.test(couleur)) c.style.color = couleur;
      propre(c);
    }
  };
  propre(tpl.content);
  return tpl.innerHTML;
}

// ---------- géométrie ----------
const dSeg = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
function toucheObjet(o, x, y, tol) {
  if (o.k === "s") { const p = o.p; if (p.length === 1) return Math.hypot(x - p[0][0], y - p[0][1]) < tol + o.w; for (let i = 1; i < p.length; i++) if (dSeg(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) < tol + o.w / 2) return true; return false; }
  const [x1, y1, x2, y2] = o.p;
  if (o.k === "l" || o.k === "f") return dSeg(x, y, x1, y1, x2, y2) < tol + o.w / 2;
  if (o.k === "r") { const a = [[x1, y1, x2, y1], [x2, y1, x2, y2], [x2, y2, x1, y2], [x1, y2, x1, y1]]; return a.some((s) => dSeg(x, y, ...s) < tol + o.w / 2); }
  if (o.k === "e") { const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, rx = Math.abs(x2 - x1) / 2 || 1, ry = Math.abs(y2 - y1) / 2 || 1; const q = Math.hypot((x - cx) / rx, (y - cy) / ry); return Math.abs(q - 1) * Math.min(rx, ry) < tol + o.w / 2; }
  return false;
}
// Trait à la règle : on aimante à l'horizontale, à la verticale et à 45°.
function aimanter(x1, y1, x2, y2) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
  const pas = Math.PI / 4, b = Math.round(a / pas) * pas;
  return Math.abs(a - b) < 0.09 ? [x1, y1, x1 + L * Math.cos(b), y1 + L * Math.sin(b)] : [x1, y1, x2, y2];
}
// Un trait de surligneur presque droit devient droit (pour surligner une ligne de texte).
function presqueDroit(p) {
  if (p.length < 3) return null;
  const a = p[0], b = p[p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 40) return null;
  const ecart = Math.max(...p.map((q) => dSeg(q[0], q[1], a[0], a[1], b[0], b[1])));
  return ecart < Math.max(6, L * 0.06) ? aimanter(a[0], a[1], b[0], b[1]) : null;
}

// ---------- dessin ----------
function tracer(g, o, u) {
  g.save();
  g.strokeStyle = g.fillStyle = o.c; g.lineCap = g.lineJoin = "round";
  if (o.hl) { g.globalAlpha = 0.38; g.globalCompositeOperation = "multiply"; g.lineCap = "butt"; g.lineJoin = "round"; }
  const W = o.w * u;
  if (o.k === "s") {
    const p = o.p.map((q) => [q[0] * u, q[1] * u, q[2] ?? 1]);
    if (p.length === 1) { g.beginPath(); g.arc(p[0][0], p[0][1], W * p[0][2] / 2, 0, 7); g.fill(); g.restore(); return; }
    if (!p.some((q) => q[2] !== p[0][2])) {
      g.lineWidth = W * p[0][2]; g.beginPath(); g.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      g.lineTo(p[p.length - 1][0], p[p.length - 1][1]); g.stroke();
    } else {
      // épaisseur variable (pression) : un petit morceau de courbe par point
      let mx = p[0][0], my = p[0][1];
      for (let i = 1; i < p.length; i++) {
        const nx = i < p.length - 1 ? (p[i][0] + p[i + 1][0]) / 2 : p[i][0], ny = i < p.length - 1 ? (p[i][1] + p[i + 1][1]) / 2 : p[i][1];
        g.lineWidth = W * (p[i - 1][2] + p[i][2]) / 2;
        g.beginPath(); g.moveTo(mx, my); g.quadraticCurveTo(p[i][0], p[i][1], nx, ny); g.stroke(); mx = nx; my = ny;
      }
    }
  } else {
    const [x1, y1, x2, y2] = o.p.map((v) => v * u);
    g.lineWidth = W; g.beginPath();
    if (o.k === "l") { g.moveTo(x1, y1); g.lineTo(x2, y2); }
    if (o.k === "r") { const R = Math.min(W * 1.5, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2); g.roundRect ? g.roundRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1), R) : g.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); }
    if (o.k === "e") g.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) / 2 || 0.5, Math.abs(y2 - y1) / 2 || 0.5, 0, 0, 7);
    if (o.k === "f") {
      const a = Math.atan2(y2 - y1, x2 - x1), t = Math.max(W * 3.2, 14);
      g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * t * 0.6, y2 - Math.sin(a) * t * 0.6); g.stroke();
      g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - t * Math.cos(a - 0.45), y2 - t * Math.sin(a - 0.45)); g.lineTo(x2 - t * Math.cos(a + 0.45), y2 - t * Math.sin(a + 0.45)); g.closePath(); g.fill();
    }
    g.stroke();
  }
  g.restore();
}

// ---------- la surface d'encre ----------
// hote : élément positionné (relative/absolute) que l'encre recouvre entièrement.
export function creerEncre(hote, { onChange, ecouterClavier = true } = {}) {
  const el = document.createElement("div");
  el.className = "encre";
  el.innerHTML = `<canvas class="encre-base"></canvas><canvas class="encre-vive"></canvas><div class="encre-textes"></div>`;
  hote.appendChild(el);
  const [base, vive] = el.querySelectorAll("canvas"), textes = el.querySelector(".encre-textes");
  const gb = base.getContext("2d"), gv = vive.getContext("2d");
  const reg = { outil: "stylo", forme: "trait", couleur: COULEURS[1][0], surligneur: SURLIGNEURS[0][0], ep: 1, police: "cursive", tt: 1, gras: false };
  let objets = [], histo = [], refaire = [], u = 1, encours = null, actif = true;
  const ecouteurs = new Set();
  const changer = () => { onChange?.(); ecouteurs.forEach((f) => f()); };

  const adapter = () => {
    const r = el.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    u = (r.width || 1) / REF;
    for (const [cv, g] of [[base, gb], [vive, gv]]) { cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr)); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    redessiner();
  };
  const ro = new ResizeObserver(adapter); ro.observe(el);

  const redessiner = () => {
    gb.clearRect(0, 0, base.width, base.height);
    for (const o of objets) if (o.k !== "t") tracer(gb, o, u);
    placerTextes();
  };
  const dessinerVif = () => { gv.clearRect(0, 0, vive.width, vive.height); if (encours?.o) tracer(gv, encours.o, u); };

  // ----- textes tapés : des blocs modifiables posés sur la page -----
  const police = (k) => POLICES.find((p) => p[0] === k) ?? POLICES[0];
  const blocTexte = (o) => {
    let b = textes.querySelector(`[data-id="${o.id}"]`);
    if (!b) {
      b = document.createElement("div"); b.className = "encre-texte"; b.dataset.id = o.id; b.spellcheck = false;
      b.innerHTML = nettoyerHTML(o.html);
      b.addEventListener("input", () => { o.html = nettoyerHTML(b.innerHTML); changer(); });
      b.addEventListener("blur", () => { if (!b.textContent.trim() && objets.includes(o)) { objets = objets.filter((x) => x !== o); histo = histo.filter((h) => h.add !== o); b.remove(); changer(); } });
      textes.appendChild(b);
    }
    Object.assign(b.style, { left: o.x * u + "px", top: o.y * u + "px", fontSize: o.z * u + "px", color: o.c, fontFamily: police(o.f)[2], fontWeight: o.b ? "800" : "", textTransform: o.f === "capitales" ? "uppercase" : "", maxWidth: Math.max(80, (REF - o.x - 10) * u) + "px" });
    b.contentEditable = actif && reg.outil === "texte" ? "true" : "false";
    return b;
  };
  const placerTextes = () => {
    const ids = new Set(objets.filter((o) => o.k === "t").map((o) => o.id));
    textes.querySelectorAll(".encre-texte").forEach((b) => { if (!ids.has(b.dataset.id)) b.remove(); });
    objets.filter((o) => o.k === "t").forEach(blocTexte);
  };

  const ajouter = (o) => { objets.push(o); histo.push({ add: o }); refaire = []; if (o.k === "t") blocTexte(o); else tracer(gb, o, u); changer(); };
  const supprimer = (liste) => { if (!liste.length) return; objets = objets.filter((o) => !liste.includes(o)); histo.push({ del: liste }); refaire = []; redessiner(); changer(); };

  const pt = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / u, (e.clientY - r.top) / u]; };
  const pression = (e) => (e.pointerType === "pen" && e.pressure > 0 && e.pressure !== 0.5 ? r1(Math.min(1.6, 0.35 + e.pressure * 1.3) * 10) / 10 : null);

  const effacerA = (x, y) => {
    const tol = 10 / u, r = el.getBoundingClientRect();
    const touches = objets.filter((o) => {
      if (o.k !== "t") return toucheObjet(o, x, y, tol);
      const b = textes.querySelector(`[data-id="${o.id}"]`)?.getBoundingClientRect();
      return b && x * u + r.left >= b.left && x * u + r.left <= b.right && y * u + r.top >= b.top && y * u + r.top <= b.bottom;
    });
    supprimer(touches);
  };

  const poser = (e) => {
    if (!actif || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (reg.outil === "texte") {
      if (e.target.closest(".encre-texte")) return; // on modifie le texte touché
      e.preventDefault();
      const ouvert = document.activeElement?.closest?.(".encre-texte");
      if (ouvert && el.contains(ouvert)) { ouvert.blur(); return; } // toucher à côté termine le texte en cours
      const [x, y] = pt(e), z = TAILLES_TEXTE[reg.tt][1];
      const o = { k: "t", id: Math.random().toString(36).slice(2, 9), x: r1(x), y: r1(y - z * 0.6), z, c: reg.couleur, f: reg.police, b: reg.gras, html: "" };
      ajouter(o); setTimeout(() => blocTexte(o).focus(), 0);
      return;
    }
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch {}
    const [x, y] = pt(e);
    if (reg.outil === "gomme") { encours = { id: e.pointerId, gomme: true }; effacerA(x, y); return; }
    const w = EPAISSEURS[reg.ep][1];
    if (reg.outil === "stylo" || reg.outil === "surligneur") {
      const hl = reg.outil === "surligneur", pr = pression(e);
      const o = { k: "s", c: hl ? reg.surligneur : reg.couleur, w: hl ? w * 4 + 8 : w, p: [pr ? [r1(x), r1(y), pr] : [r1(x), r1(y)]] };
      if (hl) o.hl = 1;
      // Lissage : les stylets de TBI (infrarouge, caméra) tremblent ; la souris n'en a pas besoin.
      const k = e.pointerType === "mouse" ? 1 : e.pointerType === "pen" ? 0.55 : 0.4;
      encours = { id: e.pointerId, o, lisse: [x, y], k };
    } else {
      const k = { trait: "l", ellipse: "e", rect: "r", fleche: "f" }[reg.forme];
      encours = { id: e.pointerId, o: { k, c: reg.couleur, w, p: [r1(x), r1(y), r1(x), r1(y)] }, x0: x, y0: y };
    }
    dessinerVif();
  };
  const bouger = (e) => {
    if (!encours || e.pointerId !== encours.id) return;
    if (e.pointerType === "mouse" && e.buttons === 0) return lever(e);
    const evs = e.getCoalescedEvents?.() ?? [e];
    if (encours.gomme) { for (const ev of evs) effacerA(...pt(ev)); return; }
    const o = encours.o;
    if (o.k === "s") {
      for (const ev of evs) {
        const [x, y] = pt(ev), L = encours.lisse;
        L[0] += (x - L[0]) * encours.k; L[1] += (y - L[1]) * encours.k;
        const der = o.p[o.p.length - 1];
        if (Math.hypot(L[0] - der[0], L[1] - der[1]) * u < 1.5) continue;
        const pr = pression(ev);
        o.p.push(pr ? [r1(L[0]), r1(L[1]), pr] : [r1(L[0]), r1(L[1])]);
      }
    } else {
      const [x, y] = pt(e);
      o.p = (o.k === "l" || o.k === "f" ? aimanter(encours.x0, encours.y0, x, y) : [encours.x0, encours.y0, x, y]).map(r1);
    }
    dessinerVif();
  };
  const lever = (e) => {
    if (!encours || (e && e.pointerId !== encours.id && e.type !== "lostpointercapture")) return;
    const fini = encours; encours = null; gv.clearRect(0, 0, vive.width, vive.height);
    if (fini.gomme || !fini.o) return;
    const o = fini.o;
    if (o.k === "s") {
      if (e?.clientX != null && fini.k < 1) { const [x, y] = pt(e); const der = o.p[o.p.length - 1]; o.p.push([r1((x + der[0]) / 2), r1((y + der[1]) / 2), ...(der[2] ? [der[2]] : [])]); }
      if (o.hl) { const d = presqueDroit(o.p); if (d) { o.k = "l"; o.p = d.map(r1); } }
    } else {
      const [x1, y1, x2, y2] = o.p;
      if (Math.hypot(x2 - x1, y2 - y1) * u < 6) return; // simple appui : pas de forme minuscule
    }
    ajouter(o);
  };
  el.addEventListener("pointerdown", poser);
  el.addEventListener("pointermove", bouger);
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(ev, lever);

  const annuler = () => {
    const h = histo.pop(); if (!h) return;
    if (h.add) objets = objets.filter((o) => o !== h.add);
    if (h.del) objets.push(...h.del);
    refaire.push(h); redessiner(); changer();
  };
  const retablir = () => {
    const h = refaire.pop(); if (!h) return;
    if (h.add) objets.push(h.add);
    if (h.del) objets = objets.filter((o) => !h.del.includes(o));
    histo.push(h); redessiner(); changer();
  };
  const clavier = (e) => {
    if (!el.isConnected || !actif || e.target.closest?.("[contenteditable=true], input, textarea")) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? retablir() : annuler(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); retablir(); }
  };
  if (ecouterClavier) document.addEventListener("keydown", clavier);

  const api = {
    el, reg,
    regler(v) {
      Object.assign(reg, v);
      el.dataset.outil = reg.outil;
      // Le gras et l'écriture s'appliquent aussi au texte en cours de modification.
      const b = document.activeElement?.closest?.(".encre-texte"), o = b && objets.find((x) => x.id === b.dataset.id);
      if (o && ("gras" in v || "police" in v || "tt" in v || "couleur" in v)) {
        if ("gras" in v) o.b = reg.gras; if ("police" in v) o.f = reg.police; if ("tt" in v) o.z = TAILLES_TEXTE[reg.tt][1]; if ("couleur" in v) o.c = reg.couleur;
        blocTexte(o); changer();
      }
      placerTextes(); ecouteurs.forEach((f) => f());
    },
    annuler, retablir,
    // v0.253 : instruments du cahier (règle, équerre, compas) : un trait ajouté avec la couleur et l'épaisseur du stylo.
    ajouterTrace(o) { ajouter({ c: reg.couleur, w: EPAISSEURS[reg.ep][1], ...o }); },
    // v0.253 : deux doigts = zoom ; le trait commencé par le premier doigt est abandonné.
    interrompre() { encours = null; gv.clearRect(0, 0, vive.width, vive.height); },
    vider() { if (!objets.length) return; histo.push({ del: objets }); objets = []; refaire = []; redessiner(); changer(); },
    peutAnnuler: () => histo.length > 0, peutRetablir: () => refaire.length > 0, vide: () => !objets.length,
    donnees: () => ({ v: 1, o: objets.map((o) => ({ ...o })) }),
    charger(d) { objets = Array.isArray(d?.o) ? d.o.map((o) => ({ ...o })) : []; histo = []; refaire = []; textes.innerHTML = ""; redessiner(); ecouteurs.forEach((f) => f()); },
    activer(v) { actif = v; el.classList.toggle("inactif", !v); placerTextes(); },
    ecouter(f) { ecouteurs.add(f); return () => ecouteurs.delete(f); },
    detruire() { ro.disconnect(); document.removeEventListener("keydown", clavier); el.remove(); },
  };
  api.regler({});
  adapter();
  return api;
}

// ---------- la barre d'outils ----------
// Peu de boutons visibles : les choix secondaires (forme, couleur, épaisseur, écriture) s'ouvrent dans un petit panneau.
export function barreEncre(encre, { vertical = false, extra = "" } = {}) {
  const barre = document.createElement("div");
  barre.className = `encre-barre ${vertical ? "vert" : ""}`;
  barre.setAttribute("role", "toolbar"); barre.setAttribute("aria-label", "Écrire au tableau");
  let panneau = null;
  const R = encre.reg;
  const iconeForme = () => FORMES.find((f) => f[0] === R.forme)[1];
  const pastille = () => {
    if (R.outil === "surligneur") return `<span class="dot" style="background:${R.surligneur};width:26px;height:14px;border-radius:4px"></span>`;
    if (R.outil === "texte") return `<span class="encre-aa" style="color:${R.couleur};font-family:${POLICES.find((p) => p[0] === R.police)[2]};font-weight:${R.gras ? 900 : 500}">Aa</span>`;
    const s = 8 + R.ep * 5; return `<span class="dot" style="background:${R.couleur};width:${s}px;height:${s}px"></span>`;
  };
  const rendre = () => {
    barre.innerHTML = `
      ${extra}
      <button data-o="stylo" aria-label="Stylo" title="Stylo">${picto("pencil")}</button>
      <button data-o="surligneur" aria-label="Surligneur" title="Surligneur">${picto("highlighter")}</button>
      <button data-o="forme" data-p="formes" aria-label="Formes : ${FORMES.find((f) => f[0] === R.forme)[2]}" title="Souligner, barrer, entourer, encadrer, flèche"><span class="encre-forme">${iconeForme()}</span><i class="encre-plus">▾</i></button>
      <button data-o="texte" aria-label="Texte tapé" title="Écrire au clavier"><b class="encre-t">T</b></button>
      <button data-o="gomme" aria-label="Gomme (efface un trait entier)" title="Gomme : touche un trait pour l'effacer">${picto("eraser")}</button>
      <span class="encre-sep"></span>
      <button data-p="style" aria-label="Couleur, épaisseur, écriture" title="Couleur, épaisseur, écriture">${pastille()}<i class="encre-plus">▾</i></button>
      <span class="encre-sep"></span>
      <button data-a="annuler" aria-label="Annuler" title="Annuler (Ctrl+Z)" ${encre.peutAnnuler() ? "" : "disabled"}>↶</button>
      <button data-a="retablir" aria-label="Rétablir" title="Rétablir (Ctrl+Y)" ${encre.peutRetablir() ? "" : "disabled"}>↷</button>
      <button data-a="vider" aria-label="Tout effacer" title="Tout effacer" ${encre.vide() ? "disabled" : ""}>${picto("trash-2")}</button>`;
    barre.querySelectorAll("[data-o]").forEach((b) => b.classList.toggle("on", b.dataset.o === R.outil));
  };
  const contenuPanneau = (type) => {
    if (type === "formes") return `<div class="encre-p-titre">Formes</div>${FORMES.map(([k, ic, nom]) => `<button class="encre-ligne ${R.forme === k ? "on" : ""}" data-f="${k}"><span>${ic}</span>${nom}</button>`).join("")}`;
    const texte = R.outil === "texte", hl = R.outil === "surligneur";
    const coul = (hl ? SURLIGNEURS : COULEURS).map(([c, n]) => `<button class="encre-c ${(hl ? R.surligneur : R.couleur) === c ? "on" : ""}" data-c="${c}" aria-label="${n}"><span class="dot" style="background:${c}"></span></button>`).join("");
    return `<div class="encre-p-titre">Couleur</div><div class="encre-grille">${coul}</div>
      ${texte
        ? `<div class="encre-p-titre">Écriture</div><div class="encre-col">${POLICES.map(([k, nom, ff]) => `<button class="encre-ligne ${R.police === k ? "on" : ""}" data-pol="${k}" style="font-family:${ff}">${nom}</button>`).join("")}</div>
           <div class="encre-p-titre">Taille</div><div class="encre-grille">${TAILLES_TEXTE.map(([n, z], i) => `<button class="encre-c ${R.tt === i ? "on" : ""}" data-tt="${i}" aria-label="${n}" style="font-size:${12 + i * 5}px;font-weight:900">A</button>`).join("")}</div>
           <button class="encre-ligne ${R.gras ? "on" : ""}" data-gras="1"><b>G</b> Gras</button>`
        : `<div class="encre-p-titre">Épaisseur</div><div class="encre-grille">${EPAISSEURS.map(([n, w], i) => `<button class="encre-c ${R.ep === i ? "on" : ""}" data-ep="${i}" aria-label="${n}"><span class="dot" style="background:${hl ? R.surligneur : "#3b3355"};width:${6 + i * 6}px;height:${6 + i * 6}px"></span></button>`).join("")}</div>`}`;
  };
  const fermerPanneau = () => { panneau?.remove(); panneau = null; };
  const ouvrirPanneau = (type, depuis) => {
    if (panneau?.dataset.type === type) return fermerPanneau();
    fermerPanneau();
    panneau = document.createElement("div");
    panneau.className = "encre-panneau"; panneau.dataset.type = type;
    panneau.innerHTML = contenuPanneau(type);
    barre.appendChild(panneau);
    const rb = barre.getBoundingClientRect(), rd = depuis.getBoundingClientRect(), vertical = barre.classList.contains("vert");
    if (vertical) { panneau.style.left = rb.width + 6 + "px"; panneau.style.top = Math.max(0, rd.top - rb.top - 8) + "px"; }
    else { panneau.style.top = rb.height + 6 + "px"; panneau.style.left = Math.max(0, Math.min(rd.left - rb.left - 8, rb.width - 230)) + "px"; }
    // reste dans l'écran : bascule de l'autre côté de la barre, ou remonte
    const rp = panneau.getBoundingClientRect();
    if (vertical && rp.right > innerWidth - 4) panneau.style.left = -(rp.width + 6) + "px";
    if (!vertical && rp.bottom > innerHeight - 4) panneau.style.top = -(rp.height + 6) + "px";
    else if (rp.bottom > innerHeight - 4) panneau.style.top = parseFloat(panneau.style.top) - (rp.bottom - innerHeight + 8) + "px";
  };
  // Les choix réagissent dès qu'on pose le stylet (pas besoin d'un « clic » propre au TBI),
  // sans voler le curseur du texte en cours de frappe.
  barre.addEventListener("pointerdown", (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    e.preventDefault(); e.stopPropagation();
    const d = b.dataset;
    if (d.o === "forme") { const ouvert = panneau?.dataset.type === "formes"; fermerPanneau(); encre.regler({ outil: "forme" }); if (!ouvert) ouvrirPanneau("formes", barre.querySelector("[data-o=forme]")); }
    else if (d.o) { fermerPanneau(); encre.regler({ outil: d.o }); }
    if (d.p === "style") ouvrirPanneau("style", b);
    if (d.f) { encre.regler({ outil: "forme", forme: d.f }); fermerPanneau(); }
    if (d.c) encre.regler(R.outil === "surligneur" ? { surligneur: d.c } : { couleur: d.c });
    if (d.ep) encre.regler({ ep: +d.ep });
    if (d.pol) encre.regler({ police: d.pol });
    if (d.tt) encre.regler({ tt: +d.tt });
    if (d.gras) encre.regler({ gras: !R.gras });
    if (d.a === "annuler") encre.annuler();
    if (d.a === "retablir") encre.retablir();
    if (d.a === "vider" && confirm("Effacer tout ce qui est écrit ?")) encre.vider();
  });
  barre.addEventListener("click", (e) => { if (e.target.closest("button")) { e.preventDefault(); e.stopPropagation(); } }, true);
  const dehors = (e) => { if (panneau && !barre.contains(e.target)) fermerPanneau(); };
  document.addEventListener("pointerdown", dehors, true);
  const fin = encre.ecouter(() => { if (!panneau) rendre(); else { const t = panneau.dataset.type; rendre(); panneau = null; ouvrirPanneau(t, barre.querySelector(t === "formes" ? "[data-o=forme]" : "[data-p=style]")); } });
  rendre();
  barre.detruire = () => { fin(); document.removeEventListener("pointerdown", dehors, true); barre.remove(); };
  return barre;
}
