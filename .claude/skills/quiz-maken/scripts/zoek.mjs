#!/usr/bin/env node
// Zoekt id's, tijden en noteringen op: track (Apple), clip (YouTube), tekst (lrclib) en top2000 (NPO Radio 2).
import { inflateRawSync } from 'node:zlib';

// De lijst van 2026. Nieuwe editie? Zet hier het adres van het nieuwe Excel-bestand.
const TOP2000 = { editie: 2026, url: 'https://cms-assets.nporadio.nl/npoRadio2/NPORADIO2TOP2000-2026.xlsx?v=1797239213' };
const [soort, ...args] = process.argv.slice(2);
const get = async (url, opt = {}) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000), ...opt });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r;
};

let geblokkeerd = false; // na één 429 vragen we geen pagina's meer op: doorgaan maakt de blokkade langer
export async function clipInfo(id) {
  const o = await (await get('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id))).json();
  let lengte = null, insluitbaar = null; // staat alleen in de pagina zelf; lukt dat niet, dan blijft het onbekend
  if (!geblokkeerd) try {
    const h = await (await get('https://www.youtube.com/watch?v=' + id, { headers: { 'Accept-Language': 'en' } })).text();
    lengte = Number(h.match(/"lengthSeconds":"(\d+)"/)?.[1]) || null;
    const e = h.match(/"playableInEmbed":(true|false)/)?.[1]; if (e) insluitbaar = e === 'true';
  } catch (e) { if (/HTTP 429/.test(e.message)) geblokkeerd = true; }
  return { titel: o.title, kanaal: o.author_name, lengte, insluitbaar, geblokkeerd };
}

/** Eén bestand uit een zip (een xlsx is een zip), via de inhoudsopgave achterin. */
function uitZip(buf, naam) {
  const eind = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (eind < 0) throw new Error('geen Excel-bestand');
  for (let i = 0, p = buf.readUInt32LE(eind + 16); i < buf.readUInt16LE(eind + 10); i++) {
    const n = buf.readUInt16LE(p + 28), kop = buf.readUInt32LE(p + 42);
    if (buf.toString('utf8', p + 46, p + 46 + n) === naam) {
      const start = kop + 30 + buf.readUInt16LE(kop + 26) + buf.readUInt16LE(kop + 28), ruw = buf.subarray(start, start + buf.readUInt32LE(p + 20));
      return (buf.readUInt16LE(p + 10) ? inflateRawSync(ruw) : ruw).toString('utf8');
    }
    p += 46 + n + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  throw new Error(naam + ' ontbreekt in het Excel-bestand');
}
const TEKENS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const tekst = x => [...x.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map(m => m[1]).join('').replace(/&(#x?[0-9a-f]+|\w+);/gi, (h, e) => e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : TEKENS[e] ?? h).trim();

export async function top2000() {
  const buf = Buffer.from(await (await get(TOP2000.url)).arrayBuffer());
  const woorden = [...uitZip(buf, 'xl/sharedStrings.xml').matchAll(/<si>(.*?)<\/si>/gs)].map(m => tekst(m[1])), lijst = [];
  for (const [, rij] of uitZip(buf, 'xl/worksheets/sheet1.xml').matchAll(/<row [^>]*>(.*?)<\/row>/gs)) {
    const c = {};
    for (const [, kolom, extra, v] of rij.matchAll(/<c r="([A-Z]+)\d+"([^>]*)><v>([^<]*)<\/v>/g)) c[kolom] = extra.includes('t="s"') ? woorden[v] : v;
    if (Number(c.A) > 0 && c.B && c.C) lijst.push({ positie: Number(c.A), titel: String(c.B), artiest: String(c.C), jaar: Number(c.D) });
  }
  if (lijst.length !== 2000) throw new Error(lijst.length + ' platen gelezen in plaats van 2000; is de indeling van het bestand veranderd?');
  return lijst;
}

const doen = {
  async top2000() {
    const optie = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args.splice(i, 2)[1] ?? ''; };
    const jaren = optie('jaar')?.split('-').map(Number), top = Number(optie('top') ?? 2000);
    if (jaren?.some(j => !(j > 1900)) || !(top > 0)) throw new Error('gebruik --jaar 1984 of --jaar 1980-1989, en --top 500');
    const plat = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'"), zoek = plat(args.join(' ')).split(' ').filter(Boolean);
    const uit = (await top2000()).filter(x => x.positie <= top && (!jaren || x.jaar >= jaren[0] && x.jaar <= (jaren[1] ?? jaren[0])) && zoek.every(w => plat(x.artiest + ' ' + x.titel).includes(w)));
    console.log(`Top 2000, editie ${TOP2000.editie}: ${uit.length} platen`);
    for (const x of uit) console.log(`${String(x.positie).padStart(4)}  ${x.artiest}, ${x.titel} (${x.jaar})`);
  },
  async track() {
    const u = 'https://itunes.apple.com/search?' + new URLSearchParams({ term: args.join(' '), country: 'NL', entity: 'song', limit: '12' });
    const { results } = await (await get(u)).json();
    if (!results.length) return console.log('Niets gevonden.');
    for (const t of results) console.log(`${t.trackId}  ${t.artistName}, ${t.trackName}\n    album: ${t.collectionName} (${t.releaseDate?.slice(0, 4)}, jaar kan van een heruitgave zijn)${t.previewUrl ? '' : '  GEEN FRAGMENT'}\n    hoes: ${t.artworkUrl100?.replace('100x100', '600x600')}`);
  },
  async clip() {
    for (const id of args) {
      try {
        const c = await clipInfo(id);
        console.log(`${id}  ${c.titel}\n    kanaal: ${c.kanaal}, lengte: ${c.lengte ?? 'onbekend'} s, insluitbaar: ${c.insluitbaar === null ? 'onbekend' : c.insluitbaar ? 'ja' : 'NEE'}`);
      } catch (e) { console.log(`${id}  NIET BRUIKBAAR (${e.message})`); process.exitCode = 1; }
    }
  },
  async tekst() {
    const [artist_name, track_name] = args;
    if (!track_name) throw new Error('geef artiest en titel, elk tussen aanhalingstekens');
    const l = await (await get('https://lrclib.net/api/search?' + new URLSearchParams({ artist_name, track_name }))).json();
    const t = l.find(x => x.syncedLyrics) ?? l[0];
    if (!t) return console.log('Niets gevonden.');
    console.log(`${t.artistName}, ${t.trackName} (${t.albumName}, ${Math.round(t.duration)} s)${t.syncedLyrics ? '' : ', zonder tijden'}\n${t.syncedLyrics ?? t.plainLyrics ?? 'geen tekst'}`);
  },
};

if (import.meta.main ?? process.argv[1]?.endsWith('zoek.mjs')) {
  if (!Object.hasOwn(doen, soort ?? '') || !args.length && soort !== 'top2000') { console.error('Gebruik: zoek.mjs track <zoekwoorden> | clip <youtube-id ...> | tekst "<artiest>" "<titel>" | top2000 [zoekwoorden] [--jaar 1980-1989] [--top 500]'); process.exit(2); }
  try { await doen[soort](); } catch (e) { console.error('Opzoeken mislukt:', e.message); process.exit(1); }
}
