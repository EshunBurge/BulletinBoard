// Post (or edit) an opportunity, and sanitize anything that arrives from outside.
import { h, toast, uid, DAYS, PARTS, fill } from './util.js';
import * as store from './store.js';
import { INTERESTS, AMBITIONS, TYPES } from './data.js';
import { icon, chips, availGrid, field, backLink } from './ui.js';

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) && v >= lo && v <= hi ? v : null; };
const date = (v) => { const d = new Date(v); return v && !isNaN(d) ? d.toISOString() : null; };

/** Whitelist-copy an opportunity. Used for share-link imports and form saves. */
export function cleanOpp(r, { keepId = false } = {}) {
  if (!r || typeof r !== 'object' || !str(r.title, 120)) throw new Error('bad');
  const type = TYPES.some((t) => t[0] === r.type) ? r.type : 'volunteer';
  const lat = num(r.place?.lat, -90, 90), lng = num(r.place?.lng, -180, 180);
  const place = r.place && !r.remote && (str(r.place.name, 100) || str(r.place.address, 160))
    ? { name: str(r.place.name, 100) || str(r.place.address, 100), address: str(r.place.address, 160), lat: lat != null && lng != null ? lat : null, lng: lat != null && lng != null ? lng : null } : null;
  return {
    id: keepId && typeof r.id === 'string' ? r.id.slice(0, 40) : uid('p'),
    title: str(r.title, 120), org: str(r.org, 100) || 'Independent', type, desc: str(r.desc, 1500),
    interests: (Array.isArray(r.interests) ? r.interests : []).filter((x) => INTERESTS.includes(x)),
    careers: (Array.isArray(r.careers) ? r.careers : []).filter((x) => AMBITIONS.includes(x)),
    slots: (Array.isArray(r.slots) ? r.slots : []).filter((s) => s && DAYS.some((d) => d[0] === s.day) && PARTS.some((p) => p[0] === s.part)).map((s) => ({ day: s.day, part: s.part })),
    remote: !!r.remote, place, start: date(r.start), end: date(r.end), deadline: date(r.deadline),
    hours: num(r.hours, 0, 999), spots: num(r.spots, 0, 99999), contact: str(r.contact, 200), requirements: str(r.requirements, 300),
    group: str(r.group, 50) || undefined, sample: !!r.sample,
  };
}

const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

