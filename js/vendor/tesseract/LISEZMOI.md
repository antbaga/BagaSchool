Tesseract.js 7.0.0 (Apache-2.0, https://github.com/naptha/tesseract.js) et tesseract.js-core 7.0.0 (Apache-2.0),
moteur Tesseract 5 compilé en WebAssembly. Données de langue : tessdata « 4.0.0_best_int » (Apache-2.0,
https://github.com/tesseract-ocr/tessdata), paquets npm @tesseract.js-data/fra, eng, spa 1.0.0.
Tout est servi par l'app elle-même : aucune requête vers un CDN, aucune image envoyée à un serveur.
Seules les variantes LSTM du moteur sont gardées (relaxed SIMD, SIMD, sans SIMD : le navigateur n'en charge qu'une).
