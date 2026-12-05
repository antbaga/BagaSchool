// Numération (v0.85) : matériel de numération (cubes, barres, plaques, gros cubes) dans le tableau
// milliers / centaines / dizaines / unités avec les échanges « dix contre un », tableau des nombres
// (cases à cacher, colorier, morceaux du tableau) et table de Pythagore (repérer, cacher, compléter).
// Même format que outils.js : { id, nom, icone, couleur, desc, niveaux, mount(el, ctx) -> cleanup }.
import { picto } from "./pictos.js";
import { glisser } from "./glisser.js";
import { moinsAnim, EASE, zoomDe } from "./anim.js";
import { niveauJeux, segNiveau, surNiveau } from "./niveau.js";

const hasard = (n) => Math.floor(Math.random() * n);
const entre = (a, b) => a + hasard(b - a + 1);
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const pl = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

// =====================================================================
// Matériel de numération
// =====================================================================
// Rangs : k = puissance de 10. Couleurs du matériel (et des colonnes du tableau).
const RANGS = [
  { k: 0, cle: "u", nom: "unité", noms: "Unités", lettre: "u", piece: "cube", pieces: "cubes", c: ["#53c27f", "#93e2ad", "#3a9a5f", "#2f7f4e"] },
  { k: 1, cle: "d", nom: "dizaine", noms: "Dizaines", lettre: "d", piece: "barre", pieces: "barres", c: ["#4f8ff0", "#93bdf8", "#3a6fc4", "#2d5aa3"] },
  { k: 2, cle: "c", nom: "centaine", noms: "Centaines", lettre: "c", piece: "plaque", pieces: "plaques", c: ["#f2705e", "#f8aa9d", "#c8513f", "#a54232"] },
  { k: 3, cle: "m", nom: "millier", noms: "Milliers", lettre: "m", piece: "gros cube", pieces: "gros cubes", c: ["#9a7cf2", "#c6b5fa", "#7658d0", "#5f45ab"] },
];
// Dimensions de chaque pièce (en cubes unités) et décalage de la profondeur (perspective cavalière).
const DIM = [[1, 1, 1], [1, 10, 1], [10, 10, 1], [10, 10, 10]];
const PROF = 0.36;

// Une pièce dessinée en perspective : face avant quadrillée, dessus clair, côté foncé.
function pieceSVG(k, cls = "") {
  const [w, h, d] = DIM[k], [base, haut, cote, trait] = RANGS[k].c;
  const o = d * PROF, W = w + o, H = h + o, sw = 0.05;
  const lignes = [];
  for (let i = 1; i < w; i++) lignes.push(`M${i} ${o}V${o + h}M${i} ${o}l${o} ${-o}`);
  for (let j = 1; j < h; j++) lignes.push(`M0 ${o + j}H${w}M${w} ${o + j}l${o} ${-o}`);
  for (let p = 1; p < d; p++) { const t = p * PROF; lignes.push(`M${t} ${o - t}h${w}M${w + t} ${o - t}v${h}`); }
  return `<svg class="num-svg ${cls}" viewBox="${-sw} ${-sw} ${W + 2 * sw} ${H + 2 * sw}" style="width:calc(var(--u) * ${W.toFixed(2)});height:calc(var(--u) * ${H.toFixed(2)})" aria-hidden="true">
    <path d="M0 ${o}l${o} ${-o}h${w}l${-o} ${o}z" fill="${haut}"/>
    <path d="M${w} ${o}l${o} ${-o}v${h}l${-o} ${o}z" fill="${cote}"/>
    <rect x="0" y="${o}" width="${w}" height="${h}" fill="${base}"/>
    <path d="M.08 ${o + h - 0.08}V${o + 0.08}H${w - 0.08}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".07"/>
    <path d="${lignes.join("")}" fill="none" stroke="${trait}" stroke-opacity=".55" stroke-width="${sw}"/>
    <path d="M0 ${o}l${o} ${-o}h${w}v${h}l${-o} ${o}H0z M0 ${o}H${w}l${o} ${-o}M${w} ${o}V${o + h}" fill="none" stroke="${trait}" stroke-width="${sw * 1.6}" stroke-linejoin="round"/>
  </svg>`;
}

// Place prise par une colonne (en cubes unités) selon le nombre de pièces : sert à répartir la largeur
// entre les colonnes et à calculer la taille d'un cube (--u) pour que tout tienne dans la zone.
function besoin(k, n) {
  const pad = 1.8;
  if (k === 0) { const g = Math.max(1, Math.ceil(n / 10)); return { w: g * 2.9 + (g - 1) * 0.9 + pad, h: 5 * 1.36 + 0.4 + pad }; }
  if (k === 1) { const g = Math.max(1, Math.ceil(n / 10)); return { w: Math.max(4.5, n * 1.76 + (g - 1) * 0.8) + pad, h: 10.4 + pad }; }
  const pas = k === 2 ? 0.6 : 1.3, taille = k === 2 ? 10.36 : 13.6, piles = Math.max(1, Math.ceil(n / 10));
  const largeurPile = (m) => taille + Math.max(0, m - 1) * pas;
  let w = 0; for (let p = 0; p < piles; p++) w += largeurPile(Math.min(10, n - p * 10)) + (p ? 1.2 : 0);
  return { w: Math.max(w, taille) + pad, h: largeurPile(Math.min(10, Math.max(1, n))) + pad };
}

