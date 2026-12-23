// Zoekt fragment en hoes op bij Apple (openbare iTunes-API, geen sleutel nodig) en bewaart ze lokaal.
import { readFile, writeFile } from 'node:fs/promises';

export const wanted = questions => [...new Set(questions.flatMap(q => [q.media, q.reveal].flatMap(m => m ? [m.track, m.art, ...(m.tracks ?? [])] : [])).filter(Boolean))];

export async function resolveTracks(questions, cacheFile) {
  let cache = {};
  try { cache = JSON.parse(await readFile(cacheFile, 'utf8')); } catch {}
  const missing = wanted(questions).filter(id => !cache[id]);
  for (let i = 0; i < missing.length; i += 100) { // in porties: Apple beantwoordt geen eindeloze lijst
    try {
      const r = await fetch('https://itunes.apple.com/lookup?country=NL&id=' + missing.slice(i, i + 100).join(','), { signal: AbortSignal.timeout(15000) });
      for (const t of (await r.json()).results) if (t.previewUrl) cache[t.trackId] = { url: t.previewUrl, art: t.artworkUrl100.replace('100x100', '1000x1000'), name: t.artistName + ', ' + t.trackName };
      await writeFile(cacheFile, JSON.stringify(cache, null, 1));
    } catch (e) { console.warn('Fragmenten ophalen mislukt:', e.message); }
  }
  for (const id of wanted(questions)) if (!cache[id]) console.warn('Geen fragment gevonden voor track', id);
  return cache;
}
