import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadPacks, check } from '../server/packs.js';
import { score, matches } from '../server/scoring.js';
import { Game, era } from '../server/game.js';

const packs = await loadPacks(path.join(import.meta.dirname, '../content/packs')), content = packs.find(p => p.id === 'kerst-2026');
const Q = id => content.questions.find(q => q.id === id);

test('typefouten en lidwoorden zijn geen probleem, een ander antwoord wel', () => {
  assert.ok(matches('the vengaboyz', ['Vengaboys']));
  assert.ok(matches('Boom boom boom boom', ['Boom, Boom, Boom, Boom!!']));
  assert.ok(matches('anoek', ['Anouk']));
  assert.ok(!matches('Ilse', ['Anouk']));
  assert.ok(!matches('', ['Anouk']));
});

test('snelste goede antwoord krijgt een extra punt', () => {
  const r = score(Q('q-stofzuiger'), { a: { value: 1, at: 900 }, b: { value: 1, at: 300 }, c: { value: 0, at: 100 } });
  assert.deepEqual([r.a.points, r.b.points, r.c.points], [3, 4, 0]);
});

test('jaartal, volgorde, memory en hoes', () => {
  const y = score(Q('q-1991'), { a: { value: 1991 }, b: { value: 1992 }, c: { value: 1988 }, d: { value: 1970 } });
  assert.deepEqual(Object.values(y).map(x => x.points), [5, 3, 2, 0]);
  const o = score(Q('q-volgorde'), { a: { value: [0, 1, 2, 3] }, b: { value: [1, 0, 2, 3] } });
  assert.deepEqual([o.a.points, o.b.points], [5, 2]);
  const m = score(Q('q-anouk'), { a: { value: { artist: 'anouk' }, at: 100 }, b: { value: { artist: 'Anouk' }, at: 71900 } });
  assert.deepEqual([m.a.points, m.b.points], [4, 4]); // typen: snel zijn levert niets op
  const h = score(Q('q-hoes'), { a: { value: 2, at: 100 }, b: { value: 2, at: 37900 } });
  assert.deepEqual([h.a.points, h.b.points], [5, 1]);
});

test('inzet: fout of geen antwoord kost punten', () => {
  const r = score(Q('q-origineel'), { a: { value: 3, at: 1 }, b: { value: 0, at: 1 } }, { a: 5, b: 3, c: 1 });
  assert.deepEqual([r.a.points, r.b.points, r.c.points], [5, -3, -1]);
});

test('telefoons krijgen nooit antwoord of media te zien voor de onthulling', () => {
  const g = new Game([content]); const p = g.join('Test', 'b0');
  content.questions.forEach((q, i) => {
    g.toQuestion(i);
    while (g.phase === 'bumper' || g.phase === 'stake') g.next();
    g.next(); if (g.phase === 'lead') g.next();
    assert.equal(g.phase, 'open');
    const v = JSON.stringify(g.view('player', p.id));
    for (const leak of ['answerText', '"answer":', '"story"', '"accept"', '"media"', '"year":', '"given"']) assert.ok(!v.includes(leak), q.id + ' lekt ' + leak);
    g.lock();
  });
  g.reset();
});

test('buzzer: fout geeft de beurt vrij, goed onthult', () => {
  const g = new Game([content]); const a = g.join('A', 'b0'), b = g.join('B', 'b1');
  g.toQuestion(3); g.next(); g.next();
  assert.ok(g.answer(a.id)); assert.equal(g.phase, 'buzzed'); assert.equal(g.answer(b.id), false);
  g.judge(false); assert.equal(g.phase, 'open'); assert.equal(g.answer(a.id), false);
  assert.ok(g.answer(b.id)); g.judge(true);
  assert.equal(g.phase, 'reveal'); assert.deepEqual([a.score, b.score], [-1, 4]);
  g.reset();
});

test('herstart midden in een vraag komt uit op het scorebord', () => {
  const g = new Game([content]); g.join('A', 'b0'); g.toQuestion(4); g.next(); g.next();
  const h = new Game([content]); h.load(JSON.parse(JSON.stringify(g.save())));
  assert.equal(h.phase, 'scores'); assert.equal(h.qi, 3); h.next(); assert.equal(h.qi, 4);
  g.reset(); h.reset();
});

