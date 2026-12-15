// v0.266 : lecteur vidéo de BagaSchool (Kiara, 2026-12-15 : « quand on présente une vidéo, la mettre en plein écran
// en gardant une barre flottante avec les outils d'annotation, chronomètre… »).
// Même lecteur pour un fichier vidéo de Mes documents et pour une vidéo YouTube, dans la page et en plein écran :
// - nos propres boutons (lecture, reculer / avancer de 10 s, barre de temps, son, Écrire, Outils de classe, Plein écran) ;
// - plein écran = tout le lecteur (vidéo + barre + fenêtres des outils de classe), pas seulement la vidéo ;
// - fichier vidéo : on écrit par-dessus l'image (encre du tableau), la barre se cache seule pendant la lecture ;
// - YouTube : ses règles (Required Minimum Functionality) interdisent tout élément posé devant son lecteur et toute
//   modification non prévue par l'API. Donc : ses boutons sont retirés par le paramètre documenté controls=0 et pilotés
//   par l'API (playVideo, seekTo…), son logo reste ; notre barre est sous la vidéo, jamais dessus ; « Écrire » ouvre une
//   page blanche à côté de la vidéo ; en plein écran, les fenêtres des outils de classe restent dans cette colonne.
import { creerEncre, barreEncre } from "./encre.js";
import { picto } from "./pictos.js";
import { attacherCalque, limiterFenetres, nbFenetres, replacerFenetres, menuBarre } from "./barre.js";

const ORIGINE_YT = /^https:\/\/www\.youtube(-nocookie)?\.com$/;
const hms = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };

