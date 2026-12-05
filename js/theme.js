// Thème d'affichage (v0.117) : mode clair / sombre / comme l'appareil, et teinte de l'interface.
// Script classique chargé dans <head> avant le premier affichage : pas de flash clair au démarrage en mode sombre.
// Réglage propre à cet appareil (localStorage). Les logos et illustrations ne changent pas ; les outils de classe
// et l'impression restent clairs (voir css/themes.css).
(function () {
  var CLE = "bagaschool-theme";
  var TEINTES = ["violet", "bleu", "vert", "rose"];
  var FOND = { clair: { violet: "#fff7ef", bleu: "#f2f7fd", vert: "#f2f8f3", rose: "#fff4f5" }, sombre: { violet: "#17151f", bleu: "#131821", vert: "#131a17", rose: "#1c1519" } };
  var media = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  function lire() {
    var t = {};
    try { t = JSON.parse(localStorage.getItem(CLE) || "{}") || {}; } catch (e) {}
    return { mode: t.mode === "sombre" || t.mode === "auto" ? t.mode : "clair", teinte: TEINTES.indexOf(t.teinte) >= 0 ? t.teinte : "violet" };
  }
  function sombre(t) { return t.mode === "sombre" || (t.mode === "auto" && !!(media && media.matches)); }
  function appliquer() {
    var t = lire(), s = sombre(t), h = document.documentElement;
    h.classList.toggle("sombre", s);
    h.setAttribute("data-teinte", t.teinte);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", FOND[s ? "sombre" : "clair"][t.teinte]);
  }
  window.bagaTheme = {
    TEINTES: TEINTES,
    lire: lire,
    ecrire: function (maj) {
      var t = lire();
      if (maj.mode) t.mode = maj.mode;
      if (maj.teinte) t.teinte = maj.teinte;
      try { localStorage.setItem(CLE, JSON.stringify(t)); } catch (e) {}
      appliquer();
    },
    appliquer: appliquer,
  };
  if (media) { if (media.addEventListener) media.addEventListener("change", appliquer); else if (media.addListener) media.addListener(appliquer); }
  appliquer();
})();
