// My Board: pinned opportunities by status, plus a service-hours log.
import { h, toast, whenText, download, daysUntil, fill, haptic } from './util.js';
import * as store from './store.js';
import { icon, typeLabel, statusLabel, empty } from './ui.js';

const ORDER = store.STATUSES.map((s) => s[0]);

let mode = 'board';
const MONTH = new Intl.DateTimeFormat(undefined, { month: 'short' }), WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: 'long' });

function moveTo(id, to) {
  const pin = store.myBoard()[id]; if (!pin || pin.status === to) return false;
  const o = store.findOpp(id);
  store.updatePin(id, { status: to, ...(to === 'done' && !pin.hours ? { hours: o?.hours || 0 } : {}) });
  haptic(); return true;
}

export function boardView() {
  const root = h('section.page.board');
  const draw = () => {
    const pins = Object.entries(store.myBoard()).map(([id, pin]) => ({ id, pin, o: store.findOpp(id) }));
    const hours = pins.filter((x) => x.pin.status === 'done').reduce((t, x) => t + (+x.pin.hours || 0), 0);
    const upcoming = pins.filter((x) => x.o?.start && ['going', 'applied'].includes(x.pin.status) && new Date(x.o.start) > Date.now())
      .sort((a, b) => new Date(a.o.start) - new Date(b.o.start));
    const next = upcoming[0];
    fill(root,
      h('div.pagehead.row.between', h('div', h('h1', 'My Board'), h('p.muted', 'Everything you’ve pinned, from saved to done.')),
        pins.length > 0 && h('div.seg.compact', { role: 'radiogroup', 'aria-label': 'View' }, [['board', 'Board'], ['agenda', 'Agenda']].map(([v, l]) => h('button' + (mode === v ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': mode === v ? 'true' : 'false', onclick: () => { mode = v; draw(); } }, l)))),
      h('div.stats', stat(pins.length, 'Pinned'), stat(upcoming.length, 'Coming up'), stat(+hours.toFixed(1), 'Hours served')),
      next && h('a.nextup', { href: `#/opp/${next.id}` }, h('span.badge.soon', daysUntil(next.o.start) <= 0 ? 'Today' : daysUntil(next.o.start) === 1 ? 'Tomorrow' : `In ${daysUntil(next.o.start)} days`),
        h('strong', next.o.title), h('span', whenText(next.o))),
      !pins.length ? empty('Your board is empty', 'Pin opportunities from Discover and they’ll show up here, so you can track them from saved to done.', h('a.btn.primary', { href: '#/discover' }, 'Find opportunities'))
        : mode === 'agenda' ? agenda(pins) : h('div.columns', store.STATUSES.map(([st, label]) => column(st, label, pins, draw))),
      mode === 'board' && pins.length > 0 && h('p.hint.center', 'Tip: on a computer you can drag cards between columns.'),
      hoursLog(pins));
  };
  draw();
  return root;
}
const stat = (n, l) => h('div.stat', h('strong', String(n)), h('span', l));

function column(st, label, pins, redraw) {
  const items = pins.filter((x) => x.pin.status === st).sort((a, b) => (a.o?.start ? +new Date(a.o.start) : Infinity) - (b.o?.start ? +new Date(b.o.start) : Infinity) || b.pin.updated - a.pin.updated);
  const col = h('section.col.s-' + st, { 'aria-label': label,
    ondragover: (e) => { e.preventDefault(); col.classList.add('over'); },
    ondragleave: (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove('over'); },
    ondrop: (e) => { e.preventDefault(); col.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); if (moveTo(id, st)) redraw(); } },
    h('h2', label, h('span.n', String(items.length))),
    items.length ? items.map((x) => pinCard(x, st, redraw)) : h('p.colempty', st === 'saved' ? 'Pin things from Discover.' : 'Drop a card here.'));
  return col;
}

function pinCard({ id, pin, o }, st, redraw) {
  if (!o) return h('article.pincard', h('p', 'This listing was removed.'), h('button.btn.link.sm', { type: 'button', onclick: () => { store.unpin(id); redraw(); } }, 'Remove'));
  const i = ORDER.indexOf(st);
  const card = h('article.pincard', { draggable: 'true',
    ondragstart: (e) => { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; card.classList.add('dragging'); },
    ondragend: () => card.classList.remove('dragging') },
    h('a', { href: `#/opp/${id}`, draggable: 'false' }, h('span.badge.t-' + o.type, typeLabel(o.type)), h('h3', o.title), h('p.org', o.org.replace('Sample · ', '')), h('p.small', icon('clock'), whenText(o)),
      st === 'done' && h('p.small.hrs', `${+pin.hours || 0} hours logged`)),
    h('div.move', i > 0 ? h('button.iconbtn.plain', { type: 'button', 'aria-label': `Move to ${statusLabel(ORDER[i - 1])}`, title: `Move to ${statusLabel(ORDER[i - 1])}`, onclick: () => { moveTo(id, ORDER[i - 1]); redraw(); } }, icon('back')) : h('span'),
      i < ORDER.length - 1 ? h('button.btn.ghost.sm', { type: 'button', onclick: () => { moveTo(id, ORDER[i + 1]); redraw(); } }, `Mark ${statusLabel(ORDER[i + 1]).toLowerCase()}`, icon('chevron')) : h('span')));
  return card;
}

function agenda(pins) {
  const live = pins.filter((x) => x.o && x.pin.status !== 'done');
  const dated = live.filter((x) => x.o.start && new Date(x.o.end || x.o.start) > Date.now()).sort((a, b) => new Date(a.o.start) - new Date(b.o.start));
  const flex = live.filter((x) => !x.o.start);
  const days = [];
  dated.forEach((x) => { const d = new Date(x.o.start); const key = d.toDateString(); let g = days.find((t) => t.key === key); if (!g) days.push((g = { key, d, items: [] })); g.items.push(x); });
  const row = (x) => h('a.agrow', { href: `#/opp/${x.id}` }, h('div', h('strong', x.o.title), h('span.org', x.o.org.replace('Sample · ', '')), h('span.small', x.o.start ? whenText(x.o) : 'Any time')), h('span.badge.s-' + x.pin.status, statusLabel(x.pin.status)));
  if (!days.length && !flex.length) return empty('Nothing scheduled', 'Pin something with a date and it will show up here in order.', h('a.btn.primary', { href: '#/discover' }, 'Find opportunities'));
  return h('div.agenda', days.map((g) => h('section.agday', h('div.agdate', h('span.am', MONTH.format(g.d)), h('strong', String(g.d.getDate())), h('span.aw', WEEKDAY.format(g.d))), h('div.aglist', g.items.map(row)))),
    flex.length > 0 && h('section.agday', h('div.agdate.flex', h('span.am', 'Any'), h('strong', '∞'), h('span.aw', 'time')), h('div.aglist', flex.map(row))));
}

function hoursLog(pins) {
  const done = pins.filter((x) => x.pin.status === 'done' && x.o);
  if (!done.length) return null;
  const total = done.reduce((t, x) => t + (+x.pin.hours || 0), 0);
  const csv = () => {
    const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const rows = [['Date', 'Organization', 'Activity', 'Hours', 'Notes'], ...done.map((x) => [x.o.start ? new Date(x.o.start).toLocaleDateString() : new Date(x.pin.updated).toLocaleDateString(), x.o.org, x.o.title, x.pin.hours, x.pin.note]), ['', '', 'Total', total, '']];
    download('service-hours.csv', rows.map((r) => r.map(q).join(',')).join('\n'), 'text/csv');
  };
  return h('section.hourslog', h('div.row.between', h('h2', 'Service hours log'), h('button.btn.ghost.sm', { type: 'button', onclick: csv }, icon('download'), 'Download CSV')),
    h('div.tablewrap', h('table.log', h('thead', h('tr', ['Activity', 'Organization', 'Hours'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', done.map((x) => h('tr', h('td', h('a', { href: `#/opp/${x.id}` }, x.o.title)), h('td', x.o.org), h('td.num', String(+x.pin.hours || 0))))),
      h('tfoot', h('tr', h('th', { colspan: 2, scope: 'row' }, 'Total'), h('td.num', String(+total.toFixed(1))))))),
    h('p.hint', 'Hours are self-reported. Ask the organization to sign off if a school or scholarship requires verification.'));
}
