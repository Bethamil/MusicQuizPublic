import { h, svg, $, $$, LETTERS, HUE } from '/shared/dom.js';
import { plaat, lp, naamVan, eigen as isFoto } from '/shared/avatars.js';
import { connect } from '/shared/net.js';
import { knipUit, laadSchaar } from './knip.js';

const KEY = 'plaat-speler', app = $('#app');
let S = null, key = '', info = { photos: [], builtin: 0, taken: [], names: [], weg: [] }, bezig = false, naam = localStorage.getItem('plaat-speler-naam') ?? '', fout = null, verversKop = null, timeTween = null, last = null, eigenFoto = null, fotoKlaar = null, wisselt = false;
let token = localStorage.getItem(KEY), pw = decodeURIComponent(location.hash.slice(1));
const buzz = p => navigator.vibrate?.(p);
const WHY = { fout: 'Dat wachtwoord klopt niet. Kijk op de tv.', wacht: 'Te vaak geprobeerd. Wacht tien minuten.', naam: 'Vul eerst je naam in.', bezet: 'Die naam is al bezet. Kies een andere.', vol: 'De quiz zit vol.', kop: 'Net te laat: die kop is al gekozen.', foto: 'Je foto is niet goed aangekomen. Probeer het nog eens.' };

/** Wissel van scherm: het oude schuift weg, het nieuwe veert naar binnen. */
function screen(cls, ...kids) {
  const el = h('section.sc' + cls, kids), old = [...app.children]; app.append(el);
  old.forEach(o => { o.inert = true; gsap.killTweensOf([o, ...o.children]); gsap.to(o, { x: '-100%', autoAlpha: 0, duration: .3, ease: 'power3.in', onComplete: () => o.remove() }); });
  gsap.from(el.children, { y: () => innerHeight, rotation: () => gsap.utils.random(-5, 5), duration: .5, stagger: .05, ease: 'power4.out', delay: old.length ? .12 : 0, clearProps: 'transform' }); // nooit doorzichtig: knoppen schuiven dekkend in beeld
  return el;
}
const stijl = (n, raak) => { document.body.className = 'era-' + n + (raak ? ' raak' : ''); $('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--bg').trim(); };

