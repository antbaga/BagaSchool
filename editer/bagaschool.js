/* Lien entre les outils Éditer (repris de BagaPDF) et Mes documents de BagaSchool.
   La page est dans un cadre de l'app (même origine) : l'app expose window.bagaEditer (js/editer.js).
   - Zone d'import : bouton « Mes documents » collé à « Importer », qui ouvre la liste des documents compatibles.
   - Résultat : « Ajouter à Mes documents » collé à « Télécharger ». Télécharger n'ajoute rien.
   Ouvert seul (hors de l'app), ces boutons n'apparaissent pas. */
'use strict';
var BS = (function () {
  const hote = () => { try { return window.parent !== window && window.parent.bagaEditer ? window.parent.bagaEditer : null; } catch (e) { return null; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dlg = () => document.getElementById('dlg');
  // Document d'origine (choisi dans Mes documents) : le résultat est rangé dans le même dossier, avec les mêmes catégories.
  let source = null;

  // Même règle que accepts() de ui.js.
  function accepte(accept, f) {
    const nom = f.nom || f.name || '', type = f.type || '';
    if (accept === '.pdf') return /\.pdf$/i.test(nom) || type === 'application/pdf';
    return String(accept || '').split(',').map(x => x.trim()).filter(Boolean).some(x => x === 'image/*' ? (/^image\//.test(type) || /\.(jpe?g|png|webp|gif|bmp|svg|avif|heic|heif)$/i.test(nom)) : x.endsWith('/*') ? type.startsWith(x.slice(0, -1)) : x.startsWith('.') ? nom.toLowerCase().endsWith(x) : type === x);
  }
  const ICO = {
    pdf: 'M6 3h9l4 4v14H6zM9 10h6M9 14h6M9 18h4', image: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8.5h.01', video: 'M3 6h13v12H3zM16 10l5-3v10l-5-3',
    audio: 'M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', autre: 'M6 3h9l4 4v14H6zM14 3v5h5'
  };
  const genre = d => /pdf/.test(d.type) || /\.pdf$/i.test(d.nom) ? 'pdf' : /^image\//.test(d.type) ? 'image' : /^video\//.test(d.type) ? 'video' : /^audio\//.test(d.type) ? 'audio' : 'autre';
  const svg = p => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>';
  const taille = o => o < 1e6 ? Math.max(1, Math.round(o / 1e3)) + ' Ko' : (o / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Mo';

  function dropzone(d, t, addFiles) {
    const pick = d.querySelector('#pick');
    if (pick) pick.addEventListener('click', () => { source = null; });
    const h = hote(); if (!h || !pick) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn' + (pick.classList.contains('main') ? ' main bis' : '');
    b.textContent = 'Mes documents';
    b.title = 'Choisir un document déjà rangé dans Mes documents';
    pick.after(b);
    b.onclick = () => choisir(t, addFiles);
  }

  async function choisir(t, addFiles) {
    const h = hote(); if (!h) return;
    let docs = [];
    try { docs = (await h.documents()).filter(x => accepte(t.accept, x)); } catch (e) { docs = []; }
    const multi = !!t.multi || t.mode === 'pages';
    const coches = new Set();
    const fermer = () => { dlg().innerHTML = ''; document.removeEventListener('keydown', echap); };
    const echap = e => { if (e.key === 'Escape') fermer(); };
    document.addEventListener('keydown', echap);
    let q = '';
    const rendre = () => {
      const qq = q.trim().toLowerCase();
      const liste = docs.filter(x => !qq || (x.nom + ' ' + (x.dossier || '')).toLowerCase().includes(qq));
      dlg().innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-label="Choisir dans Mes documents"><div class="bs-choix">' +
        '<div class="bs-tete"><h3>Mes documents</h3><button class="btn icon sm" id="bsx" aria-label="Fermer">✕</button></div>' +
        (docs.length > 6 ? '<input class="inp" id="bsq" type="search" placeholder="Chercher un document" value="' + esc(q) + '" autocomplete="off">' : '') +
        (docs.length ? '<div class="bs-liste">' + (liste.length ? liste.map(x => '<button type="button" class="bs-doc" data-id="' + esc(x.id) + '" aria-pressed="' + coches.has(x.id) + '"><span class="ic">' + svg(ICO[genre(x)]) + '</span><span class="nm"><b>' + esc(x.nom) + '</b><small>' + (x.dossier ? esc(x.dossier) + ' · ' : '') + taille(x.taille || 0) + (x.prive ? ' · privé' : '') + '</small></span></button>').join('') : '<p class="msg">Aucun document ne correspond.</p>') + '</div>'
          : '<p class="msg">Aucun document de ce type dans Mes documents. Utilise Importer pour en prendre un sur l’appareil.</p>') +
        (multi && docs.length ? '<div class="bs-pied"><small>' + (coches.size ? coches.size + ' choisi' + (coches.size > 1 ? 's' : '') : 'Clique les documents à utiliser') + '</small><button class="btn main" id="bsok"' + (coches.size ? '' : ' disabled') + '>Utiliser</button></div>' : '') +
        '</div></div>';
      dlg().querySelector('#bsx').onclick = fermer;
      dlg().querySelector('.dlg').addEventListener('click', e => { if (e.target.classList.contains('dlg')) fermer(); });
      const qi = dlg().querySelector('#bsq');
      if (qi) qi.oninput = () => { q = qi.value; const pos = qi.selectionStart; rendre(); const n = dlg().querySelector('#bsq'); n.focus(); n.setSelectionRange(pos, pos); };
      dlg().querySelectorAll('.bs-doc').forEach(b => b.onclick = () => {
        const id = b.dataset.id;
        if (!multi) { valider([id]); return; }
        if (coches.has(id)) coches.delete(id); else coches.add(id);
        rendre();
      });
      const ok = dlg().querySelector('#bsok'); if (ok) ok.onclick = () => valider([...coches]);
    };
    const valider = async ids => {
      const files = [];
      try { for (const id of ids) files.push(await h.fichier(id)); } catch (e) { fermer(); alerte('Impossible de lire ce document (' + (e.message || e) + ').'); return; }
      const d0 = docs.find(x => x.id === ids[0]);
      fermer();
      source = d0 ? { id: d0.id, dossierId: d0.dossierId || '', dossier: d0.dossier || '', cats: d0.cats } : null;
      addFiles(files);
    };
    rendre();
  }

  function alerte(m) {
    dlg().innerHTML = '<div class="dlg" role="alertdialog" aria-modal="true"><div><p class="msg err" style="margin:0">' + esc(m) + '</p><div style="display:flex;justify-content:flex-end"><button class="btn" id="bsx">OK</button></div></div></div>';
    dlg().querySelector('#bsx').onclick = () => { dlg().innerHTML = ''; };
  }

  const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', tsv: 'text/tab-separated-values', json: 'application/json', html: 'text/html', zip: 'application/zip', ico: 'image/x-icon',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ods: 'application/vnd.oasis.opendocument.spreadsheet',
    mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', flac: 'audio/flac' };
  const versBlob = o => { const ext = o.name.split('.').pop().toLowerCase(); const type = MIME[ext] || 'application/octet-stream'; return o.data instanceof Blob ? (o.data.type ? o.data : new Blob([o.data], { type })) : new Blob([o.data], { type }); };

  function resultat(d, outs, r, say, S) {
    const h = hote(); if (!h) return;
    const dl = d.querySelector('#dlall'); if (!dl) return;
    const grp = document.createElement('div'); grp.className = 'colle bs-pile';
    const b = document.createElement('button'); b.className = 'btn main'; b.id = 'bsadd';
    b.textContent = outs.length > 1 ? 'Tout ajouter à Mes documents' : 'Ajouter à Mes documents';
    dl.classList.remove('main'); dl.classList.add('bis');
    dl.replaceWith(grp); grp.append(b, dl);
    say('Télécharger enregistre le fichier sur l’appareil sans l’ajouter à Mes documents.');
    let fait = false;
    b.onclick = async () => {
      if (fait) return;
      b.disabled = true;
      try {
        const ids = [];
        for (const o of outs) { const blob = versBlob(o); ids.push(await h.ajouter({ nom: o.name, type: blob.type, blob, source })); }
        fait = true; b.textContent = outs.length > 1 ? 'Ajoutés à Mes documents' : 'Ajouté à Mes documents';
        const m = d.querySelector('#dlmsg');
        m.innerHTML = (outs.length > 1 ? outs.length + ' documents ajoutés' : 'Ajouté') + (source && source.dossier ? ' dans le dossier « ' + esc(source.dossier) + ' »' : ' à Mes documents') + '. <a href="#" id="bsopen">' + (outs.length > 1 ? 'Voir Mes documents' : 'Ouvrir le document') + '</a>';
        m.querySelector('#bsopen').onclick = e => { e.preventDefault(); h.ouvrir(outs.length > 1 ? null : ids[0]); };
      } catch (e) { b.disabled = false; say('Impossible d’ajouter à Mes documents (' + (e.message || e) + ').'); }
    };
  }

  return { dropzone, resultat };
})();
