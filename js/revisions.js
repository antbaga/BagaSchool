// « Révisions flash » : quelques questions par jour, sur ce qui a déjà été appris, avec la répétition espacée.
// Recommandation du CSEN : se tester régulièrement (récupération en mémoire), avec un retour immédiat,
// et espacer de plus en plus les révisions. Ici, à l'échelle de la classe (boîtes de Leitner) :
// une question réussie par la classe revient de plus en plus tard (1, 3, 7, 14 puis 30 jours), une question ratée revient le lendemain.
// Les questions viennent des paquets de cartes (outil Flashcards : ceux de la prof et les paquets tout prêts).
// Le suivi reste sur l'appareil (localStorage), par classe active.
import { picto } from "./pictos.js";
import { aide } from "./aide.js";
import { FX, fete } from "./anim.js";
import { EXEMPLES, matierePaquet, MATIERES_PAQ, DOMAINES_PAQ } from "./jeux.js";

const CLE = "bagaschool-revisions";
const INTERVALLES = [0, 1, 3, 7, 14, 30]; // jours avant de revoir une question de la boîte 1 à 5
const NB_SEANCE = [5, 8, 10];
const NOUVELLES_MAX = 3; // nouvelles questions par séance, au plus
const typo = (h) => h.replace(/ ([?!;:»])/g, " $1").replace(/« /g, "« ");
const jour = (d = new Date()) => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x.toISOString().slice(0, 10); };
const plus = (j, n) => { const d = new Date(j + "T12:00:00"); d.setDate(d.getDate() + n); return jour(d); };
const ecart = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const quand = (n) => (n <= 0 ? "aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`);

function revisions(el, ctx) {
  const esc = ctx.esc;
  const tout = (() => { try { return JSON.parse(localStorage.getItem(CLE) || "null") ?? {}; } catch { return {}; } })();
  const classe = (() => { try { return localStorage.getItem("bagaschool-classe") || "defaut"; } catch { return "defaut"; } })();
  const S = tout[classe] ??= { paquets: [], cartes: {}, n: 8, sens: "recto" };
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(tout)); } catch { /* stockage plein */ } };
  const paquets = () => [...(ctx.decks ?? []), ...EXEMPLES];
  const cle = (p, c) => `${p.id}|${c.recto}`;
  const choisis = () => paquets().filter((p) => S.paquets.includes(p.id));
  let ecran = "accueil", seance = null, confirme = null;

  // Questions à revoir aujourd'hui : d'abord les boîtes basses, puis les plus en retard ; quelques nouvelles seulement.
  const aRevoir = () => {
    const auj = jour(), dues = [], nouvelles = [];
    for (const p of choisis()) for (const c of p.cartes) {
      const st = S.cartes[cle(p, c)];
      if (!st) nouvelles.push({ p, c });
      else if (st.d <= auj) dues.push({ p, c, st });
    }
    dues.sort((a, b) => a.st.b - b.st.b || (a.st.d < b.st.d ? -1 : 1));
    return { dues, nouvelles };
  };
  // Au début (rien à revoir), la séance prend des questions nouvelles ; ensuite, surtout des révisions et 3 nouvelles au plus.
  const nbNouvelles = (dues, nouvelles) => { const place = Math.max(0, S.n - dues.length); return Math.min(nouvelles.length, place, dues.length ? NOUVELLES_MAX : place); };
  const composer = () => {
    const { dues, nouvelles } = aRevoir();
    const pris = [...dues.slice(0, S.n), ...melange(nouvelles).slice(0, nbNouvelles(dues, nouvelles))];
    return melange(pris).map((x) => ({ ...x, recto: S.sens === "verso" ? false : S.sens === "melange" ? Math.random() < 0.5 : true }));
  };
  const statsPaquet = (p) => {
    let nouv = 0, appris = 0, cours = 0;
    for (const c of p.cartes) { const st = S.cartes[cle(p, c)]; if (!st) nouv++; else if (st.b >= 4) appris++; else cours++; }
    return { nouv, appris, cours, n: p.cartes.length };
  };
  const prochaine = () => {
    let min = null;
    for (const p of choisis()) for (const c of p.cartes) { const st = S.cartes[cle(p, c)]; if (st && (!min || st.d < min)) min = st.d; }
    return min;
  };

  // ---------- écrans ----------
  const accueil = () => {
    const ps = paquets(), { dues, nouvelles } = aRevoir();
    const nbJour = Math.min(S.n, dues.length) + nbNouvelles(dues, nouvelles);
    const proch = prochaine();
    const carte = (p) => {
      const on = S.paquets.includes(p.id), s = statsPaquet(p);
      return `<div class="rv-paq${on ? " on" : ""}"><button type="button" class="rv-paq-b" data-paq="${esc(p.id)}" aria-pressed="${on}">
        <span class="rv-coche">${on ? picto("check") : ""}</span><b>${esc(p.nom)}${p.exemple ? "" : ` <span class="rv-moi" title="Mon paquet">${picto("square-pen")}</span>`}</b>
        <span class="rv-jauge" title="${s.appris} sur ${s.n} bien retenues"><i class="a" style="--w:${(s.appris / s.n) * 100}%"></i><i class="c" style="--w:${(s.cours / s.n) * 100}%"></i></span>
        <small>${on ? `${s.appris} / ${s.n} bien retenues` : `${s.n} cartes`}</small></button>
        ${on && s.nouv < s.n ? `<button type="button" class="rv-raz${confirme === p.id ? " confirme" : ""}" data-raz="${esc(p.id)}" aria-label="Repartir de zéro pour ce paquet">${confirme === p.id ? "Repartir de zéro ?" : picto("rotate-ccw")}</button>` : ""}</div>`;
    };
    // v0.253 : rangés par matière (élémentaire) ou par domaine (maternelle) ; les paquets de la prof d'abord dans chaque groupe.
    const ordre = ctx.maternelle ? DOMAINES_PAQ : MATIERES_PAQ, groupes = new Map();
    for (const p of [...ps.filter((x) => !x.exemple), ...ps.filter((x) => x.exemple)]) { const m = matierePaquet(p, ctx.maternelle) || ""; if (!groupes.has(m)) groupes.set(m, []); groupes.get(m).push(p); }
    const rang = (m) => (m ? (ordre.indexOf(m) + 1 || 90) : 99);
    const blocs = [...groupes.entries()].sort(([a], [b]) => rang(a) - rang(b) || a.localeCompare(b, "fr"));
    return `<div class="tool-top wrap">
        <span class="rv-lab">Questions par séance</span><span class="colle">${NB_SEANCE.map((n) => `<button type="button" class="pill${n === S.n ? " on" : ""}" data-n="${n}">${n}</button>`).join("")}</span>
        <span class="colle"><button type="button" class="pill${S.sens === "recto" ? " on" : ""}" data-sens="recto">Recto ${picto("arrow-right")} verso</button><button type="button" class="pill${S.sens === "verso" ? " on" : ""}" data-sens="verso">Verso ${picto("arrow-right")} recto</button><button type="button" class="pill${S.sens === "melange" ? " on" : ""}" data-sens="melange">${picto("shuffle")} Mélangé</button></span>
        ${aide("Une question réussie par la classe revient de plus en plus tard : 1, 3, 7, 14 puis 30 jours. Une question ratée revient le lendemain. Se tester souvent, en espaçant les révisions, aide à retenir durablement. Le suivi est propre à la classe active, sur cet appareil.", "La répétition espacée")}
      </div>
      <div class="rv-scene">
        <div class="rv-jour">
          <p class="rv-jour-t">${picto("brain")} Révisions du jour</p>
          ${S.paquets.length ? (nbJour ? `<p class="rv-jour-n"><b>${nbJour}</b> question${nbJour > 1 ? "s" : ""} à revoir</p><button type="button" class="big-btn" data-a="commencer">${picto("play")} Commencer</button>`
            : `<p class="rv-jour-n">Rien à revoir aujourd'hui.${proch ? ` Prochaines questions ${quand(ecart(jour(), proch))}.` : ""}</p><button type="button" class="pill" data-a="bonus">${picto("zap")} Faire quand même une séance</button>`)
            : `<p class="rv-jour-n">Choisis les paquets à réviser avec la classe.</p>`}
        </div>
        <div class="rv-listes">
          ${blocs.map(([m, l]) => `<h4>${picto(m ? "library" : "folder")} ${esc(m || "Autres paquets")}</h4><div class="rv-paqs">${l.map(carte).join("")}</div>`).join("")}
          <a class="pill rv-lien" href="#/outils/flashcards">${picto("plus")} Créer ou modifier un paquet (Flashcards)</a>
        </div>
      </div>`;
  };
  const question = () => {
    const q = seance.items[seance.k];
    const recto = q.recto ? q.c.recto : q.c.verso, verso = q.recto ? q.c.verso : q.c.recto;
    return `<div class="rv-scene">
        <div class="rv-pts">${seance.items.map((x, n) => `<i class="${n < seance.k ? (x.ok ? "ok" : "ko") : n === seance.k ? "en" : ""}"></i>`).join("")}</div>
        <div class="rv-carte"><span class="rv-paqnom">${esc(q.p.nom)}</span><p class="rv-q">${esc(recto)}</p>
          ${seance.voir ? `<p class="rv-r">${esc(verso)}</p>` : `<p class="rv-r cache">Réponse sur l'ardoise</p>`}</div>
      </div>
      <div class="rv-actions">${seance.voir
        ? `<button type="button" class="big-btn rv-ko" data-note="0">${picto("rotate-ccw")} À revoir</button><button type="button" class="big-btn rv-ok" data-note="1">${picto("check")} Réussi par la classe</button>`
        : `<button type="button" class="pill" data-a="arreter">${picto("x")} Arrêter</button><button type="button" class="big-btn" data-a="voir">${picto("eye")} Montrer la réponse</button>`}</div>`;
  };
  const bilan = () => {
    const ok = seance.items.filter((x) => x.ok).length, n = seance.items.length;
    const proch = prochaine();
    return `<div class="rv-scene"><div class="rv-jour">
        <p class="rv-jour-t">${picto("party-popper")} Séance terminée</p>
        <p class="rv-score"><b>${ok}</b> / ${n} réussies</p>
        ${ok < n ? `<p class="rv-jour-n">${n - ok === 1 ? "La question ratée reviendra demain." : `Les ${n - ok} questions ratées reviendront demain.`}</p>` : ""}
        ${proch ? `<p class="rv-jour-n petit">Prochaines révisions ${quand(ecart(jour(), proch))}.</p>` : ""}
        <button type="button" class="big-btn" data-a="fin">${picto("check")} Terminer</button>
      </div></div>`;
  };
  const render = () => {
    const h = ecran === "accueil" ? accueil() : ecran === "question" ? question() : bilan();
    el.innerHTML = typo(`<div class="rv">${h}</div>`);
  };

  const commencer = (bonus) => {
    let items = composer();
    if (bonus && !items.length) {
      // Séance bonus : les questions des paquets choisis les moins bien retenues, même si elles ne sont pas dues.
      const toutes = choisis().flatMap((p) => p.cartes.map((c) => ({ p, c, st: S.cartes[cle(p, c)] })));
      items = melange(toutes).sort((a, b) => (a.st?.b ?? 0) - (b.st?.b ?? 0)).slice(0, S.n).map((x) => ({ ...x, recto: S.sens !== "verso" && (S.sens !== "melange" || Math.random() < 0.5) }));
    }
    if (!items.length) return;
    seance = { items, k: 0, voir: false };
    ecran = "question"; render(); FX.question(el.querySelector(".rv-carte"));
  };
  const noter = (ok) => {
    const q = seance.items[seance.k], k = cle(q.p, q.c), auj = jour();
    const st = S.cartes[k] ?? { b: 0, d: auj };
    // Une question revue en avance (séance bonus) ne monte pas de boîte : seul l'échec compte.
    const enAvance = st.d > auj;
    if (ok) { if (!enAvance) st.b = Math.min(5, st.b + 1); st.d = enAvance ? st.d : plus(auj, INTERVALLES[Math.max(1, st.b)]); }
    else { st.b = 1; st.d = plus(auj, 1); }
    S.cartes[k] = st; q.ok = ok; garder();
    seance.k++; seance.voir = false;
    if (seance.k >= seance.items.length) { ecran = "bilan"; render(); if (seance.items.every((x) => x.ok)) fete(); return; }
    render(); FX.question(el.querySelector(".rv-carte"));
  };

  el.onclick = (e) => {
    const p = e.target.closest("[data-paq]");
    if (p) { const id = p.dataset.paq; S.paquets = S.paquets.includes(id) ? S.paquets.filter((x) => x !== id) : [...S.paquets, id]; confirme = null; garder(); return render(); }
    const r = e.target.closest("[data-raz]");
    if (r) {
      const id = r.dataset.raz;
      if (confirme !== id) { confirme = id; render(); setTimeout(() => { if (confirme === id) { confirme = null; if (ecran === "accueil") render(); } }, 3000); return; }
      for (const k of Object.keys(S.cartes)) if (k.startsWith(id + "|")) delete S.cartes[k];
      confirme = null; garder(); return render();
    }
    const n = e.target.closest("[data-n]"); if (n) { S.n = +n.dataset.n; garder(); return render(); }
    const s = e.target.closest("[data-sens]"); if (s) { S.sens = s.dataset.sens; garder(); return render(); }
    const no = e.target.closest("[data-note]"); if (no) return noter(no.dataset.note === "1");
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "commencer") return commencer(false);
    if (a === "bonus") return commencer(true);
    if (a === "voir") { seance.voir = true; render(); FX.bravo(el.querySelector(".rv-r")); return; }
    if (a === "arreter" || a === "fin") { seance = null; ecran = "accueil"; return render(); }
  };
  render();
  return () => garder();
}

export const REVISIONS = { id: "revisions", nom: "Révisions flash", couleur: "#d7ccff", desc: "Quelques questions par jour, qui reviennent de plus en plus espacées", motsCles: "révisions répétition espacée mémorisation questions flash réactivation rituel leitner récupération mémoire flashcards", mount: revisions };
