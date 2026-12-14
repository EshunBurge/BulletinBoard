// Day-before reminders. Without a server these can only fire while the app is open.
import * as store from './store.js';

export async function enableReminders() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

export function checkReminders() {
  const s = store.get();
  if (!s.session || !s.settings.remind || !('Notification' in window) || Notification.permission !== 'granted') return;
  const now = Date.now();
  for (const [id, pin] of Object.entries(store.myBoard())) {
    if (!['going', 'applied'].includes(pin.status)) continue;
    const o = store.findOpp(id); if (!o || !o.start) continue;
    const t = new Date(o.start).getTime();
    if (t < now || t - now > 26 * 3600000 || s.notified[id + ':' + o.start]) continue;
    const title = `Tomorrow: ${o.title}`;
    const opts = { body: `${o.org} · ${new Date(o.start).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`, icon: 'icons/icon-192.png', tag: id };
    navigator.serviceWorker?.ready.then((r) => r.showNotification(title, opts)).catch(() => new Notification(title, opts));
    s.notified[id + ':' + o.start] = now; store.save();
  }
}