test('quizmaster kan goedkeuren en afkeuren, ook na de onthulling, zonder dubbel te tellen', () => {
  const g = new Game([content]); const a = g.join('A', 'b0'), b = g.join('B', 'b1');
  g.toQuestion(2); g.next(); g.next();
  g.answer(a.id, { artist: 'die van dat bed', title: '' }); g.answer(b.id, { artist: 'Vengaboys', title: 'Boom boom boom boom' });
  g.next(); assert.equal(g.phase, 'reveal'); assert.deepEqual([a.score, b.score], [0, 4]);
  g.verdict(a.id, true); g.verdict(a.id, true); assert.equal(a.score, 4);
  g.verdict(b.id, false); assert.equal(b.score, 0);
  g.verdict(b.id, null); assert.equal(b.score, 4);
  g.adjust(b.id, -1); g.verdict(a.id, null); assert.deepEqual([a.score, b.score], [0, 3]);
  g.reset();
});

test('goedkeuren bij inzet levert de inzet op', () => {
  const r = score(Q('q-origineel'), { a: { value: 0, at: 1 } }, { a: 5 }, { a: true });
  assert.equal(r.a.points, 5);
});

test('pauze zet de klok stil en weigert antwoorden', () => {
  let t = 1000; const g = new Game([content], { now: () => t }); const a = g.join('A', 'b0');
  g.toQuestion(4); g.next(); g.next(); assert.equal(g.phase, 'open');
  t += 5000; g.show('pauze'); t += 600000;
  assert.equal(g.view('tv').leftMs, 48000); assert.equal(g.answer(a.id, 1991), false);
  g.next(); assert.equal(g.screen, null); assert.equal(g.phase, 'open'); assert.equal(g.view('tv').leftMs, 48000);
  assert.ok(g.answer(a.id, 1991)); g.reset();
});

test('de vormgeving verklapt het decennium niet voordat het mag', () => {
  const g = new Game([content]); const p = g.join('Test', 'b0');
  const zie = (id, na) => {
    g.toQuestion(content.questions.findIndex(q => q.id === id)); if (g.phase === 'bumper') { assert.equal(g.view('player', p.id).era, 'nu'); g.next(); } if (g.phase === 'stake') g.next();
    const voor = g.view('player', p.id); assert.ok(!('jaar' in voor.q)); g.mediaStarted(); g.open(); g.lock(); g.reveal(); assert.equal(g.view('player', p.id).era, na); g.stopTimers(); return voor.era;
  };
  assert.equal(zie('q-stofzuiger', '80'), '80');
  assert.equal(zie('q-1991', '90'), 'nu');
  assert.equal(zie('q-hoes', '80'), 'nu');
  assert.equal(zie('q-origineel', '70'), '00');
});

test('elk jaar krijgt het juiste decennium', () => {
  assert.deepEqual([1948, 1957, 1960, 1969, 1970, 1986, 1999, 2004, 2009, 2010, 2019, 2020, 2026, undefined].map(era), ['50', '50', '60', '60', '70', '80', '90', '00', '00', '10', '10', '20', '20', 'nu']);
});

test('vragenpakket kiezen kan alleen in de wachtkamer en overleeft een herstart', () => {
  const twee = { ...content, id: 'twee', name: 'Twee', questions: content.questions.slice(0, 2) };
  const g = new Game([content, twee]); const a = g.join('A', 'b0');
  assert.equal(g.view('host').packs.length, 2); assert.ok(!('packs' in g.view('player', a.id)));
  g.choose('bestaat-niet'); assert.equal(g.view('host').pack, 'kerst-2026');
  g.choose('twee'); assert.equal(g.view('player', a.id).total, 2);
  g.toQuestion(1); g.choose('kerst-2026'); assert.equal(g.content.id, 'twee');
  g.go('scores'); const h = new Game([content, twee]); h.load(JSON.parse(JSON.stringify(g.save())));
  assert.deepEqual([h.content.id, h.qi, h.phase], ['twee', 1, 'scores']); h.next(); assert.equal(h.phase, 'podium');
  const weg = new Game([content]); weg.load(JSON.parse(JSON.stringify(g.save())));
  assert.deepEqual([weg.content.id, weg.phase, weg.active.length], ['kerst-2026', 'lobby', 1]);
  g.reset();
});

