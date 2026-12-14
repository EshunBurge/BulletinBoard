// Discover feed, opportunity detail, and share-link import.
import { h, toast, whenText, isEmail, pack, unpack, makeICS, download, daysUntil, fill, debounce, haptic } from './util.js';
import * as store from './store.js';
import { TYPES } from './data.js';
import { ranker, learnAffinity, isPast, deadlinePassed, oppSlots } from './match.js';
import { icon, oppCard, ring, typeLabel, statusLabel, empty, backLink, confirmDialog, chips, breakdown, setPinned } from './ui.js';
import { cleanOpp } from './views-post.js';

const filters = { q: '', types: [], quick: [], sort: 'best', within: true };
const QUICK = [['week', 'This week'], ['weekend', 'Weekends'], ['remote', 'Remote'], ['short', 'Under 2 hrs']];
function makeRanker(p) {
  const all = store.allOpportunities();
  return ranker(p, all, { affinity: learnAffinity(store.myBoard(), store.dismissedIds(), store.findOpp) });
}
const quickTest = {
  week: (o) => o.start && daysUntil(o.start) >= 0 && daysUntil(o.start) <= 7,
  weekend: (o) => oppSlots(o).some((s) => s.day === 'sat' || s.day === 'sun'),
  remote: (o) => o.remote,
  short: (o) => o.hours != null && o.hours <= 2,
};

export function discoverView() {
  const p = store.profile();
  const board = store.myBoard();
  const R = makeRanker(p);
  const list = h('div.cards', { 'aria-live': 'polite' });
  const count = h('p.count');
  const draw = (animate = true) => {
    const q = filters.q.trim().toLowerCase();
    let items = store.allOpportunities()
      .filter((o) => board[o.id] || !(isPast(o) || deadlinePassed(o)))
      .map((o) => ({ o, m: R.score(o) }))
      .filter(({ o }) => !filters.types.length || filters.types.includes(o.type))
      .filter(({ o }) => filters.quick.every((k) => quickTest[k](o)))
      .filter(({ o }) => !q || [o.title, o.org, o.desc, ...(o.interests || []), ...(o.careers || [])].join(' ').toLowerCase().includes(q))
      .filter(({ m }) => !filters.within || m.within);
    const startOf = (o) => (o.start ? new Date(o.start).getTime() : Infinity);
    if (filters.sort === 'best') items = R.diversify(items);
    else if (filters.sort === 'soon') items.sort((a, b) => startOf(a.o) - startOf(b.o) || b.m.score - a.m.score);
    else items.sort((a, b) => (a.m.miles ?? (a.o.remote ? 9998 : 9999)) - (b.m.miles ?? (b.o.remote ? 9998 : 9999)));
    count.textContent = `${items.length} ${items.length === 1 ? 'opportunity' : 'opportunities'}`;
    list.classList.toggle('animate', animate);
    list.replaceChildren(...(items.length ? items.map(({ o, m }, n) => oppCard(o, m, !!board[o.id], {
      href: `#/opp/${o.id}`, n,
      onPin: (btn) => {
        if (board[o.id]) { const prev = { ...board[o.id] }; store.unpin(o.id); setPinned(btn, false); toast('Unpinned.', '', { label: 'Undo', fn: () => { store.restorePin(o.id, prev); setPinned(btn, true); } }); }
        else { store.pin(o.id); setPinned(btn, true); haptic(); toast('Pinned to your board.'); }
      },
    })) : [empty('Nothing matches yet', 'Try a wider distance, clear a filter, or post one yourself.',
      h('div.row.center', filters.within && h('button.btn.ghost', { type: 'button', onclick: () => { filters.within = false; withinBox.checked = false; draw(); } }, 'Show any distance'),
        h('a.btn.primary', { href: '#/post' }, 'Post an opportunity')))]));
  };
  const search = h('input', { type: 'search', placeholder: 'Search opportunities', value: filters.q, 'aria-label': 'Search opportunities',
    oninput: debounce((e) => { filters.q = e.target.value; draw(false); }, 160) });
  const sort = h('select', { 'aria-label': 'Sort by', onchange: (e) => { filters.sort = e.target.value; draw(); } },
    [['best', 'Best match'], ['soon', 'Soonest'], ['near', 'Nearest']].map(([v, l]) => h('option', { value: v, selected: filters.sort === v }, l)));
  const withinBox = h('input', { type: 'checkbox', checked: filters.within, onchange: (e) => { filters.within = e.target.checked; draw(); } });
  const first = (p.name || '').split(' ')[0];
  const view = h('section.page.discover',
    h('div.pagehead', h('h1', first ? `Hi, ${first}` : 'Discover'), p.lat != null && h('a.near', { href: '#/profile/edit' }, `Near ${p.city || 'you'} · ${p.radius} mi`)),
    p.lat == null
      ? h('div.banner', h('strong', 'Add your location'), ' to see what’s close and get better matches. ', h('a', { href: '#/profile/edit' }, 'Set it now'))
      : null,
    h('div.toolbar', h('div.searchbox', icon('discover'), search), sort),
    h('div.chiprow',
      chips({ options: TYPES, selected: filters.types, name: 'Filter by type', scroll: true, onChange: (v) => { filters.types = v; draw(); } }),
      ),
    h('div.row.between', count, h('label.check', withinBox, h('span', ' Only within my range'))),
    list);
  draw();
  return view;
}

