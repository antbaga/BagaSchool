// Cahier au tableau (v0.253) : calculatrice flottante et instruments de géométrie posés sur la page.
//
// - Instruments : règle, équerre, rapporteur, compas. On les fait glisser, la pastille ronde les fait tourner.
//   Avec le stylo, un trait commencé le long d'un bord de la règle ou de l'équerre suit ce bord.
//   Compas : la pointe le déplace, la mine règle l'écartement, la tête le fait tourner et trace l'arc.
//   1 cm = 60 px × taille de la page (8 mm entre deux grosses lignes du Seyès, comme sur un vrai cahier).
//   Positions en unités de page (largeur 1000) : les instruments suivent le zoom.
// - Calculatrice : petite fenêtre à déplacer, posée sur le cahier (elle ne s'imprime pas, rien n'est gardé).

const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
const NS = "http://www.w3.org/2000/svg";

// ---------- instruments ----------
// pg : la page ; opts.u() = px par unité de page ; opts.cm() = px par cm ; opts.encre() = encre de la page ;
// opts.stylo() = vrai si le stylo est l'outil actif.
export function creerInstruments(pg, opts) {
  const calque = document.createElement("div");
  calque.className = "ch-inst";
  calque.innerHTML = `<svg xmlns="${NS}"><g class="ci-trace"></g><g class="ci-objets"></g></svg>`;
  pg.appendChild(calque);
  const svg = calque.firstElementChild, gObj = svg.querySelector(".ci-objets"), gTrace = svg.querySelector(".ci-trace");
  const inst = {}; // nom -> {x, y, a} (unités de page, degrés) ; compas : {x, y, a, r (cm)}
  let act = null;

  const U = () => opts.cm(); // px par cm
  const u = () => opts.u();
  const longueurRegle = () => Math.max(5, Math.min(15, Math.floor((pg.clientWidth * 0.85) / U())));
  // repère local de l'instrument -> px de la page
  const versPage = (o, lx, ly) => { const c = Math.cos(rad(o.a)), s = Math.sin(rad(o.a)), X = o.x * u(), Y = o.y * u(); return [X + lx * c - ly * s, Y + lx * s + ly * c]; };

  const regleSVG = () => {
    const C = U(), L = longueurRegle(), f = C / 60;
    let g = `<rect x="${-0.3 * C}" y="0" width="${(L + 0.6) * C}" height="${1.4 * C}" rx="${4 * f}" class="ci-corps" data-bouge="regle"/>`;
    for (let mm = 0; mm <= L * 10; mm++) { const x = (mm * C) / 10, h = (mm % 10 === 0 ? 0.3 : mm % 5 === 0 ? 0.2 : 0.12) * C; g += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" class="ci-grad"/>`; if (mm % 10 === 0) g += `<text x="${x}" y="${0.62 * C}" class="ci-num" style="font-size:${15 * f}px">${mm / 10}</text>`; }
    return g + `<circle cx="${(L + 0.05) * C}" cy="${1 * C}" r="${Math.max(14, 0.24 * C)}" class="ci-rot" data-tourne="regle"/>`;
  };
  const equerreSVG = () => {
    const C = U(), f = C / 60;
    let g = `<path d="M0 0 H${8 * C} L0 ${-6 * C} Z M${1.2 * C} ${-1 * C} V${-3.6 * C} L${4.6 * C} ${-1 * C} Z" fill-rule="evenodd" class="ci-corps" data-bouge="equerre"/>`;
    for (let mm = 0; mm <= 75; mm++) { const x = (mm * C) / 10, h = (mm % 10 === 0 ? 0.28 : mm % 5 === 0 ? 0.18 : 0.1) * C; g += `<line x1="${x}" y1="0" x2="${x}" y2="${-h}" class="ci-grad"/>`; if (mm % 10 === 0 && mm) g += `<text x="${x}" y="${-0.4 * C}" class="ci-num" style="font-size:${14 * f}px">${mm / 10}</text>`; }
    for (let mm = 0; mm <= 55; mm++) { const y = -(mm * C) / 10, h = (mm % 10 === 0 ? 0.28 : mm % 5 === 0 ? 0.18 : 0.1) * C; g += `<line x1="0" y1="${y}" x2="${h}" y2="${y}" class="ci-grad"/>`; }
    g += `<path d="M0 ${-0.3 * C} H${0.3 * C} V0" class="ci-angle"/>`;
    return g + `<circle cx="${7.3 * C}" cy="${-0.35 * C}" r="${Math.max(14, 0.22 * C)}" class="ci-rot" data-tourne="equerre"/>`;
  };
  const rapporteurSVG = () => {
    const C = U(), R = 5 * C, f = C / 60;
    let g = `<path d="M${-R} 0 A${R} ${R} 0 0 1 ${R} 0 Z" class="ci-corps" data-bouge="rapporteur"/><circle r="${4 * f}" class="ci-centre"/><line x1="${-R}" y1="0" x2="${R}" y2="0" class="ci-grad"/>`;
    for (let d = 0; d <= 180; d++) {
      const h = (d % 10 === 0 ? 0.3 : d % 5 === 0 ? 0.2 : 0.1) * C, c = Math.cos(rad(d)), s = -Math.sin(rad(d));
      g += `<line x1="${R * c}" y1="${R * s}" x2="${(R - h) * c}" y2="${(R - h) * s}" class="ci-grad"/>`;
      if (d % 10 === 0) g += `<text x="${(R - 0.55 * C) * c}" y="${(R - 0.55 * C) * s + 5 * f}" class="ci-num" style="font-size:${13 * f}px">${d}</text><text x="${(R - 0.9 * C) * c}" y="${(R - 0.9 * C) * s + 5 * f}" class="ci-num2" style="font-size:${11 * f}px">${180 - d}</text>`;
    }
    return g + `<circle cx="${R + 0.3 * C}" cy="${-0.15 * C}" r="${Math.max(14, 0.22 * C)}" class="ci-rot" data-tourne="rapporteur"/>`;
  };
  // Compas dessiné dans le repère de la page (pointe, mine, tête au-dessus du milieu).
  const compasPoints = () => {
    const o = inst.compas, C = U(), r = o.r * C, [px, py] = [o.x * u(), o.y * u()];
    const mx = px + r * Math.cos(rad(o.a)), my = py + r * Math.sin(rad(o.a));
    let nx = -(my - py), ny = mx - px; const L = Math.hypot(nx, ny) || 1, haut = Math.max(1.2 * C, 3.2 * C - r / 3);
    if (ny > 0) { nx = -nx; ny = -ny; } // la tête toujours au-dessus des deux pointes
    return { px, py, mx, my, hx: (px + mx) / 2 + (nx / L) * haut, hy: (py + my) / 2 + (ny / L) * haut };
  };
  const compasSVG = () => {
    const { px, py, mx, my, hx, hy } = compasPoints(), C = U(), f = C / 60;
    return `<g class="ci-compas">
      <line x1="${px}" y1="${py}" x2="${hx}" y2="${hy}" class="ci-jambe"/><line x1="${mx}" y1="${my}" x2="${hx}" y2="${hy}" class="ci-jambe"/>
      <circle cx="${hx}" cy="${hy}" r="${Math.max(16, 0.3 * C)}" class="ci-tete" data-cmp="tete"/>
      <circle cx="${px}" cy="${py}" r="${Math.max(12, 0.2 * C)}" class="ci-pointe" data-cmp="pointe"/>
      <circle cx="${mx}" cy="${my}" r="${Math.max(13, 0.22 * C)}" class="ci-mine" data-cmp="mine"/>
      <text x="${(px + mx) / 2}" y="${(py + my) / 2 - 10 * f}" class="ci-ecart" style="font-size:${16 * f}px">${inst.compas.r.toFixed(1).replace(".", ",")} cm</text></g>`;
  };
  const dessin = { regle: regleSVG, equerre: equerreSVG, rapporteur: rapporteurSVG };
  const maj = () => {
    svg.setAttribute("width", pg.clientWidth); svg.setAttribute("height", pg.clientHeight);
    let h = "";
    for (const n of ["rapporteur", "equerre", "regle"]) if (inst[n]) { const o = inst[n]; h += `<g transform="translate(${o.x * u()} ${o.y * u()}) rotate(${o.a})" class="ci">${dessin[n]()}</g>`; }
    if (inst.compas) h += compasSVG();
    gObj.innerHTML = h;
  };

  // Bords qui guident le stylo (en px de la page).
  const bords = () => {
    const b = [], C = U();
    if (inst.regle) b.push([versPage(inst.regle, 0, 0), versPage(inst.regle, longueurRegle() * C, 0)]);
    if (inst.equerre) { const o = inst.equerre; b.push([versPage(o, 0, 0), versPage(o, 8 * C, 0)], [versPage(o, 0, 0), versPage(o, 0, -6 * C)]); }
    return b;
  };
  const projeter = (p, [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1; const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L; return [a[0] + t * dx, a[1] + t * dy, t]; };
  const bordProche = (p) => { for (const bd of bords()) { const [x, y, t] = projeter(p, bd); if (t > -0.03 && t < 1.03 && Math.hypot(x - p[0], y - p[1]) < Math.max(18, 0.3 * U())) return bd; } return null; };

  const pt = (e) => { const r = pg.getBoundingClientRect(), z = r.width / (pg.offsetWidth || r.width || 1); return [(e.clientX - r.left) / z, (e.clientY - r.top) / z]; };
  const ligneVive = (p) => { gTrace.innerHTML = p ? `<line x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}" class="ci-vif"/>` : ""; };
  const arcVif = (pts) => { gTrace.innerHTML = pts ? `<polyline points="${pts.map((q) => q.join(",")).join(" ")}" class="ci-vif"/>` : ""; };

  const appui = (e) => {
    const t = e.target, p = pt(e);
    const cmp = t.closest?.("[data-cmp]"), tourne = t.closest?.("[data-tourne]"), bouge = t.closest?.("[data-bouge]");
    // Avec le stylo, près d'un bord (dedans ou dehors) on trace le long du bord ; plus loin, on déplace l'instrument.
    const bdStylo = !cmp && !tourne && opts.stylo() ? bordProche(p) : null;
    if (bdStylo) { const q = projeter(p, bdStylo); act = { k: "trait", bd: bdStylo, l: [q[0], q[1], q[0], q[1]] }; ligneVive(act.l); }
    else if (cmp) {
      const o = inst.compas, part = cmp.dataset.cmp;
      act = { k: "cmp", part, p0: p, o0: { ...o } };
      if (part === "tete") { const a = deg(Math.atan2(p[1] - o.y * u(), p[0] - o.x * u())); act.decal = a - o.a; act.a0 = act.a1 = o.a; }
    } else if (tourne) act = { k: "tourne", n: tourne.dataset.tourne };
    else if (bouge) { const o = inst[bouge.dataset.bouge]; act = { k: "bouge", n: bouge.dataset.bouge, dx: p[0] - o.x * u(), dy: p[1] - o.y * u() }; }
    else return false;
    e.preventDefault(); e.stopPropagation();
    try { calque.setPointerCapture(e.pointerId); } catch {}
    act.id = e.pointerId;
    return true;
  };
  const glisse = (e) => {
    if (!act || e.pointerId !== act.id) return;
    const p = pt(e);
    if (act.k === "bouge") { const o = inst[act.n]; o.x = (p[0] - act.dx) / u(); o.y = (p[1] - act.dy) / u(); maj(); }
    else if (act.k === "tourne") {
      const o = inst[act.n], C = U();
      const poignee = { regle: [(longueurRegle() + 0.05) * C, 1 * C], equerre: [7.3 * C, -0.35 * C], rapporteur: [5.3 * C, -0.15 * C] }[act.n];
      let a = deg(Math.atan2(p[1] - o.y * u(), p[0] - o.x * u())) - deg(Math.atan2(poignee[1], poignee[0]));
      const snap = Math.round(a / 15) * 15; o.a = Math.abs(a - snap) < 3 ? snap : Math.round(a); maj();
    } else if (act.k === "cmp") {
      const o = inst.compas, C = U();
      if (act.part === "pointe") { o.x = act.o0.x + (p[0] - act.p0[0]) / u(); o.y = act.o0.y + (p[1] - act.p0[1]) / u(); }
      else if (act.part === "mine") { const r = Math.hypot(p[0] - o.x * u(), p[1] - o.y * u()) / C; o.r = Math.max(0.5, Math.min(20, Math.round(r * 10) / 10)); o.a = deg(Math.atan2(p[1] - o.y * u(), p[0] - o.x * u())); }
      else { // la tête tourne autour de la pointe : la mine trace l'arc
        let a = deg(Math.atan2(p[1] - o.y * u(), p[0] - o.x * u())) - act.decal;
        while (a - act.a1 > 180) a -= 360; while (a - act.a1 < -180) a += 360;
        act.a1 = a; o.a = a;
        arcVif(arcPoints(o, act.a0, a, true));
      }
      maj();
    } else if (act.k === "trait") { const q = projeter(p, act.bd); act.l[2] = q[0]; act.l[3] = q[1]; ligneVive(act.l); }
  };
  // points de l'arc (px de la page, ou unités de page)
  const arcPoints = (o, a0, a1, px) => {
    const lo = Math.min(a0, a1), hi = Math.min(Math.max(a0, a1), lo + 360), n = Math.max(2, Math.ceil((hi - lo) / 3));
    const k = px ? u() : 1, r = (o.r * U()) / u();
    return Array.from({ length: n + 1 }, (_, i) => { const d = lo + ((hi - lo) * i) / n; return [Math.round((o.x + r * Math.cos(rad(d))) * k * 10) / 10, Math.round((o.y + r * Math.sin(rad(d))) * k * 10) / 10]; });
  };
  const lache = (e) => {
    if (!act || (e.pointerId !== act.id && e.type !== "lostpointercapture")) return;
    const fini = act; act = null; gTrace.innerHTML = "";
    const enc = opts.encre();
    if (fini.k === "trait" && enc) {
      const [x1, y1, x2, y2] = fini.l;
      if (Math.hypot(x2 - x1, y2 - y1) > 6) enc.ajouterTrace({ k: "l", p: [x1, y1, x2, y2].map((v) => Math.round((v / u()) * 10) / 10) });
    }
    if (fini.k === "cmp" && fini.part === "tete" && enc && Math.abs(fini.a1 - fini.a0) > 2) enc.ajouterTrace({ k: "s", p: arcPoints(inst.compas, fini.a0, fini.a1, false) });
    opts.change?.();
  };
  calque.addEventListener("pointerdown", (e) => { if (e.target.closest("[data-cmp],[data-tourne],[data-bouge]")) appui(e); });
  calque.addEventListener("pointermove", glisse);
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) calque.addEventListener(t, lache);
  // Le stylo près d'un bord : intercepté avant l'encre (phase de capture sur la page).
  const avantEncre = (e) => { if (!act && (e.pointerType !== "mouse" || e.button === 0) && !e.target.closest(".ch-inst [data-cmp],.ch-inst [data-tourne],.ch-inst [data-bouge],.ch-zone,.ch-props")) appui(e); };
  pg.addEventListener("pointerdown", avantEncre, true);

  const ro = new ResizeObserver(maj); ro.observe(pg);
  return {
    actifs: () => Object.keys(inst),
    basculer(n, vue) {
      if (inst[n]) { delete inst[n]; maj(); return false; }
      // posé dans la partie visible de la page, à gauche
      const C = U(), x = (vue.x + 40) / u(), y = (vue.y + (n === "equerre" ? 6.6 * C : n === "rapporteur" ? 5.6 * C : n === "compas" ? 4.2 * C : 2.2 * C)) / u();
      inst[n] = n === "compas" ? { x: x + (5 * C) / u(), y, a: 0, r: 3 } : { x, y, a: 0 };
      maj(); return true;
    },
    etat: () => JSON.parse(JSON.stringify(inst)),
    charger(e) { for (const k of Object.keys(inst)) delete inst[k]; Object.assign(inst, e ?? {}); maj(); },
    maj,
    detruire() { ro.disconnect(); pg.removeEventListener("pointerdown", avantEncre, true); calque.remove(); },
  };
}

// ---------- calculatrice ----------
const TOUCHES = [["C", "vider"], ["⌫", "retour"], ["÷", "op"], ["×", "op"], ["7"], ["8"], ["9"], ["−", "op"], ["4"], ["5"], ["6"], ["+", "op"], ["1"], ["2"], ["3"], ["=", "egal"], ["0", "chiffre", "zero"], [",", "virgule"]];
// 12+3×4 → 24 (priorité de × et ÷), virgule française, 10 chiffres significatifs.
export function calculer(expr) {
  const t = String(expr).replace(/,/g, ".").match(/\d+(\.\d*)?|[+−×÷-]/g);
  if (!t) return null;
  const nb = [], ops = [];
  let attendNombre = true, signe = 1;
  for (const x of t) {
    if (/\d/.test(x)) { if (!attendNombre) return null; nb.push(signe * parseFloat(x)); signe = 1; attendNombre = false; }
    else if (attendNombre) { if (x === "−" || x === "-") signe = -signe; else return null; }
    else { ops.push(x === "-" ? "−" : x); attendNombre = true; }
  }
  if (attendNombre) return null;
  // × et ÷ d'abord
  const n2 = [nb[0]], o2 = [];
  for (let i = 0; i < ops.length; i++) {
    const b = nb[i + 1];
    if (ops[i] === "×") n2[n2.length - 1] *= b;
    else if (ops[i] === "÷") { if (b === 0) return NaN; n2[n2.length - 1] /= b; }
    else { o2.push(ops[i]); n2.push(b); }
  }
  let r = n2[0];
  o2.forEach((o, i) => { r = o === "+" ? r + n2[i + 1] : r - n2[i + 1]; });
  return parseFloat(r.toPrecision(10));
}
const ecrire = (n) => (Number.isNaN(n) ? "Impossible" : n == null ? "" : String(n).replace(".", ",").replace("-", "−"));

export function creerCalculatrice(hote, { fermer, ic }) {
  const box = document.createElement("div");
  box.className = "ch-calc"; box.tabIndex = -1;
  box.innerHTML = `<div class="ch-calc-barre"><span class="ch-calc-poignee">${ic("calculator")}</span><button class="ch-calc-x" aria-label="Fermer la calculatrice" title="Fermer">${ic("x")}</button></div>
    <div class="ch-calc-ecran"><div class="ch-calc-expr"></div><div class="ch-calc-res">0</div></div>
    <div class="ch-calc-touches">${TOUCHES.map(([t, k = "chiffre", cl = ""]) => `<button data-t="${t}" data-k="${k}" class="${k} ${cl}" ${k === "retour" ? `aria-label="Effacer le dernier chiffre"` : ""}>${k === "retour" ? ic("delete") : t}</button>`).join("")}</div>`;
  hote.appendChild(box);
  let expr = "", resultat = null;
  const afficher = () => {
    box.querySelector(".ch-calc-expr").textContent = resultat != null ? expr + " =" : "";
    box.querySelector(".ch-calc-res").textContent = resultat != null ? ecrire(resultat) : expr || "0";
  };
  const touche = (t, k) => {
    if (k === "vider") { expr = ""; resultat = null; }
    else if (k === "retour") { if (resultat != null) resultat = null; else expr = expr.slice(0, -1); }
    else if (k === "egal") { if (expr) resultat = calculer(expr); }
    else {
      if (resultat != null) { expr = k === "op" && !Number.isNaN(resultat) ? ecrire(resultat) : ""; resultat = null; }
      if (k === "op" && /[+−×÷]$/.test(expr)) expr = t === "−" && !/−$/.test(expr) && /[×÷]$/.test(expr) ? expr + t : expr.slice(0, -1) + t;
      else if (k === "virgule") { const der = expr.split(/[+−×÷]/).pop(); if (!der.includes(",")) expr += der ? "," : "0,"; }
      else if (k === "op" && !expr && t !== "−") return;
      else expr += t;
    }
    afficher();
  };
  box.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) e.preventDefault(); });
  box.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.classList.contains("ch-calc-x")) return fermer();
    touche(b.dataset.t, b.dataset.k);
  });
  box.addEventListener("keydown", (e) => {
    const m = { "*": ["×", "op"], "/": ["÷", "op"], "-": ["−", "op"], "+": ["+", "op"], Enter: ["=", "egal"], "=": ["=", "egal"], Backspace: ["⌫", "retour"], Escape: ["C", "vider"], ",": [",", "virgule"], ".": [",", "virgule"] }[e.key] ?? (/^\d$/.test(e.key) ? [e.key, "chiffre"] : null);
    if (m) { e.preventDefault(); touche(...m); }
  });
  // déplacer par la barre
  const poignee = box.querySelector(".ch-calc-barre");
  let g = null;
  poignee.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    e.preventDefault(); try { poignee.setPointerCapture(e.pointerId); } catch {}
    g = { id: e.pointerId, x: e.clientX - box.offsetLeft, y: e.clientY - box.offsetTop };
  });
  poignee.addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.id) return;
    box.style.left = Math.max(0, Math.min(hote.clientWidth - box.offsetWidth, e.clientX - g.x)) + "px";
    box.style.top = Math.max(0, Math.min(hote.clientHeight - 60, e.clientY - g.y)) + "px";
  });
  for (const t of ["pointerup", "pointercancel"]) poignee.addEventListener(t, () => { g = null; });
  box.style.left = Math.max(0, hote.clientWidth - 320) + "px"; box.style.top = "110px";
  afficher(); box.focus({ preventScroll: true });
  return { el: box, detruire: () => box.remove() };
}