test('na het podium opnieuw beginnen: spelers blijven, punten op nul', () => {
  const g = new Game([content]); const a = g.join('A', 'b0'); g.toQuestion(0); a.score = 12; g.go('podium');
  g.reset(); assert.deepEqual([g.phase, g.active.length, a.score, g.view('player', a.id).era], ['lobby', 1, 0, 'nu']);
});

test('een tik die net na een wissel binnenkomt sluit de antwoorden niet', () => {
  let t = 1000; const g = new Game([content], { now: () => t }); g.join('A', 'b0');
  g.toQuestion(1); g.next(); if (g.phase === 'cue') g.next(); assert.equal(g.phase, 'lead');
  t += 9400; g.open(); t += 100; g.tap('lead', 1); g.tap('open', 1); assert.equal(g.phase, 'open');
  t += 700; g.tap('open', 1); assert.equal(g.phase, 'locked'); g.reset();
});

test('dubbele tik na een pauze sluit de antwoorden niet', () => {
  let t = 1000; const g = new Game([content], { now: () => t }); g.join('A', 'b0');
  g.toQuestion(4); g.next(); g.next(); t += 5000; g.show('pauze'); t += 60000;
  g.tap('open', 4); assert.equal(g.screen, null); t += 150; g.tap('open', 4); assert.equal(g.phase, 'open');
  t += 700; g.tap('open', 4); assert.equal(g.phase, 'locked'); g.reset();
});

test('een pakket met een vergeten veld valt op bij het starten', () => {
  check(content);
  const kapot = (id, wijzig) => { const q = structuredClone(Q(id)); wijzig(q); return () => check({ rounds: content.rounds, games: content.games, questions: [q] }); };
  assert.throws(kapot('q-volgorde', q => delete q.shuffle), /shuffle/);
  assert.throws(kapot('q-venga', q => delete q.accept.title), /accept.title/);
  assert.throws(kapot('q-hoes', q => { q.answer = 9; }), /answer/);
  assert.throws(kapot('q-1991', q => delete q.media.each), /each/);
  assert.throws(kapot('q-hoes', q => delete q.game), /game/);
});

test('elk nieuw spel krijgt eerst uitleg, hetzelfde spel nog eens niet', () => {
  const g = new Game([content]); const p = g.join('A', 'b0'); let vorig;
  content.questions.forEach((q, i) => {
    g.toQuestion(i); assert.equal(g.phase === 'bumper', q.game !== vorig, q.id); vorig = q.game;
    if (g.phase === 'bumper') { const b = g.view('player', p.id).bumper; assert.equal(b.uitleg, content.games[q.game].rule); assert.ok(b.titel && b.kop); }
  });
  g.reset();
});

test('wie zijn sessie kwijt is komt terug met dezelfde naam en kop, een ander niet', () => {
  const g = new Game([content]); const p = g.join('Anna', 'a.png');
  assert.equal(g.comeback('anna', 'a.png'), undefined); // nog verbonden
  p.online = false;
  assert.equal(g.comeback('anna', 'a.png'), p);
  assert.equal(g.comeback('Anna', 'b.png'), undefined);
});

test('spelers van een vorige quiz verdwijnen, wie net even weg is blijft', () => {
  let t = 10 * 3600e3; const g = new Game([content], { now: () => t });
  const a = g.join('Oud', 'a.png'), b = g.join('Net weg', 'b.png'); g.join('Online', 'c.png');
  Object.assign(a, { online: false, seen: t }); t += 3 * 3600e3; Object.assign(b, { online: false, seen: t - 60e3 });
  g.reset(); assert.deepEqual(g.active.map(p => p.name), ['Net weg', 'Online']);
  const d = JSON.parse(JSON.stringify(g.save()));
  const kort = new Game([content], { now: () => t + 60e3 }); kort.load(d); assert.equal(kort.players.size, 2);
  const lang = new Game([content], { now: () => t + 3 * 3600e3 }); lang.load(d); assert.equal(lang.players.size, 0);
});

test('herstart na een lange pauze: tijdens een quiz en op het podium blijven spelers en punten staan', () => {
  let t = 1e9; const now = () => t, g = new Game([content], { now });
  const a = g.join('Anna', 'b1'), b = g.join('Even weg', 'b2'); a.score = 12; Object.assign(b, { score: 7, online: false, seen: t });
  for (const [phase, qi] of [['scores', 4], ['open', 4], ['podium', 9]]) {
    Object.assign(g, { phase, qi }); const d = JSON.parse(JSON.stringify(g.save()));
    const h = new Game([content], { now: () => t + 5 * 3600e3 }); h.load(d);
    assert.deepEqual(h.active.map(p => p.score), [12, 7], phase);
    h.reset(); assert.equal(h.players.size, 0); // opnieuw beginnen ruimt wie weg is wel op
  }
});

