// v0.249 : plan de classe (Mes élèves › Plan de classe). Kiara 2026-12-11 : « le tableau et les chaises des enfants,
// rien d'autre. Le strict minimum », très rapide à faire, comme un petit jeu.
//
// Une salle par classe : state.reglages.plans[classeId] = { places: [{ id, x, y, e? }], tableaux: [{ id, x, y, v? }] }
// en cases (salle de L × H cases, pas d'un demi). e = id de l'élève assis. Gardé dans les réglages : sauvegarde,
// synchro chiffrée et retour en arrière (Ctrl+Z) s'en occupent comme du reste.
// Quatre vues : Salle (poser, déplacer, retirer chaises et tableau), Élèves (placer les prénoms), Appel (un geste par
// absent, écrit dans l'appel du jour), Groupes (par tables proches ou au hasard, en couleur). Le dé tire au sort.

export const L = 14, H = 10;
const COULEURS = ["#e8590c", "#1c7ed6", "#2b8a3e", "#d6336c", "#7048e8", "#0c8599", "#a61e4d", "#5c940d"];
const uidP = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const snap = (v) => Math.round(v * 2) / 2;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

// ----- salles de départ -----
export function salleDeBase(type, n) {
  n = borne(+n || 24, 1, 40);
  const places = [];
  const pose = (x, y) => { if (places.length < n) places.push({ id: uidP(), x, y }); };
  if (type === "ilots") {
    for (const y of [2.2, 5, 7.8]) for (const x of [1.5, 6, 10.5]) { pose(x, y); pose(x + 1, y); pose(x, y + 1); pose(x + 1, y + 1); }
    for (const y of [2.2, 5, 7.8]) for (const x of [3.75, 8.25]) { pose(x, y); pose(x, y + 1); } // au-delà de 36 : entre les îlots
  } else if (type === "u") {
    for (let y = 2; y <= 8; y++) pose(1, y);
    for (let x = 2; x <= 11; x++) pose(x, 9);
    for (let y = 8; y >= 2; y--) pose(12, y);
    for (let y = 3.5; y <= 7.5; y++) { pose(4, y); pose(9, y); }
    for (let x = 5; x <= 8; x++) pose(x, 7.5);
  } else {
    // rangées de tables à deux, quatre par rang, jusqu'à cinq rangs
    for (const y of [2, 3.6, 5.2, 6.8, 8.4]) for (const x of [1, 4.5, 8, 11.5]) { pose(x, y); pose(x + 1, y); }
  }
  return { places, tableaux: [{ id: uidP(), x: 4.5, y: 0.2 }] };
}

// Groupes de places proches (chaises qui se touchent ou presque : même table, même îlot)
export function groupesProches(places) {
  const g = new Map(), id = (p) => p.id;
  const parent = new Map(places.map((p) => [id(p), id(p)]));
  const find = (a) => { while (parent.get(a) !== a) a = parent.get(a); return a; };
  for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) {
    const a = places[i], b = places[j];
    if (Math.abs(a.x - b.x) <= 1.05 && Math.abs(a.y - b.y) <= 1.05) parent.set(find(id(a)), find(id(b)));
  }
  for (const p of places) { const r = find(id(p)); if (!g.has(r)) g.set(r, []); g.get(r).push(p); }
  return [...g.values()];
}

// Tailles de groupes pour n élèves par groupes de « par » : écart d'un élève au plus (21 par 4 → 4,4,4,3,3,3)
export function tailles(n, par) {
  if (!n) return [];
  const k = Math.max(1, Math.ceil(n / par)), t = Array(k).fill(Math.floor(n / k));
  for (let i = 0; i < n % k; i++) t[i]++;
  return t;
}

