// Een vragenpakket: één hele quiz. Elk bestand in deze map is een pakket dat je in de wachtkamer op /host kiest.
// Eén object per vraag; de volgorde hier is de volgorde op tv. Geef elke vraag een eigen id.
// Alleen de quizmaster (/host) ziet 'story' en het antwoord vóór de onthulling. Zonder quizmaster is 'story' het weetje dat na het antwoord
// op de tv en de telefoons komt: schrijf er dus geen aanwijzingen voor de quizmaster in.
//
// media / reveal:
//   { yt: 'videoId', start, end, muted }   stuk van een YouTube-clip (seconden)
//                                          zet er bij reveal altijd een track bij: die neemt het over als YouTube uitvalt
//   { track: 123, rate, reverse }          fragment van 30 s via Apple (trackId uit iTunes)
//   { track: 123, song: 'videoId', at: 20 } heel nummer zonder beeld, vanaf seconde 20; track is de reserve
//   { tracks: [..], each: 8 }              meerdere fragmenten achter elkaar
// jaar: bepaalt de vormgeving (jaren 50, 60, 70, 80, 90, 00, 10, 20; zonder jaar het gezicht van de show zelf).
//   Verklapt het decennium iets? Gebruik dan alleen jaarNa: tot de onthulling blijft het beeld neutraal en daarna slaat het om.
// game: welk spel het is (zie games hieronder); daar komt de uitleg op tv vandaan.
// accept: goede antwoorden bij typen. Ook nodig bij buzzer: zonder quizmaster typt wie drukt het antwoord.
// ruleZelf (bij games): andere uitleg voor een quiz zonder quizmaster.
// lead: seconden die eerst spelen voordat de antwoorden opengaan.

export const name = 'Testvragen'; // zo heet het pakket op de afstandsbediening
export const title = 'Plaat voor je kop';
export const subtitle = 'De grote kerst-muziekquiz';
export const genres = 'alle';   // of een lijst, bv. ['metal', 'nu metal']; staat bij het kiezen van een pakket
export const decennia = 'alle'; // of een lijst, bv. ['80', '90']

export const rounds = {
  kijkbuis:  { title: 'Kijkbuis', palette: 'rood' },
  toerental: { title: 'Verkeerd toerental', palette: 'blauw' },
  tijd:      { title: 'Tijdmachine', palette: 'groen' },
  kaarten:   { title: 'Kaart voor kaart', palette: 'roze' },
  alles:     { title: 'Alles of niets', palette: 'geel' },
};

// Elk spel met zijn uitleg. Zodra er een ander spel begint, legt de tv het eerst uit.
// Het eerste spel van een ronde krijgt de naam van de ronde boven de uitleg, de volgende hun eigen title.
export const games = {
  clip:     { title: 'Stomme film', rule: 'Je ziet een clip zonder geluid. Welk nummer is dit? Goed is 3 punten, de snelste krijgt er 1 extra.' },
  zingdoor: { title: 'Zing door', rule: 'Het nummer stopt midden in de tekst. Kies hoe het verdergaat. Goed is 3 punten, de snelste krijgt er 1 extra.' },
  traag:    { title: 'Slow motion', rule: 'De plaat draait veel te langzaam. Typ de artiest en de titel. Elk goed antwoord is 2 punten waard.' },
  achteruit: { title: 'Achterstevoren', rule: 'De plaat draait de verkeerde kant op. Wie het eerst drukt, mag het zeggen. Goed is 4 punten, fout kost er 1.',
    ruleZelf: 'De plaat draait de verkeerde kant op. Wie het eerst drukt, typt de artiest én de titel. Allebei goed is 4 punten, anders kost het er 1.' },
  jaar:     { title: 'Welk jaar?', rule: 'Je hoort drie platen uit hetzelfde jaar. Welk jaar was het? Precies goed is 5 punten, dichtbij levert ook punten op.' },
  volgorde: { title: 'Op volgorde', rule: 'Zet vier platen van oud naar nieuw. Elke plaat op de goede plek is 1 punt. Alles goed? Dan krijg je er 1 extra.' },
  hoes:     { title: 'Wazige hoes', rule: 'Een platenhoes wordt langzaam scherp. Hoe sneller je het goede antwoord kiest, hoe meer punten: van 5 tot 1.' },
  wie:      { title: 'Wie ben ik?', rule: 'Vier kaarten, één artiest. Goed is 4 punten, ook als je er lang over doet. Je hebt maar één kans.' },
  inzet:    { title: 'Alles of niets', rule: 'Zet eerst 1, 3 of 5 punten in. Goed? Die krijg je erbij. Fout of geen antwoord? Die ben je kwijt.' },
};