// ---- binnenkomen
function askPassword(msg = '') {
  key = 'pw'; stijl('nu'); $('#kop').hidden = true;
  const i = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: false, placeholder: 'Staat op de tv', value: pw }), f = h('p.fout', { role: 'alert' }, msg);
  screen('', h('h1.big', 'Plaat voor je kop'), h('form', { style: { display: 'grid', gap: '16px' }, onsubmit: e => { e.preventDefault(); pw = i.value.trim(); if (pw) net.send({ t: 'hello', role: 'player', password: pw }); } }, h('label', 'Wachtwoord', i), f, h('button.knop.vlak', 'Doe mee')));
}
/** Eerst even de naam van de quiz, voor wie via de QR-code binnenkomt. Tikken slaat over. */
function askTitle() {
  key = 'titel'; stijl('nu'); $('#kop').hidden = true;
  const door = () => key === 'titel' && askName();
  screen('.mid', lp('titel aan'), h('h1.big', 'Plaat voor je kop'), h('p', 'De grote kerst-muziekquiz')).onclick = door;
  gsap.delayedCall(2.8, door);
}
function askName(msg = '') {
  key = 'naam'; stijl('nu'); $('#kop').hidden = true;
  const i = h('input', { type: 'text', maxLength: 14, autocomplete: 'off', spellcheck: false, enterKeyHint: 'next', placeholder: 'Je naam', 'aria-label': 'Je naam', value: naam });
  fout = h('p.fout', { role: 'alert' }, msg);
  screen('', h('h2.big', 'Hoe heet je?'), h('p', 'Zo sta je straks op de tv.'), h('form.naam', { onsubmit: e => {
    e.preventDefault(); naam = i.value.replace(/\s+/g, ' ').trim();
    const mis = !naam ? 'naam' : info.names?.some(n => n.toLowerCase() === naam.toLowerCase()) ? 'bezet' : '';
    if (mis) { fout.textContent = WHY[mis]; return i.focus(); }
    localStorage.setItem(KEY + '-naam', naam); i.blur(); eigenFoto ? askFoto() : askKop();
  } }, i, fout, h('button.knop.vlak', 'Verder')));
}
/** Speelde iemand met deze naam al mee en is die nu weg? Dan mag je met dezelfde kop verder. */
const oud = () => wisselt ? me().avatar : info.weg?.find(p => p.name.toLowerCase() === naam.toLowerCase())?.avatar;
/** Je eigen getekende kop of foto staat er altijd bij, ook als er weer foto's vrij zijn. */
const koppen = () => { const l = [...info.photos, ...Array.from({ length: info.builtin }, (_, i) => 'b' + i)], o = oud(); return (/^b\d+$/.test(o) || isFoto(o)) && !l.includes(o) ? [...l, o] : l; };
/** Bezet telt alleen zolang er nog een vrije kop is. */
const bezet = a => a !== oud() && info.taken.includes(a) && koppen().some(k => !info.taken.includes(k));
/** Aanmelden met deze kop, of als je al meedoet: van kop wisselen. */
const meld = avatar => !!net.send(wisselt ? { t: 'avatar', avatar } : { t: 'join', name: naam, avatar });
const klaarMetWisselen = () => { wisselt = bezig = false; wegFoto(); key = ''; render(); };
function askKop(msg = '') {
  key = 'kop'; bezig = false; stijl('nu');
  const all = koppen(), vrij = all.map((_, n) => n).filter(n => !bezet(all[n])); let now = -1;
  const eigen = all.indexOf(oud());
  fout = h('p.fout', { role: 'alert' }, msg || (eigen >= 0 && !wisselt ? 'Deed je al mee? Kies dan weer deze kop.' : ''));
  const items = all.map((a, n) => h('button', { type: 'button', 'aria-label': naamVan(a), onclick: () => naar(n) }, plaat(a)));
  const rad = h('div.rad', items), nm = h('div.kopnaam.big'), ok = h('button.knop.vlak', { onclick: () => { if (bezig) return; fout.textContent = ''; bezig = meld(all[now]); toon(); } });
  const maat = () => items[0].offsetWidth, naar = n => rad.scrollTo({ left: (n + all.length) % all.length * maat(), behavior: 'smooth' });
  const toon = () => { items.forEach((b, n) => b.classList.toggle('bezet', bezet(all[n]))); if (now < 0) return; nm.textContent = naamVan(all[now]); const weg = bezet(all[now]); ok.disabled = weg || bezig; ok.textContent = weg ? 'Al gekozen' : 'Zet me op de plaat'; };
  const roll = () => { const w = maat(); items.forEach((b, n) => { const d = n - rad.scrollLeft / w, a = Math.min(1, Math.abs(d)); b.style.transform = 'scale(' + (1 - a * .38) + ') rotate(' + d * 70 + 'deg)'; if (a < .5 && n !== now) { now = n; toon(); buzz(8); } }); };
  screen('', h('h2.big', 'Kies je kop, ' + naam), rad,
    h('div.kies', h('button', { type: 'button', 'aria-label': 'Vorige kop', onclick: () => naar(now - 1) }, '‹'), nm, h('button', { type: 'button', 'aria-label': 'Volgende kop', onclick: () => naar(now + 1) }, '›')),
    fout, ok, fotoKnoppen(), h('button.terug', { type: 'button', onclick: () => wisselt ? klaarMetWisselen() : askName() }, wisselt ? 'Toch niet' : 'Andere naam'));
  rad.addEventListener('scroll', roll, { passive: true });
  requestAnimationFrame(() => { rad.scrollLeft = (eigen >= 0 ? eigen : vrij[Math.random() * vrij.length | 0]) * maat(); roll(); });
  // iemand anders koos net een kop: bijwerken zonder het wiel te verzetten, tenzij er koppen bij komen
  verversKop = () => koppen().join() === all.join() ? toon() : askKop();
}

