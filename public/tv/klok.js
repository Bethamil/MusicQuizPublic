// Klok voor GSAP. GSAP telt zelf in hele milliseconden (Date.now) en dan is de ene stap 7 ms en de volgende 11: alles schokt licht, ook op 120 beelden per seconde.
// Deze klok volgt de beelden van het scherm en strijkt de ruis daarin glad. Laad hem vlak vóór gsap; klok-uit.js zet Date.now daarna terug.
(() => {
  const echt = Date.now, basis = echt(), nu = () => document.timeline.currentTime ?? performance.now();
  const recent = []; // de laatste tijden tussen twee beelden
  let ruw = nu(), uit = ruw, stap = 0, eerste = true; // stap = gemeten duur van één beeld
  Date.now = () => {
    const t = nu(), d = t - ruw; if (d <= 0) return basis + uit; ruw = t;
    if (eerste || d > 100) { eerste = false; uit = Math.max(uit, t); return basis + uit; } // van laden tot het eerste beeld, of na een lange stilstand: gewoon bijspringen
    recent.push(d); if (recent.length > 15) recent.shift();
    if (recent.length < 9) { uit = Math.max(uit, t); return basis + uit; } // nog te weinig gemeten om glad te strijken
    const mid = [...recent].sort((a, b) => a - b)[recent.length >> 1];
    if (Math.abs(stap - mid) > mid * .25) stap = mid; // begin, of het scherm wisselt van snelheid
    const n = Math.max(1, Math.round(d / stap)); stap += (d / n - stap) * .05; // n > 1: er viel een beeld uit
    const v = uit + n * stap; uit = Math.max(uit, v + (t - v) * .06); // langzaam bijsturen, nooit terug
    return basis + uit;
  };
  window.klokUit = () => { Date.now = echt; delete window.klokUit; };
})();
