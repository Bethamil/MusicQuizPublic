// Alleen in de demo: elk decennium met een voorbeeldvraag, op tv en telefoon naast elkaar.
const VB = {
  50: ['Wie zingt deze rock-’n-roll?', ['Chuck Berry', 'Elvis Presley', 'Little Richard', 'Buddy Holly'], 1, 'Elvis Presley, Jailhouse Rock', 1957],
  60: ['Welk nummer van The Beatles is dit?', ['Let It Be', 'Yesterday', 'Hey Jude', 'Penny Lane'], 2, 'The Beatles, Hey Jude', 1968],
  70: ['Wie zong dit eerst?', ['Fleetwood Mac', 'Eagles', 'ABBA', 'Golden Earring'], 3, 'Golden Earring, Radar Love', 1973],
  80: ['Welke band hoor je?', ['Doe Maar', 'Het Goede Doel', 'Toontje Lager', 'Klein Orkest'], 0, 'Doe Maar, Pa', 1983],
  90: ['Van wie is deze klassieker?', ['Pearl Jam', 'Nirvana', 'Soundgarden', 'Bush'], 1, 'Nirvana, Come as You Are', 1991],
  '00': ['Welke band hoor je?', ['Sum 41', 'Green Day', 'Blink-182', 'The Offspring'], 1, 'Green Day, American Idiot', 2004],
  10: ['Wie draait hier?', ['Avicii', 'Hardwell', 'Martin Garrix', 'Tiësto'], 2, 'Martin Garrix, Animals', 2013],
  20: ['Wie hoor je hier?', ['Billie Eilish', 'Dua Lipa', 'Harry Styles', 'Olivia Rodrigo'], 1, 'Dua Lipa, Levitating', 2020],
  nu: ['Welk instrument hoor je?', ['Hammondorgel', 'Mellotron', 'Klavecimbel', 'Accordeon'], 0, 'Een hammondorgel'],
};
const p = new URLSearchParams(location.search), deel = p.get('deel'), era = p.get('era') in VB ? p.get('era') : '60', goed = p.get('goed') === '1';
const css = href => new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = ok; document.head.append(l); });
const [vraag, opties, juist, antwoord, jaar] = VB[era], b = document.body, KL = ['var(--a)', 'var(--b)', 'var(--c)', 'var(--d)'];
const plaat = '<div class="plaat aan"><div class="draai"><div class="groef"></div><div class="label"></div></div><div class="glans"></div></div>';
const knop = (tag, cls) => opties.map((o, i) => `<${tag} class="${cls} vlak ${goed ? (i === juist ? 'goed' : 'af') : ''}" style="--h:${KL[i]}"><div class="bol">${'ABCD'[i]}</div><span>${o}</span></${tag}>`).join('');
if (deel === 'tv') {
  await css('/tv/tv.css'); b.className = 'era-' + era;
  b.insertAdjacentHTML('afterbegin', `<canvas id="bg"></canvas><div id="stage"><div id="scene"><div class="qr"><h2 class="prompt big">${vraag}</h2><div class="opts">${knop('div', 'opt')}</div></div>${goed ? `<div class="uitslag"><span>${antwoord}</span>${jaar ? `<b class="jaar big vlak acc">${jaar}</b>` : ''}</div>` : ''}</div><div id="deck" style="visibility:visible;transform:translate(200px,80px)">${plaat}</div></div>`);
  const maat = () => { const s = Math.min(innerWidth / 1920, innerHeight / 1080); document.querySelector('#stage').style.transform = `scale(${s}) translate(-50%,-50%)`; }; addEventListener('resize', maat); maat();
  const bg = await import('/tv/bg.js'); bg.theme(era, 'rood', .4); bg.centre(.302, .574);
} else if (deel === 'tel') {
  await css('/play/play.css'); b.className = 'era-' + era + (goed ? ' raak' : '');
  b.insertAdjacentHTML('afterbegin', `<header id="kop"><span>Truus</span><b>12</b></header><main id="app"><div class="sc ${goed ? 'mid' : ''}">${goed ? '<div class="pnt">+4</div><h2 class="big">Plaat herkend!</h2><p>Het antwoord: ' + antwoord + '</p>' : `<h2 class="big">${vraag}</h2><div class="keus">${knop('button', '')}</div>`}</div></main>`);
} else {
  await css('/demo/stijl.css');
  let e = location.hash.slice(1) in VB ? location.hash.slice(1) : '60', g = false;
  const toon = () => {
    b.innerHTML = `<div class="tv"><iframe title="Tv" src="/stijl?deel=tv&era=${e}&goed=${+g}"></iframe></div><iframe class="tel" title="Telefoon" src="/stijl?deel=tel&era=${e}&goed=${+g}"></iframe>
      <nav>${['50', '60', '70', '80', '90', '00', '10', '20', 'nu'].map(x => `<button data-e="${x}" aria-pressed="${x === e}">${x === 'nu' ? 'Neutraal' : 'Jaren ' + x}</button>`).join('')}<button class="r" aria-pressed="${g}">${g ? 'Toon de vraag' : 'Toon het antwoord'}</button></nav>`;
    b.querySelectorAll('[data-e]').forEach(k => { k.onclick = () => { e = k.dataset.e; history.replaceState(null, '', '#' + e); toon(); }; }); b.querySelector('.r').onclick = () => { g = !g; toon(); };
  };
  toon();
}