// ---- eigen foto
/** De camera-app en de fotokiezer van de telefoon zelf: die werken ook zonder https, een camera in de pagina niet. */
function fotoKnoppen() {
  const kies = (tekst, extra) => {
    const i = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { if (i.files[0]) laadFoto(i.files[0]); i.value = ''; } });
    if (extra) i.setAttribute('capture', extra);
    return [h('button', { type: 'button', onclick: () => { if (bezig) return; laadSchaar().catch(() => {}); i.click(); } }, tekst), i];
  };
  return h('div.fotos', kies('Maak een foto', 'user'), kies('Kies een foto'));
}
const KLEUREN = { Paars: '#a68bff', Geel: '#ffc531', Roze: '#ff7aa8', Blauw: '#3ad0e6', Groen: '#7fe0a8', Oranje: '#ff5426' };
function laadFoto(bestand) {
  const img = new Image(), url = URL.createObjectURL(bestand);
  img.onload = () => {
    URL.revokeObjectURL(url); if ((S && !wisselt) || !['kop', 'foto'].includes(key)) return;
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), bron = h('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    bron.getContext('2d').drawImage(img, 0, 0, bron.width, bron.height);
    const f = eigenFoto = { bron, zoom: 1, x: .5, y: .5, kleur: gsap.utils.random(Object.values(KLEUREN)), knip: null, los: true, knipt: true, melding: '', geraakt: false };
    askFoto();
    // eerst het scherm laten zien, dan pas knippen
    gsap.delayedCall(.6, () => knipUit(bron).then(r => {
      if (!r) { f.melding = 'We zien niemand om uit te knippen.'; return; }
      f.knip = r; if (!f.geraakt) { f.x = r.kader.x; f.y = r.kader.top + (.5 - .1) * Math.min(bron.width, bron.height) / bron.height; } // hoofd in het midden, met wat ruimte erboven
    }).catch(e => { console.warn('Uitknippen mislukt:', e); f.melding = 'Uitknippen lukt niet op deze telefoon.'; }).then(() => { f.knipt = false; f.klaar?.(); }));
  };
  img.onerror = () => { URL.revokeObjectURL(url); if (key === 'kop') fout.textContent = 'Deze foto lukt niet. Kies een andere.'; };
  img.src = url;
}
const wegFoto = () => { eigenFoto = null; };
/** Schuif en zoom tot je gezicht goed op het etiket staat. x en y: welk punt van de foto in het midden komt, van 0 tot 1. */
function askFoto() {
  key = 'foto'; bezig = false; stijl('nu');
  const f = eigenFoto, { bron } = f, M = 480, W = bron.width, H = bron.height, doek = h('canvas', { width: M, height: M }), g = doek.getContext('2d');
  const schaal = () => M / Math.min(W, H) * f.zoom;
  const teken = () => {
    const s = schaal(), rx = M / 2 / s / W, ry = M / 2 / s / H;
    f.x = Math.max(rx, Math.min(1 - rx, f.x)); f.y = Math.max(ry, Math.min(1 - ry, f.y)); // nooit een lege rand
    const zet = (b, dx = 0, dy = 0) => g.drawImage(b, M / 2 - f.x * W * s + dx, M / 2 - f.y * H * s + dy, W * s, H * s);
    if (!f.knip || !f.los) return zet(bron);
    g.fillStyle = f.kleur; g.fillRect(0, 0, M, M);
    for (let i = 0; i < 24; i++) zet(f.knip.wit, Math.cos(i * Math.PI / 12) * 8, Math.sin(i * Math.PI / 12) * 8); // witte rand, als een sticker
    zet(f.knip.mens);
  };
  const zoom = h('input', { type: 'range', min: 1, max: 4, step: .01, value: f.zoom, 'aria-label': 'Inzoomen', oninput: () => { f.geraakt = true; f.zoom = Number(zoom.value); teken(); } });
  const vingers = new Map(), afstand = () => { const [a, b] = [...vingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const los = e => vingers.delete(e.pointerId);
  const snij = h('div.plaat.snij', { onpointerdown: e => { snij.setPointerCapture(e.pointerId); vingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); }, onpointerup: los, onpointercancel: los, onpointermove: e => {
    const oud = vingers.get(e.pointerId); if (!oud || bezig) return; f.geraakt = true;
    const was = vingers.size === 2 && afstand(), k = M / doek.clientWidth / schaal() / vingers.size;
    f.x -= (e.clientX - oud.x) * k / W; f.y -= (e.clientY - oud.y) * k / H; vingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (was) { f.zoom = Math.max(1, Math.min(4, f.zoom * afstand() / was)); zoom.value = f.zoom; }
    teken();
  } }, h('div.draai', h('div.groef'), h('div.label', doek)));
  const kleuren = h('div.fotos.kleuren', Object.entries(KLEUREN).map(([naam, k]) => h('button.kleur', { type: 'button', 'aria-label': naam, style: { '--k': k }, onclick: () => { if (bezig) return; f.kleur = k; f.los = true; toon(); } })));
  const wissel = h('button', { type: 'button', onclick: () => { if (bezig) return; f.los = !f.los; toon(); } });
  fout = h('p.fout', { role: 'alert' });
  const ok = h('button.knop.vlak', { onclick: stuur });
  const toon = () => {
    const wacht = bezig || f.knipt; ok.disabled = wacht; zoom.disabled = bezig; ok.textContent = f.knipt ? 'Even knippen…' : bezig ? 'Even geduld…' : 'Zet me op de plaat';
    kleuren.style.visibility = f.knip ? '' : 'hidden'; wissel.hidden = !f.knip; wissel.textContent = f.los ? 'Hele foto' : 'Knip me uit';
    [...kleuren.children].forEach((b, i) => { const aan = f.los && Object.values(KLEUREN)[i] === f.kleur; b.classList.toggle('aan', aan); b.setAttribute('aria-pressed', aan); });
    teken();
  };
  const stand = b => { bezig = b; toon(); };
  fotoKlaar = () => stand(false); f.klaar = () => { if (f.melding) fout.textContent = f.melding; toon(); };
  async function stuur() {
    if (bezig || f.knipt) return; stand(true); fout.textContent = '';
    try {
      const blob = await new Promise(r => doek.toBlob(r, 'image/jpeg', .88)); // opnieuw getekend: klein, en zonder locatie of andere gegevens uit de foto
      const r = await fetch('/foto', { method: 'POST', headers: { 'X-Kaartje': info.kaartje }, body: blob });
      if (!r.ok) throw new Error(r.status);
      if (!meld((await r.json()).avatar)) throw new Error('verbinding');
    } catch { if (key === 'foto') { fout.textContent = WHY.foto; stand(false); } }
  }
  f.klaar();
  screen('', h('h2.big', 'Zet je gezicht goed'), snij, zoom, kleuren, fout, ok, h('div.fotos', wissel, h('button', { type: 'button', onclick: () => { if (!bezig) { wegFoto(); askKop(); } } }, 'Terug')));
}

// ---- speelschermen
const me = () => S.players.find(p => p.id === S.me) ?? { name: '', avatar: 'b0', score: 0 };
const rank = () => S.ranking.find(r => r.id === S.me)?.rank;
const send = value => { buzz(30); net.send({ t: 'answer', value }); };
/** Je eigen plaat is een speeltje: geef hem een zwieper. */
function toy(cls = 'groot') {
  const p = plaat(me().avatar, cls), d = $('.draai', p); let v = 0, r = 0;
  p.onclick = () => { v += 26; buzz(20); };
  const t = () => { if (!p.isConnected && r) return gsap.ticker.remove(t); r += .4 + v; v *= .965; d.style.transform = 'rotate(' + r + 'deg)'; }; gsap.ticker.add(t);
  return p;
}
/** Stand van 'wie is er klaar', voor de wachtkamer en na het podium. Werkt zichzelf bij zonder het scherm te wisselen. */
let vers = null;
const klaarKnop = (tekst, wacht) => {
  const b = h('button.knop.vlak', { type: 'button', onclick: () => { buzz(25); net.send({ t: 'klaar', on: !ik() }); } }), ik = () => S.players.find(p => p.id === S.me)?.done;
  return [b, () => { b.textContent = ik() ? wacht : tekst; b.setAttribute('aria-pressed', !!ik()); b.classList.toggle('rustig', !!ik()); }];
};
const telt = () => 'Klaar: ' + S.klaar.n + ' van ' + S.klaar.van + '.';
/** Zonder quizmaster: wie als eerste binnen was kiest een quiz, en die begint als iedereen op Klaar heeft getikt. */
function wachtkamer() {
  const [knop, bij] = klaarKnop('Ik ben klaar', 'Wacht nog even'), nu = h('p', { role: 'status' }), over = h('p.soort'), wie = h('p.kiest');
  const kies = h('select', { 'aria-label': 'Welke quiz?', onchange: () => net.send({ t: 'pack', id: kies.value }) }, S.packs.map(p => h('option', { value: p.id }, p.name + ', ' + p.count + (p.count === 1 ? ' vraag' : ' vragen'))));
  let tot = 0, tik = 0;
  const tekst = () => { nu.textContent = tot ? 'Iedereen is klaar. We beginnen over ' + Math.max(1, Math.ceil((tot - performance.now()) / 1000)) + '.' : 'De quiz begint als iedereen klaar is. ' + telt(); };
  screen('.mid.kamer', toy(), h('h2.big', me().name + ' doet mee'), kies, wie, over, nu, knop, h('button.terug', { type: 'button', onclick: () => { net.send({ t: 'klaar', on: false }); net.send({ t: 'wissel' }); } }, 'Andere kop of foto'));
  vers = () => { bij(); const ik = S.kiezer === S.me, p = S.packs.find(p => p.id === S.pack); kies.hidden = !ik; wie.hidden = ik; wie.replaceChildren(h('b', p?.name ?? ''), h('br'), (S.players.find(p => p.id === S.kiezer)?.name ?? 'De eerste speler') + ' kiest de quiz.'); if (document.activeElement !== kies || kies.value !== S.pack) kies.value = S.pack; const s = S.packs.find(p => p.id === S.pack)?.soort ?? ''; over.textContent = s && s[0].toUpperCase() + s.slice(1); tot = S.dueMs === undefined ? 0 : performance.now() + S.dueMs; clearInterval(tik); if (tot) tik = setInterval(() => nu.isConnected && tot ? tekst() : clearInterval(tik), 200); tekst(); };
}
/** Iedereen mag de quiz stilzetten, of even de stand op tv zetten. De pauze ligt over het scherm heen: wat je aan het typen was, blijft staan. */
function pauze() {
  const el = $('#pauze'), stand = S.auto && S.screen === 'stand', aan = stand || S.screen === 'pauze', wat = aan ? S.screen : ''; if ((el.dataset.wat ?? '') === wat) return;
  const was = el.dataset.wat; el.dataset.wat = wat; el.setAttribute('aria-label', stand ? 'Stand' : 'Pauze');
  app.inert = $('#kop').inert = aan; el.hidden = !aan; if (!aan) {
    // net getikt toen iemand anders pauzeerde? Dat antwoord kwam niet aan: laat opnieuw kiezen
    if (S.phase === 'open' && S.myAnswer === null) $$('.keus button:disabled', app).forEach(b => { b.disabled = false; b.classList.remove('gek', 'af'); });
    return el.replaceChildren();
  }
  document.activeElement?.blur();
  el.replaceChildren(toy(), h('h2.big', stand ? 'De stand' : 'Plaspauze'), h('p', stand ? (S.pausedBy ? S.pausedBy + ' wil de stand zien. ' : '') + 'Kijk op de tv. Jij staat op plek ' + rank() + '. De klok staat stil.' : (S.pausedBy ? S.pausedBy + ' drukte op pauze. ' : '') + 'De klok staat stil. Je mist niets.'), S.auto ? h('button.knop.vlak', { type: 'button', onclick: () => { buzz(25); net.send({ t: 'pauze', on: false }); } }, 'Speel verder') : '',
    S.auto && !stand && S.phase !== 'lobby' ? h('button.terug', { type: 'button', onclick: () => confirm('De quiz stoppen? Iedereen gaat terug naar de wachtkamer en alle punten gaan op nul.') && net.send({ t: 'stop' }) }, 'Stop de quiz') : '');
  if (!was) gsap.from(el, { yPercent: 100, duration: .4, ease: 'power4.out', clearProps: 'transform' });
}
/** Een wachtscherm: je eigen plaat met een tekst. Volgt het ene wachtscherm op het andere, dan blijft de plaat liggen en wisselt alleen de tekst. */
function wait(title, text, extra) {
  const nu = app.lastElementChild, tekst = [h('h2.big', title), h('p', text || '')], kop = me().avatar;
  if (!extra && nu?.wacht === kop && !nu.inert) { gsap.killTweensOf(nu.tekst); nu.tekst.forEach((e, i) => e.replaceWith(tekst[i])); nu.tekst = tekst; return void gsap.from(tekst, { y: 24, autoAlpha: 0, duration: .3, stagger: .05, ease: 'power3.out', clearProps: 'all' }); }
  const el = screen('.mid', toy(), tekst, extra); if (!extra) { el.wacht = kop; el.tekst = tekst; }
}

const inputs = {
  choice() { const q = S.q; const b = q.options.map((o, i) => h('button.vlak', { style: { '--h': HUE[i] }, onclick: () => { b.forEach((x, n) => { x.disabled = true; x.classList.add(n === i ? 'gek' : 'af'); }); gsap.fromTo(b[i], { scale: .94 }, { scale: 1.02, duration: .5, ease: 'elastic.out(1.2,.4)' }); send(i); } }, h('span.bol', LETTERS[i]), h('span', o))); screen('', h('h2.big', q.prompt), h('div.keus', b)); },
  cover() { inputs.choice(); },
  typed(kop = S.q.prompt, uitleg) {
    const a = h('input', { autocomplete: 'off', autocorrect: 'off', spellcheck: false, enterKeyHint: 'next' }), t = h('input', { autocomplete: 'off', autocorrect: 'off', spellcheck: false, enterKeyHint: 'done' });
    screen('.typ', h('h2.big', kop), uitleg && h('p', uitleg), h('form', { style: { display: 'grid', gap: '16px' }, onsubmit: e => { e.preventDefault(); if (document.activeElement === a && !t.value) return t.focus(); if (a.value.trim() || t.value.trim()) send({ artist: a.value, title: t.value }); } }, h('label', 'Artiest', a), h('label', 'Titel', t), h('button.knop.vlak', 'Vastzetten')));
  },
  memory() {
    const a = h('input', { autocomplete: 'off', autocorrect: 'off', spellcheck: false, placeholder: 'Artiest' });
    screen('.typ', h('h2.big', 'Wie zoeken we?'), h('p', 'Goed is 4 punten. Neem de tijd, je hebt één kans.'), h('form', { style: { display: 'grid', gap: '16px' }, onsubmit: e => { e.preventDefault(); if (a.value.trim()) send({ artist: a.value }); } }, a, h('button.knop.vlak', 'Ik weet het')));
  },
  buzzer() { if (S.players.find(p => p.id === S.me)?.out) return wait('Jij hebt al gedrukt', 'De anderen zijn nu aan de beurt.'); screen('.mid', h('button.toeter', { onpointerdown: () => { buzz([60, 30, 60]); net.send({ t: 'answer', value: 1 }); } }, 'Druk!')); },
  year() {
    const { min, max } = S.q; let y = min + 10, // ver weg beginnen, anders verklapt de plaat het antwoord
       r = 0, acc = 0, prev = null;
    const jr = h('div.jr', y), d = h('div.draai', h('div.groef'), h('div.stip')), w = h('div.wiel.plaat', { role: 'slider', 'aria-valuemin': min, 'aria-valuemax': max, 'aria-label': 'Jaar', tabIndex: 0 }, d, h('div.label'), h('div.glans'), jr);
    const set = n => { n = Math.max(min, Math.min(max, n)); if (n !== y) { y = n; jr.textContent = y; w.setAttribute('aria-valuenow', y); buzz(6); } };
    const at = e => { const b = w.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI; };
    w.onpointerdown = e => { w.setPointerCapture(e.pointerId); prev = at(e); };
    w.onpointermove = e => { if (prev === null) return; let q = at(e) - prev; if (q > 180) q -= 360; if (q < -180) q += 360; prev = at(e); r += q; acc += q; d.style.transform = 'rotate(' + r + 'deg)'; const n = Math.trunc(acc / 14); if (n) { acc -= n * 14; set(y + n); } };
    w.onpointerup = w.onpointercancel = () => { prev = null; };
    w.onkeydown = e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); set(y + k); } };
    const step = n => () => { set(y + n); r += n * 14; gsap.to(d, { rotation: r, duration: .2 }); };
    screen('', h('h2.big', 'Welk jaar?'), h('p', 'Draai aan de plaat, of tik op min en plus.'), w, h('div.pm', h('button.vlak', { onclick: step(-1), 'aria-label': 'Jaar eerder' }, '−'), h('button.vlak', { onclick: step(1), 'aria-label': 'Jaar later' }, '+')), h('button.knop.vlak', { onclick: () => send(y) }, 'Vastzetten'));
  },
  order() {
    let picked = []; const go = h('button.knop.vlak', { disabled: true, onclick: () => send(picked) }, 'Vastzetten');
    const b = S.q.items.map((it, n) => h('button.vlak', { style: { '--h': HUE[n] }, onclick: () => { const at = picked.indexOf(it.i); at < 0 ? picked.push(it.i) : picked.splice(at, 1); buzz(12); draw(); gsap.fromTo(b[n], { scale: .95 }, { scale: 1, duration: .4, ease: 'back.out(3)' }); } }, h('span.bol'), h('span', it.label, h('small', it.sub))));
    const draw = () => { b.forEach((x, n) => { const at = picked.indexOf(S.q.items[n].i); $('.bol', x).textContent = at < 0 ? '' : at + 1; x.classList.toggle('gek', at >= 0); }); go.disabled = picked.length !== b.length; };
    screen('', h('h2.big', 'Van oud naar nieuw'), h('p', 'Tik ze aan, de oudste eerst.'), h('div.keus', b), go);
  },
};
function stake() {
  const b = [1, 3, 5].map((n, i) => h('button', { 'aria-label': 'Inzet ' + n, onclick: () => { net.send({ t: 'stake', value: n }); buzz(25); b.forEach((x, k) => { x.classList.toggle('dof', k !== i); $('.plaat', x).classList.toggle('aan', k === i); }); gsap.fromTo(b[i], { scale: .85 }, { scale: 1.08, duration: .6, ease: 'elastic.out(1.2,.4)' }); } }, h('div.plaat', h('div.draai', h('div.groef')), h('div.glans'), h('div.label', { style: { background: ['var(--c)', 'var(--a)', 'var(--b)'][i] } }, n))));
  const el = screen('', h('h2.big', S.q.stake), h('p', 'Hoeveel punten zet je in? Je mag nog wisselen.'), h('div.drie', b));
  if (S.myStake) b.forEach((x, k) => x.classList.toggle('dof', [1, 3, 5][k] !== S.myStake));
}
const mine = () => { const v = S.myAnswer, q = S.q; if (v === null || v === undefined) return ''; if (q.options) return q.options[v]; if (Array.isArray(v)) return v.map(i => q.items.find(x => x.i === i).label).join(', '); if (typeof v === 'object') return [v.artist, v.title].filter(Boolean).join(', '); return String(v); };
function result() {
  const r = S.myResult, n = r?.points ?? 0, good = n > 0; stijl(S.era, good);
  const keus = S.q.options?.[S.q.answer], los = keus && !S.q.answerText.includes(keus); // zing door: de tekst is het antwoord, niet de artiest
  const num = h('div.pnt', '0'), el = screen('.mid', num, h('h2.big', good ? ['Lekker!', 'Plaat herkend!', 'Heerlijk!'][S.qi % 3] : r && n < 0 ? 'Au.' : 'Helaas'), h('p', (r?.note ? r.note + '. ' : '') + 'Het antwoord: ' + (los ? '“' + keus + '”' : S.q.answerText)), los && h('p', S.q.answerText));
  const o = { v: 0 }; gsap.to(o, { v: n, duration: .7, delay: .35, ease: 'power2.out', onUpdate: () => { const x = Math.round(o.v); num.textContent = (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x); } });
  if (good) { buzz([40, 40, 40, 40, 120]); for (let i = 0; i < 22; i++) { const c = h('i', { style: { visibility: 'hidden', position: 'absolute', left: '50%', top: '38%', width: '18px', height: '18px', borderRadius: i % 3 ? '4px' : '50%', background: ['#0b0a0d', '#fff', '#0b0a0d', '#fff'][i % 4] } }); el.append(c); gsap.fromTo(c, { x: 0, y: 0, autoAlpha: 1 }, { immediateRender: false, /* pas zichtbaar als ze wegvliegen */ x: gsap.utils.random(-220, 220), y: gsap.utils.random(-320, 340), rotation: 540, autoAlpha: 0, duration: gsap.utils.random(.9, 1.7), delay: .35, ease: 'power3.out' }); } } else if (n < 0) { buzz(250); gsap.fromTo(el, { x: -16 }, { x: 0, duration: .6, ease: 'elastic.out(1,.15)', delay: .3 }); }
}

