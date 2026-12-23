// Knipt een mens uit een foto, op de telefoon zelf: de foto gaat hiervoor nergens heen. MediaPipe (Apache 2.0) komt van onze eigen server.
let lader = null;
/** Alvast ophalen, bijvoorbeeld terwijl de camera openstaat. Mislukt het, dan mag een volgende foto het opnieuw proberen. */
export const laadSchaar = () => lader ??= (async () => {
  const { FilesetResolver, ImageSegmenter } = await import('/knip/vision_bundle.mjs');
  return ImageSegmenter.createFromOptions(await FilesetResolver.forVisionTasks('/knip/wasm'), {
    baseOptions: { modelAssetPath: '/play/model/selfie_segmenter.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
})().catch(e => { lader = null; throw e; });

const doekVan = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/**
 * Geeft null als er geen mens te vinden is, anders:
 * mens = de foto met doorzichtige achtergrond, wit = hetzelfde silhouet in wit (voor de stickerrand), kader = waar het hoofd zit (0 tot 1)
 */
export async function knipUit(bron) {
  const schaar = await Promise.race([laadSchaar(), new Promise((_, nee) => setTimeout(() => nee(new Error('duurt te lang')), 30000))]);
  const k = Math.min(1, 768 / Math.max(bron.width, bron.height)), klein = doekVan(Math.round(bron.width * k), Math.round(bron.height * k));
  klein.getContext('2d').drawImage(bron, 0, 0, klein.width, klein.height);
  const uit = schaar.segment(klein), masker = uit.confidenceMasks.at(-1), kans = masker.getAsFloat32Array().slice(), w = masker.width, h = masker.height; uit.close();
  const wit = doekVan(w, h), g = wit.getContext('2d'), d = g.createImageData(w, h), rij = new Uint32Array(h);
  let n = 0;
  for (let i = 0; i < kans.length; i++) {
    const t = Math.max(0, Math.min(1, (kans[i] - .35) / .4)), a = t * t * (3 - 2 * t);
    d.data.set([255, 255, 255, a * 255], i * 4); if (a > .5) { n++; rij[i / w | 0]++; }
  }
  if (n < w * h * .03) return null;
  g.putImageData(d, 0, 0);
  const mens = doekVan(bron.width, bron.height), m = mens.getContext('2d');
  m.imageSmoothingQuality = 'high'; m.drawImage(wit, 0, 0, mens.width, mens.height); m.globalCompositeOperation = 'source-in'; m.drawImage(bron, 0, 0);
  // het hoofd: het bovenste stuk van het silhouet
  const top = Math.max(0, rij.findIndex(x => x > w * .02)), tot = Math.min(h, top + Math.round((h - top) * .35)); let som = 0, tel = 0;
  for (let y = top; y < tot; y++) for (let x = 0; x < w; x++) if (d.data[(y * w + x) * 4 + 3] > 127) { som += x; tel++; }
  return { mens, wit, kader: { x: tel ? som / tel / w : .5, top: top / h } };
}
