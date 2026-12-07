// Calque d'annotations injecté dans l'app pendant les captures de la documentation (tools/doc).
// Rien de tout ça n'est livré dans l'app : ce script n'est chargé que par Playwright (addInitScript).
// API : window.__doc.{curseur, aller, clic, anneau, fleche, legende, titre, pastille, spot, effacer}
(() => {
  if (window.__doc) return;
  const C = { violet: "#7a6cf0", rose: "#ff5d8f", jaune: "#ffc94d", encre: "#231d38" };
  const css = `
  #__doc{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:Nunito,system-ui,sans-serif}
  #__doc *{box-sizing:border-box}
  #__doc .cur{position:absolute;left:0;top:0;width:30px;height:30px;transform:translate(-200px,-200px);filter:drop-shadow(0 3px 5px #0005);transition:none}
  #__doc .onde{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;border:4px solid ${C.violet};animation:__onde .55s ease-out forwards}
  @keyframes __onde{from{transform:scale(.2);opacity:1}to{transform:scale(1.4);opacity:0}}
  #__doc .anneau{position:absolute;overflow:visible}
  #__doc .anneau rect{fill:none;stroke-width:5;stroke-linecap:round;stroke-dasharray:var(--l);stroke-dashoffset:var(--l);animation:__trace .7s cubic-bezier(.6,.1,.3,1) forwards}
  #__doc .anneau.plein rect{fill:#ffc94d22}
  @keyframes __trace{to{stroke-dashoffset:0}}
  #__doc .etiq{position:absolute;background:${C.encre};color:#fff;font-weight:900;font-size:22px;line-height:1.15;padding:10px 18px;border-radius:16px;white-space:nowrap;box-shadow:0 10px 30px #0004;opacity:0;transform:translateY(8px) scale(.95);animation:__entre .35s .35s cubic-bezier(.2,.9,.3,1.3) forwards;display:flex;align-items:center;gap:10px}
  #__doc .etiq b{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--c);color:#fff;font-size:19px;flex:none}
  @keyframes __entre{to{opacity:1;transform:none}}
  #__doc .fleche path{fill:none;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:var(--l);stroke-dashoffset:var(--l);animation:__trace .6s ease-out forwards}
  #__doc .legende{position:absolute;left:50%;bottom:44px;transform:translateX(-50%) translateY(20px);background:#231d38f2;color:#fff;font-weight:800;font-size:30px;padding:16px 30px;border-radius:999px;box-shadow:0 14px 40px #0005;opacity:0;animation:__monte .45s cubic-bezier(.2,.9,.3,1.2) forwards;white-space:nowrap;display:flex;gap:14px;align-items:center}
  #__doc .legende b{background:${C.violet};border-radius:999px;padding:2px 14px;font-size:24px}
  @keyframes __monte{to{opacity:1;transform:translateX(-50%)}}
  #__doc .sortie{animation:__sort .3s ease-in forwards!important}
  @keyframes __sort{to{opacity:0}}
  #__doc .titre{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 120%,#ffd6e1 0,transparent 60%),radial-gradient(ellipse at 50% -20%,#e6e2ff 0,transparent 55%),#fff7ef;opacity:0;animation:__fond .4s forwards}
  #__doc .titre div{text-align:center;color:${C.encre}}
  #__doc .titre img{width:120px;height:120px;margin:0 auto 26px;display:block;animation:__pop .6s .1s cubic-bezier(.2,.9,.3,1.4) both}
  #__doc .titre small{display:block;font-weight:800;font-size:28px;color:${C.violet};margin-bottom:10px;animation:__pop .5s .2s both}
  #__doc .titre h1{font-size:84px;font-weight:900;letter-spacing:-.02em;margin:0;line-height:1.05;animation:__pop .6s .25s cubic-bezier(.2,.9,.3,1.2) both}
  #__doc .titre p{font-size:32px;font-weight:700;color:#8a829c;margin:18px 0 0;animation:__pop .6s .4s both}
  @keyframes __fond{to{opacity:1}}
  @keyframes __pop{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}
  #__doc .spot{position:absolute;border-radius:18px;box-shadow:0 0 0 9999px #231d3866;transition:all .5s cubic-bezier(.4,.1,.2,1);opacity:0;animation:__fond .4s forwards}
  #__doc .pastille{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:var(--c);color:#fff;font-weight:900;font-size:24px;display:grid;place-items:center;box-shadow:0 0 0 5px #fff,0 8px 20px #0004;animation:__pop .4s cubic-bezier(.2,.9,.3,1.5) both}
  #__doc .main{position:absolute;font-size:0}
  `;
  let layer, cur, pos = { x: -200, y: -200 };
  function monter() {
    if (layer) return layer;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    layer = document.createElement("div"); layer.id = "__doc";
    layer.innerHTML = `<svg class="cur" viewBox="0 0 24 24"><path d="M4 2.5 19.5 12l-6.8 1.6 3.9 7.3-2.9 1.5-3.9-7.4L4 20z" fill="#fff" stroke="#231d38" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    document.documentElement.appendChild(layer);
    cur = layer.querySelector(".cur");
    return layer;
  }
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const boite = (cible) => {
    const el = typeof cible === "string" ? document.querySelector(cible) : cible;
    if (!el) throw new Error("introuvable : " + cible);
    return el.getBoundingClientRect();
  };
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function placer(x, y) { pos = { x, y }; cur.style.transform = `translate(${x - 5}px,${y - 3}px)`; }
  async function aller(x, y, ms = 650) {
    monter();
    if (pos.x < -100) { placer(innerWidth * 0.62, innerHeight * 0.78); }
    const a = { ...pos }, t0 = performance.now();
    await new Promise((res) => {
      const pas = (t) => {
        const k = Math.min(1, (t - t0) / ms), e = ease(k);
        // petite courbe : le curseur ne va pas tout droit
        const bx = (a.x + x) / 2 + (y - a.y) * 0.12, by = (a.y + y) / 2 - (x - a.x) * 0.12;
        const px = (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * bx + e * e * x;
        const py = (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * by + e * e * y;
        placer(px, py);
        k < 1 ? requestAnimationFrame(pas) : res();
      };
      requestAnimationFrame(pas);
    });
  }
  function onde(x, y) {
    const o = document.createElement("div"); o.className = "onde"; o.style.left = x + "px"; o.style.top = y + "px";
    monter().appendChild(o); setTimeout(() => o.remove(), 700);
  }
  function centre(cible, dx = 0.5, dy = 0.5) { const r = boite(cible); return { x: r.left + r.width * dx, y: r.top + r.height * dy }; }
  function anneau(cible, { couleur = C.rose, marge = 8, rayon = 14, plein = false, id } = {}) {
    const r = boite(cible), l = monter();
    const w = r.width + marge * 2, h = r.height + marge * 2;
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("class", "anneau" + (plein ? " plein" : "")); if (id) s.dataset.id = id;
    s.style.cssText = `left:${r.left - marge}px;top:${r.top - marge}px;width:${w}px;height:${h}px`;
    const per = 2 * (w + h);
    s.innerHTML = `<rect x="2.5" y="2.5" width="${w - 5}" height="${h - 5}" rx="${rayon}" stroke="${couleur}" style="--l:${per}"/>`;
    l.appendChild(s); return s;
  }
  // Étiquette posée à côté d'une cible : cote = droite | gauche | haut | bas
  function etiquette(cible, texte, { cote = "droite", n, couleur = C.rose, ecart = 22, id } = {}) {
    const r = boite(cible), l = monter();
    const e = document.createElement("div"); e.className = "etiq"; if (id) e.dataset.id = id;
    e.style.setProperty("--c", couleur);
    e.innerHTML = (n ? `<b>${n}</b>` : "") + texte;
    l.appendChild(e);
    const W = e.offsetWidth, H = e.offsetHeight;
    let x, y;
    if (cote === "droite") { x = r.right + ecart; y = r.top + r.height / 2 - H / 2; }
    if (cote === "gauche") { x = r.left - ecart - W; y = r.top + r.height / 2 - H / 2; }
    if (cote === "haut") { x = r.left + r.width / 2 - W / 2; y = r.top - ecart - H; }
    if (cote === "bas") { x = r.left + r.width / 2 - W / 2; y = r.bottom + ecart; }
    x = Math.max(16, Math.min(innerWidth - W - 16, x)); y = Math.max(16, Math.min(innerHeight - H - 16, y));
    e.style.left = x + "px"; e.style.top = y + "px";
    return e;
  }
  // Flèche dessinée à la main vers une cible, depuis un décalage (dx, dy) par rapport à elle
  function fleche(cible, { dx = -140, dy = -90, couleur = C.rose, id } = {}) {
    const p = centre(cible), l = monter();
    const r = boite(cible);
    // s'arrêter au bord de la cible
    const bx = p.x - Math.sign(dx) * Math.min(r.width / 2 + 10, 60), by = p.y - Math.sign(dy) * Math.min(r.height / 2 + 10, 40);
    const ax = p.x + dx, ay = p.y + dy;
    const cx = (ax + bx) / 2 + dy * 0.35, cy = (ay + by) / 2 - dx * 0.35;
    const ang = Math.atan2(by - cy, bx - cx), t = 20;
    const h1 = [bx - t * Math.cos(ang - 0.5), by - t * Math.sin(ang - 0.5)], h2 = [bx - t * Math.cos(ang + 0.5), by - t * Math.sin(ang + 0.5)];
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("class", "fleche"); if (id) s.dataset.id = id;
    s.style.cssText = "position:absolute;inset:0;width:100%;height:100%;overflow:visible";
    s.innerHTML = `<path d="M${ax},${ay} Q${cx},${cy} ${bx},${by}" stroke="${couleur}" style="--l:1200"/><path d="M${h1} L${bx},${by} L${h2}" stroke="${couleur}" style="--l:80;animation-delay:.5s"/>`;
    l.appendChild(s); return s;
  }
  function legende(texte, { etape } = {}) {
    const l = monter();
    l.querySelectorAll(".legende").forEach((x) => { x.classList.add("sortie"); setTimeout(() => x.remove(), 300); });
    const e = document.createElement("div"); e.className = "legende";
    e.innerHTML = (etape ? `<b>${etape}</b>` : "") + texte;
    l.appendChild(e); return e;
  }
  function titre({ sur, h1, p, ico } = {}) {
    const l = monter();
    const e = document.createElement("div"); e.className = "titre";
    e.innerHTML = `<div>${ico ? `<img src="${ico}" alt="">` : ""}${sur ? `<small>${sur}</small>` : ""}<h1>${h1}</h1>${p ? `<p>${p}</p>` : ""}</div>`;
    l.appendChild(e); return e;
  }
  function pastille(cible, n, { couleur = C.violet, dx = 0, dy = 0 } = {}) {
    const r = boite(cible), l = monter();
    const e = document.createElement("div"); e.className = "pastille"; e.textContent = n; e.style.setProperty("--c", couleur);
    e.style.left = r.left + dx + "px"; e.style.top = r.top + dy + "px"; l.appendChild(e); return e;
  }
  function spot(cible, { marge = 10 } = {}) {
    const r = boite(cible), l = monter();
    let e = l.querySelector(".spot");
    if (!e) { e = document.createElement("div"); e.className = "spot"; l.prepend(e); }
    Object.assign(e.style, { left: r.left - marge + "px", top: r.top - marge + "px", width: r.width + marge * 2 + "px", height: r.height + marge * 2 + "px" });
    return e;
  }
  async function effacer(sauf) {
    const l = monter();
    const els = [...l.children].filter((x) => x !== cur && !(sauf && x.matches(sauf)));
    els.forEach((x) => x.classList.add("sortie"));
    await attendre(300); els.forEach((x) => x.remove());
  }
  function cacherCurseur() { monter(); placer(-200, -200); }
  window.__doc = { C, monter, aller, onde, centre, anneau, etiquette, fleche, legende, titre, pastille, spot, effacer, cacherCurseur, attendre, pos: () => pos };
})();
