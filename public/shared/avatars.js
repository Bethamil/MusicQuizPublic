import { h, svg } from './dom.js';
// Koppen als fotokopie: wit, grijze schaduwkant en inkt, op één volle kleur. Foto's krijgen via css dezelfde behandeling.
const I = '#0b0a0d', W = '#f4f1ea', G = '#9c97a0', D = '#4a4650';
const kop = `<path d="M80 150h40v50H80z" fill="${G}"/><path d="M50 88c0-34 22-52 50-52s50 18 50 52v26c0 16-6 32-18 43l-15 14c-9 8-25 8-34 0l-15-14C56 146 50 130 50 114z" fill="${W}"/><path d="M100 36c28 0 50 18 50 52v26c0 16-6 32-18 43l-15 14c-5 4-11 6-17 6l12-24-7-9 15-10-13-34 5-30z" fill="${G}"/><path d="M100 110l-8 26h15" fill="none" stroke="${I}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
const boos = `<path d="M60 92l32 9v-10L62 80zM140 92l-32 9v-10l30-11z" fill="${I}"/><path d="M63 106h27c0 8-6 12-13 12s-13-4-14-12zM110 106h27c-1 8-7 12-14 12s-13-4-13-12z" fill="${I}"/><circle cx="80" cy="110" r="2.6" fill="#fff"/><circle cx="121" cy="110" r="2.6" fill="#fff"/>`;
const pilot = `<path d="M52 92h96v6c0 20-10 30-23 30-14 0-19-12-21-24h-8c-2 12-7 24-21 24-13 0-23-10-23-30z" fill="${I}"/><path d="M62 98h16l-12 18zM112 98h16l-12 18z" fill="#fff" opacity=".55"/>`;
const grijns = `<path d="M78 150c14 5 30 3 44-8" stroke="${I}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
const schreeuw = `<path d="M76 144h48l-6 24H82z" fill="${I}"/><path d="M80 144h40l-1 7H81zM85 168l1-6h28l1 6z" fill="#fff"/>`;
const strak = `<path d="M80 151h38" stroke="${I}" stroke-width="6" stroke-linecap="round"/>`;