// hote : élément vide (la scène de la visionneuse). source : { youtube: html de l'iframe } ou { url, nom } (fichier).
// Renvoie une fonction de nettoyage.
export function lecteurVideo(hote, source) {
  const yt = !!source.youtube;
  let fini = false, duree = 0, temps = 0, joue = false, muet = false, volume = 100, natW = 16, natH = 9;
  let plein = false, encre = null, barreE = null, ecrire = false, finCalque = null, minCache = 0, enGlisse = false, pret = false;
  const el = document.createElement("div");
  el.className = `cn ${yt ? "cn-yt" : "cn-fichier"}`;
  el.innerHTML = `
    <div class="cn-zone">
      <div class="cn-ecran"><div class="cn-cadre">${yt ? source.youtube : `<video class="cn-video" src="${source.url}" playsinline preload="metadata"></video>`}</div></div>
      <div class="cn-cote" hidden><div class="cn-page"></div></div>
    </div>
    <div class="cn-barre" role="toolbar" aria-label="Lecture de la vidéo">
      <span class="colle">
        <button class="cn-b" data-a="lire" aria-label="Lecture" title="Lecture (espace)">${picto("play")}</button>
        <button class="cn-b" data-a="moins" aria-label="Reculer de 10 secondes" title="Reculer de 10 s">${picto("rotate-ccw")}</button>
        <button class="cn-b" data-a="plus" aria-label="Avancer de 10 secondes" title="Avancer de 10 s">${picto("rotate-cw")}</button>
      </span>
      <span class="cn-t cn-t-ici">0:00</span>
      <input class="cn-temps" type="range" min="0" max="1000" step="1" value="0" aria-label="Position dans la vidéo">
      <span class="cn-t cn-t-fin">0:00</span>
      <span class="colle">
        <button class="cn-b" data-a="son" aria-label="Couper le son" title="Couper ou remettre le son">${picto("volume-2")}</button>
        <input class="cn-vol" type="range" min="0" max="100" step="1" value="100" aria-label="Volume">
      </span>
      <span class="colle">
        <button class="cn-b" data-a="ecrire" aria-label="Écrire" title="${yt ? "Écrire sur une page à côté de la vidéo" : "Écrire et dessiner sur la vidéo"}">${picto("pencil")}</button>
        <button class="cn-b qt-lanceur cn-outils" data-a="outils" aria-label="Outils de classe" title="Outils de classe : chrono, minuteur, feu…">${picto("toolbox")}</button>
        <button class="cn-b" data-a="plein" aria-label="Plein écran" title="Plein écran (F)">${picto("maximize")}</button>
      </span>
    </div>`;
  hote.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const ecran = $(".cn-ecran"), cadre = $(".cn-cadre"), cote = $(".cn-cote"), barre = $(".cn-barre");
  const video = $("video"), iframe = $("iframe"), temps$ = $(".cn-temps"), vol$ = $(".cn-vol");

  // ----- le cadre : la plus grande taille qui tient, proportions de la vidéo -----
  const placer = () => {
    if (fini) return;
    const W = ecran.clientWidth, H = ecran.clientHeight;
    if (W < 10 || H < 10) return;
    const s = Math.min(W / natW, H / natH);
    cadre.style.width = Math.floor(natW * s) + "px"; cadre.style.height = Math.floor(natH * s) + "px";
    if (plein) requestAnimationFrame(replacerFenetres);
  };
  const ro = new ResizeObserver(placer); ro.observe(ecran);

  // ----- commandes -----
  const yCmd = (func, args = []) => { try { iframe?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" }), "*"); } catch { /* cadre pas prêt */ } };
  const lire = (v = !joue) => {
    if (yt) { yCmd(v ? "playVideo" : "pauseVideo"); joue = v; maj(); } // l'état exact revient par infoDelivery
    else if (v) video.play().catch(() => {}); else video.pause();
  };
  const aller = (t) => {
    t = Math.max(0, duree ? Math.min(duree - 0.2, t) : t);
    temps = t; maj();
    if (yt) yCmd("seekTo", [t, true]); else video.currentTime = t;
  };
  const son = (v, m) => {
    volume = v; muet = m;
    if (yt) { yCmd("setVolume", [v]); yCmd(m ? "mute" : "unMute"); } else { video.volume = v / 100; video.muted = m; }
    maj();
  };
  const maj = () => {
    const b = $("[data-a=lire]"); b.innerHTML = picto(joue ? "pause" : "play"); b.setAttribute("aria-label", joue ? "Pause" : "Lecture");
    $(".cn-t-ici").textContent = hms(temps); $(".cn-t-fin").textContent = hms(duree);
    if (!enGlisse) temps$.value = duree ? Math.round((temps / duree) * 1000) : 0;
    temps$.style.setProperty("--p", (duree ? (temps / duree) * 100 : 0) + "%");
    $("[data-a=son]").innerHTML = picto(muet || !volume ? "volume-x" : "volume-2");
    vol$.value = muet ? 0 : volume; vol$.style.setProperty("--p", (muet ? 0 : volume) + "%");
    $("[data-a=ecrire]").classList.toggle("on", ecrire);
    const p = $("[data-a=plein]"); p.innerHTML = picto(plein ? "minimize-2" : "maximize"); p.setAttribute("aria-label", plein ? "Quitter le plein écran" : "Plein écran");
    p.title = plein ? "Quitter le plein écran (Échap)" : "Plein écran (F)";
    $(".cn-outils").hidden = !plein; // hors plein écran, la vignette des outils est déjà en haut de la page
    el.classList.toggle("joue", joue);
  };
  temps$.addEventListener("input", () => { enGlisse = true; const t = (temps$.value / 1000) * duree; $(".cn-t-ici").textContent = hms(t); temps$.style.setProperty("--p", temps$.value / 10 + "%"); });
  temps$.addEventListener("change", () => { enGlisse = false; aller((temps$.value / 1000) * duree); });
  vol$.addEventListener("input", () => son(+vol$.value, +vol$.value === 0));
  barre.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const a = b.dataset.a;
    if (a === "lire") lire();
    if (a === "moins") aller(temps - 10);
    if (a === "plus") aller(temps + 10);
    if (a === "son") { if (muet || !volume) son(volume || 100, false); else son(volume, true); }
    if (a === "ecrire") basculerEcrire();
    if (a === "outils") { e.stopPropagation(); menuBarre(b); }
    if (a === "plein") basculerPlein();
  });

  // ----- fichier vidéo -----
  if (video) {
    const lu = () => { temps = video.currentTime; duree = video.duration || 0; joue = !video.paused && !video.ended; maj(); };
    video.addEventListener("loadedmetadata", () => { natW = video.videoWidth || 16; natH = video.videoHeight || 9; placer(); lu(); });
    for (const ev of ["timeupdate", "play", "pause", "ended", "durationchange", "volumechange"]) video.addEventListener(ev, () => { if (ev === "volumechange") { muet = video.muted; volume = Math.round(video.volume * 100); } lu(); });
    video.addEventListener("click", () => { if (!ecrire) lire(); });
    video.addEventListener("error", () => { cadre.insertAdjacentHTML("beforeend", `<p class="cn-msg">Cette vidéo ne se lit pas sur ce navigateur.</p>`); });
  }

  // ----- YouTube : l'API du lecteur par messages (ce que fait le script officiel iframe_api) -----
  let ecoute = 0;
  const surMessage = (e) => {
    if (!iframe || e.source !== iframe.contentWindow || !ORIGINE_YT.test(e.origin)) return;
    let d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
    if (!d || typeof d !== "object") return;
    if (d.event === "onReady" || d.event === "initialDelivery" || d.event === "infoDelivery") {
      if (!pret) { pret = true; clearInterval(ecoute); }
      const i = d.info ?? {};
      if (typeof i.currentTime === "number") temps = i.currentTime;
      if (typeof i.duration === "number" && i.duration > 0) duree = i.duration;
      if (typeof i.playerState === "number") joue = i.playerState === 1 || i.playerState === 3;
      if (typeof i.volume === "number") volume = i.volume;
      if (typeof i.muted === "boolean") muet = i.muted;
      maj();
    }
    if (d.event === "onStateChange" && typeof d.info === "number") { joue = d.info === 1 || d.info === 3; maj(); }
  };
  if (iframe) {
    addEventListener("message", surMessage);
    const ecouter = () => { try { iframe.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); } catch { /* pas prêt */ } };
    iframe.addEventListener("load", () => { if (pret) return; ecouter(); clearInterval(ecoute); ecoute = setInterval(() => (pret || fini ? clearInterval(ecoute) : ecouter()), 250); setTimeout(() => clearInterval(ecoute), 15000); });
  }

  // ----- Écrire -----
  function basculerEcrire() {
    ecrire = !ecrire;
    if (ecrire && !encre) {
      encre = creerEncre(yt ? $(".cn-page") : cadre);
      barreE = barreEncre(encre, { vertical: !yt });
      barreE.classList.add("cn-encre-barre");
      (yt ? cote : el.querySelector(".cn-zone")).appendChild(barreE);
      if (!yt && joue) lire(false); // on écrit sur une image arrêtée
    }
    encre?.activer(ecrire);
    if (barreE) barreE.hidden = !ecrire;
    el.classList.toggle("ecrit", ecrire);
    majCote(); maj();
  }
  // Colonne à côté de la vidéo YouTube : la page blanche pour écrire, et en plein écran les fenêtres des outils.
  function majCote() {
    if (!yt) return;
    const montrer = ecrire || (plein && nbFenetres() > 0);
    if (cote.hidden === !montrer) return;
    cote.hidden = !montrer;
    el.classList.toggle("cote", montrer);
    requestAnimationFrame(placer);
  }
  const surFenetres = () => { majCote(); };
  document.addEventListener("qt-fenetres", surFenetres);

  // ----- plein écran : tout le lecteur (API Fullscreen ; sur iPhone, qui ne l'a pas, le lecteur couvre la page) -----
  function basculerPlein(v = !plein) {
    if (v === plein) return;
    if (v) {
      plein = true; el.classList.add("cn-plein"); document.body.classList.add("cn-ouvert");
      finCalque = attacherCalque(el);
      // YouTube : dans la colonne à côté de la vidéo ; fichier : au-dessus de la barre de lecture (pour ne pas la cacher).
      limiterFenetres(() => {
        if (!yt || cote.hidden) return { l: 0, t: 0, r: innerWidth, b: yt ? barre.getBoundingClientRect().top : barre.getBoundingClientRect().top - 4 };
        const r = cote.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom };
      });
      try { const p = (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el, { navigationUI: "hide" }); p?.catch?.(() => {}); } catch { /* page entière à la place */ }
      reveiller();
    } else {
      plein = false; el.classList.remove("cn-plein", "cache"); document.body.classList.remove("cn-ouvert");
      limiterFenetres(null);
      finCalque?.(); finCalque = null;
      pleinDemande = false;
      if (fsEl() === el) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    }
    majCote(); maj(); requestAnimationFrame(placer);
  }
  // Échap (ou le geste du navigateur) quitte le vrai plein écran : le lecteur revient dans la page.
  let pleinDemande = false;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const surPleinEcran = () => { if (fsEl() === el) pleinDemande = true; else if (plein && pleinDemande) { pleinDemande = false; basculerPlein(false); } };
  document.addEventListener("fullscreenchange", surPleinEcran);
  document.addEventListener("webkitfullscreenchange", surPleinEcran);

  // Barre cachée pendant la lecture d'un fichier en plein écran (elle est posée sur l'image) ; un geste la ramène.
  function reveiller() {
    el.classList.remove("cache"); clearTimeout(minCache);
    if (plein && !yt) minCache = setTimeout(() => { if (joue && !ecrire && !barre.matches(":hover") && !barre.querySelector(":focus-visible") && !document.querySelector(".qt-menu.ouvert")) el.classList.add("cache"); }, 2800);
  }
  let survol = false;
  el.addEventListener("pointerenter", () => { survol = true; });
  el.addEventListener("pointerleave", () => { survol = false; });
  el.addEventListener("pointermove", reveiller);
  el.addEventListener("pointerdown", reveiller, true);

  // Clavier : espace lecture/pause, flèches ±5 s, F plein écran, Échap quitte.
  const clavier = (e) => {
    if (fini || !el.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.("input:not([type=range]), textarea, select, [contenteditable=true], .encre-texte")) return;
    if (!plein && !survol && !el.contains(document.activeElement)) return; // plusieurs vidéos (Mon tableau) : celle sous la souris
    if (e.key === " " || e.key === "k") { e.preventDefault(); lire(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); aller(temps + 5); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); aller(temps - 5); }
    else if (e.key === "f" || e.key === "F") { e.preventDefault(); basculerPlein(); }
    else if (e.key === "Escape" && plein) { e.preventDefault(); basculerPlein(false); }
    else return;
    reveiller();
  };
  document.addEventListener("keydown", clavier);

  maj();
  const api = () => {
    fini = true; clearTimeout(minCache); clearInterval(ecoute);
    if (plein) basculerPlein(false);
    ro.disconnect(); removeEventListener("message", surMessage);
    document.removeEventListener("keydown", clavier); document.removeEventListener("qt-fenetres", surFenetres);
    document.removeEventListener("fullscreenchange", surPleinEcran); document.removeEventListener("webkitfullscreenchange", surPleinEcran);
    barreE?.detruire(); encre?.detruire(); video?.pause(); el.remove();
  };
  api.plein = basculerPlein; api.racine = el;
  return api;
}
