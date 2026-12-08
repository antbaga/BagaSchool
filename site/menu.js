// Site de présentation : menu des pages sur téléphone (les liens du haut sont masqués sous 720 px).
// Chargé par une balise script (pages du site) et importé par aide/aide.js (pages de l'aide). Pictos Lucide (ISC).
(() => {
  const nav = document.querySelector(".nav");
  const liens = nav?.querySelector(".nav-liens");
  if (!liens || nav.querySelector(".nav-menu-btn")) return;
  const ico = (d) => `<svg class="pi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const MENU = ico('<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>');
  const X = ico('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>');

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "nav-menu-btn";
  btn.setAttribute("aria-controls", "nav-tiroir");
  const tiroir = document.createElement("nav");
  tiroir.id = "nav-tiroir";
  tiroir.className = "nav-tiroir";
  tiroir.setAttribute("aria-label", "Pages");
  tiroir.innerHTML = liens.innerHTML;
  nav.querySelector(".wrap").append(btn);
  nav.append(tiroir);

  const regler = (ouvert) => {
    nav.classList.toggle("menu-ouvert", ouvert);
    btn.setAttribute("aria-expanded", String(ouvert));
    btn.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Menu");
    btn.innerHTML = ouvert ? X : MENU;
  };
  regler(false);
  btn.addEventListener("click", () => regler(!nav.classList.contains("menu-ouvert")));
  tiroir.addEventListener("click", (e) => { if (e.target.closest("a")) regler(false); });
  document.addEventListener("click", (e) => { if (!e.composedPath().includes(nav)) regler(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("menu-ouvert")) { regler(false); btn.focus(); } });
  matchMedia("(min-width:721px)").addEventListener("change", (m) => { if (m.matches) regler(false); });
})();
