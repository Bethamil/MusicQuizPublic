# Spellen: vaste waarden en valkuilen

De tijden hieronder zijn afgestemd op het spel; wijk er alleen met een reden van af. Uitleg van alle velden staat bovenaan `content/packs/kerst-2026.js`.

| game | type | seconds | lead | media |
|---|---|---|---|---|
| clip | choice | 30 | 9 | `{ yt, start, end, muted: true }`, 44 s |
| zingdoor | choice | 25 | lengte van het fragment | `{ yt, start, end }` + `curtain: true` |
| traag | typed | 60 | 0 | `{ track, rate: 0.62 }` |
| achteruit | buzzer | 60 | 0 | `{ track, reverse: true }` + `points: 4` |
| bodem, origineel, film, kerst | choice | 28 | 7 (of 3 bij bed) | `{ track }` of `{ bed: true }` |
| jaar | year | 53 | 0 | `{ tracks: [3x], each: 10 }`, `min: 1950, max: 2025` |
| volgorde | order | 68 | 0 | `{ tracks: [4x], each: 9 }` |
| hoes | cover | 38 | 0 | `{ art }` |
| wie | memory | 72 | 0 | `{ bed: true }` |
| inzet | choice | 32 | 3 (of 7 bij track) | `{ bed: true }` of `{ track }` + `stake: 'Onderwerp'` |

`bed: true` is neutrale achtergrondmuziek van het spel zelf.

## Onthulling

Speel ongeveer 30 seconden, liefst het refrein:
- met clip: `{ yt, start, end, track }`
- zonder goede clip: `{ track, song: 'youtubeId', at: 20 }`

Zet altijd een `track` erbij; die neemt het over als YouTube uitvalt.

## Per spel

**clip**: beschrijf iets opvallends uit de clip en vraag naar het nummer, met vier nummers van dezelfde artiest. Beschrijf alleen wat je in een bron bevestigd hebt. Kies een stuk zonder titel in beeld.

**zingdoor**: het fragment stopt vlak voor de gevraagde regel. Zoek de tijden met `zoek.mjs tekst`. Die horen bij de albumversie; een clip heeft vaak een intro, dus de tijden kunnen verschoven zijn. Reken het verschil uit of laat het beluisteren. `lead` is `end - start`. De `reveal` begint ongeveer 3 seconden vóór `end`, zodat iedereen de regel hoort vallen. De foute regels passen in ritme en rijm. Zet het deel dat al klinkt in de vraag.

**traag**: kies iets met een herkenbare stem of riff. Het fragment is wat Apple kiest, meestal het refrein.

**achteruit**: kies een nummer met een sterk geluid of ritme; tekst is niet te verstaan. Een buzzer heeft `accept.artist` én `accept.title` nodig.

**bodem**: Nederlandse muziek, van volkszanger tot dance en metal. Wissel het soort vraag af: plaats, tekst, record, samenwerking.

**jaar**: drie nummers uit precies hetzelfde jaar, verschillend van genre. `answerText` is `'1983: A, B en C'`, `story` noemt artiest en titel van elk. Geef geen `jaar` op, dat zou het antwoord verklappen.

**volgorde**: vier platen met minstens 5 jaar ertussen. `items` staat in de goede volgorde, `shuffle` geeft de volgorde in beeld, en `media.tracks` volgt `shuffle`:

```js
items: [A1958, B1965, C1979, D1983], shuffle: [3, 1, 0, 2],
media: { tracks: [trackD, trackB, trackA, trackC], each: 9 },
```

Dit gaat makkelijk mis; `controle.mjs` vergelijkt de titels bij Apple. Geen `jaar` opgeven.

**hoes**: `art` is het track-id van een nummer op dat album; de hoes komt van Apple. Controleer dat het de originele albumhoes is, geen verzamelaar of jubileumuitgave (`zoek.mjs track` geeft album en link naar de hoes; bekijk hem). Opties zijn `'Album, Artiest'` uit dezelfde tijd en stijl. Gebruik `jaarNa`. Kies geen hoes met seksueel beeld.

**wie**: vier kaarten van moeilijk naar makkelijk; ze gaan een voor een open. Elke kaart heeft een `icon` en hooguit een paar woorden. De eerste mag niet meteen alles verklappen, bij de vierde moet de helft het weten. Samen passen ze maar op één artiest. Leg in `story` de kaarten uit. Kies een icoon dat bestaat in `public/tv/icons.js` (`grep -oE '^  [a-z]+:' public/tv/icons.js`). Gebruik `jaarNa`.

**origineel**: cover en origineel staan allebei in de Top 2000. Zulke paren zijn schaars, dus zoek ze als eerste; vind je er te weinig, maak de ronde dan korter. Laat de cover horen, vraag naar de eerste artiest of de schrijver, en wees daar precies in. Let op bekende versies die zelf ook covers zijn. `jaar` is van de cover, `jaarNa` van het origineel. De onthulling speelt het origineel.

**film**: film of serie, met een nummer uit de Top 2000; filmmuziek zonder notering valt dus af. Zingt het nummer de titel, gebruik dan `bed`.

**kerst**: het verhaal achter een kerstplaat uit de Top 2000. Dat zijn er maar een paar, en de meeste zijn al gebruikt.

**inzet**: `stake` is het onderwerp dat spelers zien voordat ze inzetten. Kort en eerlijk, zonder het antwoord te verklappen. De vragen mogen iets moeilijker zijn, maar er moet iets te beredeneren vallen.