function materiel(el) {
  const MAX = 39;
  let niv = niveauJeux(), mode = localStorage.getItem("bagaschool-num-mode") || "libre";
  let milliers = localStorage.getItem("bagaschool-num-m") === "1";
  let voirChiffres = true, voirNombre = mode === "libre", echanges = false;
  let cible = null, verdict = null, uid = 0;
  const cols = [[], [], [], []]; // ids des pièces de chaque rang
  const pile = [];
  const nouvelleId = () => ++uid;
  const valeur = () => cols.reduce((s, c, k) => s + c.length * 10 ** k, 0);
  const rangs = () => (milliers ? [3, 2, 1, 0] : [2, 1, 0]);
  const memoriser = () => { pile.push(cols.map((c) => [...c])); if (pile.length > 60) pile.shift(); };
  const remplir = (ns) => ns.forEach((n, k) => { cols[k] = Array.from({ length: n }, nouvelleId); });
  const bornes = () => ({ CP: [11, 99], CE1: [101, 999], CE2: [1001, 9999], CM1: [1001, 9999], CM2: [1001, 9999] }[niv]);
  const ajusterMilliers = () => { if (mode !== "libre") milliers = niv === "CE2" || niv === "CM1" || niv === "CM2"; };

  const tirerQuel = () => {
    const [a, b] = bornes();
    let ns, n;
    do {
      n = entre(a, b); ns = [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10, Math.floor(n / 1000)];
      if (echanges) { // un rang reçoit 10 pièces de plus contre une pièce du rang au-dessus
        const possibles = [0, 1, 2].filter((k) => ns[k + 1] > 0 && ns[k] + 10 <= 19);
        if (possibles.length) { const k = possibles[hasard(possibles.length)]; ns[k + 1]--; ns[k] += 10; }
      }
    } while (ns.every((x) => x === 0));
    cible = n; pile.length = 0; remplir(ns); voirNombre = false; verdict = null;
  };
  const tirerCible = () => { const [a, b] = bornes(); cible = entre(a, b); verdict = null; };

  const html = () => {
    const rs = rangs(), bs = rs.map((k) => besoin(k, cols[k].length));
    const sw = bs.reduce((s, b) => s + b.w, 0), sh = Math.max(...bs.map((b) => b.h));
    const v = valeur(), aEchanger = rs.some((k) => cols[k].length >= 10);
    const decomp = rs.filter((k) => cols[k].length).map((k) => `<span style="color:${RANGS[k].c[3]}">${pl(cols[k].length, RANGS[k].nom)}</span>`).join(" + ") || "0 unité";
    const barreMode = `<div class="seg" role="group" aria-label="Activité">${[["libre", "pen-line", "Libre", "Manipuler librement"], ["construire", "box", "Construire", "Construire un nombre donné"], ["quel", "circle-help", "Quel nombre ?", "Lire le nombre représenté"]].map(([m, p, t, ti]) => `<button type="button" data-mode="${m}" title="${ti}" class="${mode === m ? "on" : ""}">${picto(p)} ${t}</button>`).join("")}</div>`;
    let ligne2 = "";
    if (mode === "libre") ligne2 = `<button type="button" class="pill ${milliers ? "on num-on" : ""}" id="numM">${picto(milliers ? "check" : "plus")} Milliers</button>
      <span class="colle"><button type="button" class="pill ${voirChiffres ? "on num-on" : ""}" id="numCh">${picto("hash")} Chiffres</button><button type="button" class="pill ${voirNombre ? "on num-on" : ""}" id="numNb">${picto(voirNombre ? "eye" : "eye-off")} Nombre</button></span>`;
    else if (mode === "construire") ligne2 = `${segNiveau(niv)}<span class="colle"><button type="button" class="pill" id="numTire">${picto("dices")} Autre nombre</button><input id="numSaisie" type="text" inputmode="numeric" maxlength="4" placeholder="ou tape un nombre" aria-label="Nombre à construire"><button type="button" class="pill" id="numVerif">${picto("check")} Vérifier</button></span>`;
    else ligne2 = `${segNiveau(niv)}<span class="colle"><button type="button" class="pill" id="numTire">${picto("dices")} Autre nombre</button><button type="button" class="pill ${echanges ? "on num-on" : ""}" id="numEch">${picto("repeat")} Plus de 9</button><button type="button" class="pill ${voirNombre ? "on num-on" : ""}" id="numNb">${picto(voirNombre ? "eye" : "lightbulb")} ${voirNombre ? "Cacher" : "Voir"} le nombre</button></span>`;
    const outils = `<span class="colle"><button type="button" class="pill" id="numAnnul" ${pile.length ? "" : "disabled"}>${picto("undo-2")} Annuler</button><button type="button" class="pill" id="numVide">${picto("eraser")} Vider</button></span>`;
    const consigne = mode === "construire" ? `<div class="num-consigne">Construis le nombre <b>${cible != null ? fmt(cible) : "…"}</b></div>`
      : mode === "quel" ? `<div class="num-consigne">Quel est ce nombre ?</div>` : "";
    const verd = verdict ? `<div class="banner ${verdict.ok ? "ok" : "ko"}" ${verdict.ok && !verdict.note ? "data-fete" : ""}>${verdict.t}</div>${verdict.note ? `<p class="num-note">${verdict.note}</p>` : ""}` : "";
    const lecture = voirNombre ? `<div class="num-lecture"><span class="num-decomp">${decomp}</span> = <b>${fmt(v)}</b></div>`
      : `<div class="num-lecture"><b class="num-cache">?</b></div>`;
    return `
      <div class="tool-top wrap">${barreMode}${ligne2}${outils}</div>
      ${consigne}
      <div class="num-plan">
      <div class="num-reserve" aria-label="Matériel à prendre">
        <span class="num-reserve-t">${picto("hand")} Prendre</span>
        ${rs.slice().reverse().map((k) => `<button type="button" class="num-src" data-src="${k}" aria-label="Ajouter ${RANGS[k].piece === "gros cube" ? "un gros cube" : "une " + RANGS[k].piece} (${RANGS[k].nom})" title="${RANGS[k].piece} : 1 ${RANGS[k].nom}" style="--u:var(--u${k})">${pieceSVG(k)}<span>${RANGS[k].piece}</span></button>`).join("")}
      </div>
      <div class="num-tableau ${aEchanger ? "a-echanger" : ""}" style="--cols:${bs.map((b) => b.w.toFixed(2) + "fr").join(" ")}">
        <div class="num-tetes">${rs.map((k) => `<div class="num-tete" style="--c:${RANGS[k].c[0]};--cf:${RANGS[k].c[3]}">
          <b><span class="num-lettre">${RANGS[k].lettre}</span><span class="num-nom">${RANGS[k].noms}</span></b>
          <span class="colle"><button type="button" class="mini" data-moins="${k}" aria-label="Enlever ${RANGS[k].piece === "gros cube" ? "un gros cube" : "une " + RANGS[k].piece}" ${cols[k].length ? "" : "disabled"}>${picto("minus")}</button><button type="button" class="mini" data-plus="${k}" aria-label="Ajouter ${RANGS[k].piece === "gros cube" ? "un gros cube" : "une " + RANGS[k].piece}">${picto("plus")}</button>${k > 0 ? `<button type="button" class="mini num-casser" data-casser="${k}" title="Casser : 1 ${RANGS[k].nom} = 10 ${RANGS[k - 1].nom}s" ${cols[k].length && cols[k - 1].length + 10 <= MAX ? "" : "disabled"}>${picto("square-split-horizontal")}<span class="num-t"> Casser</span></button>` : ""}</span>
        </div>`).join("")}</div>
        <div class="num-zones"><div class="num-grille" style="--sw:${sw.toFixed(2)};--sh:${sh.toFixed(2)}">
          ${rs.map((k) => colonne(k)).join("")}
        </div></div>
        <div class="num-pieds">${rs.map((k) => `<div class="num-pied ${cols[k].length >= 10 ? "trop" : ""}" style="--c:${RANGS[k].c[3]}">${(mode === "quel" ? voirNombre : voirChiffres) ? cols[k].length : "&nbsp;"}</div>`).join("")}</div>
      </div>
      </div>
      ${lecture}
      ${verd}
      ${aEchanger ? `<p class="num-aide">${picto("repeat")} 10 pièces dans une colonne : on peut les échanger contre 1 pièce de la colonne de gauche.</p>` : `<p class="num-aide muted aide-outil">Glisse une pièce vers la colonne de droite pour la casser, hors du tableau pour l'enlever.</p>`}`;
  };
  const colonne = (k) => {
    const ids = cols[k], n = ids.length, r = RANGS[k];
    let contenu = "";
    if (k === 0) {
      for (let g = 0; g * 10 < Math.max(n, 1); g++) {
        const part = ids.slice(g * 10, g * 10 + 10);
        contenu += `<div class="num-g10 ${part.length === 10 ? "plein" : ""}">${part.map((id, i) => `<span class="num-p" data-k="0" data-id="${id}" style="grid-row:${5 - Math.floor(i / 2)};grid-column:${(i % 2) + 1}">${pieceSVG(0)}</span>`).join("")}</div>`;
      }
    } else if (k === 1) {
      for (let g = 0; g * 10 < n; g++) {
        const part = ids.slice(g * 10, g * 10 + 10);
        contenu += `<div class="num-g10b ${part.length === 10 ? "plein" : ""}">${part.map((id) => `<span class="num-p" data-k="1" data-id="${id}">${pieceSVG(1)}</span>`).join("")}</div>`;
      }
    } else {
      const pas = k === 2 ? 0.6 : 1.3;
      for (let p = 0; p * 10 < n; p++) {
        const part = ids.slice(p * 10, p * 10 + 10);
        contenu += `<div class="num-pile ${part.length === 10 ? "plein" : ""}" style="--pas:${pas};--m:${part.length}">${part.map((id, i) => `<span class="num-p" data-k="${k}" data-id="${id}" style="--i:${i}">${pieceSVG(k)}</span>`).join("")}</div>`;
      }
    }
    return `<div class="num-col" data-col="${k}" style="--c:${r.c[0]}" aria-label="${r.noms} : ${n}">
      ${n >= 10 ? `<button type="button" class="num-grouper" data-grouper="${k}" title="Échanger 10 ${r.pieces} contre 1 ${RANGS[k + 1]?.piece ?? ""}">${picto("merge")} Échanger 10 contre 1</button>` : ""}
      <div class="num-pieces">${contenu}</div>
    </div>`;
  };

  // Rendu + animations des pièces nouvelles (comparaison des ids avant/après).
  let finGlisser = null;
  const render = (anim = {}) => {
    const avant = new Set([...el.querySelectorAll(".num-p")].map((p) => p.dataset.id));
    const premier = !avant.size && !el.querySelector(".num-tableau");
    const saisie = el.querySelector("#numSaisie")?.value ?? "";
    el.innerHTML = html();
    if (saisie && el.querySelector("#numSaisie")) el.querySelector("#numSaisie").value = saisie;
    if (!moinsAnim() && !premier) {
      let i = 0;
      el.querySelectorAll(".num-p").forEach((p) => {
        if (avant.has(p.dataset.id)) return;
        const svg = p.firstElementChild, de = anim.depuis?.[p.dataset.k];
        const kf = de ? [{ transform: `translate(${de.x}px, ${de.y}px) scale(.5)`, opacity: 0 }, { transform: "none", opacity: 1 }]
          : [{ transform: "translateY(-30%) scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }];
        svg.animate(kf, { duration: 420, delay: Math.min(i++ * 28, 300), easing: EASE.ressort, fill: "backwards" });
      });
    }
  };
  const animerDepart = (ids, versCol, puis) => {
    const cibleEl = el.querySelector(`.num-col[data-col="${versCol}"] .num-pieces`);
    const els = ids.map((id) => el.querySelector(`.num-p[data-id="${id}"]`)).filter(Boolean);
    if (moinsAnim() || !cibleEl || !els.length) return puis(null);
    const rc = cibleEl.getBoundingClientRect(), cx = rc.left + rc.width / 2, cy = rc.bottom - rc.height * 0.3;
    let fini = 0;
    const centre = { x: 0, y: 0 };
    els.forEach((p, i) => {
      const r = p.getBoundingClientRect(), z = zoomDe(p), dx = (cx - (r.left + r.width / 2)) / z, dy = (cy - (r.top + r.height / 2)) / z;
      centre.x += r.left + r.width / 2; centre.y += r.top + r.height / 2;
      p.style.zIndex = 5;
      const a = p.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 0.1 }], { duration: 430, delay: i * 18, easing: EASE.doux, fill: "forwards" });
      a.onfinish = () => { if (++fini === els.length) puis(centre); };
    });
    centre.x /= els.length; centre.y /= els.length;
  };
  // Position de départ des pièces qui apparaissent (pour qu'elles « sortent » de celles qui partent).
  const depuisPoint = (k, pt) => {
    if (!pt) return null;
    const col = el.querySelector(`.num-col[data-col="${k}"] .num-pieces`);
    if (!col) return null;
    const r = col.getBoundingClientRect();
    const z = zoomDe(col);
    return { [k]: { x: (pt.x - (r.left + r.width / 2)) / z, y: (pt.y - (r.bottom - r.height * 0.3)) / z } };
  };

  const ajouter = (k, n = 1) => {
    if (!rangs().includes(k)) return;
    if (cols[k].length + n > MAX) { secouer(k); return; }
    memoriser(); for (let i = 0; i < n; i++) cols[k].push(nouvelleId());
    verdict = null; render();
  };
  const enlever = (k, id) => {
    if (!cols[k].length) return;
    memoriser();
    const i = id ? cols[k].indexOf(+id) : cols[k].length - 1;
    cols[k].splice(i < 0 ? cols[k].length - 1 : i, 1);
    verdict = null; render();
  };
  const grouper = (k) => {
    if (cols[k].length < 10 || !RANGS[k + 1]) return;
    if (k + 1 === 3 && !milliers) { milliers = true; localStorage.setItem("bagaschool-num-m", "1"); render(); }
    const ids = cols[k].slice(-10);
    animerDepart(ids, k + 1, () => {
      const pt = (() => { const c = el.querySelector(`.num-col[data-col="${k}"] .num-pieces`)?.getBoundingClientRect(); return c ? { x: c.left + c.width / 2, y: c.bottom - c.height * 0.3 } : null; })();
      memoriser(); cols[k].splice(-10, 10); cols[k + 1].push(nouvelleId()); verdict = null;
      const de = depuisPoint(k + 1, pt);
      render({ depuis: de });
    });
  };
  const casser = (k, id) => {
    if (k < 1 || !cols[k].length || cols[k - 1].length + 10 > MAX) { secouer(k); return; }
    const leId = id ? +id : cols[k][cols[k].length - 1];
    animerDepart([leId], k - 1, (pt) => {
      memoriser(); cols[k].splice(cols[k].indexOf(leId), 1);
      for (let i = 0; i < 10; i++) cols[k - 1].push(nouvelleId());
      verdict = null; render({ depuis: depuisPoint(k - 1, pt) });
    });
  };
  const secouer = (k) => {
    const c = el.querySelector(`.num-col[data-col="${k}"]`);
    c?.animate?.([0, -8, 7, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380 });
  };
  const verifier = () => {
    if (cible == null) return;
    const v = valeur(), trop = rangs().filter((k) => cols[k].length >= 10);
    if (v === cible) verdict = { ok: true, t: `Oui ! C'est bien ${fmt(cible)}.`, note: trop.length ? `C'est juste, mais tu peux encore échanger 10 ${RANGS[trop[0]].pieces} contre 1 ${RANGS[trop[0] + 1].piece}.` : "" };
    else verdict = { ok: false, t: `Pas encore : ton matériel fait ${fmt(v)}.`, note: v < cible ? `Il manque ${fmt(cible - v)}.` : `Il y a ${fmt(v - cible)} de trop.` };
    render();
  };

  const brancher = () => {
    finGlisser?.();
    finGlisser = glisser(el, {
      source: ".num-src,.num-p",
      cible: ".num-col,.num-reserve",
      cle: (s) => (s.classList.contains("num-src") ? `n:${s.dataset.src}` : `p:${s.dataset.k}:${s.dataset.id}`),
      deposer: (cle, c) => {
        const [t, a, id] = cle.split(":"), k = +a;
        if (t === "n") { if (c?.classList.contains("num-col")) ajouter(k); return; }
        if (!c || c.classList.contains("num-reserve")) return enlever(k, id);
        const vers = +c.dataset.col;
        if (vers === k - 1) return casser(k, id);
        if (vers === k + 1) { if (cols[k].length >= 10) return grouper(k); secouer(k); }
      },
    });
  };
  // Le glisser est branché une fois sur el (délégation) : il retrouve les sources à chaque geste.
  brancher();

  el.onclick = (e) => {
    if (surNiveau(e, (n) => { niv = n; ajusterMilliers(); if (mode === "quel") tirerQuel(); else if (mode === "construire") { tirerCible(); } render(); })) return;
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.mode) {
      mode = b.dataset.mode; localStorage.setItem("bagaschool-num-mode", mode); verdict = null; ajusterMilliers();
      if (mode === "quel") tirerQuel();
      else { if (mode === "construire") { tirerCible(); remplir([0, 0, 0, 0]); pile.length = 0; } voirNombre = mode === "libre"; }
      return render();
    }
    if (b.dataset.src) return ajouter(+b.dataset.src);
    if (b.dataset.plus) return ajouter(+b.dataset.plus);
    if (b.dataset.moins) return enlever(+b.dataset.moins);
    if (b.dataset.casser) return casser(+b.dataset.casser);
    if (b.dataset.grouper) return grouper(+b.dataset.grouper);
    if (b.id === "numM") {
      if (milliers && cols[3].length) { memoriser(); cols[3] = []; }
      milliers = !milliers; localStorage.setItem("bagaschool-num-m", milliers ? "1" : "0"); return render();
    }
    if (b.id === "numCh") { voirChiffres = !voirChiffres; return render(); }
    if (b.id === "numNb") { voirNombre = !voirNombre; return render(); }
    if (b.id === "numEch") { echanges = !echanges; tirerQuel(); return render(); }
    if (b.id === "numTire") { if (mode === "quel") tirerQuel(); else { tirerCible(); const s = el.querySelector("#numSaisie"); if (s) s.value = ""; } return render(); }
    if (b.id === "numVerif") return verifier();
    if (b.id === "numAnnul") { const ns = pile.pop(); if (ns) { ns.forEach((c, k) => { cols[k] = c; }); verdict = null; render(); } return; }
    if (b.id === "numVide") { if (cols.some((c) => c.length)) { memoriser(); remplir([0, 0, 0, 0]); verdict = null; render(); } }
  };
  el.oninput = (e) => {
    if (e.target.id !== "numSaisie") return;
    const s = e.target.value.replace(/\D/g, "").slice(0, 4);
    e.target.value = s;
    if (s) { cible = +s; verdict = null; if (cible >= 1000 && !milliers) milliers = true; const c = el.querySelector(".num-consigne b"); if (c) c.textContent = fmt(cible); }
  };
  el.onkeydown = (e) => { if (e.target.id === "numSaisie" && e.key === "Enter") { e.preventDefault(); render(); } };
  el.onchange = (e) => { if (e.target.id === "numSaisie" && e.target.value) render(); };

  ajusterMilliers();
  if (mode === "quel") tirerQuel(); else if (mode === "construire") tirerCible();
  else remplir([4, 2, 1, 0]);
  render();
  return () => { finGlisser?.(); };
}