function eind() {
  const p = me(), pt = p.score + (p.score === 1 ? ' punt' : ' punten');
  const [knop, bij] = klaarKnop('Nog een quiz', 'Toch niet'), nu = h('p', { role: 'status' }), nog = S.auto && [knop, nu];
  if (nog) { vers = () => { bij(); nu.textContent = S.klaar.n ? telt() : ''; }; vers(); }
  if (rank() !== 1) return wait('Plek ' + rank(), pt + '. Goed gespeeld.', nog);
  const rec = plaat(p.avatar, 'groot goud'); gsap.fromTo($('.draai', rec), { rotation: -7 }, { rotation: 7, duration: 1.8, ease: 'sine.inOut', repeat: -1, yoyo: true }); // wiegt, zodat het gezicht altijd rechtop op de foto staat
  buzz([60, 40, 60, 40, 200]);
  screen('.mid.winst', h('p', S.title + ', ' + new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })), rec, h('h1.big', { style: { fontSize: 'clamp(38px,12vw,66px)' } }, 'Gewonnen!'), h('div.wie', p.name), h('p', pt + ', de beste van ' + S.players.length + '.'), h('p.bewijs', 'Maak nu een screenshot. Dit is je bewijs!'), nog);
}

function clock() {
  timeTween?.kill(); const t = $('#tijd');
  const typt = S.phase === 'buzzed' && S.buzzed === S.me && S.typMs, over = typt ? S.dueMs : S.leftMs;
  if ((S.phase !== 'open' && !typt) || (over ?? null) === null) return gsap.set(t, { scaleX: 0 });
  gsap.set(t, { scaleX: over / (typt || S.q.seconds * 1000) }); if (!S.screen) timeTween = gsap.to(t, { scaleX: 0, duration: over / 1000, ease: 'none' });
}

