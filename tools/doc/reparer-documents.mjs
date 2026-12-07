// L'état mis en cache par lib.mjs (storageState) ne garde pas les fichiers (Blob) de Mes documents :
// on remet les documents de l'exemple à partir de leurs sources (js/demo.js), avant de filmer.
export async function reparerDocuments(page) {
  await page.evaluate(async () => {
    const res = await import("/js/ressources.js");
    const { DOCUMENTS_EXEMPLE } = await import("/js/demo.js");
    for (const f of await res.lister()) if (f.exemple) await res.supprimer(f.id);
    for (const d of DOCUMENTS_EXEMPLE) {
      const r = await fetch(d.src); if (!r.ok) continue;
      const blob = await r.blob();
      await res.enregistrer({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), nom: d.nom, type: blob.type || "image/webp", taille: blob.size, dossier: d.dossier, cats: [...d.cats], ajoute: new Date().toISOString(), blob, exemple: true });
    }
  });
}
