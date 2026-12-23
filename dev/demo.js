// Demo: bestuurt de echte schermen in iframes, precies zoals vingers dat zouden doen.
import { h, $, $$ } from '/shared/dom.js';
import { connect } from '/shared/net.js';

const cfg = await (await fetch('/demo/config.json')).json();
const SPELERS = [{ n: 'Truus', a: 6 }, { n: 'Wim', a: 3 }, { n: 'Sjors', a: 2 }, { n: 'Kim', a: 8 }];
// Per vraag: [speler, antwoord, seconden]. ok = goed, nee = fout, anders letterlijk. Zonder script verzint de demo iets.
const SCRIPT = {
  'q-stofzuiger': { Truus: ['ok', 2.2], Kim: ['ok', 3.5], Wim: ['ok', 5], Sjors: ['nee', 6] },
  'q-chopsuey': { Sjors: ['ok', 1.8], Kim: ['ok', 3], Truus: ['nee', 6], Wim: ['nee', 7.5] },
  'q-venga': { Kim: ['ok', 4], Wim: [{ artist: 'vengaboyz', title: '' }, 6], Truus: [{ artist: 'die van dat bed', title: 'Boem in mijn kamer' }, 5], Sjors: [{ artist: '2 Unlimited', title: 'No Limit' }, 8] },
  'q-countdown': { druk: [['Sjors', false, 5], ['Wim', true, 4]] },
  'q-1991': { Sjors: [1991, 6], Kim: [1992, 9], Truus: [1989, 11], Wim: [1986, 13] },
  'q-volgorde': { Truus: ['ok', 6], Wim: ['ok', 9], Kim: [[1, 0, 2, 3], 11], Sjors: [[0, 1, 3, 2], 14] },
  'q-hoes': { Wim: ['ok', 6], Truus: ['ok', 8.5], Kim: ['nee', 11], Sjors: ['ok', 15] },
  'q-anouk': { Sjors: [{ artist: 'Ilse DeLange' }, 5], Kim: [{ artist: 'anoek' }, 14], Truus: ['ok', 26], Wim: ['ok', 36] },
  'q-origineel': { inzet: { Truus: 3, Wim: 5, Sjors: 5, Kim: 1 }, Truus: ['ok', 3], Wim: ['ok', 2], Sjors: ['ok', 4.5], Kim: ['nee', 7] },
  'q-nummer1': { inzet: { Truus: 5, Wim: 3, Sjors: 5, Kim: 3 }, Wim: ['nee', 4], Sjors: ['ok', 6], Kim: ['ok', 8], Truus: ['ok', 11] },
};

let S = null, net, frames = {}, run = 0, aan = false, bezig = false;
const vlot = () => $('#vlot').checked ? .5 : 1;
const say = t => { $('#nu').textContent = t; $('#log').prepend(h('li', t)); while ($('#log').children.length > 9) $('#log').lastChild.remove(); };
const vragen = () => cfg.packs[S?.pack] ?? Object.values(cfg.packs)[0];
const key = () => S && S.phase + S.qi;
const raw = ms => new Promise(r => setTimeout(r, ms));
/** Wacht, maar tel niet door als de demo gepauzeerd is. Geeft false als het spel intussen verder is of de demo is herstart. */
async function rest(sec, k = key(), r = run) {
  let left = sec * 1000;
  while (left > 0 || !aan) { await raw(50); if (aan) left -= 50; if (r !== run || (k && key() !== k)) return false; }
  return r === run && (!k || key() === k);
}
async function until(fn, ms = 20000, r = run) { for (let t = 0; t < ms; t += aan ? 50 : 0) { if (r !== run) throw new Error('gestopt'); const v = fn(); if (v) return v; await raw(50); } return null; }