export const KOPPEN = [
  ['Hanenkam', '#ff4655', `<path d="M78 48L64-6l18 20 6-26 14 24 14-24 4 28 20-16-18 52z" fill="${I}"/>${kop}<path d="M50 96c0-32 14-50 32-56l-4 24-14 8zM150 96c0-32-14-50-32-56l4 24 14 8z" fill="${D}"/>${boos}${schreeuw}<path d="M108 146v14" stroke="${G}" stroke-width="5"/>`],
  ['Discoster', '#ffc531', `<path d="M100 2c22-4 42 8 52 22 18 8 28 28 26 48 6 20-2 42-18 52H40C24 114 16 92 22 72c-2-20 8-40 26-48C58 10 78-2 100 2z" fill="${I}"/>${kop}${pilot}${grijns}`],
  ['Langhaar', '#3ad0e6', `<path d="M34 200c4-40-2-70 4-112 6-42 32-62 62-62s56 20 62 62c6 42 0 72 4 112z" fill="${I}"/>${kop}<path d="M48 104c-2-46 24-68 52-68s54 22 52 68c-12-18-34-30-50-58-14 28-42 40-54 58z" fill="${I}"/>${boos}<path d="M58 128c14 16 24 8 42 8s28 8 42-8c2 30-10 60-42 66-32-6-44-36-42-66z" fill="${I}"/><path d="M86 152h28" stroke="${W}" stroke-width="5" stroke-linecap="round"/>`],
  ['Vetkuif', '#a68bff', `${kop}<path d="M46 100c-8-44 6-66 30-70 8-24 62-32 82-4 12 18 4 42-4 74-6-10-6-22-12-32-30 10-58 2-80-2-10 8-10 22-16 34z" fill="${I}"/><path d="M82 32c20-14 44-12 58 2M76 44c22-10 44-8 60 2" stroke="${G}" stroke-width="4" fill="none" stroke-linecap="round"/>${boos}${grijns}<path d="M50 96v36M150 96v36" stroke="${I}" stroke-width="9"/>`],
  ['Kerstrocker', '#e3263a', `${kop}<path d="M42 82C44 20 110-4 178 48l8 48-28-22v10z" fill="${I}"/><circle cx="184" cy="98" r="14" fill="#fff"/><path d="M38 70h124v22H38z" fill="#fff"/>${pilot}<path d="M46 122c14 18 34 10 54 8 20 2 40 10 54-8 8 44-14 78-54 82-40-4-62-38-54-82z" fill="#fff"/><path d="M100 130c20 2 40 10 54-8 8 44-14 78-54 82z" fill="#d3ced6"/><path d="M84 148h32" stroke="${I}" stroke-width="6" stroke-linecap="round"/>`],
  ['Hoge hoed', '#7fe0a8', `<path d="M36 176c-12-24 0-40-4-62 4-22 10-30 20-40h96c10 10 16 18 20 40-4 22 8 38-4 62-10 4-16-6-22-2V92H58v82c-6-4-12 6-22 2z" fill="${I}"/>${kop}<path d="M52 -4h96l-6 66H58z" fill="${I}"/><path d="M56 40h88l-2 16H58z" fill="${G}"/><path d="M22 60c50 14 106 14 156 0l-4 18c-50 12-98 12-148 0z" fill="${I}"/>${pilot}${strak}`],
  ['Oma Hifi', '#ff7aa8', `<g fill="#fff"><circle cx="50" cy="76" r="25"/><circle cx="72" cy="48" r="27"/><circle cx="106" cy="38" r="28"/><circle cx="138" cy="54" r="26"/><circle cx="152" cy="82" r="23"/></g><path d="M106 10a28 28 0 0 1 28 24 26 26 0 0 1 30 26 23 23 0 0 1-2 42l-40-40z" fill="${G}"/>${kop}<path d="M40 104C34 18 166 18 160 104" stroke="${I}" stroke-width="14" fill="none"/><path d="M24 90h30v46H24zM146 90h30v46h-30z" fill="${I}"/>${pilot}${grijns}`],
  ['Pet achterstevoren', '#ff5426', `${kop}<path d="M46 88c0-36 24-56 54-56s54 20 54 56c-30-10-78-10-108 0z" fill="${I}"/><path d="M80 78c8-16 32-16 40 0" fill="none" stroke="${W}" stroke-width="6"/>${boos}${schreeuw}<path d="M90 172h20l-4 22H94z" fill="${I}"/>`],
  ['Glamster', '#d9b3ff', `<path d="M30 150C16 70 48 12 100 12s84 58 70 138l-18-14 4-52H44l4 52z" fill="${I}"/><path d="M34 90l-20-14 24-8-14-24 28 4-4-26 24 14 8-24 20 18 20-18 8 24 24-14-4 26 28-4-14 24 24 8-20 14z" fill="${I}"/>${kop}<path d="M100 40c26 0 50 16 50 48v26l-26-8-10 26-10-28-26 4 18-20-14-24 22 10z" fill="${I}"/><path d="M66 104h24" stroke="${I}" stroke-width="8" stroke-linecap="round"/><circle cx="116" cy="102" r="4.5" fill="#fff"/><path d="M80 148l20-6 20 6-20 12z" fill="${I}"/>`],
  ['Matje', '#ffb52e', `<path d="M44 84c-4 46-4 78-24 112h42l4-60h68l4 60h42c-20-34-20-66-24-112z" fill="${D}"/>${kop}<path d="M44 96c-2-42 24-62 56-62s58 20 56 62c-8-8-12-14-14-24-26 6-58 6-84 0-2 10-6 16-14 24z" fill="${D}"/>${boos}<path d="M66 148c10-18 24-14 34-8 10-6 24-10 34 8-14 2-22-2-34-2s-20 4-34 2z" fill="${I}"/>`],
  ['Schedel', '#e9e4da', `<path d="M40 88c0-42 28-64 60-64s60 22 60 64c0 24-8 36-20 44v24c-8 14-24 20-40 20s-32-6-40-20v-24c-12-8-20-20-20-44z" fill="#fff" stroke="${I}" stroke-width="7"/><path d="M100 28c30 0 56 20 56 60 0 22-8 32-20 40v26c-8 10-20 16-34 18l6-44 12-30z" fill="${G}"/><path d="M58 88l34 8c2 18-6 26-17 26S56 108 58 88zM142 88l-34 8c-2 18 6 26 17 26s19-14 17-34z" fill="${I}"/><path d="M100 118l-9 16h18z" fill="${I}"/><path d="M72 146h56M80 138v22M93 140v24M107 140v24M120 138v22" stroke="${I}" stroke-width="5"/>`],
  ['Diva', '#ff4fb0', `<path d="M36 196C10 130 22 20 100 20s90 110 64 176z" fill="${I}"/>${kop}<path d="M46 104c-4-48 26-68 58-68 32 0 54 24 50 66-24-6-42-24-52-44-10 22-32 38-56 46z" fill="${I}"/><path d="M60 108c8-12 22-12 32 0l-8 6H68zM108 108c10-12 24-12 32 0l-8 6h-16z" fill="${I}"/><path d="M60 106l-10-8M140 106l10-8" stroke="${I}" stroke-width="5" stroke-linecap="round"/><path d="M82 146l18-6 18 6-18 14z" fill="${I}"/><path d="M46 134l6 22h-12zM154 134l6 22h-12z" fill="#fff"/>`],
];
const KLEUR = ['#ff4655', '#ffc531', '#3ad0e6', '#a68bff', '#7fe0a8', '#ff7aa8', '#ff8f33', '#d8ff2a'];

