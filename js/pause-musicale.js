// v0.257 : « Pause musicale active » : les élèves reproduisent en musique (bras, doigt, crayon) la forme qu'ils voient
// au tableau. Un point lumineux parcourt la forme, au rythme choisi ; la forme change toutes les N secondes.
// La musique est un document de Mes documents : lien YouTube (lecteur youtube-nocookie piloté par postMessage),
// ou fichier son / vidéo de l'appareil. Lecture et pause vont ensemble : le bouton de l'outil lance les deux,
// et lancer ou arrêter la vidéo dans le lecteur YouTube fait de même avec les formes.
import * as res from "./ressources.js";
import { picto } from "./pictos.js";
import { lecteurYoutube, commandeYoutube, demanderLien, nouveauLien } from "./documents.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CLE = "bagaschool-pause-musicale";

// Formes tracées d'un seul geste, dans un cadre 1000 × 600. ouverte : le point fait l'aller puis le retour.
const pts = (L) => "M" + L.map((p) => p.map((v) => Math.round(v * 10) / 10).join(" ")).join(" L");
const courbe = (n, f) => pts(Array.from({ length: n + 1 }, (_, i) => f(i / n)));
export const FORMES = [
  { id: "cercle", nom: "Le cercle", d: "M500 60 A240 240 0 1 1 499.9 60 Z" },
  { id: "vagues", nom: "Les vagues", ouverte: true, d: courbe(160, (t) => [80 + 840 * t, 300 - 150 * Math.sin(t * Math.PI * 6)]) },
  { id: "zigzag", nom: "Le zigzag", ouverte: true, d: pts([[80, 450], [220, 150], [360, 450], [500, 150], [640, 450], [780, 150], [920, 450]]) },
  { id: "huit", nom: "Le huit couché", d: courbe(200, (t) => { const a = t * 2 * Math.PI, s = 1 + Math.sin(a) ** 2; return [500 + (400 * Math.cos(a)) / s, 300 + (400 * Math.sin(a) * Math.cos(a)) / s]; }) + " Z" },
  { id: "carre", nom: "Le carré", d: "M290 90 L710 90 L710 510 L290 510 Z" },
  { id: "spirale", nom: "L'escargot", ouverte: true, d: courbe(240, (t) => { const a = t * 6 * Math.PI, r = 12 + 238 * t; return [500 + r * Math.cos(a), 300 + r * Math.sin(a)]; }) },
  { id: "triangle", nom: "Le triangle", d: "M500 70 L770 520 L230 520 Z" },
  { id: "boucles", nom: "Les boucles", ouverte: true, d: courbe(300, (t) => { const a = t * 10 * Math.PI, r = 700 / (10 * Math.PI); return [150 + r * a - 110 * Math.sin(a), 360 - 110 * (1 - Math.cos(a)) + 60]; }) },
  { id: "ponts", nom: "Les ponts", ouverte: true, d: courbe(200, (t) => { const k = t * 4, i = Math.floor(Math.min(k, 3.999)), u = k - i; return [100 + 800 * t, 470 - 330 * Math.sin(u * Math.PI)]; }) },
  { id: "etoile", nom: "L'étoile", d: pts(Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5; return [500 + 260 * Math.cos(a), 315 + 260 * Math.sin(a)]; })) + " Z" },
  { id: "coeur", nom: "Le cœur", d: courbe(200, (t) => { const a = t * 2 * Math.PI; return [500 + 15 * 16 * Math.sin(a) ** 3, 290 - 15 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }) + " Z" },
];
const COULEURS = ["#7a6cf0", "#ef6f6c", "#2fa36b", "#f0a020", "#2b8fd6", "#d0499a"];
const DUREES = [[15, "15 s"], [30, "30 s"], [45, "45 s"], [60, "1 min"]];
const VITESSES = [["lent", "Lent", 9], ["moyen", "Moyen", 6], ["rapide", "Rapide", 3.5]];

const lireReglages = () => { try { return { duree: 30, vitesse: "moyen", hasard: false, musique: "", ...JSON.parse(localStorage.getItem(CLE) || "{}") }; } catch { return { duree: 30, vitesse: "moyen", hasard: false, musique: "" }; } };

