/* Outils vidéo et son de BagaSchool (Éditer). Écrit pour BagaSchool, à la place du media.js de BagaPDF
   (ffmpeg.wasm, GPL). Tout passe par WebCodecs (décodeurs et encodeurs du navigateur) et Mediabunny (MPL-2.0)
   pour lire et écrire les fichiers. Rien ne quitte l'appareil. */
'use strict';
var MEDIA = (function () {
  const LIB = './vendor/mediabunny.min.mjs', GIF = './vendor/gifenc.esm.js';
  let MB = null;
  const mb = async () => MB || (MB = await import(LIB));
  const VIDEO = '.mp4,.mov,.m4v,.mkv,.webm,.3gp,.ts,.mts,video/mp4,video/quicktime,video/webm,video/x-matroska';
  const AUDIO = '.mp3,.wav,.m4a,.aac,.ogg,.oga,.opus,.flac,audio/*';
  const T = [];
  const add = t => T.push(Object.assign({ cat: 'media', multi: true }, t));
  const base = n => BP.baseName(n);
  const ext = n => (n.split('.').pop() || '').toLowerCase();
  const NOTE = 'Tout se fait sur l’appareil, avec les décodeurs du navigateur. Compte à peu près la durée de la vidéo, parfois plus sur téléphone.';
  const fmtT = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(r % 1 ? 1 : 0); };
  function parseT(v) {
    v = String(v || '').trim().replace(',', '.'); if (!v) return null;
    const p = v.split(':').map(Number); if (p.some(isNaN)) throw new Error('Je n’arrive pas à lire le temps « ' + v + ' ». Écris des secondes (75) ou minutes:secondes (1:15).');
    return p.reduce((a, x) => a * 60 + x, 0);
  }
  const bigWarn = files => { const tot = files.reduce((a, f) => a + f.bytes.length, 0); if (tot > 1.5e9) throw new Error('Ces fichiers sont trop lourds pour être traités dans le navigateur (plus de 1,5 Go).'); };

  /* ---------- formats que ce navigateur sait encoder (le WAV est toujours possible) ---------- */
  const AENC = { mp3: 'mp3', m4a: 'mp4a.40.2', opus: 'opus', flac: 'flac' };
  const aOpts = [{ id: 'to', type: 'seg', label: 'Format', value: 'm4a', options: [['mp3', 'MP3'], ['m4a', 'M4A (AAC)'], ['opus', 'Opus'], ['wav', 'WAV'], ['flac', 'FLAC']] },
    { id: 'br', type: 'select', label: 'Qualité', value: '192', options: [['96', '96 kbit/s (voix)'], ['128', '128 kbit/s'], ['192', '192 kbit/s (bonne)'], ['256', '256 kbit/s']], show: o => !/wav|flac/.test(o.to) }];
  const pret = (async () => {
    const ok = { wav: true };
    for (const k in AENC) {
      try { ok[k] = !!(self.AudioEncoder && (await AudioEncoder.isConfigSupported({ codec: AENC[k], sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 })).supported); } catch (e) { ok[k] = false; }
    }
    const o = aOpts[0]; o.options = o.options.filter(([k]) => ok[k]);
    if (!o.options.some(x => x[0] === o.value)) o.value = (o.options.find(x => x[0] !== 'wav') || o.options[0])[0];
    return ok;
  })();

  function verifier() {
    if (!self.VideoDecoder || !self.AudioDecoder) throw new Error('Ce navigateur ne sait pas encore traiter la vidéo et le son. Utilise une version récente de Chrome, Edge, Firefox ou Safari.');
  }
  async function ouvrir(f) {
    verifier(); const M = await mb();
    const input = new M.Input({ source: new M.BlobSource(new Blob([f.bytes])), formats: M.ALL_FORMATS });
    try { await input.getFormat(); } catch (e) { throw new Error(f.name + ' : format non reconnu. Les formats lus sont MP4, MOV, WebM, MKV, MP3, WAV, M4A, OGG et FLAC (pas AVI ni WMV).'); }
    const v = await input.getPrimaryVideoTrack(), a = await input.getPrimaryAudioTrack();
    if (v && !(await v.canDecode())) throw new Error(f.name + ' : ce navigateur ne sait pas décoder cette vidéo (' + (v.codec || 'codec inconnu') + ').');
    const audio = a && (await a.canDecode()) ? a : null;
    const duration = await input.computeDuration();
    return { input, v, a: audio, aIllisible: !!a && !audio, duration, w: v ? v.displayWidth : 0, h: v ? v.displayHeight : 0 };
  }
  const RAISON = { unknown_source_codec: 'codec inconnu', undecodable_source_codec: 'ce navigateur ne sait pas le décoder', no_encodable_target_codec: 'ce navigateur ne sait pas l’encoder dans ce format' };
  async function convertir(I, format, opts, progress, f) {
    const M = await mb();
    const output = new M.Output({ format, target: new M.BufferTarget() });
    const conv = await M.Conversion.init(Object.assign({ input: I.input, output, showWarnings: false }, opts));
    const perdues = conv.discardedTracks.filter(d => d.reason !== 'discarded_by_user' && !/max_track/.test(d.reason));
    if (!conv.isValid) throw new Error(f.name + ' : conversion impossible' + (perdues.length ? ' (' + (RAISON[perdues[0].reason] || perdues[0].reason) + ')' : '') + '.');
    conv.onProgress = p => progress && progress(Math.min(0.98, 0.04 + p * 0.94), 'Traitement… ' + Math.round(p * 100) + ' %');
    progress && progress(0.04, 'Traitement…');
    try { await conv.execute(); } catch (e) { throw new Error(f.name + ' : la conversion a échoué (' + (e && e.message || e) + '). Essaie un fichier plus court ou plus petit.'); }
    const note = perdues.some(d => d.track.type === 'audio') || I.aIllisible ? ' Le son n’a pas pu être gardé : ce navigateur ne sait pas le traiter dans ce format.' : '';
    return { data: new Uint8Array(output.target.buffer), note };
  }
  const pair = n => Math.max(2, Math.round(n / 2) * 2);
  // largeur et hauteur paires, côté le plus court limité à max
  function taille(w, h, max) { if (max && Math.min(w, h) > max) { const s = max / Math.min(w, h); w *= s; h *= s; } return { width: pair(w), height: pair(h), fit: 'fill' }; }

  /* ---------- outils ---------- */
  const QUAL = () => ({ bas: MB.QUALITY_VERY_LOW, moyen: MB.QUALITY_LOW, haut: MB.QUALITY_MEDIUM });
  add({ id: 'vcompress', name: 'Compresser une vidéo', desc: 'Rendre une vidéo beaucoup plus légère pour la partager, avec la qualité et la taille choisies.', accept: VIDEO, action: 'Compresser', note: NOTE,
    opts: [{ id: 'q', type: 'seg', label: 'Qualité', value: 'moyen', options: [['bas', 'Fichier le plus léger'], ['moyen', 'Équilibré'], ['haut', 'Haute qualité']] },
      { id: 'res', type: 'select', label: 'Taille maximale', value: '0', options: [['0', 'Garder la taille d’origine'], ['1080', '1080p'], ['720', '720p'], ['480', '480p'], ['360', '360p']] },
      { id: 'mute', type: 'checkbox', label: 'Enlever le son', value: false }],
    async run({ files, o, progress }) {
      bigWarn(files); const M = await mb(); const outs = []; let before = 0, after = 0, note = '';
      for (const f of files) {
        const I = await ouvrir(f); if (!I.v) throw new Error(f.name + ' ne contient pas de vidéo.');
        const r = await convertir(I, new M.Mp4OutputFormat({ fastStart: 'in-memory' }), {
          video: Object.assign({ bitrate: QUAL()[o.q], forceTranscode: true }, taille(I.w, I.h, +o.res)),
          audio: o.mute ? { discard: true } : { bitrate: 128e3 }
        }, progress, f);
        before += f.bytes.length; after += r.data.length; note = note || r.note;
        outs.push({ name: base(f.name) + '-compressee.mp4', data: r.data });
      }
      return { outputs: outs, message: BP.fmtSize(before) + ' → ' + BP.fmtSize(after) + (after < before ? ' (' + Math.round((1 - after / before) * 100) + ' % plus léger).' : '. L’original était déjà bien compressé : essaie « Fichier le plus léger » ou une taille plus petite.') + note };
    } });

  // conteneur de sortie qui garde celui du fichier d'origine quand c'est possible
  async function memeFormat(I, f) {
    const M = await mb(), x = ext(f.name), nom = (await I.input.getFormat()).name || '';
    if (/mp3/i.test(nom) || x === 'mp3') return [new M.Mp3OutputFormat(), 'mp3'];
    if (/wav/i.test(nom)) return [new M.WavOutputFormat(), 'wav'];
    if (/flac/i.test(nom)) return [new M.FlacOutputFormat(), 'flac'];
    if (/ogg/i.test(nom)) return [new M.OggOutputFormat(), x === 'opus' ? 'opus' : 'ogg'];
    if (/adts/i.test(nom)) return [new M.AdtsOutputFormat(), 'aac'];
    if (/webm/i.test(nom) || x === 'webm') return [new M.WebMOutputFormat(), 'webm'];
    if (/matroska/i.test(nom) || x === 'mkv') return [new M.MkvOutputFormat(), 'mkv'];
    if (x === 'mov') return [new M.MovOutputFormat({ fastStart: 'in-memory' }), 'mov'];
    if (!I.v) return [new M.Mp4OutputFormat({ fastStart: 'in-memory' }), 'm4a'];
    return [new M.Mp4OutputFormat({ fastStart: 'in-memory' }), 'mp4'];
  }
  add({ id: 'mtrim', name: 'Couper une vidéo ou un son', desc: 'Enlever le début et la fin d’une vidéo ou d’un fichier son.', accept: VIDEO + ',' + AUDIO, multi: false, action: 'Couper', note: NOTE, range: { start: 'start', end: 'end' },
    opts: [{ id: 'start', type: 'text', label: 'Commencer à', value: '0:00', placeholder: '0:15' }, { id: 'end', type: 'text', label: 'Finir à (vide : jusqu’à la fin)', value: '', placeholder: '1:30' },
      { id: 'exact', type: 'checkbox', label: 'Couper exactement à ces temps (plus lent : la vidéo est réencodée)', value: true }],
    async run({ files, o, progress }) {
      const f = files[0]; bigWarn(files); const I = await ouvrir(f);
      const s = parseT(o.start) || 0, e = parseT(o.end);
      if (e != null && e <= s) throw new Error('La fin doit être après le début.');
      if (I.duration && s >= I.duration) throw new Error('Le début est après la fin du fichier (' + fmtT(I.duration) + ').');
      const [fmt, x] = await memeFormat(I, f);
      const trim = { start: s }; if (e != null) trim.end = Math.min(e, I.duration || e);
      const r = await convertir(I, fmt, Object.assign({ trim }, o.exact && I.v ? { copy: false } : {}), progress, f);
      return { outputs: [{ name: base(f.name) + '-coupe.' + x, data: r.data }], message: 'Gardé de ' + fmtT(s) + ' à ' + (e != null ? fmtT(e) : 'la fin') + '.' + (!o.exact && I.v ? ' Le mode rapide coupe à l’image clé la plus proche : le début peut décaler d’une ou deux secondes.' : '') + r.note };
    } });

  const VFMT = { mp4: ['Mp4OutputFormat', 'mp4'], webm: ['WebMOutputFormat', 'webm'], mov: ['MovOutputFormat', 'mov'], mkv: ['MkvOutputFormat', 'mkv'] };
  add({ id: 'vconvert', name: 'Convertir une vidéo', desc: 'Convertir des vidéos en MP4, WebM, MOV ou MKV.', accept: VIDEO, action: 'Convertir', note: NOTE,
    opts: [{ id: 'to', type: 'seg', label: 'Convertir en', value: 'mp4', options: [['mp4', 'MP4'], ['webm', 'WebM'], ['mov', 'MOV'], ['mkv', 'MKV']] }],
    async run({ files, o, progress }) {
      bigWarn(files); const M = await mb(); const outs = []; const [cls, x] = VFMT[o.to]; let note = '';
      for (const f of files) {
        const I = await ouvrir(f); if (!I.v) throw new Error(f.name + ' ne contient pas de vidéo.');
        const fmt = new M[cls](/Mp4|Mov/.test(cls) ? { fastStart: 'in-memory' } : {});
        const r = await convertir(I, fmt, { video: taille(I.w, I.h, 0) }, progress, f);
        note = note || r.note; outs.push({ name: base(f.name) + '.' + x, data: r.data });
      }
      return { outputs: outs, message: note.trim() || undefined };
    } });

  async function versAudio(files, o, progress) {
    bigWarn(files); const M = await mb(); const ok = await pret; const outs = [];
    if (!ok[o.to]) throw new Error('Ce navigateur ne sait pas créer de fichier ' + o.to.toUpperCase() + '. Choisis un autre format.');
    const F = { mp3: [new M.Mp3OutputFormat(), 'mp3', 'mp3'], m4a: [new M.Mp4OutputFormat({ fastStart: 'in-memory' }), 'm4a', 'aac'], opus: [new M.OggOutputFormat(), 'opus', 'opus'], wav: [new M.WavOutputFormat(), 'wav', 'pcm-s16'], flac: [new M.FlacOutputFormat(), 'flac', 'flac'] }[o.to];
    for (const f of files) {
      const I = await ouvrir(f); if (!I.a) throw new Error(f.name + (I.aIllisible ? ' : ce navigateur ne sait pas lire son son.' : ' n’a pas de son.'));
      const audio = { codec: F[2] }; if (!/wav|flac/.test(o.to)) audio.bitrate = +o.br * 1000;
      const r = await convertir(I, F[0], { video: { discard: true }, audio }, progress, f);
      outs.push({ name: base(f.name) + '.' + F[1], data: r.data });
    }
    return { outputs: outs };
  }
  add({ id: 'aconvert', name: 'Convertir un son', desc: 'Convertir des fichiers son en MP3, M4A, Opus, WAV ou FLAC (selon ce que le navigateur sait faire).', accept: AUDIO + ',' + VIDEO, action: 'Convertir', note: NOTE, opts: aOpts,
    run: ({ files, o, progress }) => versAudio(files, o, progress) });
  add({ id: 'xaudio', name: 'Extraire le son', desc: 'Enregistrer le son d’une vidéo dans un fichier audio.', accept: VIDEO, action: 'Extraire le son', note: NOTE, opts: aOpts,
    run: ({ files, o, progress }) => versAudio(files, o, progress) });

  add({ id: 'vid2gif', name: 'Vidéo en GIF', desc: 'Transformer un court extrait de vidéo en GIF animé.', accept: VIDEO, multi: false, action: 'Créer le GIF', note: 'Les GIF deviennent vite lourds : garde des extraits courts (moins de 15 secondes) et petits.', range: { start: 'start', dur: 'dur' },
    opts: [{ id: 'start', type: 'text', label: 'Commencer à', value: '0:00' }, { id: 'dur', type: 'number', label: 'Durée (secondes)', value: 5, min: 1, max: 60 },
      { id: 'w', type: 'select', label: 'Largeur', value: '480', options: [['240', '240 px'], ['320', '320 px'], ['480', '480 px'], ['640', '640 px'], ['800', '800 px']] },
      { id: 'fps', type: 'select', label: 'Fluidité', value: '12', options: [['8', '8 images/s (plus léger)'], ['12', '12 images/s'], ['15', '15 images/s'], ['24', '24 images/s (plus fluide)']] }],
    async run({ files, o, progress }) {
      const f = files[0]; bigWarn(files); const M = await mb(); const I = await ouvrir(f); if (!I.v) throw new Error(f.name + ' ne contient pas de vidéo.');
      const s = parseT(o.start) || 0, d = Math.max(0.5, Math.min(60, +o.dur || 5));
      if (I.duration && s >= I.duration) throw new Error('Le début est après la fin de la vidéo (' + fmtT(I.duration) + ').');
      const fps = +o.fps, w = Math.min(+o.w, pair(I.w)), h = pair(w * I.h / I.w);
      const t0 = await I.v.getFirstTimestamp(), fin = Math.min(s + d, I.duration || s + d);
      const temps = []; for (let t = s; t < fin; t += 1 / fps) temps.push(t0 + t);
      const G = await import(GIF); const enc = G.GIFEncoder(); const delay = Math.round(1000 / fps);
      const sink = new M.CanvasSink(I.v, { width: w, height: h, fit: 'fill' });
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; const cx = tmp.getContext('2d', { willReadFrequently: true });
      let i = 0;
      for await (const wc of sink.canvasesAtTimestamps(temps)) {
        i++; if (!wc) continue;
        cx.drawImage(wc.canvas, 0, 0, w, h);
        const data = cx.getImageData(0, 0, w, h).data;
        const pal = G.quantize(data, 256); const idx = G.applyPalette(data, pal);
        enc.writeFrame(idx, w, h, { palette: pal, delay });
        progress && progress(Math.min(0.98, i / temps.length), 'Image ' + i + ' sur ' + temps.length + '…');
      }
      if (!i) throw new Error('Aucune image n’a pu être lue dans cet extrait.');
      enc.finish();
      return { outputs: [{ name: base(f.name) + '.gif', data: enc.bytes() }] };
    } });

  /* ---------- assembler : décodage image par image et son rééchantillonné à 48 kHz stéréo ---------- */
  const SR = 48000;
  async function reech(buf) {
    if (buf.sampleRate === SR && buf.numberOfChannels === 2) return buf;
    const ctx = new OfflineAudioContext(2, Math.max(1, Math.round(buf.duration * SR)), SR);
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start();
    return ctx.startRendering();
  }
  const silence = n => new AudioBuffer({ length: Math.max(1, n), numberOfChannels: 2, sampleRate: SR });
  function couper(buf, n) { const b = silence(n); for (let c = 0; c < 2; c++) b.copyToChannel(buf.getChannelData(c).subarray(0, n), c); return b; }

  add({ id: 'mmerge', name: 'Assembler des vidéos ou des sons', desc: 'Mettre bout à bout plusieurs vidéos, ou plusieurs fichiers son.', accept: VIDEO + ',' + AUDIO, min: 2, action: 'Assembler', note: NOTE + ' Les vidéos sont mises à la taille de la première.',
    async run({ files, progress }) {
      bigWarn(files); const M = await mb();
      const I = []; for (const f of files) I.push(await ouvrir(f));
      const allAudio = I.every(i => !i.v), anyAudio = I.some(i => i.a);
      if (!allAudio && I.some(i => !i.v)) throw new Error('Mélange de vidéos et de fichiers son : assemble les vidéos ensemble, ou les sons ensemble.');
      const total = I.reduce((a, i) => a + i.duration, 0) || 1;
      let fmt, x;
      if (allAudio) {
        const ok = await pret;
        if (ok.m4a) { fmt = new M.Mp4OutputFormat({ fastStart: 'in-memory' }); x = 'm4a'; } else if (ok.opus) { fmt = new M.OggOutputFormat(); x = 'opus'; } else { fmt = new M.WavOutputFormat(); x = 'wav'; }
      } else { fmt = new M.Mp4OutputFormat({ fastStart: 'in-memory' }); x = 'mp4'; }
      const output = new M.Output({ format: fmt, target: new M.BufferTarget() });
      const { width: W, height: H } = allAudio ? {} : taille(I[0].w, I[0].h, 0);
      let vsrc = null, cv = null, cx = null, asrc = null, note = '';
      if (!allAudio) {
        const vc = await M.getFirstEncodableVideoCodec(fmt.getSupportedVideoCodecs(), { width: W, height: H });
        if (!vc) throw new Error('Ce navigateur ne sait pas encoder de vidéo MP4.');
        cv = document.createElement('canvas'); cv.width = W; cv.height = H; cx = cv.getContext('2d');
        vsrc = new M.CanvasSource(cv, { codec: vc, bitrate: M.QUALITY_HIGH }); output.addVideoTrack(vsrc);
      }
      if (anyAudio) {
        const ac = await M.getFirstEncodableAudioCodec(fmt.getSupportedAudioCodecs(), { numberOfChannels: 2, sampleRate: SR });
        if (ac) { asrc = new M.AudioBufferSource({ codec: ac, bitrate: 160e3 }); output.addAudioTrack(asrc); } else note = ' Le son n’a pas pu être gardé : ce navigateur ne sait pas l’encoder.';
      }
      await output.start();
      let offset = 0, fait = 0, ecrits = 0, derniere = -1; const FPS = 30;
      const avance = t => { fait = Math.max(fait, t); progress && progress(Math.min(0.98, fait / total), 'Traitement… ' + fmtT(fait) + ' sur ' + fmtT(total)); };
      try {
        for (let k = 0; k < I.length; k++) {
          const i = I[k], fin = offset + i.duration, cible = Math.round(fin * SR);
          const tasks = [];
          if (vsrc) tasks.push((async () => {
            const t0 = await i.v.getFirstTimestamp(); const sink = new M.CanvasSink(i.v, { width: W, height: H, fit: 'contain' });
            for await (const wc of sink.canvases()) {
              // grille fixe de 30 images/s, comme ffmpeg fps=30 : pas deux images au même instant
              const t = Math.round((offset + wc.timestamp - t0) * FPS) / FPS; if (t >= fin) break; if (t <= derniere) continue;
              cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); cx.drawImage(wc.canvas, 0, 0);
              await vsrc.add(t, 1 / FPS); derniere = t; avance(t);
            }
          })());
          if (asrc) tasks.push((async () => {
            if (i.a) for await (const wb of new M.AudioBufferSink(i.a).buffers()) {
              if (ecrits >= cible) break;
              let b = await reech(wb.buffer); if (ecrits + b.length > cible) b = couper(b, cible - ecrits);
              await asrc.add(b); ecrits += b.length; if (allAudio) avance(ecrits / SR);
            }
            while (ecrits < cible) { const n = Math.min(SR, cible - ecrits); await asrc.add(silence(n)); ecrits += n; }
          })());
          await Promise.all(tasks);
          offset = fin;
        }
        await output.finalize();
      } catch (e) { try { await output.cancel(); } catch (x) { } throw new Error('L’assemblage a échoué (' + (e && e.message || e) + '). Essaie des fichiers plus courts ou plus petits.'); }
      return { outputs: [{ name: 'assemblage.' + x, data: new Uint8Array(output.target.buffer) }], message: files.length + ' fichiers assemblés, ' + fmtT(total) + ' au total.' + note };
    } });

  for (const t of T) { TOOLS.list.push(t); TOOLS.byId[t.id] = t; }
  return { list: T, ouvrir };
})();