// =====================================================================
// Pavé numérique commun (tableau des nombres, table de Pythagore)
// =====================================================================
const padHTML = (saisie, montrer = true) => `<div class="nb-pad" role="group" aria-label="Pavé numérique">
    <div class="nb-pad-saisie" aria-live="polite">${saisie || "&nbsp;"}</div>
    <div class="nb-pad-touches">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button type="button" data-chiffre="${d}">${d}</button>`).join("")}<button type="button" class="nb-pad-eff" data-pad="eff" aria-label="Effacer le dernier chiffre">${picto("arrow-left")}</button><button type="button" data-chiffre="0">0</button><button type="button" class="nb-pad-ok" data-pad="ok" aria-label="Valider">${picto("check")}</button></div>
    <span class="colle plein">${montrer ? `<button type="button" class="pill" data-pad="montrer">${picto("eye")} Montrer</button>` : ""}<button type="button" class="pill" data-pad="fermer">${picto("x")} Fermer</button></span>
  </div>`;

// Peindre en glissant : pointerdown applique l'action sur la case, le glisser l'étend aux cases survolées.
function peindre(zone, selecteur, { debut, etendre }) {
  let actif = null;
  const sous = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest(selecteur);
  const down = (e) => {
    const c = e.target.closest(selecteur); if (!c || e.button > 0) return;
    actif = debut(c, e);
    if (!actif) return;
    e.preventDefault();
    try { zone.setPointerCapture(e.pointerId); } catch {}
  };
  const move = (e) => { if (!actif) return; const c = sous(e); if (c && zone.contains(c)) etendre(c, actif); };
  const up = () => { actif = null; };
  zone.addEventListener("pointerdown", down);
  zone.addEventListener("pointermove", move);
  zone.addEventListener("pointerup", up);
  zone.addEventListener("pointercancel", up);
}

const COULEURS = [["#ffd166", "Jaune"], ["#7ad3a0", "Vert"], ["#8ab8ff", "Bleu"], ["#ff9db0", "Rose"]];
const segCouleurs = (coul, outil) => `<span class="colle nb-couls">${COULEURS.map(([c, n], i) => `<button type="button" class="nb-coul ${outil === "col" && coul === i + 1 ? "on" : ""}" data-coul="${i + 1}" style="--cc:${c}" aria-label="Colorier en ${n.toLowerCase()}" title="${n}"><i></i></button>`).join("")}</span>`;
const segOutil = (outil, choix) => `<div class="seg" role="group" aria-label="Outil">${choix.map(([o, p, t]) => `<button type="button" data-outil="${o}" class="${outil === o ? "on" : ""}">${picto(p)} ${t}</button>`).join("")}</div>`;

// Saisie au pavé ou au clavier : gère la case choisie, vérifie la réponse.
function saisieCase({ attendu, juste, rendre }) {
  let sel = null, saisie = "", faux = false;
  const api = {
    get sel() { return sel; }, get saisie() { return saisie; }, get faux() { return faux; },
    choisir(c) { sel = c; saisie = ""; faux = false; },
    fermer() { sel = null; saisie = ""; faux = false; },
    touche(t) {
      if (sel == null) return false;
      faux = false;
      if (/^\d$/.test(t)) { if (saisie.length < 4) saisie += t; }
      else if (t === "eff") saisie = saisie.slice(0, -1);
      else if (t === "ok") {
        if (!saisie) return true;
        if (+saisie === attendu(sel)) { juste(sel, true); sel = null; saisie = ""; }
        else { faux = true; saisie = ""; }
      } else if (t === "montrer") { juste(sel, false); sel = null; saisie = ""; }
      else if (t === "fermer") api.fermer();
      rendre(); return true;
    },
  };
  return api;
}

// =====================================================================
// Tableau des nombres
// =====================================================================
const PLAGES = [["1-30", 1, 30], ["1-50", 1, 50], ["1-100", 1, 100], ["0-99", 0, 100], ...Array.from({ length: 9 }, (_, i) => [`${i + 1}01-${i + 2}00`, (i + 1) * 100 + 1, 100])];
// Morceaux du tableau : cases (ligne, colonne) relatives ; la première est celle qu'on montre.
const MORCEAUX = [
  [[1, 1], [0, 1], [2, 1], [1, 0], [1, 2]], // croix
  [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], // équerre
  [[1, 1], [0, 0], [0, 1], [1, 0], [1, 2], [2, 2]], // escalier
  [[0, 1], [0, 0], [0, 2], [1, 1], [2, 1]], // T
  [[1, 0], [0, 0], [1, 1], [2, 1], [2, 2]], // zigzag
  [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], // rectangle
];

function tableauNombres(el) {
  let plage = localStorage.getItem("bagaschool-tn-plage") || "1-100", vue = "tableau";
  let outil = "col", coul = 1;
  let cases = {}; // n -> { c: couleur, h: caché, ok: trouvé, vu: montré }
  let morceau = null; // { cases: [{n, r, c, montre}] }
  const plg = () => PLAGES.find((p) => p[0] === plage) ?? PLAGES[2];
  const nombres = () => { const [, a, n] = plg(); return Array.from({ length: n }, (_, i) => a + i); };
  const etat = (n) => (cases[n] ??= {});
  const saisie = saisieCase({
    attendu: (n) => n,
    juste: (n, trouve) => { const s = etat(n); s.h = false; s.ok = trouve; s.vu = !trouve; },
    rendre: () => render(),
  });

  const cellule = (n) => {
    const s = cases[n] ?? {}, cache = s.h, sel = saisie.sel === n;
    const cls = ["nb-c", s.c ? `c${s.c}` : "", cache ? "cache" : "", s.ok ? "good" : "", s.vu ? "vu" : "", sel ? "sel" : "", sel && saisie.faux ? "bad" : "", n % 10 === 0 ? "dix" : ""].filter(Boolean).join(" ");
    const txt = cache ? (sel ? saisie.saisie : "") : fmt(n);
    return `<div class="${cls}" data-n="${n}" role="gridcell" aria-label="${cache ? "case cachée" : n}">${txt}</div>`;
  };
  const html = () => {
    const ns = nombres(), rows = Math.ceil(ns.length / 10);
    const barre1 = `<div class="tool-top wrap">
      <div class="seg" role="group" aria-label="Affichage"><button type="button" data-vue="tableau" class="${vue === "tableau" ? "on" : ""}">${picto("layout-grid")} Tableau</button><button type="button" data-vue="morceau" class="${vue === "morceau" ? "on" : ""}">${picto("puzzle")} Morceau du tableau</button></div>
      <label class="nb-plage"><span class="sr">Nombres</span><select id="tnPlage" aria-label="Nombres du tableau">${PLAGES.map(([k, a, n]) => `<option value="${k}" ${k === plage ? "selected" : ""}>${a} à ${a + n - 1}</option>`).join("")}</select></label>`;
    if (vue === "morceau") {
      const m = morceau, R = Math.max(...m.cases.map((x) => x.r)) + 1, C = Math.max(...m.cases.map((x) => x.c)) + 1;
      return `${barre1}<span class="colle"><button type="button" class="pill" id="tnMorceau">${picto("dices")} Autre morceau</button><button type="button" class="pill" id="tnSol">${picto("eye")} Solution</button></span></div>
        <div class="nb-corps">
          <div class="nb-zone" style="--ar:${C}/${R}"><div class="nb-grille nb-morceau" style="--cols:${C};--rows:${R}" role="grid">
            ${m.cases.map((x) => { const s = cases[x.n] ?? {}; const montre = x.montre || s.ok || s.vu; const sel = saisie.sel === x.n;
              return `<div class="nb-c ${montre ? "" : "cache"} ${s.ok ? "good" : ""} ${s.vu ? "vu" : ""} ${sel ? "sel" : ""} ${sel && saisie.faux ? "bad" : ""} ${x.montre ? "donne" : ""}" data-n="${x.n}" style="grid-row:${x.r + 1};grid-column:${x.c + 1}">${montre ? fmt(x.n) : sel ? saisie.saisie : ""}</div>`; }).join("")}
          </div></div>
          ${saisie.sel != null ? padHTML(saisie.saisie) : ""}
        </div>
        <p class="nb-aide muted aide-outil">Un morceau du tableau des nombres : touche une case vide pour écrire le nombre qui manque.</p>`;
    }
    return `${barre1}
        ${segOutil(outil, [["col", "highlighter", "Colorier"], ["cache", "eye-off", "Cacher"], ["gomme", "eraser", "Gomme"]])}
        ${segCouleurs(coul, outil)}
      </div>
      <div class="tool-top wrap">
        <select id="tnMult" aria-label="Colorier les nombres de 2 en 2, de 5 en 5…"><option value="">Colorier de … en …</option>${[2, 3, 4, 5, 10].map((k) => `<option value="${k}">de ${k} en ${k}</option>`).join("")}</select>
        <span class="colle"><button type="button" class="pill" id="tnHasard">${picto("dices")} Cacher au hasard</button><button type="button" class="pill" id="tnTout">${picto("eye-off")} Tout cacher</button><button type="button" class="pill" id="tnMontrer">${picto("eye")} Tout montrer</button><button type="button" class="pill" id="tnEff">${picto("trash-2")} Effacer</button></span>
      </div>
      <div class="nb-corps">
        <div class="nb-zone" style="--ar:10/${rows}"><div class="nb-grille" style="--cols:10;--rows:${rows}" role="grid" aria-label="Tableau des nombres">${ns.map(cellule).join("")}</div></div>
        ${saisie.sel != null ? padHTML(saisie.saisie) : ""}
      </div>
      <p class="nb-aide muted aide-outil">${outil === "col" ? "Touche ou glisse sur les cases pour colorier. Une case cachée : touche-la pour écrire le nombre." : outil === "cache" ? "Touche ou glisse sur les cases pour les cacher ou les montrer." : "Touche ou glisse pour effacer les couleurs."}</p>`;
  };
  const nouveauMorceau = () => {
    const ns = nombres(), rows = Math.ceil(ns.length / 10), forme = MORCEAUX[hasard(MORCEAUX.length)];
    const R = Math.max(...forme.map((x) => x[0])) + 1, C = Math.max(...forme.map((x) => x[1])) + 1;
    const r0 = hasard(Math.max(1, rows - R + 1)), c0 = hasard(10 - C + 1);
    const montre = hasard(forme.length);
    morceau = { cases: forme.map(([r, c], i) => ({ n: ns[0] + (r0 + r) * 10 + c0 + c, r, c, montre: i === montre })).filter((x) => x.n < ns[0] + ns.length) };
    cases = {}; saisie.fermer();
  };
  const render = () => {
    el.innerHTML = html();
    el.querySelectorAll(".nb-zone").forEach((z) => brancherPeinture(z));
  };
  const majCase = (n) => { const d = el.querySelector(`.nb-c[data-n="${n}"]`); if (d) d.outerHTML = cellule(n); };
  const brancherPeinture = (z) => peindre(z, ".nb-c", {
    debut: (c) => {
      const n = +c.dataset.n, s = etat(n);
      if (vue === "morceau") { if (!c.classList.contains("cache")) return null; saisie.choisir(n); render(); return null; }
      if (s.h && outil !== "cache") { saisie.choisir(n); render(); return null; }
      let action;
      if (outil === "col") action = s.c === coul ? "decol" : "col";
      else if (outil === "cache") action = s.h ? "montre" : "cache";
      else action = "gomme";
      appliquer(n, action); return action;
    },
    etendre: (c, action) => { const n = +c.dataset.n; if (vue === "tableau") appliquer(n, action); },
  });
  const appliquer = (n, action) => {
    const s = etat(n);
    if (action === "col") { if (s.h) return; s.c = coul; }
    if (action === "decol" || action === "gomme") delete s.c;
    if (action === "cache") { s.h = true; s.ok = s.vu = false; }
    if (action === "montre") { s.h = false; }
    if (saisie.sel === n) saisie.fermer();
    majCase(n);
  };
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pad || b.dataset.chiffre) return saisie.touche(b.dataset.chiffre ?? b.dataset.pad);
    if (b.dataset.vue) { vue = b.dataset.vue; saisie.fermer(); if (vue === "morceau") nouveauMorceau(); else cases = {}; return render(); }
    if (b.dataset.outil) { outil = b.dataset.outil; saisie.fermer(); return render(); }
    if (b.dataset.coul) { coul = +b.dataset.coul; outil = "col"; return render(); }
    if (b.id === "tnHasard") { const ns = nombres().filter((n) => !cases[n]?.h); for (let i = ns.length - 1; i > 0; i--) { const j = hasard(i + 1); [ns[i], ns[j]] = [ns[j], ns[i]]; } ns.slice(0, Math.max(3, Math.round(nombres().length * 0.15))).forEach((n) => { const s = etat(n); s.h = true; s.ok = s.vu = false; }); saisie.fermer(); return render(); }
    if (b.id === "tnTout") { nombres().forEach((n) => { const s = etat(n); s.h = true; s.ok = s.vu = false; }); saisie.fermer(); return render(); }
    if (b.id === "tnMontrer") { nombres().forEach((n) => { if (cases[n]) cases[n].h = false; }); saisie.fermer(); return render(); }
    if (b.id === "tnEff") { cases = {}; saisie.fermer(); return render(); }
    if (b.id === "tnMorceau") { nouveauMorceau(); return render(); }
    if (b.id === "tnSol") { morceau.cases.forEach((x) => { if (!x.montre && !cases[x.n]?.ok) etat(x.n).vu = true; }); saisie.fermer(); return render(); }
  };
  el.onchange = (e) => {
    if (e.target.id === "tnPlage") { plage = e.target.value; localStorage.setItem("bagaschool-tn-plage", plage); cases = {}; saisie.fermer(); if (vue === "morceau") nouveauMorceau(); return render(); }
    if (e.target.id === "tnMult") {
      // Action qui s'ajoute aux couleurs déjà posées : de 2 en 2 en jaune puis de 5 en 5 en bleu fait voir les dizaines.
      const k = +e.target.value;
      if (k) nombres().forEach((n) => { const s = etat(n); if (n % k === 0 && n !== 0 && !s.h) s.c = coul; });
      return render();
    }
  };
  const clavier = (e) => {
    if (saisie.sel == null || !el.isConnected || e.target.closest?.("input,select,textarea")) return;
    const t = /^\d$/.test(e.key) ? e.key : e.key === "Backspace" ? "eff" : e.key === "Enter" ? "ok" : e.key === "Escape" ? "fermer" : null;
    if (t) { e.preventDefault(); saisie.touche(t); }
  };
  document.addEventListener("keydown", clavier);
  render();
  return () => document.removeEventListener("keydown", clavier);
}

// =====================================================================
// Table de Pythagore
// =====================================================================
function pythagore(el) {
  let N = +(localStorage.getItem("bagaschool-py-n") || 10), outil = "voir", coul = 1, sym = false;
  let caches = new Set(), couleurs = {}, trouves = new Set(), vus = new Set(), rep = null; // rep = { r, c } ou { t } (table)
  const cle = (r, c) => `${r},${c}`;
  const saisie = saisieCase({
    attendu: (k) => { const [r, c] = k.split(",").map(Number); return r * c; },
    juste: (k, ok) => { caches.delete(k); (ok ? trouves : vus).add(k); },
    rendre: () => render(),
  });
  const surligne = (r, c) => {
    if (!rep) return "";
    if (rep.t != null) return r === rep.t || c === rep.t ? "bande" : "";
    if ((r === rep.r && c <= rep.c) || (c === rep.c && r <= rep.r)) return r === rep.r && c === rep.c ? "point" : "bande";
    if (sym && r === rep.c && c === rep.r) return "point sym";
    return "";
  };
  const html = () => {
    const tete = (t, axe) => `<button type="button" class="py-t ${rep?.t === t ? "on" : ""}" data-t="${t}" data-axe="${axe}" aria-label="Table de ${t}">${t}</button>`;
    let g = `<div class="py-coin" aria-hidden="true">×</div>`;
    for (let c = 1; c <= N; c++) g += tete(c, "c");
    for (let r = 1; r <= N; r++) {
      g += tete(r, "r");
      for (let c = 1; c <= N; c++) {
        const k = cle(r, c), cache = caches.has(k), sel = saisie.sel === k;
        const cls = ["py-c", couleurs[k] ? `c${couleurs[k]}` : "", cache ? "cache" : "", trouves.has(k) ? "good" : "", vus.has(k) ? "vu" : "", sel ? "sel" : "", sel && saisie.faux ? "bad" : "", sym && r === c ? "diag" : "", surligne(r, c)].filter(Boolean).join(" ");
        g += `<div class="${cls}" data-k="${k}" aria-label="${r} × ${c}${cache ? ", caché" : " = " + r * c}">${cache ? (sel ? saisie.saisie : "") : r * c}</div>`;
      }
    }
    return `
      <div class="tool-top wrap">
        <div class="seg" role="group" aria-label="Taille"><button type="button" data-n="5" class="${N === 5 ? "on" : ""}">Jusqu'à 5</button><button type="button" data-n="10" class="${N === 10 ? "on" : ""}">Jusqu'à 10</button></div>
        ${segOutil(outil, [["voir", "target", "Repérer"], ["cache", "eye-off", "Cacher"], ["col", "highlighter", "Colorier"]])}
        ${outil === "col" ? segCouleurs(coul, outil) : ""}
        <button type="button" class="pill ${sym ? "on num-on" : ""}" id="pySym">${picto("flip-horizontal-2")} Symétrie</button>
      </div>
      <div class="tool-top wrap"><span class="colle"><button type="button" class="pill" id="pyHasard">${picto("dices")} Cacher au hasard</button><button type="button" class="pill" id="pyMoitie">${picto("square-split-horizontal")} Cacher la moitié</button><button type="button" class="pill" id="pyTout">${picto("eye-off")} Tout cacher</button><button type="button" class="pill" id="pyMontrer">${picto("eye")} Tout montrer</button><button type="button" class="pill" id="pyEff">${picto("trash-2")} Effacer</button></span></div>
      <div class="nb-corps">
        <div class="nb-zone" style="--ar:1"><div class="nb-grille py-grille" style="--cols:${N + 1};--rows:${N + 1}" role="grid" aria-label="Table de Pythagore">${g}</div></div>
        ${saisie.sel != null ? padHTML(saisie.saisie) : ""}
      </div>
      <p class="nb-aide muted">${rep?.r ? `<b>${rep.r} × ${rep.c} = ${caches.has(cle(rep.r, rep.c)) ? "?" : rep.r * rep.c}</b>${sym && rep.r !== rep.c ? ` et ${rep.c} × ${rep.r} = ${caches.has(cle(rep.r, rep.c)) ? "?" : rep.r * rep.c}` : ""}`
        : outil === "voir" ? "Touche une case pour suivre sa ligne et sa colonne, un nombre en bleu pour voir toute sa table. Une case cachée : touche-la pour écrire le résultat."
        : outil === "cache" ? "Touche ou glisse sur les cases pour les cacher. Un nombre en bleu cache ou montre toute sa table." : "Touche ou glisse sur les cases pour colorier."}</p>`;
  };
  const render = () => {
    el.innerHTML = html();
    const z = el.querySelector(".nb-zone");
    peindre(z, ".py-c", {
      debut: (d) => {
        const k = d.dataset.k, [r, c] = k.split(",").map(Number);
        if (outil === "voir") { rep = { r, c }; if (caches.has(k)) saisie.choisir(k); else saisie.fermer(); render(); return null; }
        if (caches.has(k) && outil === "col") { saisie.choisir(k); render(); return null; }
        const action = outil === "cache" ? (caches.has(k) ? "montre" : "cache") : couleurs[k] === coul ? "decol" : "col";
        appliquer(k, action); return action;
      },
      etendre: (d, action) => appliquer(d.dataset.k, action),
    });
  };
  const appliquer = (k, action) => {
    if (action === "cache") { caches.add(k); trouves.delete(k); vus.delete(k); }
    if (action === "montre") caches.delete(k);
    if (action === "col") { if (caches.has(k)) return; couleurs[k] = coul; }
    if (action === "decol") delete couleurs[k];
    if (saisie.sel === k) saisie.fermer();
    const d = el.querySelector(`.py-c[data-k="${k}"]`);
    if (d) {
      const [r, c] = k.split(",").map(Number);
      d.className = ["py-c", couleurs[k] ? `c${couleurs[k]}` : "", caches.has(k) ? "cache" : "", sym && r === c ? "diag" : "", surligne(r, c)].filter(Boolean).join(" ");
      d.textContent = caches.has(k) ? "" : r * c;
    }
  };
  const toutes = () => { const l = []; for (let r = 1; r <= N; r++) for (let c = 1; c <= N; c++) l.push(cle(r, c)); return l; };
  const cacher = (ks) => ks.forEach((k) => { caches.add(k); trouves.delete(k); vus.delete(k); });
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pad || b.dataset.chiffre) return saisie.touche(b.dataset.chiffre ?? b.dataset.pad);
    if (b.dataset.n) { N = +b.dataset.n; localStorage.setItem("bagaschool-py-n", N); caches.clear(); couleurs = {}; trouves.clear(); vus.clear(); rep = null; saisie.fermer(); return render(); }
    if (b.dataset.outil) { outil = b.dataset.outil; if (outil !== "voir") rep = null; saisie.fermer(); return render(); }
    if (b.dataset.coul) { coul = +b.dataset.coul; return render(); }
    if (b.dataset.t) {
      const t = +b.dataset.t, ks = toutes().filter((k) => { const [r, c] = k.split(",").map(Number); return r === t || c === t; });
      if (outil === "cache") { if (ks.every((k) => caches.has(k))) ks.forEach((k) => caches.delete(k)); else cacher(ks); }
      else if (outil === "col") ks.forEach((k) => { if (!caches.has(k)) couleurs[k] = coul; });
      else rep = rep?.t === t ? null : { t };
      saisie.fermer(); return render();
    }
    if (b.id === "pySym") { sym = !sym; return render(); }
    if (b.id === "pyHasard") { const l = toutes().filter((k) => !caches.has(k)); for (let i = l.length - 1; i > 0; i--) { const j = hasard(i + 1); [l[i], l[j]] = [l[j], l[i]]; } cacher(l.slice(0, Math.round(N * N * 0.25))); saisie.fermer(); return render(); }
    if (b.id === "pyMoitie") { cacher(toutes().filter((k) => { const [r, c] = k.split(",").map(Number); return c > r; })); sym = true; saisie.fermer(); return render(); }
    if (b.id === "pyTout") { cacher(toutes()); saisie.fermer(); return render(); }
    if (b.id === "pyMontrer") { caches.clear(); saisie.fermer(); return render(); }
    if (b.id === "pyEff") { caches.clear(); couleurs = {}; trouves.clear(); vus.clear(); rep = null; saisie.fermer(); return render(); }
  };
  const clavier = (e) => {
    if (saisie.sel == null || !el.isConnected || e.target.closest?.("input,select,textarea")) return;
    const t = /^\d$/.test(e.key) ? e.key : e.key === "Backspace" ? "eff" : e.key === "Enter" ? "ok" : e.key === "Escape" ? "fermer" : null;
    if (t) { e.preventDefault(); saisie.touche(t); }
  };
  document.addEventListener("keydown", clavier);
  render();
  return () => document.removeEventListener("keydown", clavier);
}

export const NUMERATION = [
  { id: "numeration", nom: "Matériel de numération", icone: picto("box"), couleur: "#c9ecd4", niveaux: ["CP", "CE1", "CE2"], desc: "Cubes, barres, plaques et échanges dix contre un", motsCles: "base dix unités dizaines centaines milliers cubes barres plaques échanger groupements tableau de numération", mount: materiel },
  { id: "tableau-nombres", nom: "Tableau des nombres", icone: picto("layout-grid"), couleur: "#ffe3a3", niveaux: ["CP", "CE1", "CE2"], desc: "De 1 à 100 et au-delà : cacher, colorier, morceaux", motsCles: "grille 100 cent cases cachées compter de 2 en 2 suite numérique", mount: tableauNombres },
  { id: "pythagore", nom: "Table de Pythagore", icone: picto("x"), couleur: "#cfe6ff", niveaux: ["CE1", "CE2", "CM1", "CM2"], desc: "Tables de multiplication à repérer, cacher, compléter", motsCles: "multiplication tables produit compléter", mount: pythagore },
];
