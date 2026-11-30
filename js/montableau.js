// Mon tableau (prototype v0.50) : un espace de projection complet, que chaque prof compose.
// - Des zones qui remplissent l'écran, chacune avec un outil. On les divise et on les fusionne comme les
//   « areas » de Blender : on attrape le coin d'une zone et on glisse vers l'intérieur (diviser) ou vers la
//   zone voisine (fusionner). Un appui simple sur le coin ouvre le menu de la zone.
// - Un dock en bas avec les outils choisis : toucher = afficher dans la zone active, glisser = déposer
//   dans une zone. « Personnaliser » permet d'ajouter, retirer et réordonner les outils du dock.
// - Plusieurs tableaux nommés (reglages.monTableau), des modèles (base, maths, français, sciences), et on
//   change de tableau pendant la projection.
//
// Arbre des zones : feuille { id, o } (o = id d'outil ou null) ; coupe { id, d, r, a, b }
// (d = "row" côte à côte, "col" l'une sur l'autre ; r = part de a, entre 0 et 1).
import { picto } from "./pictos.js";
import { glisser } from "./glisser.js";

const uid = () => Math.random().toString(36).slice(2, 9);
const F = (o = null) => ({ id: uid(), o });
const C = (d, r, a, b) => ({ id: uid(), d, r, a, b });
const MIN = 0.12; // une zone ne descend pas sous 12 % de sa coupe

export const MODELES = [
  { id: "base", nom: "Tableau de base", desc: "Cahier au tableau et minuteur", dock: ["cahier", "ardoise", "date", "minuteur", "tirage", "groupes", "voix", "horloge", "des", "globe"],
    racine: () => C("row", 0.72, F("cahier"), F("minuteur")) },
  { id: "maths", nom: "Maths", desc: "Ardoise et droite graduée", dock: ["ardoise", "pose", "calcul", "droite", "cadre", "fractions", "geometrie", "horloge", "des", "minuteur"],
    racine: () => C("row", 0.5, F("ardoise"), F("droite")) },
  { id: "francais", nom: "Français", desc: "Cahier et mots baladeurs", dock: ["cahier", "etiquettes", "conjugaison", "homophones", "sons", "vocabulaire", "fluence", "pendu", "minuteur"],
    racine: () => C("row", 0.55, F("cahier"), F("etiquettes")) },
  { id: "sciences", nom: "Sciences et monde", desc: "Ardoise et globe", dock: ["ardoise", "globe", "systeme-solaire", "lune", "cycle-eau", "etats-eau", "regions", "minuteur"],
    racine: () => C("row", 0.45, F("ardoise"), F("globe")) },
];

const copieArbre = (n) => (n.d ? C(n.d, n.r, copieArbre(n.a), copieArbre(n.b)) : F(n.o));
const feuilles = (n) => (n.d ? [...feuilles(n.a), ...feuilles(n.b)] : [n]);
// parent et côté d'un nœud
const trouver = (n, id, parent = null) => {
  if (n.id === id) return { n, parent };
  if (!n.d) return null;
  return trouver(n.a, id, n) || trouver(n.b, id, n);
};