export const questions = [
  {
    id: 'q-stofzuiger', round: 'kijkbuis', game: 'clip', type: 'choice', seconds: 30, jaar: 1984, lead: 9,
    prompt: 'Het geluid is stuk. Welk nummer van Queen hoort bij deze clip?',
    options: ['Radio Ga Ga', 'I Want to Break Free', 'A Kind of Magic', 'I Want It All'], answer: 1,
    media: { yt: 'f4Mc-NYPHaQ', start: 28, end: 72, muted: true },
    reveal: { yt: 'f4Mc-NYPHaQ', start: 44, end: 75, track: 6781077477 },
    answerText: 'Queen, I Want to Break Free',
    story: 'De clip uit 1984 is een parodie op de Britse soap Coronation Street. In Engeland lachten ze zich krom, maar in Amerika snapte men de travestie niet en werd de clip nauwelijks gedraaid.',
  },
  {
    id: 'q-chopsuey', round: 'kijkbuis', game: 'zingdoor', type: 'choice', seconds: 23, jaar: 2001, lead: 9.4, curtain: true,
    prompt: 'Zing door waar de muziek stopt. Wat komt er na “Wake up”?',
    options: ['Grab a coffee and a little breakfast', 'Grab a blanket, go back to bed', 'Grab a brush and put a little make-up', 'Grab your keys, they’re on the table'], answer: 2,
    media: { yt: 'CSvFpBOe8eY', start: 36.2, end: 45.55 },
    reveal: { yt: 'CSvFpBOe8eY', start: 43.5, end: 72, track: 1744586021 },
    answerText: 'System of a Down, Chop Suey!',
    story: 'De werktitel was “Suicide”; de band koos een andere naam zodat radiostations het zouden draaien. De single kwam uit in augustus 2001.',
  },
  {
    id: 'q-venga', round: 'toerental', game: 'traag', type: 'typed', seconds: 60, jaar: 1999, lead: 0,
    prompt: 'Deze plaat draait veel te langzaam. Wie zijn dit, en hoe heet het nummer?',
    accept: { artist: ['Vengaboys', 'Venga Boys'], title: ['Boom, Boom, Boom, Boom!!', 'Boom Boom Boom', 'Boom boom boom boom I want you in my room'] },
    media: { track: 1631127222, rate: 0.62 },
    reveal: { yt: 'llyiQ4I-mcQ', start: 30, end: 58, track: 1631127222 },
    answerText: 'Vengaboys, Boom, Boom, Boom, Boom!!',
    story: 'Nederlands exportproduct: in de zomer van 1999 stond dit op nummer 1 in Engeland.',
  },
  {
    id: 'q-countdown', round: 'toerental', game: 'achteruit', type: 'buzzer', seconds: 60, jaar: 1986, lead: 0, points: 4,
    prompt: 'Deze plaat draait achterstevoren. Druk als je artiest én titel weet!',
    media: { track: 196480329, reverse: true },
    reveal: { yt: '9jK-NcRmVcw', start: 12, end: 42, track: 196480329 },
    accept: { artist: ['Europe'], title: ['The Final Countdown'] },
    answerText: 'Europe, The Final Countdown',
    story: 'Het toetsenriedeltje lag al jaren op de plank bij zanger Joey Tempest voordat het in 1986 een wereldhit werd.',
  },
  {
    id: 'q-1991', round: 'tijd', game: 'jaar', type: 'year', seconds: 53, lead: 0, min: 1960, max: 2025,
    prompt: 'Drie platen uit hetzelfde jaar. Welk jaar?', answer: 1991,
    media: { tracks: [1590539083, 1442996689, 1440783625], each: 10 },
    reveal: { yt: 'hTWKbfoikeg', start: 6, end: 36, track: 1440783625 },
    answerText: '1991: Roxette, R.E.M. en Nirvana',
    story: 'Je hoorde Roxette met Joyride, R.E.M. met Losing My Religion en Nirvana met Smells Like Teen Spirit.',
  },
  {
    id: 'q-volgorde', round: 'tijd', game: 'volgorde', type: 'order', seconds: 68, lead: 0,
    prompt: 'Zet deze klassiekers op volgorde, van oud naar nieuw.',
    items: [ // hier al in de goede volgorde; spelers krijgen ze gehusseld
      { label: 'Hotel California', sub: 'Eagles', year: 1976 },
      { label: 'Purple Rain', sub: 'Prince', year: 1984 },
      { label: 'Zombie', sub: 'The Cranberries', year: 1994 },
      { label: 'Fix You', sub: 'Coldplay', year: 2005 },
    ],
    shuffle: [2, 0, 3, 1], // zo staan ze in beeld; media.tracks staat in dezelfde volgorde
    media: { tracks: [1440735264, 635770202, 1123076826, 1746833484], each: 9 },
    reveal: { track: 1746833484, song: 'uW1UIDYmYyI' },
    answerText: '1976, 1984, 1994, 2005',  },
  {
    id: 'q-hoes', round: 'kaarten', game: 'hoes', type: 'cover', seconds: 38, jaarNa: 1985, lead: 0,
    prompt: 'Welke hoes komt hier langzaam in beeld?',
    options: ['Wish You Were Here, Pink Floyd', 'The Joshua Tree, U2', 'Brothers in Arms, Dire Straits', 'Born in the U.S.A., Bruce Springsteen'], answer: 2,
    media: { art: 1565392081 },
    reveal: { track: 1565392081, song: 'jhdFe3evXpk', at: 20 },
    answerText: 'Brothers in Arms, Dire Straits',
    story: 'De gitaar op de hoes is Mark Knopflers eigen National uit 1937. Het album uit 1985 was een van de eerste die massaal op cd werden verkocht.',
  },
  {
    id: 'q-anouk', round: 'kaarten', game: 'wie', type: 'memory', seconds: 72, jaarNa: 1997, lead: 0,
    prompt: 'Vier kaarten, één artiest. Wie zoeken we?',
    accept: { artist: ['Anouk', 'Anouk Teeuwe'] },
    cards: [
      { icon: 'ooievaar', text: 'Den Haag' },
      { icon: 'ster', text: 'Malmö, 2013' },
      { icon: 'vogel', text: 'Vogels' },
      { icon: 'ring', text: 'Niemands vrouw' },
    ],
    media: { bed: true },
    reveal: { yt: '3RaHTDNude4', start: 28, end: 58, track: 723475906 },
    answerText: 'Anouk',
    story: 'Geboren in Den Haag. Met Birds werd ze negende op het Songfestival van 2013 in Malmö, de eerste Nederlandse finaleplek in jaren. Nobody’s Wife was in 1997 haar doorbraak.',
  },
  {
    id: 'q-origineel', round: 'alles', game: 'inzet', type: 'choice', seconds: 30, jaar: 2003, jaarNa: 1971, lead: 12, stake: 'Covers',
    prompt: 'Limp Bizkit had hier in 2003 een hit mee. Van wie is het origineel?',
    options: ['Led Zeppelin', 'The Rolling Stones', 'The Kinks', 'The Who'], answer: 3,
    media: { yt: 'Tr8uesBowS4', start: 40, end: 86, track: 1464793974 },
    reveal: { yt: 'pCMgdq7MQGQ', start: 8, end: 38, track: 1440850517 },
    answerText: 'The Who, Behind Blue Eyes',
    story: 'De actrice in de clip is Halle Berry. Het nummer staat op de soundtrack van de film Gothika.',
  },
  {
    id: 'q-nummer1', round: 'alles', game: 'inzet', type: 'choice', seconds: 38, jaarNa: 1971, lead: 3, stake: 'De lijst der lijsten',
    prompt: 'Welke plaat stond t/m 2025 nog nooit op 1 in de Top 2000?',
    options: ['Avond, Boudewijn de Groot', 'Stairway to Heaven, Led Zeppelin', 'Roller Coaster, Danny Vera', 'Hotel California, Eagles'], answer: 1,
    media: { bed: true },
    reveal: { track: 580708180, song: 'QkF3oxziUI4' },
    answerText: 'Stairway to Heaven, Led Zeppelin',
    story: 'Avond won in 2005, Hotel California in 2010 en 2014, Imagine in 2015 en Roller Coaster in 2020. Alle andere jaren was het Bohemian Rhapsody.',
  },
];