/** Een foto die een speler zelf maakte of koos: 'foto:' en het nummer. */
export const eigen = a => /^foto:/.test(a ?? '');

/** Een plaat met een kop erop. */
export function plaat(avatar, cls = '') {
  const b = /^b(\d+)$/.exec(avatar ?? ''), k = b && KOPPEN[b[1]];
  const face = k ? svg('<svg viewBox="0 0 200 200" aria-hidden="true">' + k[2] + '</svg>')
    : h('img', { src: eigen(avatar) ? '/fotos/' + avatar.slice(5) + '.jpg' : '/avatars/' + encodeURIComponent(avatar), alt: '', draggable: false });
  const kleur = k ? k[1] : KLEUR[[...String(avatar)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % KLEUR.length];
  const el = h('div.plaat', h('div.draai', h('div.groef'), h('div.label', { style: { background: kleur } }, face)), h('div.glans'));
  if (cls) el.classList.add(...cls.split(' '));
  return el;
}
export const naamVan = a => eigen(a) ? 'Je eigen foto' : /^b\d+$/.test(a) ? KOPPEN[a.slice(1)][0] : a.replace(/\.[a-z]+$/i, '').replace(/[-_]+/g, ' ');

/** Bedrukt etiket, zodat je de plaat ook echt ziet draaien. */
const ETIKET = `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M0 0h200v200H0z" fill="#ffc531"/><defs><path id="rand" d="M100 100m-76 0a76 76 0 1 1 152 0a76 76 0 1 1 -152 0"/></defs>
<path d="M4 122h192a96 96 0 0 1-192 0z" fill="#e3263a"/><circle cx="100" cy="100" r="95" fill="none" stroke="#0b0a0d" stroke-width="2"/>
<text font-family="Anybody" font-weight="900" font-size="19" fill="#0b0a0d"><textPath href="#rand" startOffset="25%" text-anchor="middle">PLAAT VOOR JE KOP</textPath></text>
<g font-family="Anybody" font-weight="900" fill="#0b0a0d" text-anchor="middle"><text x="100" y="74" font-size="30">KERST</text><text x="52" y="107" font-size="15">KANT A</text><text x="148" y="107" font-size="15">33 ⅓</text></g>
<text x="100" y="160" font-family="Anybody" font-weight="900" font-size="30" fill="#fff" text-anchor="middle">2026</text>
<circle cx="100" cy="100" r="7" fill="#0b0a0d"/></svg>`;
/** De plaat van de quiz zelf: een echte lp met een bedrukt etiket. */
export function lp(cls = '') {
  const el = h('div.plaat.etiket', h('div.draai', h('div.groef'), h('div.label', svg(ETIKET))), h('div.glans'));
  if (cls) el.classList.add(...cls.split(' '));
  return el;
}