test('op volgorde: pas dicht als alle platen geklonken hebben, ook als iedereen al antwoordde', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); let nu = 1e6; const tik = ms => { nu += ms; t.mock.timers.tick(ms); };
  const g = new Game([content], { now: () => nu }), p = g.join('A', 'b0');
  g.toQuestion(5); while (g.phase !== 'open') g.next();
  tik(5000); g.answer(p.id, [0, 1, 2, 3]); assert.equal(g.phase, 'open');
  tik(30000); assert.equal(g.phase, 'open'); tik(1100); assert.equal(g.phase, 'locked');
  g.stopTimers();
});

test('de quizmaster ziet bij zing door ook de tekst', () => {
  const g = new Game([content]); g.toQuestion(1);
  assert.match(g.view('host').card.answer, /Grab a brush.*Chop Suey/); g.stopTimers();
});

/** De vraag op volgorde, net open, met twee spelers en een klok die we zelf verzetten. */
const volgorde = t => {
  let nu = 1e6; const tik = ms => { for (let x = 0; x < ms; x += 100) { nu += 100; t.mock.timers.tick(100); } };
  return { tik, start() { const g = new Game([content], { now: () => nu }), a = g.join('A', 'b0'), b = g.join('B', 'b1'); g.toQuestion(5); while (g.phase !== 'open') g.next(); return { g, a, b }; } };
};
const GOED = [0, 1, 2, 3];

test('wie halverwege terugkomt houdt de volle tijd', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const { tik, start } = volgorde(t);
  { const { g, a, b } = start(); b.online = false; tik(10000); g.answer(a.id, GOED); tik(10000); b.online = true;
    tik(20000); assert.equal(g.phase, 'open'); g.answer(b.id, GOED); assert.equal(g.phase, 'locked'); }
  { const { g, a, b } = start(); b.online = false; g.answer(a.id, GOED); tik(20000); b.online = true; tik(47900); assert.equal(g.phase, 'open'); tik(600); assert.equal(g.phase, 'locked'); }
});

test('opnieuw afspelen: de platen tellen weer vanaf het begin, ook tijdens een pauze', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const { tik, start } = volgorde(t);
  { const { g, a, b } = start(); tik(15000); g.replay(); tik(5000); g.answer(a.id, GOED); g.answer(b.id, GOED);
    tik(30000); assert.equal(g.phase, 'open'); tik(1500); assert.equal(g.phase, 'locked'); }
  { const { g, a, b } = start(); g.answer(a.id, GOED); g.answer(b.id, GOED); tik(10000); g.show('pauze'); tik(5000); g.replay(); tik(5000); g.show(null);
    tik(35000); assert.equal(g.phase, 'open'); tik(1500); assert.equal(g.phase, 'locked'); }
  { const { g, a, b } = start(); tik(60000); g.replay(); g.answer(a.id, GOED); g.answer(b.id, GOED); tik(8500); assert.equal(g.phase, 'locked', 'nooit langer dan de klok'); }
});

test('geen nummer of clip komt in twee vragen terug, ook niet in een ander pakket', () => {
  const eerder = new Map();
  for (const p of packs) for (const q of p.questions) {
    const m = [q.media, q.reveal].filter(Boolean), van = new Set(m.flatMap(x => [x.yt, x.song, x.track, x.art, ...(x.tracks ?? [])]).filter(Boolean));
    for (const x of van) { assert.ok(!eerder.has(x), q.id + ' en ' + eerder.get(x) + ' gebruiken allebei ' + x); eerder.set(x, q.id); }
  }
});

test('elke kaart heeft een eigen tekening', async () => {
  const { readFile } = await import('node:fs/promises'), bron = await readFile(path.join(import.meta.dirname, '../public/tv/icons.js'), 'utf8');
  for (const p of packs) for (const q of p.questions) for (const c of q.cards ?? []) assert.match(bron, new RegExp('^  ' + c.icon + ':', 'm'), q.id + ': ' + c.icon);
});