export function postView(id) {
  const p = store.profile();
  const existing = id ? store.findOpp(id) : null;
  if (id && (!existing || existing.owner !== store.email())) return h('section.page', backLink('#/discover'), h('h1', 'You can only edit your own postings.'));
  const d = existing ? JSON.parse(JSON.stringify(existing)) : { title: '', org: p.school || p.name || '', type: 'volunteer', desc: '', interests: [], careers: [], slots: [], remote: false, place: null, start: null, end: null, deadline: null, hours: 2, spots: null, contact: p.email, requirements: '', group: '' };
  let oneTime = !!d.start || !d.slots.length;
  const avail = {}; d.slots.forEach((s) => (avail[s.day] ||= []).push(s.part));
  const place = d.place || { name: '', address: '', lat: null, lng: null };
  const form = h('form.page.formpage', { novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    if (!d.title.trim()) return toast('Give it a title.', 'err');
    if (oneTime && !d.start) return toast('Pick a start time, or switch to flexible.', 'err');
    if (oneTime && d.end && new Date(d.end) < new Date(d.start)) return toast('The end time is before the start.', 'err');
    if (!d.remote && !place.name.trim() && !place.address.trim()) return toast('Add a place, or mark it remote.', 'err');
    const slots = oneTime ? [] : Object.entries(avail).flatMap(([day, parts]) => parts.map((part) => ({ day, part })));
    try {
      const clean = cleanOpp({ ...d, place: d.remote ? null : place, slots, start: oneTime ? d.start : null, end: oneTime ? d.end : null, sample: false }, { keepId: !!existing });
      if (existing) clean.id = existing.id;
      store.savePosted(clean);
      toast(existing ? 'Changes saved.' : 'Posted. Share it from its page.'); location.hash = `#/opp/${clean.id}`;
    } catch { toast('Something is missing. Check the form.', 'err'); }
  } });

  const timeBox = h('div');
  const drawTime = () => fill(timeBox,
    h('div.seg', { role: 'radiogroup', 'aria-label': 'Schedule type' }, [[true, 'One-time'], [false, 'Flexible / recurring']].map(([v, l]) => h('button' + (oneTime === v ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': oneTime === v ? 'true' : 'false', onclick: () => { oneTime = v; drawTime(); } }, l))),
    oneTime ? h('div.grid2', field('Starts', h('input', { type: 'datetime-local', value: toLocal(d.start), onchange: (e) => { d.start = e.target.value ? new Date(e.target.value).toISOString() : null; if (d.start && !d.end) { d.end = new Date(+new Date(d.start) + (d.hours || 2) * 3600000).toISOString(); drawTime(); } } })),
      field('Ends', h('input', { type: 'datetime-local', value: toLocal(d.end), onchange: (e) => (d.end = e.target.value ? new Date(e.target.value).toISOString() : null) })))
      : h('div', h('p.hint', 'Tick the times students can show up.'), availGrid(avail, null)));
  drawTime();

  const where = h('div');
  const drawWhere = () => fill(where,
    h('label.check', h('input', { type: 'checkbox', checked: d.remote, onchange: (e) => { d.remote = e.target.checked; drawWhere(); } }), h('span', ' This can be done remotely')),
    !d.remote && h('div', field('Place name', h('input', { type: 'text', value: place.name, maxlength: 100, placeholder: 'e.g. Palm Branch Library', oninput: (e) => (place.name = e.target.value) })),
      field('Address', h('input', { type: 'text', value: place.address, maxlength: 160, autocomplete: 'street-address', oninput: (e) => (place.address = e.target.value) }), 'Used for directions.'),
      h('div.row.wrap',
        h('button.btn.ghost.sm', { type: 'button', onclick: () => { if (p.lat == null) return toast('Set your location in your profile first.', 'err'); place.lat = p.lat; place.lng = p.lng; toast('Pinned to your area for distance matching.'); drawWhere(); } }, icon('mapPin'), 'Use my area'),
        h('button.btn.ghost.sm', { type: 'button', onclick: (ev) => {
          if (!navigator.geolocation) return toast('This browser can’t share location.', 'err');
          navigator.geolocation.getCurrentPosition((pos) => { place.lat = +pos.coords.latitude.toFixed(4); place.lng = +pos.coords.longitude.toFixed(4); toast('Coordinates saved for distance matching.'); drawWhere(); }, () => toast('Location permission denied.', 'err'), { timeout: 10000 });
        } }, 'I’m here now'),
        place.lat != null && h('span.hint', `Coordinates saved (${place.lat}, ${place.lng})`))));
  drawWhere();

  form.append(backLink(existing ? `#/opp/${existing.id}` : '#/discover'), h('h1', existing ? 'Edit posting' : 'Post an opportunity'),
    h('p.muted', 'Postings are saved on this device. Use Share on the listing to send it to others.'),
    h('div.form-section',
      field('Title', h('input', { type: 'text', value: d.title, required: true, maxlength: 120, placeholder: 'e.g. Saturday Beach Cleanup', oninput: (e) => (d.title = e.target.value) })),
      field('Organization or group', h('input', { type: 'text', value: d.org, maxlength: 100, oninput: (e) => (d.org = e.target.value) })),
      field('Type', h('select', { onchange: (e) => (d.type = e.target.value) }, TYPES.map(([v, l]) => h('option', { value: v, selected: d.type === v }, l)))),
      field('Description', h('textarea', { rows: 5, maxlength: 1500, placeholder: 'What will students do? What should they bring?', oninput: (e) => (d.desc = e.target.value) }, d.desc))),
    h('div.form-section', h('h3.sub', 'When'), timeBox,
      h('div.grid2', field('Hours per session', h('input', { type: 'number', min: 0.5, max: 999, step: 0.5, value: d.hours ?? '', onchange: (e) => (d.hours = e.target.value ? +e.target.value : null) })),
        field('Spots available', h('input', { type: 'number', min: 1, max: 99999, value: d.spots ?? '', onchange: (e) => (d.spots = e.target.value ? +e.target.value : null) }))),
      field('Apply by (optional)', h('input', { type: 'date', value: d.deadline ? toLocal(d.deadline).slice(0, 10) : '', onchange: (e) => (d.deadline = e.target.value ? new Date(e.target.value + 'T23:59:00').toISOString() : null) }))),
    h('div.form-section', h('h3.sub', 'Where'), where),
    h('div.form-section', h('h3.sub', 'Who it’s for'), h('p.hint', 'Interests help students find it. Pick up to 4.'),
      chips({ options: INTERESTS, selected: d.interests, max: 4, name: 'Interests' }),
      h('p.hint', 'Ambitions it builds toward (up to 3):'), chips({ options: AMBITIONS, selected: d.careers, max: 3, name: 'Ambitions' }),
      p.groups.length > 0 && field('Share with one of your groups', h('select', { onchange: (e) => (d.group = e.target.value) }, h('option', { value: '' }, 'Everyone'), p.groups.map((g) => h('option', { value: g.name, selected: d.group === g.name }, g.name)))),
      field('Requirements (optional)', h('input', { type: 'text', maxlength: 300, value: d.requirements, placeholder: 'Ages 14+, closed-toe shoes…', oninput: (e) => (d.requirements = e.target.value) })),
      field('How to apply or contact', h('input', { type: 'text', maxlength: 200, value: d.contact, placeholder: 'Email or website link', oninput: (e) => (d.contact = e.target.value) }))),
    h('div.sticky-actions', h('a.btn.ghost', { href: existing ? `#/opp/${existing.id}` : '#/discover' }, 'Cancel'), h('button.btn.primary', { type: 'submit' }, existing ? 'Save changes' : 'Post')));
  return form;
}
