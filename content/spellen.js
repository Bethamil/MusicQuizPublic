// Rondes en spellen die de vragenpakketten delen. Een pakket mag ook zijn eigen rondes en spellen opgeven, zoals packs/kerst-2026.js.
// De eerste vraag van een ronde krijgt de titel van de ronde boven de uitleg, een volgend spel in die ronde zijn eigen title.

export const rounds = {
  kijkbuis:  { title: 'Kijkbuis', palette: 'rood' },
  toerental: { title: 'Verkeerd toerental', palette: 'blauw' },
  bodem:     { title: 'Van eigen bodem', palette: 'geel' },
  tijd:      { title: 'Tijdmachine', palette: 'groen' },
  kaarten:   { title: 'Kaart voor kaart', palette: 'roze' },
  leen:      { title: 'Leentjebuur', palette: 'blauw' },
  film:      { title: 'Popcorn', palette: 'rood' },
  kerst:     { title: 'Kerstkraker', palette: 'groen' },
  alles:     { title: 'Alles of niets', palette: 'geel' },
};

export const games = {
  clip:      { title: 'Stomme film', rule: 'Je ziet een clip zonder geluid. Kies het goede antwoord. Goed is 3 punten, de snelste krijgt er 1 extra.' },
  zingdoor:  { title: 'Zing door', rule: 'Het nummer stopt midden in de tekst. Kies hoe het verdergaat. Goed is 3 punten, de snelste krijgt er 1 extra.' },
  traag:     { title: 'Slow motion', rule: 'De plaat draait veel te langzaam. Typ de artiest en de titel. Elk goed antwoord is 2 punten waard.' },
  achteruit: { title: 'Achterstevoren', rule: 'De plaat draait de verkeerde kant op. Wie het eerst drukt, mag het zeggen. Goed is 4 punten, fout kost er 1.',
    ruleZelf: 'De plaat draait de verkeerde kant op. Wie het eerst drukt, typt de artiest én de titel. Allebei goed is 4 punten, anders kost het er 1.' },
  bodem:     { title: 'Van eigen bodem', rule: 'Een vraag over Nederlandse muziek. Goed is 3 punten, de snelste krijgt er 1 extra.' },
  jaar:      { title: 'Welk jaar?', rule: 'Je hoort drie platen uit hetzelfde jaar. Welk jaar was het? Precies goed is 5 punten, dichtbij levert ook punten op.' },
  volgorde:  { title: 'Op volgorde', rule: 'Zet vier platen van oud naar nieuw. Elke plaat op de goede plek is 1 punt. Alles goed? Dan krijg je er 1 extra.' },
  hoes:      { title: 'Wazige hoes', rule: 'Een platenhoes wordt langzaam scherp. Hoe sneller je het goede antwoord kiest, hoe meer punten: van 5 tot 1.' },
  wie:       { title: 'Wie ben ik?', rule: 'Vier kaarten, één artiest. Goed is 4 punten, ook als je er lang over doet. Je hebt maar één kans.' },
  origineel: { title: 'Leentjebuur', rule: 'Je hoort een cover. Van wie is het nummer eigenlijk? Goed is 3 punten, de snelste krijgt er 1 extra.' },
  film:      { title: 'Popcorn', rule: 'Je hoort muziek uit een film of serie. Welke is het? Goed is 3 punten, de snelste krijgt er 1 extra.' },
  kerst:     { title: 'Kerstkraker', rule: 'Een vraag over een kerstplaat. Goed is 3 punten, de snelste krijgt er 1 extra.' },
  inzet:     { title: 'Alles of niets', rule: 'Zet eerst 1, 3 of 5 punten in. Goed? Die krijg je erbij. Fout of geen antwoord? Die ben je kwijt.' },
};