// ---- vingers
const doc = f => f.contentDocument;
const nu = f => [...doc(f).querySelectorAll('.sc')].at(-1);
function dot(f, el) {
  const b = el.getBoundingClientRect(), d = doc(f).createElement('div');
  Object.assign(d.style, { position: 'fixed', left: b.x + b.width / 2 - 32 + 'px', top: b.y + b.height / 2 - 32 + 'px', width: '64px', height: '64px', borderRadius: '50%', background: '#fffc', border: '5px solid #1b0b2e', zIndex: 99, pointerEvents: 'none' });
  doc(f).body.append(d); d.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(.8)', opacity: 1, offset: .35 }, { transform: 'scale(1.7)', opacity: 0 }], 650).onfinish = () => d.remove();
}
async function tap(f, get, press) {
  const r = run; while (!aan && r === run) await raw(50);
  const el = await until(() => { const x = get(); return x && !x.disabled && x; }, 5000); if (!el) return false;
  el.scrollIntoView({ block: 'nearest' }); dot(f, el); await raw(220); while (!aan && r === run) await raw(50);
  if (r !== run) return false;
  const now = get() ?? el; // het scherm kan net hertekend zijn
  if (press) now.dispatchEvent(new (doc(f).defaultView.PointerEvent)('pointerdown', { bubbles: true })); else now.click();
  return true;
}
async function type(el, text) { el.focus({ preventScroll: true }); for (const c of text) { el.value += c; await raw(60); } }
const door = () => tap(frames.host, () => $('#voet .door', doc(frames.host)));
const knop = (sel, text) => () => $$(sel, doc(frames.host)).find(b => b.textContent === text);
async function speler(naam, ...namen) { // open de speler op de afstandsbediening en tik op een knop
  const rij = () => $$('.sp', doc(frames.host)).find(x => $('b', x).textContent === naam);
  if (!$('.acties', rij())) { await tap(frames.host, () => $('button', rij())); await raw(500); }
  for (const t of namen) await tap(frames.host, () => $$('.acties button', rij()).find(b => b.textContent === t));
  await raw(900); if ($('.acties', rij())) await tap(frames.host, () => $('button', rij()));
}

// ---- spelers
const goed = q => ({ choice: q.answer, cover: q.answer, year: q.answer, order: q.items?.map((_, i) => i), typed: q.accept && { artist: q.accept.artist[0], title: q.accept.title?.[0] }, memory: q.accept && { artist: q.accept.artist[0] } })[q.type];
const fout = q => ({ choice: (q.answer + 1) % 4, cover: (q.answer + 1) % 4, year: q.answer - 6, order: q.items?.map((_, i) => i).reverse(), typed: { artist: 'Geen idee', title: 'Lalala' }, memory: { artist: 'Marco Borsato' } })[q.type];
const plan = (q, n) => SCRIPT[q.id]?.[n] ?? [Math.random() < .55 ? 'ok' : 'nee', 3 + Math.random() * q.seconds * .5];

async function antwoord(n, q, k) {
  const r = run;
  const [wat, sec] = plan(q, n), f = frames[n]; if (!await rest(sec * (q.type === 'memory' || q.type === 'cover' ? 1 : vlot()), k)) return;
  const v = wat === 'ok' ? goed(q) : wat === 'nee' ? fout(q) : wat, sc = await until(() => key() !== k ? 'weg' : nu(f)?.querySelector('.keus,form,.wiel') && nu(f), 4000);
  if (!sc || sc === 'weg') return;
  if (q.options) await tap(f, () => $$('.keus button', sc)[v]);
  if (q.type === 'order') { for (const i of v) { await tap(f, () => $$('.keus button', sc)[q.shuffle.indexOf(i)]); await raw(250); } await tap(f, () => $('.knop', sc)); }
  if (q.type === 'year') { const [min, plus] = $$('.pm button', sc); for (let j = Number($('.jr', sc).textContent), t = 0; j !== v && t < 80; t++) { (v > j ? plus : min).click(); j += Math.sign(v - j); await raw(70); } await raw(400); await tap(f, () => $('.knop', sc)); }
  if (q.type === 'typed' || q.type === 'memory') { const i = $$('input', sc); await type(i[0], v.artist); if (i[1]) await type(i[1], v.title ?? ''); i.forEach(x => x.blur()); await tap(f, () => $('.knop', sc)); }
  if (r === run) say(n + ' heeft geantwoord');
}