// Groupes de « par » élèves (écart d'un au plus) assis près les uns des autres. On commence par la table
// ou l'îlot qui a le moins de places restantes (un îlot qui fait juste la bonne taille reste entier),
// puis on ajoute la place la plus proche du groupe, en préférant le même îlot.
export function groupesParTaille(places, par) {
  const ilot = new Map();
  groupesProches(places).forEach((c, i) => c.forEach((p) => ilot.set(p.id, i)));
  const reste = [...places], T = tailles(places.length, par), G = [];
  const restants = (i) => reste.filter((p) => ilot.get(p.id) === i).length;
  const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.1) * (ilot.get(a.id) === ilot.get(b.id) ? 0.5 : 1);
  while (reste.length) {
    reste.sort((a, b) => restants(ilot.get(a.id)) - restants(ilot.get(b.id)) || a.y - b.y || a.x - b.x);
    const graine = reste.shift(), n = restants(ilot.get(graine.id)) + 1;
    const k = T.includes(n) ? T.indexOf(n) : 0, t = T.splice(k, 1)[0];
    const g = [graine];
    while (g.length < t && reste.length) {
      let best = 0, d = Infinity;
      reste.forEach((p, i) => { const e = Math.min(...g.map((q) => dist(p, q))); if (e < d) { d = e; best = i; } });
      g.push(reste.splice(best, 1)[0]);
    }
    G.push(g);
  }
  // retouche : échanger deux élèves de groupes différents tant que les groupes deviennent plus serrés
  const cout = (g) => g.reduce((s, a) => s + g.reduce((t, b) => t + dist(a, b) ** 2, 0), 0) / g.length;
  for (let tour = 0, mieux = true; mieux && tour < 30; tour++) {
    mieux = false;
    for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) for (let a = 0; a < G[i].length; a++) for (let b = 0; b < G[j].length; b++) {
      const avant = cout(G[i]) + cout(G[j]);
      [G[i][a], G[j][b]] = [G[j][b], G[i][a]];
      if (cout(G[i]) + cout(G[j]) < avant - 1e-9) mieux = true; else [G[i][a], G[j][b]] = [G[j][b], G[i][a]];
    }
  }
  const haut = (g) => Math.min(...g.map((p) => p.y * 100 + p.x));
  return G.sort((a, b) => haut(a) - haut(b));
}

// ----- dessin -----
// opts : { mode, noms: id -> prénom, etat: id -> "A" | "R", groupes: placeId -> n°, choisi: placeId, sel: id, imprime }
export function salleHTML(plan, opts = {}) {
  const pc = (v, t) => `${(v / t) * 100}%`;
  const places = plan.places.map((p) => {
    const nom = p.e ? opts.noms?.(p.e) : "", st = p.e ? opts.etat?.(p.e) : "", g = opts.groupes?.get(p.id);
    const cls = ["pl-place", nom ? "occupee" : "libre", st === "A" ? "absent" : st === "R" ? "retard" : "", opts.sel === p.id ? "sel" : "", opts.choisi === p.id ? "choisi" : "", g != null ? "groupe" : ""].filter(Boolean).join(" ");
    return `<div class="${cls}" data-place="${p.id}" style="left:${pc(p.x, L)};top:${pc(p.y, H)};${g != null ? `--g:${COULEURS[g % COULEURS.length]}` : ""}" ${nom ? `title="${esc(nom)}"` : ""}>
      <i class="pl-chaise" aria-hidden="true"></i>${nom ? `<span class="pl-nom">${esc(nom)}</span>` : ""}</div>`;
  }).join("");
  const tableaux = plan.tableaux.map((t) => `<div class="pl-tableau ${t.v ? "v" : ""} ${opts.sel === t.id ? "sel" : ""}" data-tableau="${t.id}" style="left:${pc(t.x, L)};top:${pc(t.y, H)}"><span>Tableau</span></div>`).join("");
  return `<div class="pl-salle ${opts.mode ? `m-${opts.mode}` : ""} ${opts.imprime ? "imprime" : ""}" style="--L:${L};--H:${H}">${opts.mode === "salle" ? `<div class="pl-grille" aria-hidden="true"></div>` : ""}${tableaux}${places}</div>`;
}
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

