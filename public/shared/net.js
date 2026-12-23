/** Verbinding die zichzelf herstelt. onMessage krijgt elk bericht; hello() levert de aanmelding bij (her)verbinden. */
export function connect({ hello, onMessage, onStatus = () => {} }) {
  let ws, tries = 0, stopped = false;
  const open = () => {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onopen = () => { tries = 0; onStatus(true); const m = hello(); if (m) api.send(m); };
    ws.onmessage = e => onMessage(JSON.parse(e.data));
    ws.onclose = () => { onStatus(false); if (!stopped) setTimeout(open, Math.min(4000, 300 * 2 ** tries++)); };
  };
  const api = { send: m => ws?.readyState === 1 && (ws.send(JSON.stringify(m)), true), stop: () => { stopped = true; ws?.close(); } };
  // telefoon uit de broekzak: meteen opnieuw verbinden
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ws?.readyState > 1 && !stopped) { tries = 0; } });
  open();
  return api;
}