// ---- regie: per fase één handeling
async function fase(k) {
  const q = vragen()[S.qi], ph = S.phase, t = vlot();
  if (ph === 'lobby') { say('Iedereen is binnen, de quizmaster start de show'); if (await rest(4 * t, k)) await door(); }
  if (ph === 'opener') { say('Opening: de kandidaten worden voorgesteld'); if (await rest(14, k)) await door(); }
  if (ph === 'bumper') { say('Uitleg: ' + S.bumper.titel); if (await rest(5.5 * t, k)) await door(); }
  if (ph === 'stake') {
    say('Iedereen kiest een inzet voor “' + q.stake + '”');
    await Promise.all(SPELERS.map(async ({ n }, i) => { const v = SCRIPT[q.id]?.inzet?.[n] ?? [1, 3, 5][Math.random() * 3 | 0]; if (await rest((1.8 + i * .9) * t, k)) await tap(frames[n], () => $$('.drie button', nu(frames[n]))[[1, 3, 5].indexOf(v)]); }));
    if (await rest(2 * t, k)) await door();
  }
  if (ph === 'cue') { say('Vraag ' + (S.qi + 1) + ': ' + q.prompt); await until(() => key() !== k, 20000); }
  if (ph === 'lead') { say('Eerst kijken en luisteren'); await until(() => key() !== k, 30000); }
  if (ph === 'open') {
    if (q.type === 'buzzer') {
      const beurten = SCRIPT[q.id]?.druk ?? SPELERS.map((s, i) => [s.n, i > 0, 4]), b = beurten.find(([n]) => !S.players.find(p => p.name === n)?.out);
      if (b && await rest(b[2] * t, k)) await tap(frames[b[0]], () => $('.toeter', nu(frames[b[0]])), true);
    } else { say('De antwoorden zijn open'); await Promise.all(SPELERS.map(s => antwoord(s.n, q, k))); }
    await until(() => key() !== k, 90000);
  }
  if (ph === 'buzzed') {
    const n = S.players.find(p => p.id === S.buzzed)?.name, ok = SCRIPT[q.id]?.druk?.find(b => b[0] === n)?.[1] ?? n !== SPELERS[0].n;
    say(n + ' drukt en zegt het antwoord hardop'); if (!await rest(3.5 * t, k)) return;
    say('De quizmaster: ' + (ok ? 'goed!' : 'fout, de rest mag weer')); await tap(frames.host, knop('.twee button', ok ? 'Goed' : 'Fout'));
  }
  if (ph === 'locked') { say('Antwoorden dicht'); if (await rest(1.8, k)) await door(); }
  if (ph === 'reveal') {
    say('Het antwoord: ' + q.answerText); if (!await rest(6, k)) return;
    if (q.id === 'q-chopsuey') { say('Sjors zat voor te zeggen: 1 strafpunt'); await speler('Sjors', '−1'); }
    if (q.id === 'q-venga') { say('“Die van dat bed” mag ook: de quizmaster keurt Truus goed'); await speler('Truus', 'Keur goed'); }
    if (await rest(5 * t, k)) await door();
  }
  if (ph === 'scores') {
    const top = S.ranking[0], n = S.players.find(p => p.id === top.id).name; say('De stand: ' + n + ' op kop met ' + top.score); if (!await rest(5 * t, k)) return;
    if (q.id === 'q-volgorde') { say('Iemand moet naar de wc: plaspauze'); await tap(frames.host, knop('.rij3 button', 'Plaspauze')); if (!await rest(5 * t, k)) return; await door(); if (!await rest(1.2, k)) return; }
    await door();
  }
  if (ph === 'podium') { if (!await rest(6, k)) return; const n = S.players.find(p => p.id === S.ranking[0].id).name; say(n + ' wint de quiz!'); aan = false; bezig = false; $('#speel').textContent = 'Speel opnieuw'; return 'klaar'; }
  await until(() => key() !== k, 1500);
}
async function regie(r) {
  while (r === run) {
    if (!aan || !S) { await raw(80); continue; }
    if (S.screen === 'stil') { await raw(80); continue; }
    if (S.screen) { if (await rest(4)) await door(); await raw(500); continue; }
    try { if (await fase(key()) === 'klaar') return; } catch (e) { if (r === run) throw e; }
  }
}