// ----- la page -----
// ctx : { app, picto, plan(), creer(plan), sauver(), eleves(), appel: { lire(id), basculer(id), resume() }, toast, imprimer(html), mode, openModal, closeModal }
export function viewPlan(ctx, modeDepart = "salle") {
  const { app, picto } = ctx;
  let mode = ["salle", "eleves", "appel", "groupes"].includes(modeDepart) ? modeDepart : "salle";
  let surAccueil = null;
  let sel = null, choisiNom = null, choisi = null, groupes = null, typeGroupes = "proches", parGroupe = 4;
  const P = () => ctx.plan();
  const noms = new Map(ctx.eleves().map((e) => [e.id, e.prenom]));
  // un élève qui n'est plus dans la classe libère sa place (sans rien enregistrer tant qu'on ne change rien)
  const nomDe = (id) => noms.get(id);
  const MODES = [["salle", "layout-dashboard", "Salle"], ["eleves", "users", "Élèves"], ["appel", "circle-check", "Appel"], ["groupes", "shapes", "Groupes"]];

  function aPlacer() { const assis = new Set(P()?.places.map((p) => p.e).filter((e) => noms.has(e))); return ctx.eleves().filter((e) => !assis.has(e.id)); }
  function calculerGroupes() {
    const plan = P(); if (!plan) return null;
    const presentes = plan.places.filter((p) => p.e && noms.has(p.e) && ctx.appel.lire(p.e) !== "A");
    const m = new Map();
    if (typeGroupes === "proches") groupesParTaille(presentes, parGroupe).forEach((G, i) => G.forEach((p) => m.set(p.id, i)));
    else {
      const L2 = [...presentes].sort(() => Math.random() - 0.5), k = tailles(L2.length, parGroupe).length;
      L2.forEach((p, i) => m.set(p.id, i % k));
    }
    return m;
  }

  function groupesTexte() {
    if (!groupes) return "";
    const n = new Map(); groupes.forEach((g) => n.set(g, (n.get(g) || 0) + 1));
    const t = [...n.values()].sort((a, b) => b - a);
    return `<span class="pl-nb-g">${n.size} groupe${n.size > 1 ? "s" : ""}${t.length && t[0] !== t[t.length - 1] ? ` (${t[0]} ou ${t[t.length - 1]})` : ""}</span>`;
  }

  function dessiner() {
    const plan = P();
    if (!plan) return accueil();
    const st = mode === "appel" ? ctx.appel.resume() : null;
    const barre = `<div class="pl-barre">
      <div class="seg pl-modes">${MODES.map(([k, i, n]) => `<button type="button" class="ico-tel ${mode === k ? "on" : ""}" data-mode="${k}" title="${n}" aria-pressed="${mode === k}">${picto(i)} ${n}</button>`).join("")}</div>
      <span class="colle"><button type="button" class="ghost ico-tel" data-act="tirer" title="Tirer au sort un élève présent">${picto("dices")} <span class="pc-seul">Tirer au sort</span></button><button type="button" class="ghost ico-tel" data-act="imprimer" title="Imprimer le plan">${picto("printer")}</button></span>
    </div>`;
    let tete = "", cote = "";
    if (mode === "salle") {
      tete = `<p class="pl-aide">${picto("pointer")} Touche une case vide pour poser une chaise. Glisse pour déplacer. Touche une chaise ou le tableau pour ${sel ? "les options" : "le choisir"}.</p>`;
      cote = `<div class="pl-palette" aria-label="À poser">
        <button type="button" class="ghost" data-poser="chaise" title="Ajouter une chaise">${'<i class="pl-chaise" aria-hidden="true"></i>'}<span>Chaise</span></button>
        <button type="button" class="ghost" data-poser="tableau" title="Ajouter un tableau"><i class="pl-mini-tableau" aria-hidden="true"></i><span>Tableau</span></button>
        <button type="button" class="ghost" data-act="recommencer" title="Repartir d'une salle de départ">${picto("rotate-ccw")}<span>Recommencer</span></button>
      </div>`;
    } else if (mode === "eleves") {
      const L2 = aPlacer();
      tete = `<p class="pl-aide">${picto("pointer")} Touche un prénom puis une chaise, ou glisse-le. Touche deux élèves assis pour les échanger.</p>`;
      cote = `<div class="pl-liste"><b>À placer${L2.length ? ` <small>${L2.length}</small>` : ""}</b>
        <div class="pl-noms">${L2.length ? L2.map((e) => `<button type="button" class="pl-n ${choisiNom === e.id ? "on" : ""}" data-nom="${e.id}">${esc(e.prenom)}</button>`).join("") : `<span class="pl-vide">${picto("circle-check")} Tout le monde a sa place.</span>`}</div>
        <span class="colle plein"><button type="button" class="ghost" data-act="hasard" ${L2.length ? "" : "disabled"}>${picto("shuffle")} Au hasard</button><button type="button" class="ghost" data-act="vider" title="Retirer tous les élèves du plan">${picto("eraser")}</button></span></div>`;
    } else if (mode === "appel") {
      tete = `<p class="pl-aide"><b>${st.date}</b> · ${st.demi} · <b>${st.presents} présent${st.presents > 1 ? "s" : ""}</b>${st.absents.length ? ` · absent${st.absents.length > 1 ? "s" : ""} : ${st.absents.map(esc).join(", ")}` : ""}${st.retards.length ? ` · en retard : ${st.retards.map(esc).join(", ")}` : ""}. <a href="#/appel">Page Appel</a></p>`;
    } else if (mode === "groupes") {
      groupes ??= calculerGroupes();
      tete = `<div class="pl-aide pl-grp"><span class="seg"><button type="button" data-grp="proches" class="${typeGroupes === "proches" ? "on" : ""}">Tables proches</button><button type="button" data-grp="hasard" class="${typeGroupes === "hasard" ? "on" : ""}">Au hasard</button></span>
        <span class="colle pl-par"><button type="button" class="ghost" data-nb="-1" aria-label="Groupes plus petits">${picto("minus")}</button><span class="pl-nb">par ${parGroupe}</span><button type="button" class="ghost" data-nb="1" aria-label="Groupes plus grands">${picto("plus")}</button></span>${typeGroupes === "hasard" ? `<button type="button" class="ghost" data-act="melanger" title="Refaire les groupes">${picto("shuffle")}</button>` : ""}${groupesTexte()}</div>`;
    }
    const opts = { mode, noms: nomDe, etat: (e) => ctx.appel.lire(e), groupes: mode === "groupes" ? groupes ?? (groupes = calculerGroupes()) : null, choisi, sel: mode === "salle" ? sel : mode === "eleves" ? choisi : null };
    app.innerHTML = `<div class="pl-page">${barre}${tete}<div class="pl-corps ${cote ? "avec-cote" : ""}"><div class="pl-cadre">${salleHTML(plan, opts)}</div>${cote}</div></div>`;
    $(".pl-salle").insertAdjacentHTML("beforeend", outilsSel());
    brancher();
  }
  // petite barre au-dessus de ce qui est choisi (vue Salle)
  function outilsSel() {
    if (mode !== "salle" || !sel) return "";
    const plan = P(), p = plan.places.find((x) => x.id === sel), t = plan.tableaux.find((x) => x.id === sel), o = p ?? t; if (!o) return "";
    // près du haut de la salle, la barre passe dessous (sinon elle sortirait du cadre)
    const haut = t ? (t.v ? 5 : 0.4) : 1, dessous = o.y < 1.2;
    return `<div class="pl-mini ${dessous ? "dessous" : ""}" style="left:${(o.x / L) * 100}%;top:${((dessous ? o.y + haut : o.y) / H) * 100}%">
      ${t ? `<button type="button" data-act="tourner" title="Tourner le tableau" aria-label="Tourner">${picto("rotate-cw")}</button>` : `<button type="button" data-act="dupliquer" title="Une chaise à côté" aria-label="Dupliquer">${picto("copy")}</button>`}
      <button type="button" data-act="retirer" title="Retirer" aria-label="Retirer">${picto("trash-2")}</button></div>`;
  }

  // ----- première fois : salle de départ -----
  function accueil() {
    app.innerHTML = `<div class="pl-page"><section class="sheet pl-depart"><h2>Le plan de ta classe</h2><p class="hint">Choisis une salle proche de la tienne. Tu pourras tout déplacer ensuite.</p>
      <div class="pl-bases">${[["rangees", "Rangées"], ["ilots", "Îlots"], ["u", "En U"]].map(([k, n], i) => `<button type="button" class="pl-base ${i === 0 ? "on" : ""}" data-base="${k}">${salleHTML(salleDeBase(k, Math.max(ctx.eleves().length, 1)), { imprime: true })}<b>${n}</b></button>`).join("")}</div>
      <div class="pl-depart-bas"><label>Nombre de places <input type="number" id="plN" min="1" max="40" value="${Math.max(ctx.eleves().length, 1)}" inputmode="numeric"></label>
      <span class="sp"></span><span class="colle"><button type="button" class="ghost" data-act="vide">Salle vide</button><button type="button" class="primary" data-act="commencer">Commencer</button></span></div></section></div>`;
    let base = "rangees";
    const majBases = () => { const n = +$("#plN").value || 1; app.querySelectorAll("[data-base]").forEach((b) => { b.classList.toggle("on", b.dataset.base === base); b.firstElementChild.outerHTML = salleHTML(salleDeBase(b.dataset.base, n), { imprime: true }); }); };
    surAccueil = (e) => {
      const b = e.target.closest("[data-base]"); if (b) { base = b.dataset.base; majBases(); return; }
      const a = e.target.closest("[data-act]")?.dataset.act;
      if (a === "commencer" || a === "vide") {
        const plan = a === "vide" ? { places: [], tableaux: [{ id: uidP(), x: 4.5, y: 0.2 }] } : salleDeBase(base, $("#plN").value);
        if (a === "commencer" && ctx.eleves().length) placerAuHasard(plan, ctx.eleves());
        ctx.creer(plan); mode = a === "vide" ? "salle" : "eleves"; dessiner();
      }
    };
    app.oninput = (e) => { if (e.target.id === "plN") majBases(); };
  }
  const $ = (s) => app.querySelector(s);
  function placerAuHasard(plan, eleves) {
    const assis = new Set(plan.places.map((p) => p.e).filter((e) => noms.has(e)));
    const libres = plan.places.filter((p) => !p.e || !noms.has(p.e)).sort(() => Math.random() - 0.5);
    const L2 = eleves.filter((e) => !assis.has(e.id)).sort(() => Math.random() - 0.5);
    L2.forEach((e, i) => { if (libres[i]) libres[i].e = e.id; });
    return Math.min(L2.length, libres.length);
  }

  // ----- gestes sur la salle (souris, doigt, stylet) -----
  function brancher() {
    const salle = $(".pl-salle"); if (!salle) return;
    let geste = null;
    const enCases = (ev) => { const r = salle.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * L, y: ((ev.clientY - r.top) / r.height) * H }; };
    salle.onpointerdown = (ev) => {
      if (ev.button > 0 || ev.target.closest(".pl-mini")) return;
      const pEl = ev.target.closest("[data-place]"), tEl = ev.target.closest("[data-tableau]");
      const plan = P(), c = enCases(ev);
      const obj = pEl ? plan.places.find((p) => p.id === pEl.dataset.place) : tEl ? plan.tableaux.find((t) => t.id === tEl.dataset.tableau) : null;
      geste = { x0: ev.clientX, y0: ev.clientY, c0: c, obj, el: pEl || tEl, bouge: false, type: pEl ? "place" : tEl ? "tableau" : "vide", ox: obj?.x, oy: obj?.y };
      if (mode === "salle" && obj || mode === "eleves" && pEl && obj?.e) salle.setPointerCapture(ev.pointerId);
    };
    salle.onpointermove = (ev) => {
      if (!geste) return;
      if (!geste.bouge && Math.hypot(ev.clientX - geste.x0, ev.clientY - geste.y0) < 6) return;
      geste.bouge = true;
      const c = enCases(ev);
      if (mode === "salle" && geste.obj) {
        const larg = geste.type === "tableau" ? (geste.obj.v ? 0.4 : 5) : 1, haut = geste.type === "tableau" ? (geste.obj.v ? 5 : 0.4) : 1;
        const nx = borne(snap(geste.ox + c.x - geste.c0.x), 0, L - larg), ny = borne(snap(geste.oy + c.y - geste.c0.y), 0, H - haut);
        geste.el.style.left = `${(nx / L) * 100}%`; geste.el.style.top = `${(ny / H) * 100}%`; geste.nx = nx; geste.ny = ny;
        salle.classList.add("glisse"); $(".pl-mini")?.remove();
      } else if (mode === "eleves" && geste.obj?.e) {
        // fantôme du prénom qui suit le doigt
        let f = document.querySelector(".pl-fantome");
        if (!f) { f = document.createElement("div"); f.className = "pl-fantome"; f.textContent = nomDe(geste.obj.e) ?? ""; document.body.append(f); }
        f.style.left = `${ev.clientX}px`; f.style.top = `${ev.clientY}px`;
      }
    };
    salle.onpointerup = (ev) => {
      const g = geste; geste = null; if (!g) return;
      salle.classList.remove("glisse"); document.querySelector(".pl-fantome")?.remove();
      const plan = P();
      if (g.bouge) {
        if (mode === "salle" && g.obj && g.nx != null) { g.obj.x = g.nx; g.obj.y = g.ny; sel = g.obj.id; ctx.sauver(); dessiner(); }
        else if (mode === "eleves" && g.obj?.e) {
          const cible = document.elementFromPoint(ev.clientX, ev.clientY)?.closest("[data-place]");
          const q = cible && plan.places.find((p) => p.id === cible.dataset.place);
          if (q && q !== g.obj) { [q.e, g.obj.e] = [g.obj.e, q.e]; if (!g.obj.e) delete g.obj.e; ctx.sauver(); }
          else if (!q && document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".pl-liste")) { delete g.obj.e; ctx.sauver(); }
          choisi = null; dessiner();
        }
        return;
      }
      toucher(g, plan);
    };
    salle.onpointercancel = () => { geste = null; document.querySelector(".pl-fantome")?.remove(); };
    // prénom glissé depuis la liste vers une chaise
    app.querySelectorAll("[data-nom]").forEach((b) => {
      b.onpointerdown = (ev) => {
        const id = b.dataset.nom, x0 = ev.clientX, y0 = ev.clientY; let f = null;
        b.setPointerCapture(ev.pointerId);
        b.onpointermove = (e2) => {
          if (!f && Math.hypot(e2.clientX - x0, e2.clientY - y0) < 6) return;
          if (!f) { f = document.createElement("div"); f.className = "pl-fantome"; f.textContent = noms.get(id); document.body.append(f); }
          f.style.left = `${e2.clientX}px`; f.style.top = `${e2.clientY}px`;
        };
        b.onpointerup = (e2) => {
          b.onpointermove = b.onpointerup = null;
          if (!f) { choisiNom = choisiNom === id ? null : id; return dessiner(); }
          f.remove();
          const cible = document.elementFromPoint(e2.clientX, e2.clientY)?.closest("[data-place]");
          const q = cible && P().places.find((p) => p.id === cible.dataset.place);
          if (q) { q.e = id; choisiNom = null; ctx.sauver(); }
          dessiner();
        };
      };
    });
  }
  function toucher(g, plan) {
    if (mode === "salle") {
      if (g.obj) { sel = sel === g.obj.id ? null : g.obj.id; return dessiner(); }
      if (sel) { sel = null; return dessiner(); }
      const px = borne(snap(g.c0.x - 0.5), 0, L - 1), py = borne(snap(g.c0.y - 0.5), 0, H - 1);
      if (plan.places.some((p) => Math.abs(p.x - px) < 0.9 && Math.abs(p.y - py) < 0.9)) return;
      plan.places.push({ id: uidP(), x: px, y: py }); ctx.sauver(); return dessiner();
    }
    if (mode === "eleves" && g.type === "place") {
      const p = g.obj;
      if (choisiNom) { if (p.e && noms.has(p.e)) { /* la place était prise : l'élève assis retourne dans la liste */ } p.e = choisiNom; choisiNom = null; ctx.sauver(); return dessiner(); }
      if (choisi && choisi !== p.id) { const q = plan.places.find((x) => x.id === choisi); if (q) { [q.e, p.e] = [p.e, q.e]; if (!q.e) delete q.e; if (!p.e) delete p.e; ctx.sauver(); } choisi = null; return dessiner(); }
      choisi = choisi === p.id || !p.e ? null : p.id; return dessiner();
    }
    if (mode === "appel" && g.type === "place" && g.obj.e && noms.has(g.obj.e)) { ctx.appel.basculer(g.obj.e); groupes = null; return dessiner(); }
  }

  // ----- boutons -----
  app.onclick = (e) => {
    if (!P()) return surAccueil?.(e);
    const b = e.target.closest("button"); if (!b) return;
    const plan = P();
    if (b.dataset.mode) { mode = b.dataset.mode; sel = choisi = choisiNom = null; groupes = null; return dessiner(); }
    if (b.dataset.grp) { typeGroupes = b.dataset.grp; groupes = null; return dessiner(); }
    if (b.dataset.nb) { parGroupe = borne(parGroupe + +b.dataset.nb, 2, 8); groupes = null; return dessiner(); }
    if (b.dataset.poser === "chaise") {
      // première case libre en partant du bas de la salle
      for (let y = H - 1; y >= 1; y--) for (let x = 0.5; x <= L - 1.5; x++) {
        if (!plan.places.some((p) => Math.abs(p.x - x) < 0.9 && Math.abs(p.y - y) < 0.9)) { const p = { id: uidP(), x, y }; plan.places.push(p); sel = p.id; ctx.sauver(); return dessiner(); }
      }
      return ctx.toast("Plus de place libre dans la salle.");
    }
    if (b.dataset.poser === "tableau") { const t = { id: uidP(), x: 0.2, y: 2.5, v: true }; plan.tableaux.push(t); sel = t.id; ctx.sauver(); return dessiner(); }
    const a = b.dataset.act;
    if (a === "retirer") { plan.places = plan.places.filter((p) => p.id !== sel); plan.tableaux = plan.tableaux.filter((t) => t.id !== sel); sel = null; ctx.sauver(); return dessiner(); }
    if (a === "dupliquer") {
      const p = plan.places.find((x) => x.id === sel); if (!p) return;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2]]) {
        const x = p.x + dx, y = p.y + dy;
        if (x >= 0 && x <= L - 1 && y >= 0 && y <= H - 1 && !plan.places.some((q) => Math.abs(q.x - x) < 0.9 && Math.abs(q.y - y) < 0.9)) { const q = { id: uidP(), x, y }; plan.places.push(q); sel = q.id; ctx.sauver(); return dessiner(); }
      }
      return;
    }
    if (a === "tourner") { const t = plan.tableaux.find((x) => x.id === sel); if (!t) return; t.v = !t.v; if (t.v) { t.x = borne(t.x, 0, L - 0.4); t.y = borne(t.y, 0, H - 5); } else { t.x = borne(t.x, 0, L - 5); t.y = borne(t.y, 0, H - 0.4); } if (!t.v) delete t.v; ctx.sauver(); return dessiner(); }
    if (a === "recommencer") { if (confirm("Repartir d'une salle de départ ? Ton plan actuel est remplacé (Ctrl+Z pour revenir).")) { ctx.creer(null); mode = "salle"; sel = null; return dessiner(); } return; }
    if (a === "hasard") { const n = placerAuHasard(plan, ctx.eleves()); if (!n) ctx.toast("Plus de chaise libre : ajoute des chaises dans Salle."); ctx.sauver(); return dessiner(); }
    if (a === "vider") { if (confirm("Retirer tous les élèves du plan ? Les chaises restent.")) { plan.places.forEach((p) => delete p.e); ctx.sauver(); return dessiner(); } return; }
    if (a === "melanger") { groupes = null; return dessiner(); }
    if (a === "tirer") {
      const L2 = plan.places.filter((p) => p.e && noms.has(p.e) && ctx.appel.lire(p.e) !== "A");
      if (!L2.length) return ctx.toast("Personne n'est placé sur le plan.");
      const fin = L2[Math.floor(Math.random() * L2.length)];
      // petit défilement avant de s'arrêter, sauf si les animations sont réduites
      const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("moins-anim");
      let n = reduit ? 0 : 10;
      const tour = () => {
        choisi = n > 0 ? L2[Math.floor(Math.random() * L2.length)].id : fin.id;
        app.querySelectorAll(".pl-place.choisi").forEach((x) => x.classList.remove("choisi"));
        app.querySelector(`[data-place="${choisi}"]`)?.classList.add("choisi");
        if (n-- > 0) setTimeout(tour, 70 + (10 - n) * 18); else ctx.toast(nomDe(fin.e));
      };
      return tour();
    }
    if (a === "imprimer") return ctx.imprimer(salleHTML(plan, { noms: nomDe, imprime: true }));
  };
  dessiner();
}
