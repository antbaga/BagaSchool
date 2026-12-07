// Relie deux pages Playwright (ordinateur et téléphone) comme si elles partageaient le même compte,
// pour filmer la télécommande sans serveur : un faux transport de synchro (js/sync.js) fait passer
// les messages « rc » d'une page à l'autre. Les vrais modules de l'app (telecommande.js) font tout le reste.
export async function relier(pc, tel) {
  const pages = { pc, tel };
  for (const [nom, page] of Object.entries(pages)) {
    const autre = nom === "pc" ? tel : pc;
    await page.exposeFunction("__rcVersAutre", (m) => autre.evaluate((m) => window.__rcRecu?.(m), m).catch(() => {}));
  }
  for (const [nom, page] of Object.entries(pages)) {
    await page.evaluate(async (nom) => {
      const s = await import("/js/sync.js");
      await s.demarrer({
        uid: "demo",
        versions: async () => ({}),
        lire: async () => ({}),
        ecrire: async () => ({}),
        canal: async (h) => {
          window.__rcRecu = h.message;
          setTimeout(() => { h.appareils([{ id: "pc-demo", role: "pc" }, { id: "tel-demo", role: "tel" }]); h.statut("ok"); }, 50);
          return { envoyer: async (m) => { await window.__rcVersAutre(m); return true; }, fermer: async () => {} };
        },
      });
      s.sync.moi = nom === "pc" ? "pc-demo" : "tel-demo";
    }, nom);
  }
}