// ---- opbouwen
const laad = (f, src) => new Promise(ok => { f.onload = ok; f.src = src; });
const frame = titel => h('iframe', { title: titel, allow: 'autoplay; fullscreen; screen-wake-lock' });
async function start(naar) {
  const r = ++run; aan = true; bezig = true; $('#speel').textContent = 'Pauzeer'; $('#opnieuw').disabled = false; $('#log').replaceChildren();
  say('De schermen gaan aan');
  $('#tv').replaceChildren(); $('#telefoons').replaceChildren(); $('#telefoons').append($('#knoppen') ?? knoppen); frames = {};
  S?.players.forEach(p => net.send({ t: 'kick', id: p.id })); net.send({ t: 'reset' });
  localStorage.clear(); // eigen poort, dus dit raakt de echte quiz niet
  frames.tv = frame('Tv'); $('#tv').append(frames.tv);
  for (const [id, naam] of [['host', 'Quizmaster'], ...SPELERS.map(s => [s.n, s.n])]) { frames[id] = frame(naam); knoppen.before(h('div.tel', naam, h('div.vak', frames[id]))); }
  schaal();
  // eerst alle telefoons laden, dan pas meedoen: ze delen één opslag
  await Promise.all([laad(frames.tv, '/tv'), laad(frames.host, '/host'), ...SPELERS.map(s => laad(frames[s.n], '/#' + encodeURIComponent(cfg.join)))]);
  const pin = async f => { const i = await until(() => $('input[type=password]', doc(f))); i.value = cfg.pin; $('form button', doc(f)).click(); };
  await pin(frames.tv); await pin(frames.host);
  await until(() => $('#gate', doc(frames.tv)).hidden);
  for (const s of SPELERS) {
    const f = frames[s.n], inp = await until(() => $('.naam input', doc(f))); if (naar === undefined) await rest(.5, null, r);
    inp.value = ''; await type(inp, s.n); inp.blur(); await tap(f, () => $('.naam .knop', doc(f)));
    const sc = await until(() => $('.rad', doc(f)) && nu(f)); await raw(300);
    say(s.n + ' kiest een kop'); const rad = $('.rad', sc), b = $$('button', rad), i = b.length - 12 + s.a;
    rad.style.scrollSnapType = 'none'; const van = rad.scrollLeft, tot = i * b[0].offsetWidth; for (let x = 1; x <= 24; x++) { rad.scrollLeft = van + (tot - van) * (1 - (1 - x / 24) ** 3); await raw(25); } await raw(150);
    await tap(f, () => $('.knop', sc));
    await until(() => S.players.some(p => p.name === s.n), 5000);
  }
  if (r !== run) return;
  if (naar !== undefined) net.send({ t: 'jump', i: naar });
  regie(r);
}
const knoppen = $('#knoppen');
const schaal = () => $$('.vak').forEach(v => { $('iframe', v).style.transform = 'scale(' + v.clientHeight / 844 + ')'; });
addEventListener('resize', schaal);
$('#telefoons').append(knoppen);
const begin = i => start(i).catch(e => { if (e.message !== 'gestopt') { console.error(e); say('De demo liep vast. Druk op Begin opnieuw.'); } });
function zet(v) { // de quiz zelf staat ook stil: klok, clip en geluid
  aan = v; $('#speel').textContent = v ? 'Pauzeer' : 'Speel verder';
  if (!v && !S?.screen) net.send({ t: 'show', screen: 'stil' }); if (v && S?.screen === 'stil') net.send({ t: 'show', screen: null });
}
$('#speel').onclick = () => bezig ? zet(!aan) : begin();
$('#opnieuw').onclick = () => begin();
let getoond;
const vraagKnoppen = () => { if (getoond === vragen()) return; getoond = vragen(); $('#vragen').replaceChildren(...getoond.map((q, i) => h('button', { title: q.prompt, onclick: async () => { if (!bezig || !frames.host) return begin(i); if (!aan) { zet(true); await raw(120); } net.send({ t: 'jump', i }); } }, i + 1))); };
vraagKnoppen();
net = connect({ hello: () => ({ t: 'hello', role: 'host', pin: cfg.pin }), onMessage: m => { if (m.t === 'state') { S = m; vraagKnoppen(); $$('#vragen button').forEach((b, i) => b.classList.toggle('nu', i === m.qi)); } } });