// ctx : { outils, reglages(), save(), monter(el, outil) → fin, openModal, closeModal, esc, catOutil, cats,
//         installerBarre, installerAnnotation, tapFiable, ctxBarre, quitter() }
export function viewMonTableau(app, ctx) {
  const { esc } = ctx;
  const outil = (id) => ctx.outils.find((o) => o.id === id);
  const garder = (ids) => ids.filter((id) => outil(id));
  const depuisModele = (m, nom = m.nom) => {
    const r = copieArbre(m.racine());
    for (const f of feuilles(r)) if (!outil(f.o)) f.o = null;
    return { id: uid(), nom, dock: garder(m.dock), racine: r };
  };
  const conf = () => {
    const r = ctx.reglages();
    r.monTableau ??= { tableaux: [], actif: null };
    const c = r.monTableau;
    if (!c.tableaux.length) { const t = depuisModele(MODELES[0]); c.tableaux.push(t); c.actif = t.id; ctx.save(); }
    if (!c.tableaux.some((t) => t.id === c.actif)) c.actif = c.tableaux[0].id;
    return c;
  };
  const tab = () => { const c = conf(); return c.tableaux.find((t) => t.id === c.actif); };

  document.body.classList.add("mt-on");
  app.innerHTML = `
    <section class="mt" id="mt">
      <div class="mt-zones" id="mtZones"></div>
      <div class="mt-perso" id="mtPerso" hidden>
        <b>Personnaliser</b><span>Glisse un outil du dock sur une zone pour l'y mettre, ou entre deux icônes pour le déplacer. Le coin d'une zone sert à la diviser ou à la fusionner.</span>
        <button type="button" class="mt-btn" data-a="ajouter">${picto("plus")} Ajouter un outil</button>
        <button type="button" class="mt-btn primaire" data-a="perso">${picto("check")} Terminé</button>
      </div>
      <nav class="mt-dock" id="mtDock" aria-label="Dock de Mon tableau">
        <button type="button" class="mt-d mt-quitter" data-a="quitter" title="Quitter Mon tableau" aria-label="Quitter Mon tableau">${picto("arrow-left")}</button>
        <button type="button" class="mt-nom" data-a="tableaux" title="Changer de tableau" aria-haspopup="menu">${picto("layout-dashboard")}<b id="mtNom"></b>${picto("chevron-up")}</button>
        <div class="mt-outils" id="mtOutils"></div>
        <div class="mt-actions" id="mtActions">
          <button type="button" class="mt-d" data-a="perso" title="Personnaliser le dock et les zones" aria-label="Personnaliser">${picto("settings")}</button>
          <button type="button" class="mt-d" id="fs" data-a="plein" title="Plein écran" aria-label="Plein écran">${picto("maximize")}</button>
        </div>
      </nav>
      <div class="mt-pop" id="mtPop" hidden role="menu"></div>
    </section>`;
  const root = app.querySelector("#mt"), zonesEl = root.querySelector("#mtZones"), pop = root.querySelector("#mtPop");
  const actions = root.querySelector("#mtActions");

  // Zones montées, gardées d'un rendu à l'autre (un outil n'est pas remonté quand on divise une autre zone).
  const zones = new Map(); // id → { el, corps, coin, o, fin }
  let actif = null, plein = null, perso = false;

  const demonter = (z) => { try { z.fin?.(); } catch {} z.fin = null; };
  const viderCorps = (z) => {
    const o = outil(z.o);
    z.el.style.setProperty("--tile", o?.couleur ?? "#f4f1fb");
    z.coin.innerHTML = o ? o.icone : picto("grip");
    z.coin.title = `${o ? o.nom + " : " : ""}appuie pour le menu, glisse vers l'intérieur pour diviser, vers la zone voisine pour fusionner`;
    z.corps.innerHTML = "";
    z.corps.className = "board-body mt-corps";
  };
  const monter = (z) => {
    demonter(z); viderCorps(z);
    const o = outil(z.o);
    if (!o) { z.corps.classList.add("mt-vide"); z.corps.innerHTML = choixVide(); return; }
    try { z.fin = ctx.monter(z.corps, o) || null; }
    catch (e) { console.warn(e); z.corps.innerHTML = `<p class="hint">Cet outil ne s'ouvre pas dans une zone pour l'instant (${esc(e.message)}).</p>`; }
  };
  const choixVide = () => {
    const d = tab().dock.map(outil).filter(Boolean);
    return `<div class="mt-choix"><p>Quel outil dans cette zone ?</p>
      <div class="mt-choix-g">${d.map((o) => `<button type="button" data-pick="${o.id}"><span>${o.icone}</span>${esc(o.nom)}</button>`).join("")}
      <button type="button" data-a="autre"><span>${picto("search")}</span>Autre outil…</button></div></div>`;
  };
  const zone = (f) => {
    let z = zones.get(f.id);
    if (!z) {
      const el = document.createElement("div");
      el.className = "board mt-zone"; el.dataset.z = f.id;
      el.innerHTML = `<div class="board-body mt-corps"></div><button type="button" class="mt-coin" aria-label="Zone : menu, diviser, fusionner"></button>`;
      z = { el, corps: el.firstElementChild, coin: el.lastElementChild, o: undefined, fin: null };
      zones.set(f.id, z);
      brancherCoin(z, f.id);
    }
    if (z.o !== f.o) { z.o = f.o; monter(z); }
    return z.el;
  };
  const construire = (n) => {
    if (!n.d) return zone(n);
    const el = document.createElement("div");
    el.className = `mt-split mt-${n.d}`; el.dataset.s = n.id;
    const a = construire(n.a), b = construire(n.b);
    a.style.flex = `${n.r} 1 0`; b.style.flex = `${1 - n.r} 1 0`;
    const sep = document.createElement("div");
    sep.className = "mt-sep"; sep.dataset.s = n.id; sep.title = "Glisser pour redimensionner (double appui : moitié-moitié)";
    el.append(a, sep, b);
    return el;
  };
  const rendre = () => {
    const t = tab();
    if (plein && !trouver(t.racine, plein)) plein = null;
    const ids = new Set(feuilles(t.racine).map((f) => f.id));
    for (const [id, z] of zones) if (!ids.has(id)) { demonter(z); z.el.remove(); zones.delete(id); }
    zonesEl.replaceChildren();
    if (plein) { const el = zone(trouver(t.racine, plein).n); el.style.flex = "1 1 0"; zonesEl.append(el); }
    else zonesEl.append(construire(t.racine));
    if (!ids.has(actif)) actif = feuilles(t.racine)[0].id;
    majActif();
    root.querySelector("#mtNom").textContent = t.nom;
    rendreDock();
    zonesEl.classList.toggle("mt-une", ids.size === 1 || !!plein);
    // les outils qui se calent sur la fenêtre (canvas, cartes) se redimensionnent
    requestAnimationFrame(() => dispatchEvent(new Event("resize")));
  };
  const majActif = () => { for (const [id, z] of zones) z.el.classList.toggle("actif", id === actif); };
  const sauver = () => ctx.save();

  // ---------- dock ----------
  const rendreDock = () => {
    const t = tab(), affiches = new Set(feuilles(t.racine).map((f) => f.o));
    root.querySelector("#mtOutils").innerHTML = t.dock.map(outil).filter(Boolean).map((o) =>
      `<button type="button" class="mt-ic ${affiches.has(o.id) ? "ouvert" : ""}" data-k="${o.id}" title="${esc(o.nom)}" aria-label="${esc(o.nom)}">${o.icone}${perso ? `<span class="mt-ic-x" data-retirer="${o.id}" aria-label="Retirer du dock">${picto("x")}</span>` : ""}</button>`).join("")
      + `<button type="button" class="mt-d mt-plus" data-a="ajouter" title="Ajouter un outil au dock" aria-label="Ajouter un outil au dock">${picto("plus")}</button>`;
    root.classList.toggle("mt-edition", perso);
    root.querySelector("#mtPerso").hidden = !perso;
    root.querySelector("[data-a=perso].mt-d").classList.toggle("on", perso);
  };
  // depuis le dock (sans zone précise) : si l'outil est déjà affiché, on le montre au lieu de le doubler
  const placer = (id, zid) => {
    const t = tab(), deja = feuilles(t.racine).find((f) => f.o === id);
    if (!zid && deja && !plein) { if (deja.id !== actif) { actif = deja.id; majActif(); } coucou(deja.id); return; }
    zid ??= actif;
    const f = trouver(t.racine, zid)?.n; if (!f || f.d) return;
    f.o = id; actif = f.id; sauver(); rendre();
  };
  const coucou = (zid) => { const el = zones.get(zid)?.el; if (!el) return; el.classList.remove("coucou"); void el.offsetWidth; el.classList.add("coucou"); };

  // ---------- opérations sur les zones ----------
  const diviser = (zid, d, r = 0.5, nouvelleAvant = false) => {
    const t = tab(), { n, parent } = trouver(t.racine, zid) ?? {};
    if (!n) return;
    const neuve = F(null), c = C(d, r, nouvelleAvant ? neuve : n, nouvelleAvant ? n : neuve);
    if (!parent) t.racine = c; else parent[parent.a === n ? "a" : "b"] = c;
    plein = null; actif = neuve.id; sauver(); rendre();
  };
  const voisine = (zid) => {
    const { n, parent } = trouver(tab().racine, zid) ?? {};
    if (!parent) return null;
    const v = parent.a === n ? parent.b : parent.a;
    return v.d ? null : v;
  };
  // zid prend la place de sa voisine (comme dans Blender : la zone qu'on tire absorbe l'autre)
  const fusionner = (zid) => {
    const t = tab(), { n, parent } = trouver(t.racine, zid) ?? {};
    if (!parent || !voisine(zid)) return false;
    const gp = trouver(t.racine, parent.id).parent;
    if (!gp) t.racine = n; else gp[gp.a === parent ? "a" : "b"] = n;
    actif = n.id; sauver(); rendre(); return true;
  };

  // Coin de zone : appui = menu ; glisser dedans = diviser ; glisser dans la voisine = fusionner.
  const brancherCoin = (z, zid) => {
    z.coin.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      e.preventDefault(); e.stopPropagation();
      z.coin.setPointerCapture(e.pointerId);
      const x0 = e.clientX, y0 = e.clientY, r = z.el.getBoundingClientRect();
      let geste = null, guide = null, cibleF = null;
      const nettoyer = () => { guide?.remove(); guide = null; zonesEl.querySelectorAll(".mt-absorbe,.mt-refus").forEach((x) => x.classList.remove("mt-absorbe", "mt-refus")); };
      const bouge = (ev) => {
        const x = ev.clientX, y = ev.clientY;
        if (!geste && Math.hypot(x - x0, y - y0) < 14) return;
        nettoyer(); geste = null; cibleF = null;
        const dedans = x > r.left && x < r.right && y > r.top && y < r.bottom;
        if (dedans) {
          const d = Math.abs(x - x0) >= Math.abs(y - y0) ? "row" : "col";
          const ratio = d === "row" ? (x - r.left) / r.width : (y - r.top) / r.height;
          geste = { type: "diviser", d, r: Math.min(1 - MIN, Math.max(MIN, ratio)) };
          guide = document.createElement("div");
          guide.className = `mt-guide mt-guide-${d}`;
          guide.style.setProperty("--p", geste.r * 100 + "%");
          z.el.appendChild(guide);
        } else {
          const sous = document.elementFromPoint(x, y)?.closest(".mt-zone");
          if (!sous || sous === z.el) return;
          const v = voisine(zid);
          geste = { type: v && sous.dataset.z === v.id ? "fusion" : "refus" };
          sous.classList.add(geste.type === "fusion" ? "mt-absorbe" : "mt-refus");
          cibleF = sous;
        }
      };
      const fin = (ev) => {
        z.coin.removeEventListener("pointermove", bouge);
        z.coin.removeEventListener("pointerup", fin);
        z.coin.removeEventListener("pointercancel", fin);
        nettoyer();
        if (ev.type === "pointercancel") return;
        if (!geste) { actif = zid; majActif(); menuZone(zid, z.coin); return; }
        if (geste.type === "diviser") diviser(zid, geste.d, geste.r, true);
        else if (geste.type === "fusion") fusionner(zid);
        else if (cibleF) message("On fusionne deux zones voisines de même taille, comme deux moitiés. Fusionne d'abord l'autre côté.");
      };
      z.coin.addEventListener("pointermove", bouge);
      z.coin.addEventListener("pointerup", fin);
      z.coin.addEventListener("pointercancel", fin);
    });
  };

  // ---------- menus (au-dessus du dock ou à côté d'un coin) ----------
  const fermerPop = () => { pop.hidden = true; pop.innerHTML = ""; pop.onclick = null; };
  const ouvrirPop = (html, depuis, onclick) => {
    pop.innerHTML = html; pop.hidden = false; pop.onclick = onclick;
    const r = depuis.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const enBas = r.top > innerHeight / 2;
    pop.style.left = Math.round(Math.min(innerWidth - w - 8, Math.max(8, r.left))) + "px";
    pop.style.top = Math.round(enBas ? Math.max(8, r.top - h - 8) : Math.min(innerHeight - h - 8, r.bottom + 6)) + "px";
  };
  const message = (txt) => {
    const m = document.createElement("div");
    m.className = "mt-msg"; m.textContent = txt; root.appendChild(m);
    setTimeout(() => m.remove(), 3800);
  };
  const menuZone = (zid, depuis) => {
    const f = trouver(tab().racine, zid).n, o = outil(f.o), v = voisine(zid), seule = !trouver(tab().racine, zid).parent;
    ouvrirPop(`<div class="mt-pop-t">${o ? `${o.icone} ${esc(o.nom)}` : "Zone vide"}</div>
      <button data-z="outil">${picto("search")} ${o ? "Changer d'outil" : "Choisir un outil"}</button>
      <button data-z="row">${picto("columns-2")} Diviser : côte à côte</button>
      <button data-z="col">${picto("rows-2")} Diviser : dessus, dessous</button>
      <button data-z="fusion" ${v ? "" : "disabled"}>${picto("merge")} Fusionner avec la voisine</button>
      ${seule ? "" : `<button data-z="plein">${plein ? `${picto("minimize-2")} Revenir aux zones` : `${picto("maximize-2")} Agrandir cette zone`}</button>`}
      ${o ? `<button data-z="vider">${picto("x")} Retirer l'outil</button>` : ""}
      ${seule ? "" : `<button data-z="fermer">${picto("trash-2")} Supprimer la zone</button>`}
      ${v || seule ? "" : `<p class="mt-pop-h">Pour fusionner, la zone d'à côté doit être une seule zone : fusionne d'abord ses parties.</p>`}`,
    depuis, (e) => {
      const a = e.target.closest("button")?.dataset.z; if (!a) return;
      fermerPop();
      if (a === "outil") choisirOutil(o ? "Changer d'outil" : "Choisir un outil", (id) => placer(id, zid));
      if (a === "row" || a === "col") diviser(zid, a);
      if (a === "fusion") fusionner(zid);
      if (a === "plein") { plein = plein ? null : zid; rendre(); }
      if (a === "vider") { f.o = null; sauver(); rendre(); }
      if (a === "fermer") { const w = voisine(zid); const { parent } = trouver(tab().racine, zid); const autre = parent.a.id === zid ? parent.b : parent.a; if (w) fusionner(w.id); else supprimerSousArbre(parent, autre); }
    });
  };
  // supprimer une zone dont la voisine est elle-même divisée : la voisine (sous-arbre) prend toute la place
  const supprimerSousArbre = (parent, autre) => {
    const t = tab(), gp = trouver(t.racine, parent.id).parent;
    if (!gp) t.racine = autre; else gp[gp.a === parent ? "a" : "b"] = autre;
    sauver(); rendre();
  };

  const menuTableaux = (depuis) => {
    const c = conf();
    ouvrirPop(`<div class="mt-pop-t">Mes tableaux</div>
      ${c.tableaux.map((t) => `<button data-t="${t.id}" class="${t.id === c.actif ? "on" : ""}">${t.id === c.actif ? picto("check") : picto("layout-dashboard")} ${esc(t.nom)}</button>`).join("")}
      <span class="mt-pop-sep"></span>
      <button data-m="nouveau">${picto("plus")} Nouveau tableau</button>
      <button data-m="renommer">${picto("pencil")} Renommer</button>
      <button data-m="dupliquer">${picto("copy")} Dupliquer</button>
      <button data-m="supprimer" ${c.tableaux.length > 1 ? "" : "disabled"}>${picto("trash-2")} Supprimer ce tableau</button>`,
    depuis, (e) => {
      const b = e.target.closest("button"); if (!b) return;
      fermerPop();
      if (b.dataset.t) { if (b.dataset.t !== c.actif) changerTableau(b.dataset.t); return; }
      const m = b.dataset.m, t = tab();
      if (m === "nouveau") nouveauTableau();
      if (m === "renommer") nommer("Renommer le tableau", t.nom, (nom) => { t.nom = nom; sauver(); rendre(); });
      if (m === "dupliquer") { const d = { ...structuredClone(t), id: uid(), nom: `${t.nom} (copie)` }; d.racine = copieArbre(t.racine); c.tableaux.push(d); changerTableau(d.id); }
      if (m === "supprimer" && confirm(`Supprimer le tableau « ${t.nom} » ?`)) { c.tableaux = c.tableaux.filter((x) => x !== t); c.actif = c.tableaux[0].id; changerTableau(c.actif); }
    });
  };
  const changerTableau = (id) => {
    for (const z of zones.values()) { demonter(z); z.el.remove(); }
    zones.clear(); plein = null; actif = null;
    conf().actif = id; sauver(); rendre();
  };
  const nommer = (titre, val, ok) => {
    ctx.openModal(`<form class="mt-form"><h3>${esc(titre)}</h3><label>Nom<input name="nom" value="${esc(val)}" maxlength="40" required></label>
      <div class="actions"><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Enregistrer</button></div></form>`, (m) => {
      m.querySelector("form").onsubmit = (e) => { e.preventDefault(); const v = e.target.nom.value.trim(); if (!v) return; ctx.closeModal(true); ok(v); };
    });
  };
  const nouveauTableau = () => {
    ctx.openModal(`<form class="mt-form"><h3>Nouveau tableau</h3>
      <label>Nom<input name="nom" placeholder="Par exemple : Maths CM1, Anglais…" maxlength="40"></label>
      <p class="field-label">Pour commencer</p>
      <div class="mt-modeles">${MODELES.map((m, k) => `<label><input type="radio" name="m" value="${m.id}" ${k ? "" : "checked"}><span><b>${esc(m.nom)}</b><small>${esc(m.desc)}</small></span></label>`).join("")}
        <label><input type="radio" name="m" value="vide"><span><b>Vide</b><small>Une seule zone, le dock de ce tableau</small></span></label></div>
      <div class="actions"><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Créer</button></div></form>`, (m) => {
      m.querySelector("form").onsubmit = (e) => {
        e.preventDefault();
        const choix = e.target.m.value, md = MODELES.find((x) => x.id === choix), nom = e.target.nom.value.trim();
        const t = md ? depuisModele(md, nom || md.nom) : { id: uid(), nom: nom || "Mon tableau", dock: [...tab().dock], racine: F(null) };
        ctx.closeModal(true);
        conf().tableaux.push(t); changerTableau(t.id);
      };
    });
  };

  // Sélecteur d'outil (modale) : recherche + catégories.
  const choisirOutil = (titre, ok) => {
    const sans = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    ctx.openModal(`<div class="mt-picker"><h3>${esc(titre)}</h3>
      <input type="search" class="mt-q" placeholder="Chercher : minuteur, carte, conjugaison…" autocomplete="off">
      <div class="mt-liste"></div>
      <div class="actions"><button type="button" class="ghost" data-close>Fermer</button></div></div>`, (m) => {
      const liste = m.querySelector(".mt-liste"), q = m.querySelector(".mt-q");
      const btn = (o) => `<button type="button" data-o="${o.id}"><span>${o.icone}</span>${esc(o.nom)}</button>`;
      const dessiner = () => {
        const s = sans(q.value.trim());
        if (s) { const r = ctx.outils.filter((o) => sans(`${o.nom} ${o.desc ?? ""}`).includes(s)); liste.innerHTML = r.length ? `<div class="mt-g">${r.map(btn).join("")}</div>` : `<p class="hint">Aucun outil trouvé.</p>`; return; }
        liste.innerHTML = ctx.cats.map(([c, ic, nom]) => { const l = ctx.outils.filter((o) => ctx.catOutil(o) === c); return l.length ? `<h4>${ic} ${nom}</h4><div class="mt-g">${l.map(btn).join("")}</div>` : ""; }).join("");
      };
      q.oninput = dessiner; dessiner();
      liste.onclick = (e) => { const b = e.target.closest("[data-o]"); if (!b) return; ctx.closeModal(true); ok(b.dataset.o); };
    });
  };
  const ajouterAuDock = () => choisirOutil("Ajouter un outil au dock", (id) => {
    const t = tab(); if (!t.dock.includes(id)) t.dock.push(id);
    sauver(); rendreDock();
  });

  // ---------- événements ----------
  root.addEventListener("pointerdown", (e) => {
    const z = e.target.closest(".mt-zone");
    if (z && z.dataset.z !== actif) { actif = z.dataset.z; majActif(); }
    if (!pop.hidden && !pop.contains(e.target) && !e.target.closest("[data-a=tableaux],.mt-coin")) fermerPop();
  }, true);
  root.addEventListener("click", (e) => {
    const x = e.target.closest("[data-retirer]");
    if (x) { e.stopPropagation(); const t = tab(); t.dock = t.dock.filter((id) => id !== x.dataset.retirer); sauver(); rendreDock(); return; }
    const pick = e.target.closest("[data-pick]");
    if (pick) { placer(pick.dataset.pick, pick.closest(".mt-zone").dataset.z); return; }
    const ic = e.target.closest(".mt-ic");
    if (ic) { if (!perso) placer(ic.dataset.k); return; }
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (!a) return;
    if (a === "autre") { const zid = e.target.closest(".mt-zone").dataset.z; choisirOutil("Choisir un outil", (id) => placer(id, zid)); }
    if (a === "quitter") ctx.quitter();
    if (a === "tableaux") { if (pop.hidden) menuTableaux(e.target.closest("[data-a]")); else fermerPop(); }
    if (a === "perso") { perso = !perso; rendreDock(); }
    if (a === "ajouter") ajouterAuDock();
    if (a === "plein") {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else { try { document.documentElement.requestFullscreen?.()?.catch?.(() => {}); } catch {} }
    }
  });
  // Séparateurs : glisser pour redimensionner, double appui pour revenir à moitié-moitié.
  let dernierSep = 0;
  zonesEl.addEventListener("pointerdown", (e) => {
    const sep = e.target.closest(".mt-sep"); if (!sep) return;
    e.preventDefault();
    const n = trouver(tab().racine, sep.dataset.s)?.n, split = sep.parentElement; if (!n) return;
    const [a, , b] = split.children;
    if (performance.now() - dernierSep < 350) { n.r = 0.5; a.style.flex = "0.5 1 0"; b.style.flex = "0.5 1 0"; sauver(); dispatchEvent(new Event("resize")); return; }
    dernierSep = performance.now();
    sep.setPointerCapture(e.pointerId); sep.classList.add("tire");
    const r = split.getBoundingClientRect();
    const bouge = (ev) => {
      const p = n.d === "row" ? (ev.clientX - r.left) / r.width : (ev.clientY - r.top) / r.height;
      n.r = Math.min(1 - MIN, Math.max(MIN, p));
      a.style.flex = `${n.r} 1 0`; b.style.flex = `${1 - n.r} 1 0`;
    };
    const fin = () => { sep.removeEventListener("pointermove", bouge); sep.removeEventListener("pointerup", fin); sep.removeEventListener("pointercancel", fin); sep.classList.remove("tire"); sauver(); dispatchEvent(new Event("resize")); };
    sep.addEventListener("pointermove", bouge); sep.addEventListener("pointerup", fin); sep.addEventListener("pointercancel", fin);
  });
  // Glisser une icône du dock : sur une zone (y mettre l'outil) ou, en personnalisation, sur une autre icône (réordonner).
  const finGlisser = glisser(root, {
    source: ".mt-ic", cible: ".mt-zone,.mt-ic",
    accepte: (src, c) => c !== src && (c.classList.contains("mt-zone") || perso),
    deposer: (id, c) => {
      if (!c) return;
      if (c.classList.contains("mt-zone")) { placer(id, c.dataset.z); return; }
      const t = tab(), d = t.dock.filter((x) => x !== id);
      d.splice(d.indexOf(c.dataset.k), 0, id);
      t.dock = d; sauver(); rendreDock();
    },
  });
  const echap = (e) => { if (e.key === "Escape" && !pop.hidden) fermerPop(); };
  document.addEventListener("keydown", echap);

  rendre();
  const finTap = ctx.tapFiable(root);
  const finBarre = ctx.installerBarre(root, ctx.ctxBarre, actions);
  const finAnnot = ctx.installerAnnotation(root, { corps: zonesEl, tete: actions });

  return () => {
    finAnnot(); finBarre(); finTap(); finGlisser();
    document.removeEventListener("keydown", echap);
    for (const z of zones.values()) demonter(z);
    zones.clear();
    document.body.classList.remove("mt-on");
    if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {});
  };
}