function contactNode(c) {
  if (!c) return null;
  if (isEmail(c)) return h('a', { href: `mailto:${c}` }, c);
  if (/^https?:\/\//i.test(c)) return h('a', { href: c, target: '_blank', rel: 'noopener noreferrer' }, c.replace(/^https?:\/\//, ''), ' ', icon('ext'));
  return c;
}
const fact = (label, ...val) => val.flat().some(Boolean) && h('div.fact', h('dt', label), h('dd', ...val));

export function detailView(id) {
  const o = store.findOpp(id);
  if (!o) return h('section.page', backLink('#/discover'), empty('That listing isn’t here', 'It may have been removed from this device.', h('a.btn.primary', { href: '#/discover' }, 'Back to Discover')));
  const p = store.profile();
  const root = h('section.page.detail');
  const draw = () => {
    const pin = store.myBoard()[o.id];
    const R = makeRanker(p); const m = R.score(o);
    const mine = o.owner === store.email();
    const ics = o.start && makeICS(o);
    const dirHref = o.place && o.place.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${o.place.lat},${o.place.lng}` : o.place?.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.place.address)}` : null;
    const slots = oppSlots(o);
    const NEXT = { saved: ['applied', 'Mark as applied'], applied: ['going', 'Mark as going'], going: ['done', 'Mark as done'] };
    const advance = () => { const [to] = NEXT[pin.status]; store.updatePin(o.id, { status: to, ...(to === 'done' && !pin.hours ? { hours: o.hours || 0 } : {}) }); haptic(); toast(`Moved to ${statusLabel(to)}.`); draw(); };
    const bar = h('div.stickybar', pin ? (NEXT[pin.status] ? h('button.btn.primary.block.lg', { type: 'button', onclick: advance }, NEXT[pin.status][1], icon('chevron')) : h('div.donebadge', 'Completed. Nice work.'))
      : h('button.btn.primary.block.lg', { type: 'button', onclick: () => { store.pin(o.id); haptic(); toast('Pinned to your board.'); draw(); } }, icon('pin'), 'Pin to my board'));
    const sim = store.allOpportunities().filter((x) => x.id !== o.id && !isPast(x) && !deadlinePassed(x) && (x.interests || []).some((i) => (o.interests || []).includes(i)))
      .map((x) => ({ x, mm: R.score(x) })).sort((a, b) => b.mm.score - a.mm.score).slice(0, 3);
    fill(root,
      backLink('#/discover'),
      h('div.dhead.t-' + o.type,
        h('div.card-top', h('span.badge.t-' + o.type, typeLabel(o.type)), o.sample && h('span.badge.sample', 'Sample listing'), o.group && h('span.badge.group', 'For ' + o.group)),
        h('h1', o.title), h('p.org', o.org)),
      h('div.matchbox', ring(m.score), h('div', h('strong', 'Match'), h('ul.reasons', (m.reasons.length ? m.reasons : ['Add interests to your profile for better matches']).map((r) => h('li', r))))),
      h('details.how', h('summary', 'How this score was worked out'), breakdown(m)),
      // status
      pin ? h('div.statusbox', h('h2', 'On your board'),
        h('div.seg', { role: 'radiogroup', 'aria-label': 'Status' }, store.STATUSES.map(([v, l]) => h('button' + (pin.status === v ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': pin.status === v ? 'true' : 'false',
          onclick: () => { store.updatePin(o.id, { status: v, ...(v === 'done' && !pin.hours ? { hours: o.hours || 0 } : {}) }); draw(); } }, l))),
        pin.status === 'done' && h('div.donebox',
          h('div.field', h('label', { for: 'hrs' }, 'Hours you served'), h('input', { id: 'hrs', type: 'number', min: 0, max: 999, step: 0.5, value: pin.hours, onchange: (e) => { store.updatePin(o.id, { hours: Math.max(0, +e.target.value || 0) }); toast('Hours saved.'); } })),
          h('div.field', h('label', { for: 'note' }, 'Notes'), h('textarea', { id: 'note', rows: 2, maxlength: 300, placeholder: 'Supervisor, what you did, what you learned', onchange: (e) => { store.updatePin(o.id, { note: e.target.value }); toast('Note saved.'); } }, pin.note))),
        h('button.btn.link', { type: 'button', onclick: () => { const prev = { ...pin }; store.unpin(o.id); draw(); toast('Removed from your board.', '', { label: 'Undo', fn: () => { store.restorePin(o.id, prev); draw(); } }); } }, 'Remove from board'))
        : null,
      h('dl.facts',
        fact('When', whenText(o), o.deadline && ` · apply by ${new Date(o.deadline).toLocaleDateString([], { month: 'short', day: 'numeric' })}`),
        slots.length && !o.start && fact('Times', slots.map((s) => `${s.day[0].toUpperCase() + s.day.slice(1)} ${s.part}`).join(', ')),
        fact('Where', o.remote ? 'Remote. Do it from anywhere.' : o.place ? [o.place.name, o.place.address && h('span.sub', o.place.address), m.miles != null && h('span.sub', `${m.miles.toFixed(1)} miles from you`)] : 'To be announced'),
        fact('Time commitment', o.hours && `About ${o.hours} ${o.hours === 1 ? 'hour' : 'hours'} per session`),
        fact('Spots', o.spots && String(o.spots)),
        fact('Good to know', o.requirements),
        fact('Contact', contactNode(o.contact))),
      h('h2', 'About'), h('p.desc', o.desc || 'No description yet.'),
      (o.interests.length > 0 || o.careers.length > 0) && h('div.chips.static', [...o.interests, ...o.careers].map((t) => h('span.chip', t))),
      o.sample && h('p.hint.sampleNote', 'This is a built-in example so you can try the app. The organization is fictional. Post real opportunities or import ones friends share.'),
      h('div.actions',
        ics && h('button.btn.ghost', { type: 'button', onclick: () => download(`${o.title.replace(/\W+/g, '-')}.ics`, ics, 'text/calendar') }, icon('calendar'), 'Add to calendar'),
        dirHref && h('a.btn.ghost', { href: dirHref, target: '_blank', rel: 'noopener noreferrer' }, icon('mapPin'), 'Directions'),
        h('button.btn.ghost', { type: 'button', onclick: () => share(o) }, icon('share'), 'Share'),
        mine && h('a.btn.ghost', { href: `#/post/${o.id}` }, icon('edit'), 'Edit'),
        mine ? h('button.btn.ghost.dangertext', { type: 'button', onclick: async () => { if (await confirmDialog('Delete this posting from this device?')) { store.removePosted(o.id); toast('Deleted.'); location.hash = '#/discover'; } } }, icon('trash'), 'Delete')
          : h('button.btn.ghost', { type: 'button', onclick: async () => { if (await confirmDialog('Hide this listing from your feed? This also teaches the ranking what you’re not into.', 'Hide')) { const prev = pin ? { ...pin } : null; store.dismiss(o.id); store.unpin(o.id); location.hash = '#/discover'; toast('Hidden from your feed.', '', { label: 'Undo', fn: () => { store.undismiss(o.id); if (prev) store.restorePin(o.id, prev); location.hash = `#/opp/${o.id}`; } }); } } }, 'Not for me')),
      sim.length > 0 && h('section.similar', h('h2', 'More like this'), h('div.simlist', sim.map(({ x, mm }) => h('a.simrow', { href: `#/opp/${x.id}` }, h('div', h('strong', x.title), h('span.org', `${x.org.replace('Sample · ', '')} · ${typeLabel(x.type)}`)), ring(mm.score))))),
      bar);
  };
  draw();
  return root;
}

async function share(o) {
  const { id, owner, created, imported, ...rest } = o;
  const url = `${location.origin}${location.pathname}#/import/${pack({ ...rest, id })}`;
  try {
    if (navigator.share) await navigator.share({ title: o.title, text: `${o.title} · ${o.org}`, url });
    else { await navigator.clipboard.writeText(url); toast('Link copied. Anyone with the app can open it to add this listing.'); }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    try { await navigator.clipboard.writeText(url); toast('Link copied.'); } catch { window.prompt('Copy this link:', url); }
  }
}

export function importView(data) {
  let o;
  try { o = cleanOpp(unpack(data), { keepId: true }); } catch { o = null; }
  if (!o) return h('section.page', empty('That link didn’t work', 'The share link looks incomplete or damaged. Ask for a fresh one.', h('a.btn.primary', { href: '#/discover' }, 'Go to Discover')));
  const p = store.profile();
  const m = makeRanker(p).score(o);
  const add = (alsoPin) => { const c = store.importOpp(o); if (alsoPin) store.pin(c.id); toast(alsoPin ? 'Added and pinned.' : 'Added to Discover.'); location.hash = `#/opp/${c.id}`; };
  return h('section.page', h('h1', 'Someone shared this with you'),
    oppCard(o, m, false, { href: '#', onPin: () => add(true) }),
    h('p.hint', 'It’s only added to your feed if you choose to. Check details before you commit.'),
    h('div.actions', h('button.btn.primary', { type: 'button', onclick: () => add(false) }, 'Add to Discover'), h('button.btn.ghost', { type: 'button', onclick: () => add(true) }, 'Add and pin'),
      h('a.btn.link', { href: '#/discover' }, 'No thanks')));
}