function render() {
  if (wisselt) { if (S.phase === 'lobby') return; wisselt = bezig = false; wegFoto(); } // de show begint: verder met de oude kop
  const p = me(), out = S.players.find(x => x.id === S.me)?.out;
  $('#kop').hidden = ['lobby', 'podium'].includes(S.phase) || (S.phase === 'opener' && !S.auto);
  if (!$('#kop .plaat')) $('#kop').replaceChildren(plaat(p.avatar), h('span', p.name), h('b'), h('button.stop.st', { type: 'button', 'aria-label': 'Toon de stand op tv', onclick: () => { buzz(25); net.send({ t: 'stand' }); } }, svg('<svg viewBox="0 0 24 24"><path d="M9 4h6v16H9zM2 11h6v9H2zM16 14h6v6h-6z" fill="currentColor"/></svg>')), h('button.stop.pz', { type: 'button', 'aria-label': 'Pauze', onclick: () => { buzz(25); net.send({ t: 'pauze', on: true }); } }, svg('<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>'))); $('#kop .pz').hidden = !S.auto; $('#kop .st').hidden = !S.auto || ['opener', 'scores'].includes(S.phase); $('#kop b').textContent = p.score;
  if (last !== null && last !== p.score) gsap.fromTo('#kop b', { scale: 1.9 }, { scale: 1, duration: .7, ease: 'elastic.out(1,.4)' }); last = p.score;
  pauze();
  const answered = S.myAnswer !== null, vol = S.screen && !['stil', 'pauze', S.auto && 'stand'].includes(S.screen), k = vol ? 'scherm' + S.screen : [S.phase === 'lead' ? 'cue' : S.phase, /* laden en luisteren: hetzelfde scherm */ S.auto, S.qi, answered, out, S.phase === 'buzzed' && S.buzzed, S.phase === 'reveal' && S.myResult?.points, ['scores', 'podium'].includes(S.phase) && rank()].join();
  clock(); if (k === key) return vers?.(); key = k; vers = null;
  if (S.phase !== 'reveal') stijl(S.era ?? 'nu');
  if (vol) return wait('Kijk op de tv');
  switch (S.phase) {
    case 'lobby': if (S.auto) { wachtkamer(); return vers(); } return wait(p.name + ' doet mee', 'Leg je telefoon klaar en kijk naar de tv. Geef je plaat gerust een zwieper.', h('button.terug', { type: 'button', onclick: () => net.send({ t: 'wissel' }) }, 'Andere kop of foto'));
    case 'opener': return wait('Daar gaan we', 'Kijk naar de tv.');
    case 'bumper': return screen('.mid', h('h1.big', { style: { fontSize: Math.min(92, 520 / Math.max(...S.bumper.titel.split(' ').map(w => w.length))) + 'px' } }, S.bumper.titel), h('p', S.bumper.uitleg));
    case 'stake': return stake();
    case 'cue': case 'lead': return wait('Kijk en luister', S.q.prompt);
    case 'open': return answered ? wait('Staat vast', mine()) : inputs[S.q.type]();
    case 'buzzed': { const b = S.players.find(x => x.id === S.buzzed); return S.buzzed === S.me ? S.auto ? inputs.typed('Typ het maar!', 'Artiest én titel. Allebei goed is 4 punten, anders kost het er 1.') : wait('Zeg het maar!', 'Hardop: artiest én titel.') : wait((b?.name ?? 'Iemand') + ' was sneller', 'Fout antwoord? Dan mag jij weer drukken.'); }
    case 'locked': return wait('Antwoorden dicht', answered ? mine() : S.q.type === 'buzzer' ? '' : 'Je hebt niets ingevuld.');
    case 'reveal': return result();
    case 'weetje': return screen('.mid', h('h2.big', 'Weetje'), h('p', h('b', S.q.answerText)), h('p.weetje', S.q.story));
    case 'scores': return wait('Plek ' + rank(), p.score + (p.score === 1 ? ' punt' : ' punten'));
    case 'podium': wait('En de winnaar is', 'Kijk op de tv.'); { const k = key; gsap.delayedCall(6.6, () => key === k && eind()); } return; // niet eerder dan de tv
  }
}