export function pauseMusicale(el) {
  const r = lireReglages();
  const garder = () => localStorage.setItem(CLE, JSON.stringify(r));
  let fini = false, joue = false, i = 0, ordre = FORMES.map((_, k) => k), pos = 0, resteForme = r.duree * 1000, t0 = 0, raf = 0;
  let musique = null, media = null, cadre = null, longueur = 1, sens = 1, url = null;
  const melanger = () => { ordre = FORMES.map((_, k) => k); for (let k = ordre.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [ordre[k], ordre[j]] = [ordre[j], ordre[k]]; } };
  if (r.hasard) melanger();
  const forme = () => FORMES[ordre[i % ordre.length]];

  el.innerHTML = `
    <div class="pm">
      <div class="tool-top wrap pm-reglages">
        <div class="seg" title="Temps pour chaque forme">${DUREES.map(([v, t]) => `<button data-duree="${v}" class="${r.duree === v ? "on" : ""}">${t}</button>`).join("")}</div>
        <div class="seg" title="Vitesse du point">${VITESSES.map(([v, t]) => `<button data-vitesse="${v}" class="${r.vitesse === v ? "on" : ""}">${t}</button>`).join("")}</div>
        <button class="ghost pm-hasard ${r.hasard ? "on" : ""}" data-hasard aria-pressed="${r.hasard}" title="Formes dans le désordre">${picto("shuffle")}<span class="pc-seul"> Au hasard</span></button>
        <button class="ghost pm-musique-btn" data-choisir title="Choisir la musique">${picto("music")} <span class="pm-musique-nom"></span></button>
      </div>
      <div class="pm-scene">
        <svg class="pm-svg" viewBox="0 0 1000 600" aria-hidden="true">
          <path class="pm-fond" fill="none"/>
          <path class="pm-trace" fill="none"/>
          <circle class="pm-point" r="26"/>
        </svg>
        <div class="pm-lecteur" hidden></div>
      </div>
      <div class="pm-bas">
        <span class="pm-nom"></span>
        <span class="colle pm-commandes"><button class="big-btn primary" data-jouer>${picto("play")} Commencer</button><button class="big-btn" data-suivante title="Forme suivante" aria-label="Forme suivante">${picto("skip-forward")}</button></span>
        <span class="pm-temps"><i></i></span>
      </div>
    </div>`;
  const $ = (s) => el.querySelector(s);
  const fond = $(".pm-fond"), trace = $(".pm-trace"), point = $(".pm-point");

  const dessinerForme = () => {
    const f = forme(), c = COULEURS[i % COULEURS.length];
    fond.setAttribute("d", f.d); trace.setAttribute("d", f.d);
    el.querySelector(".pm").style.setProperty("--pm-c", c);
    longueur = fond.getTotalLength() || 1;
    trace.style.strokeDasharray = `${longueur} ${longueur}`;
    pos = 0; sens = 1; placerPoint();
    $(".pm-nom").textContent = f.nom;
  };
  const placerPoint = () => {
    const p = fond.getPointAtLength(pos * longueur);
    point.setAttribute("cx", p.x); point.setAttribute("cy", p.y);
    trace.style.strokeDashoffset = String(longueur * (1 - pos));
  };
  const majTemps = () => { $(".pm-temps i").style.width = `${Math.max(0, Math.min(100, 100 * (1 - resteForme / (r.duree * 1000))))}%`; };
  const vitesse = () => (VITESSES.find(([v]) => v === r.vitesse) ?? VITESSES[1])[2];
  const pas = (t) => {
    if (fini || !joue) return;
    const dt = Math.min(100, t - (t0 || t)); t0 = t;
    const f = forme(), dp = dt / 1000 / vitesse();
    if (f.ouverte) { pos += sens * dp * 2; if (pos >= 1) { pos = 2 - pos; sens = -1; } if (pos <= 0) { pos = -pos; sens = 1; } }
    else pos = (pos + dp) % 1;
    placerPoint();
    resteForme -= dt; majTemps();
    if (resteForme <= 0) suivante();
    raf = requestAnimationFrame(pas);
  };
  const suivante = () => {
    i++; if (r.hasard && i % ordre.length === 0) melanger();
    resteForme = r.duree * 1000; majTemps(); dessinerForme();
    el.querySelector(".pm-svg").classList.remove("pm-entre"); void el.querySelector(".pm-svg").getBoundingClientRect(); el.querySelector(".pm-svg").classList.add("pm-entre");
  };
  // depuisLecteur : l'ordre vient du lecteur YouTube (on ne lui renvoie pas la commande).
  const jouer = (on, depuisLecteur = false) => {
    joue = on; t0 = 0; cancelAnimationFrame(raf);
    $("[data-jouer]").innerHTML = on ? `${picto("pause")} Pause` : `${picto("play")} ${resteForme < r.duree * 1000 || i ? "Reprendre" : "Commencer"}`;
    el.querySelector(".pm").classList.toggle("pm-joue", on);
    if (on) raf = requestAnimationFrame(pas);
    if (!depuisLecteur) {
      if (cadre) commandeYoutube(cadre, on ? "playVideo" : "pauseVideo");
      if (media) { if (on) media.play().catch(() => {}); else media.pause(); }
    }
  };

  // ---------- la musique ----------
  const ecouterYoutube = (e) => {
    if (!cadre || e.source !== cadre.contentWindow) return;
    let d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
    const etat = d?.event === "onStateChange" ? d.info : d?.event === "infoDelivery" ? d.info?.playerState : undefined;
    if (etat === 1 && !joue) jouer(true, true);
    if (etat === 2 && joue) jouer(false, true);
  };
  window.addEventListener("message", ecouterYoutube);
  const installerMusique = async () => {
    const boite = $(".pm-lecteur");
    if (url) { URL.revokeObjectURL(url); url = null; }
    boite.innerHTML = ""; boite.hidden = true; cadre = null; media = null; musique = null;
    if (r.musique) musique = await res.lire(r.musique).catch(() => null);
    if (fini) return;
    if (musique && !res.projetable(musique)) musique = null;
    $(".pm-musique-nom").textContent = musique ? musique.nom : "Sans musique";
    if (!musique) return;
    const g = res.genre(musique);
    if (g === "youtube") {
      boite.innerHTML = lecteurYoutube(musique, { api: true }); boite.hidden = false;
      cadre = boite.querySelector("iframe");
      // Le lecteur n'envoie son état qu'une fois « écouté ».
      cadre.addEventListener("load", () => { try { cadre.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); } catch {} });
    } else if (musique.blob) {
      url = URL.createObjectURL(musique.blob);
      boite.innerHTML = g === "video" ? `<video src="${url}" playsinline loop controls></video>` : `<audio src="${url}" loop controls></audio>`;
      boite.hidden = false; media = boite.firstElementChild;
      media.onplay = () => { if (!joue) jouer(true, true); };
      media.onpause = () => { if (joue && !fini) jouer(false, true); };
    }
  };

  // Liste des musiques : sons, vidéos et liens YouTube de Mes documents (pas le privé).
  const choisir = async () => {
    el.querySelector(".pm-choix")?.remove();
    const L = (await res.lister().catch(() => [])).filter((f) => res.projetable(f) && ["audio", "video", "youtube"].includes(res.genre(f)));
    if (fini) return;
    const pop = document.createElement("div");
    pop.className = "pm-choix";
    pop.innerHTML = `<b>Musique</b>
      <div class="pm-choix-liste">
        <button data-mus="" class="${!r.musique ? "on" : ""}">${picto("x")} Sans musique</button>
        ${L.map((f) => `<button data-mus="${f.id}" class="${r.musique === f.id ? "on" : ""}" title="${esc(f.nom)}">${res.ICONES[res.genre(f)]} <span>${esc(f.nom)}</span></button>`).join("")}
      </div>
      <span class="colle"><button class="primary" data-lien-yt>${picto("monitor-play")} Lien YouTube</button><label class="btn primary">${picto("upload")} Fichier<input type="file" accept="audio/*,video/*" hidden></label></span>`;
    $(".pm-scene").appendChild(pop);
    const prendre = (id) => { r.musique = id; garder(); pop.remove(); if (joue) jouer(false); installerMusique(); };
    pop.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.mus != null) prendre(b.dataset.mus);
      if (b.hasAttribute("data-lien-yt")) demanderLien($(".pm-scene"), { youtube: true, ok: async (l) => {
        const f = nouveauLien(l, { dossier: "Musiques", cats: ["projeter"] });
        try { await res.enregistrer(f); prendre(f.id); } catch (err) { alert(`Le lien n'a pas pu être enregistré (${err?.message || err}).`); }
      } });
    };
    pop.querySelector("input[type=file]").onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const f = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), nom: file.name, type: file.type, taille: file.size, dossier: "Musiques", cats: ["projeter"], ajoute: new Date().toISOString(), blob: file };
      try { await res.enregistrer(f); prendre(f.id); } catch (err) { alert(`« ${file.name} » n'a pas pu être enregistré (${/quota/i.test(err?.name + err?.message) ? "plus assez de place sur l'appareil" : err?.message || err}).`); }
    };
  };

  el.querySelector(".pm").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.closest(".pm-choix, .dc-lien-pop")) return;
    if (b.dataset.duree) { r.duree = +b.dataset.duree; garder(); resteForme = Math.min(resteForme, r.duree * 1000); el.querySelectorAll("[data-duree]").forEach((x) => x.classList.toggle("on", x === b)); majTemps(); }
    if (b.dataset.vitesse) { r.vitesse = b.dataset.vitesse; garder(); el.querySelectorAll("[data-vitesse]").forEach((x) => x.classList.toggle("on", x === b)); }
    if (b.hasAttribute("data-hasard")) { r.hasard = !r.hasard; garder(); b.classList.toggle("on", r.hasard); b.setAttribute("aria-pressed", r.hasard); if (r.hasard) melanger(); else ordre = FORMES.map((_, k) => k); i = 0; dessinerForme(); }
    if (b.hasAttribute("data-choisir")) choisir();
    if (b.hasAttribute("data-jouer")) jouer(!joue);
    if (b.hasAttribute("data-suivante")) suivante();
  });
  // Espace : lecture / pause (télécommande, clavier), flèche droite : forme suivante.
  const clavier = (e) => {
    if (fini || !el.isConnected || e.target.closest?.("input, textarea, select, [contenteditable=true]")) return;
    if (e.key === " ") { e.preventDefault(); jouer(!joue); }
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); suivante(); }
  };
  document.addEventListener("keydown", clavier);

  dessinerForme(); majTemps(); installerMusique();
  return () => {
    fini = true; joue = false; cancelAnimationFrame(raf);
    window.removeEventListener("message", ecouterYoutube); document.removeEventListener("keydown", clavier);
    media?.pause(); if (url) URL.revokeObjectURL(url);
  };
}
