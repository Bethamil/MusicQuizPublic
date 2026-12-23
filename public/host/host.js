import { h, $ } from '/shared/dom.js';
import { plaat } from '/shared/avatars.js';
import { connect } from '/shared/net.js';

const KEY = 'plaat-quizmaster', app = $('#app');
let S = null, pin = localStorage.getItem(KEY) ?? '', openId = null, indexOpen = false, held = false, dirty = false, tick, endsAt = 0;
const act = m => { navigator.vibrate?.(15); net.send(m); };

function gate(msg = '') {
  const i = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Quizmaster-wachtwoord', 'aria-label': 'Quizmaster-wachtwoord' });
  $('#voet')?.remove();
  app.replaceChildren(h('form', { onsubmit: e => { e.preventDefault(); pin = i.value.trim(); net.send({ t: 'hello', role: 'host', pin }); } }, h('h1.big', 'Quizmaster'), i, h('p.fout', { role: 'alert' }, msg), h('button.door', 'Neem de leiding')));
}
const NEXT = { lobby: 'Start de show', opener: 'Naar ronde 1', stake: 'Sluit de inzet, start de vraag', cue: 'Clip laadt…', lead: 'Open de antwoorden nu', open: 'Sluit de antwoorden', locked: 'Onthul het antwoord', podium: 'Nog een quiz spelen' };
function nextLabel() {
  if (S.screen) return S.screen === 'pauze' ? 'Pauze voorbij, speel verder' : 'Terug naar de quiz';
  if (S.auto && S.phase === 'lobby') return 'Start als iedereen klaar is: ' + S.klaar.n + ' van ' + S.klaar.van;
  if (S.phase === 'bumper') return S.q.stake ? 'Laat inzetten' : 'Start de vraag';
  if (['reveal', 'weetje'].includes(S.phase) && ['weetje', 'stand'].includes(S.hierna)) return S.hierna === 'stand' ? 'Toon de stand' : 'Toon het weetje';
  if (['reveal', 'weetje', 'scores'].includes(S.phase)) return S.qi + 1 < S.total ? 'Volgende: vraag ' + (S.qi + 2) : 'Naar het podium';
  if (S.phase === 'buzzed') return 'Er wordt getypt';
  return NEXT[S.phase];
}
const NAAM = { lobby: 'Wachtkamer', opener: 'Opening', bumper: 'Uitleg', stake: 'Inzetten', cue: 'Clip laadt', lead: 'Fragment speelt', open: 'Antwoorden open', buzzed: 'Er is gedrukt', locked: 'Gesloten', reveal: 'Onthulling', weetje: 'Weetje', scores: 'Stand', podium: 'Podium' };
function said(id) {
  const v = S.phase === 'podium' ? undefined : S.live?.[id]?.value, q = S.q; if (v === undefined) return S.phase === 'stake' || (q?.stake && S.stakes?.[id]) ? 'Inzet ' + (S.stakes[id] ?? 'nog niet gekozen') : '';
  const st = S.stakes?.[id] ? ' (inzet ' + S.stakes[id] + ')' : '', sec = ' na ' + (S.live[id].at / 1000).toFixed(1) + ' s';
  const t = q.options ? q.options[v] : Array.isArray(v) ? v.map(i => q.items.find(x => x.i === i).label).join(' > ') : typeof v === 'object' ? [v.artist, v.title].filter(Boolean).join(' / ') : String(v);
  return t + st + sec;
}
function player(r) {
  const p = S.players.find(x => x.id === r.id), telt = S.live?.[p.id] || S.verdicts?.[p.id] !== undefined || S.q?.type === 'buzzer' || ['locked', 'reveal', 'weetje', 'scores'].includes(S.phase), res = telt && S.verdictNow?.[p.id], can = S.q && S.q.type !== 'buzzer' && ['open', 'locked', 'reveal', 'weetje', 'scores'].includes(S.phase);
  const V = (ok, label, cls, v = S.verdicts?.[p.id], qi = S.qi) => h('button' + cls + (v === ok ? '.kies' : ''), { onclick: () => act({ t: 'verdict', id: p.id, ok: v === ok ? null : ok, qi }) }, label), o = S.vorige;
  const A = d => h('button' + (d < 0 ? '.r' : ''), { onclick: () => act({ t: 'adjust', id: p.id, d }), 'aria-label': (d < 0 ? 'Straf ' : 'Bonus ') + Math.abs(d) }, (d > 0 ? '+' : '−') + Math.abs(d));
  return h('div.sp' + (p.online ? '' : '.off'), h('button', { 'aria-expanded': openId === p.id, onclick: () => { openId = openId === p.id ? null : p.id; draw(); } }, plaat(p.avatar), h('span', h('b', p.name), h('small', p.online ? said(p.id) || (S.phase === 'open' ? 'Denkt nog na' : '') : 'Niet verbonden')), res ? h('span.oor' + (res.ok ? '.ok' : '.nee'), (res.points > 0 ? '+' : res.points < 0 ? '−' : '') + Math.abs(res.points)) : h('span'), h('span.pt', p.score)),
    openId === p.id && h('div.acties', can && h('div', V(true, 'Keur goed', '.g'), V(false, 'Keur af', '.r')), o && h('p', 'Vraag ' + (o.qi + 1) + ': ' + (o.zei[p.id] ?? 'geen antwoord')), o && h('div', V(true, 'Toch goed', '.g', o.verdicts[p.id], o.qi), V(false, 'Toch fout', '.r', o.verdicts[p.id], o.qi)), h('div', A(-3), A(-1), A(1), A(3)), h('button', { onclick: () => confirm(p.name + ' uit de quiz halen?') && act({ t: 'kick', id: p.id }) }, 'Haal uit de quiz')));
}
function draw() {
  if (held) { dirty = true; return; } dirty = false; if (!S) return;
  const c = S.card, before = ['lobby', 'opener', 'scores'].includes(S.phase) || (S.phase === 'reveal' && S.hierna === 'vraag'), up = before && S.upcoming, show = x => () => act({ t: 'show', screen: S.screen === x ? null : x });
  const { phase, qi } = S; // zoals getekend: verspringt het spel tijdens je tik, dan geldt de tik voor de oude knop
  app.replaceChildren(...[
    h('div.bar', h('span', S.screen ? { pauze: 'Pauze', stand: 'Stand in beeld', code: 'Code in beeld', stil: 'Demo gepauzeerd' }[S.screen] : NAAM[S.phase]), S.qi >= 0 && h('span', 'vraag ' + (S.qi + 1) + ' van ' + S.total), h('span.t')),
    c && S.phase !== 'scores' && S.phase !== 'podium' && h('section.kaart.nu', h('h2.big', c.prompt), h('div.antw', c.answer), h('p', c.story)),
    phase === 'lobby' && h('section.kaart.pakket', h('h2.big', 'Wie leidt de quiz?'), [[false, 'Met quizmaster', 'jij'], [true, 'Zonder quizmaster', 'vanzelf']].map(([auto, l, wie]) => h('button' + (S.auto === auto ? '.aan' : ''), { 'aria-pressed': S.auto === auto, onclick: () => act({ t: 'mode', auto }) }, h('b', l), h('span', wie)))),
    phase === 'lobby' && h('section.kaart.pakket', h('h2.big', 'Welke quiz?'), S.packs.map(p => h('button' + (p.id === S.pack ? '.aan' : ''), { 'aria-pressed': p.id === S.pack, onclick: () => act({ t: 'pack', id: p.id }) }, h('b', p.name, h('small', p.soort)), h('span', p.count + (p.count === 1 ? ' vraag' : ' vragen'))))),
    up && h('section.kaart', h('p', 'Hierna, in ' + up.round), h('h2.big', up.prompt), h('div.antw', up.answer)),
    h('div.rij3', [['pauze', 'Plaspauze'], ['stand', 'Toon stand'], ['code', 'Toon code']].map(([k, l]) => h('button' + (S.screen === k ? '.aan' : ''), { onclick: show(k) }, l))),
    h('div', { style: { display: 'grid', gap: '10px' } }, S.players.length ? S.ranking.map(player) : h('p', 'Nog geen spelers. Laat ze de plaat op tv scannen.')),
    h('details', { open: indexOpen, ontoggle: e => { indexOpen = e.target.open; } }, h('summary', 'Meer'), h('ol',
      h('li', h('button', { onclick: () => act({ t: 'replay' }) }, 'Speel de clip opnieuw af')),
      S.index.map((t, i) => h('li', h('button', { onclick: () => confirm('Naar vraag ' + (i + 1) + '?') && act({ t: 'jump', i }) }, 'Ga naar ' + (i + 1) + (t && ': ' + t)))),
      h('li', h('button', { onclick: () => confirm('Alle punten op nul en terug naar de wachtkamer?') && act({ t: 'reset' }) }, 'Begin helemaal opnieuw')))),
  ].filter(Boolean));
  const judge = S.phase === 'buzzed' && !S.screen && !S.auto, voet = $('#voet') ?? h('div', { id: 'voet' });
  voet.replaceChildren(judge ? h('p', { style: { fontWeight: 700 } }, S.players.find(p => p.id === S.buzzed)?.name + ' heeft gedrukt. Is het goed?') : '', judge
    ? h('div.twee', h('button', { style: { background: 'var(--rood)', color: '#fff' }, onclick: () => act({ t: 'judge', ok: false }) }, 'Fout'), h('button', { style: { background: 'var(--munt)', color: 'var(--ink)' }, onclick: () => act({ t: 'judge', ok: true }) }, 'Goed'))
    : h('button.door', { disabled: S.auto && !S.screen && ['lobby', 'buzzed'].includes(phase), onclick: () => phase === 'podium' && !S.screen ? confirm('Terug naar de wachtkamer? Iedereen blijft meedoen en begint weer op nul.') && act({ t: 'reset' }) : act({ t: 'next', phase, qi }) }, nextLabel()));
  if (!voet.isConnected) document.body.append(voet);
  time();
}
const time = () => { const t = $('.bar .t'); if (t && S) t.textContent = S.leftMs === null ? '' : Math.ceil((S.screen || S.phase === 'buzzed' ? S.leftMs : Math.max(0, endsAt - performance.now())) / 1000) + ' s'; };
setInterval(time, 200);
// tijdens een tik niet hertekenen, anders gaat de tik verloren
addEventListener('pointerdown', () => { held = true; }); for (const e of ['click', 'pointercancel']) addEventListener(e, () => { held = false; if (dirty) draw(); });
addEventListener('pointerup', () => setTimeout(() => { held = false; if (dirty) draw(); }, 60));

const net = connect({
  hello: () => pin ? { t: 'hello', role: 'host', pin } : (gate(), null),
  onStatus: ok => { $('#offline').hidden = ok; },
  onMessage: m => {
    if (m.t === 'denied') { pin = ''; localStorage.removeItem(KEY); gate(m.why === 'wacht' ? 'Te veel pogingen. Wacht tien minuten.' : 'Dat wachtwoord klopt niet.'); }
    if (m.t === 'welcome') { localStorage.setItem(KEY, pin); navigator.wakeLock?.request('screen').catch(() => {}); }
    if (m.t === 'state') { S = m; endsAt = performance.now() + (m.leftMs ?? 0); draw(); }
  },
});