const net = connect({
  hello: () => token ? { t: 'hello', role: 'player', token } : pw ? { t: 'hello', role: 'player', password: pw } : (askPassword(), null),
  onStatus: ok => { $('#offline').hidden = ok; },
  onMessage: m => {
    if (m.t === 'denied') {
      if (m.why === 'nieuw') { token = null; S = null; last = null; wisselt = false; $('#pauze').hidden = true; $('#pauze').dataset.wat = ''; app.inert = $('#kop').inert = false; localStorage.removeItem(KEY); $('#kop').replaceChildren(); return pw ? net.send({ t: 'hello', role: 'player', password: pw }) : askPassword(); }
      if (['naam', 'bezet', 'kop', 'vol', 'foto'].includes(m.why)) { // antwoord op het aanmelden, nooit op het wachtwoord
        bezig = false;
        if (key === 'naam' && m.why !== 'kop') fout.textContent = WHY[m.why];
        if (!['kop', 'foto'].includes(key)) return;
        if (['naam', 'bezet'].includes(m.why)) return askName(WHY[m.why]);
        if (key === 'foto') { fotoKlaar(); return void (fout.textContent = WHY[m.why]); }
        verversKop(); fout.textContent = WHY[m.why]; return gsap.fromTo(app.lastChild, { x: -12 }, { x: 0, duration: .5, ease: 'elastic.out(1,.2)' }); }
      const old = pw; pw = ''; askPassword(old ? WHY[m.why] : '');
    }
    if (m.t === 'allowed') { info = { ...info, ...m }; if (key !== 'foto') bezig = false; else if (m.kaartje) fotoKlaar(); if (key === '') askTitle(); else if (key === 'kop') verversKop(); else if (!['titel', 'naam', 'foto'].includes(key)) askName(); }
    if (m.t === 'wissel') { info = { ...info, ...m }; if (!wisselt) { wisselt = true; naam = me().name; askKop(); } else if (key === 'foto') fotoKlaar(); else { bezig = false; verversKop(); } }
    if (m.t === 'gewisseld') { wisselt = bezig = false; wegFoto(); $('#kop').replaceChildren(); key = ''; } // de nieuwe stand komt er meteen achteraan
    if (m.t === 'welcome') { token = m.token; localStorage.setItem(KEY, token); if (wisselt) net.send({ t: 'wissel' }); else wegFoto(); history.replaceState(null, '', '/'); navigator.wakeLock?.request('screen').catch(() => {}); }
    if (m.t === 'state') { S = m; render(); }
  },
});
// Scherm aan houden. De gewone manier (wakeLock) werkt alleen via https, en thuis draait de quiz op een http-adres.
// Dan speelt er een leeg filmpje zonder geluid: zolang dat loopt, gaat de telefoon niet op slot. Het mag pas starten bij een tik.
if (!navigator.wakeLock) {
  const film = h('video', { loop: true, title: 'Plaat voor je kop' }); film.setAttribute('playsinline', '');
  fetch('/play/wakker.mp4').then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => { film.src = URL.createObjectURL(b); }).catch(e => console.warn('Scherm aan houden lukt niet', e));
  const start = () => { if (film.src && film.paused && !document.hidden) film.play().catch(() => {}); };
  for (const e of ['touchend', 'click']) addEventListener(e, start, { passive: true }); document.addEventListener('visibilitychange', start);
}
// Toetsenbord open: op een iPhone schuift het over de pagina heen. Maak de pagina dan zo hoog als wat er nog te zien is, zodat beide vakjes en de knop erop passen.
const zicht = window.visualViewport;
zicht?.addEventListener('resize', () => {
  const open = zicht.scale < 1.05 && zicht.height < window.screen.height * .62 && innerWidth < innerHeight * 1.6 && document.activeElement?.tagName === 'INPUT', de = document.documentElement;
  de.classList.toggle('toetsen', open); de.style.setProperty('--zicht', zicht.height + 'px'); if (open) scrollTo(0, 0);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && S) navigator.wakeLock?.request('screen').catch(() => {}); });
