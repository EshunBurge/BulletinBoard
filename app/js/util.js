// Small helpers shared by every view.

/** Tiny hyperscript: h('button.btn', {onclick}, 'Hi', child) */
export function h(tag, attrs, ...kids) {
  let id, cls = [];
  const m = tag.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
  const name = (m && m[1]) || 'div';
  (m && m[2] || '').replace(/([.#])([\w-]+)/g, (_, k, v) => { if (k === '#') id = v; else cls.push(v); });
  const el = document.createElement(name);
  if (id) el.id = id;
  if (cls.length) el.className = cls.join(' ');
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'value' || k === 'checked' || k === 'selected' || k === 'disabled') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, kids);
  return el;
}
function append(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}
/** replaceChildren that ignores false/null/undefined (so `cond && node` is safe). */
export const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const uid = (p = 'o') => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

export const DAYS = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat'], ['sun', 'Sun']];
export const PARTS = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']];
const DAYKEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function slotOf(date) {
  const hr = date.getHours();
  return { day: DAYKEYS[date.getDay()], part: hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening' };
}

const fmtDay = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const fmtTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
export function whenText(o) {
  if (o.start) {
    const s = new Date(o.start);
    let t = `${fmtDay.format(s)} · ${fmtTime.format(s)}`;
    if (o.end) t += `–${fmtTime.format(new Date(o.end))}`;
    return t;
  }
  if (o.slots && o.slots.length) {
    const days = [...new Set(o.slots.map((s) => s.day))].map((d) => DAYS.find((x) => x[0] === d)[1]);
    return `Flexible · ${days.join(', ')}`;
  }
  return 'Flexible schedule';
}
export function daysUntil(iso) {
  const ms = new Date(iso) - Date.now();
  return Math.ceil(ms / 86400000);
}

export function haversine(a, b) { // miles
  const R = 3958.8, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

// UTF-8 safe base64url for share links
export function pack(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = ''; bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unpack(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
}

export function download(name, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const icsDate = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\;');
export function makeICS(o) {
  const start = o.start ? new Date(o.start) : null;
  if (!start) return null;
  const end = o.end ? new Date(o.end) : new Date(start.getTime() + (o.hours || 2) * 3600000);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bulletin Board//EN', 'BEGIN:VEVENT',
    `UID:${o.id}@bulletin-board`, `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEsc(o.title)}`, `DESCRIPTION:${icsEsc(`${o.org}\n${o.desc || ''}`)}`,
    `LOCATION:${icsEsc(o.remote ? 'Remote' : o.place && (o.place.address || o.place.name))}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Tomorrow', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

export function resizeImage(file, max = 320) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not an image.')); };
    img.src = url;
  });
}

export function toast(msg, kind = '', action) {
  const box = document.getElementById('toasts');
  box.replaceChildren();
  const t = h('div.toast' + (kind ? '.' + kind : ''), h('span', msg),
    action && h('button.toast-action', { type: 'button', onclick: () => { action.fn(); t.remove(); } }, action.label));
  box.append(t);
  const life = action ? 5200 : 2600;
  setTimeout(() => t.classList.add('out'), life);
  setTimeout(() => t.remove(), life + 500);
}
export const haptic = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch { /* ignore */ } };
