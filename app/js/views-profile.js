// Profile, profile editing, shared profile-form sections, and settings.
import { h, toast, resizeImage, uid, download, isEmail, fill } from './util.js';
import * as store from './store.js';
import { INTERESTS, AMBITIONS, GRADES, CITIES } from './data.js';
import { icon, chips, availGrid, field, confirmDialog, backLink } from './ui.js';
import { requestInstall, canInstall, isIOS, isStandalone } from './app-shell.js';
import { enableReminders } from './reminders.js';
import { loadFeed } from './sources.js';

// ---------- shared form sections (used by onboarding and edit) ----------
export function sectionAbout(d) {
  const avatar = h('div.avatar.lg');
  const paint = () => { avatar.replaceChildren(d.avatar ? h('img', { src: d.avatar, alt: 'Your photo' }) : h('span', (d.name || '?')[0].toUpperCase())); };
  paint();
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, id: 'f-photo', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { d.avatar = await resizeImage(f, 320); paint(); } catch (err) { toast(err.message, 'err'); }
  } });
  return h('div.form-section',
    h('div.photo-row', avatar, h('div', h('button.btn.ghost.sm', { type: 'button', onclick: () => file.click() }, d.avatar ? 'Change photo' : 'Add a photo'),
      d.avatar && h('button.btn.link.sm', { type: 'button', onclick: () => { d.avatar = ''; paint(); } }, 'Remove'), file)),
    field('Your name', h('input', { type: 'text', value: d.name, autocomplete: 'name', required: true, maxlength: 60, oninput: (e) => { d.name = e.target.value; paint(); } })),
    field('Grade', h('select', { onchange: (e) => (d.grade = e.target.value) }, h('option', { value: '' }, 'Choose…'),
      GRADES.map((g) => h('option', { value: g, selected: d.grade === g }, g)))),
    field('School', h('input', { type: 'text', value: d.school, maxlength: 80, placeholder: 'e.g. Southeast High School', oninput: (e) => (d.school = e.target.value) })),
    field('Headline', h('input', { type: 'text', value: d.headline, maxlength: 90, placeholder: 'Clubs, teams, roles', oninput: (e) => (d.headline = e.target.value) }), 'Shown under your name, for example “TSA Reporter | Swim Team Captain”.'),
    field('About you', h('textarea', { rows: 3, maxlength: 300, oninput: (e) => (d.bio = e.target.value) }, d.bio)));
}

export function sectionInterests(d) {
  return h('div.form-section',
    h('h3.sub', 'What are you into?'), h('p.hint', 'Pick up to 6. Opportunities that share your interests rank highest.'),
    chips({ options: INTERESTS, selected: d.interests, max: 6, name: 'Interests' }),
    h('h3.sub', 'Where do you want to go?'), h('p.hint', 'Pick up to 3 ambitions. We’ll favor listings that build toward them.'),
    chips({ options: AMBITIONS, selected: d.ambitions, max: 3, name: 'Ambitions' }));
}

export function sectionAvail(d) {
  return h('div.form-section',
    h('h3.sub', 'When are you free?'), h('p.hint', 'Tick the times you can usually commit. Skip it if your schedule changes a lot.'),
    availGrid(d.avail, null));
}

export function sectionLocation(d) {
  const status = h('p.loc-status', { 'aria-live': 'polite' });
  const show = () => { status.textContent = d.lat != null ? `Searching near ${d.city || 'your location'}.` : 'No location yet. Choose one below.'; };
  const set = (city, lat, lng) => { d.city = city; d.lat = lat; d.lng = lng; show(); };
  show();
  const sel = h('select', { id: 'f-city', onchange: (e) => { const c = CITIES.find((x) => x[0] === e.target.value); if (c) { set(c[0], c[1], c[2]); zip.value = ''; } } },
    h('option', { value: '' }, 'Choose a city…'), CITIES.map((c) => h('option', { value: c[0], selected: d.city === c[0] }, c[0])));
  const zip = h('input', { id: 'f-zip', type: 'text', inputmode: 'numeric', maxlength: 5, placeholder: 'ZIP code', autocomplete: 'postal-code' });
  const lookup = h('button.btn.ghost', { type: 'button', onclick: async () => {
    if (!/^\d{5}$/.test(zip.value)) return toast('Enter a 5-digit ZIP code.', 'err');
    lookup.disabled = true;
    try {
      const r = await fetch(`https://api.zippopotam.us/us/${zip.value}`);
      if (!r.ok) throw new Error('not found');
      const j = (await r.json()).places[0];
      set(`${j['place name']}, ${j['state abbreviation']}`, +j.latitude, +j.longitude); sel.value = '';
      toast('Location set.');
    } catch { toast('ZIP lookup needs a connection, or that ZIP was not found. Pick a city instead.', 'err'); }
    lookup.disabled = false;
  } }, 'Look up');
  const here = h('button.btn.ghost', { type: 'button', onclick: () => {
    if (!navigator.geolocation) return toast('This browser can’t share location.', 'err');
    here.disabled = true;
    navigator.geolocation.getCurrentPosition((pos) => {
      set('Near your current location', +pos.coords.latitude.toFixed(4), +pos.coords.longitude.toFixed(4)); sel.value = ''; here.disabled = false; toast('Location set.');
    }, () => { here.disabled = false; toast('Location permission was denied. Pick a city or enter a ZIP.', 'err'); }, { timeout: 10000, maximumAge: 600000 });
  } }, icon('mapPin'), 'Use my location');
  return h('div.form-section', h('h3.sub', 'Where are you?'), status,
    h('div.row.wrap', here), field('City', sel),
    h('div.field', h('label', { for: 'f-zip' }, 'Or a ZIP code'), h('div.row', zip, lookup)),
    field('How far will you travel?', h('select', { onchange: (e) => (d.radius = +e.target.value) },
      [5, 10, 25, 50, 100].map((r) => h('option', { value: r, selected: d.radius === r }, `${r} miles`)))));
}

// ---------- profile page ----------
export function profileView() {
  const p = store.profile();
  const board = Object.values(store.myBoard());
  const hours = board.filter((b) => b.status === 'done').reduce((t, b) => t + (+b.hours || 0), 0);
  const groups = p.groups;
  const view = h('section.page.profile',
    h('div.cover', h('div.cover-actions',
      h('a.iconbtn', { href: '#/settings', 'aria-label': 'Settings' }, icon('settings')),
      h('a.iconbtn', { href: '#/profile/edit', 'aria-label': 'Edit profile' }, icon('edit')))),
    h('div.avatar.xl.pulled', p.avatar ? h('img', { src: p.avatar, alt: p.name }) : h('span', (p.name || '?')[0].toUpperCase())),
    h('h1.pname', p.name || 'Your name'),
    p.grade && h('p.grade', p.grade),
    (p.school || p.headline) && h('p.headline', [p.school, p.headline].filter(Boolean).join(' | ')),
    h('ul.contact',
      p.city && h('li', icon('mapPin'), p.city),
      h('li', icon('mail'), p.email)),
    p.bio && h('p.bio', p.bio),
    h('div.stats',
      stat(board.length, 'Pinned'), stat(board.filter((b) => b.status === 'done').length, 'Completed'), stat(+hours.toFixed(1), 'Hours')),
    completeness(p),
    h('h2.pink', 'My Groups:'),
    groups.length ? h('ul.groups', groups.map((g) => h('li.group', h('div.gicon', g.name[0]), h('div.gtext', h('strong', g.name), h('span', g.sub || 'Member')),
      h('button.iconbtn.plain', { type: 'button', 'aria-label': `Remove ${g.name}`, onclick: async () => {
        if (await confirmDialog(`Remove ${g.name} from your groups?`, 'Remove')) { p.groups = p.groups.filter((x) => x.id !== g.id); store.save(); render(); }
      } }, icon('x')))))
      : h('p.muted', 'No groups yet. Add your school, club or team so you can post to them.'),
    addGroupForm(p, () => render()),
    h('h2.pink', 'My interests'),
    h('div.chips.static', p.interests.length ? p.interests.map((i) => h('span.chip.on', i)) : h('span.muted', 'None chosen.')),
    h('h2.pink', 'My ambitions'),
    h('div.chips.static', p.ambitions.length ? p.ambitions.map((i) => h('span.chip.on', i)) : h('span.muted', 'None chosen.')),
    h('p.row', h('a.btn.primary', { href: '#/profile/edit' }, 'Edit profile'), h('a.btn.ghost', { href: '#/settings' }, 'Settings')));
  function render() { const box = document.getElementById('view'); box.replaceChildren(profileView()); }
  return view;
}
const stat = (n, l) => h('div.stat', h('strong', String(n)), h('span', l));

function addGroupForm(p, done) {
  const name = h('input', { type: 'text', placeholder: 'Group name (e.g. SEHS Swim Team)', maxlength: 50, 'aria-label': 'Group name' });
  const sub = h('input', { type: 'text', placeholder: 'Your role (optional)', maxlength: 40, 'aria-label': 'Your role in the group' });
  return h('form.addgroup', { onsubmit: (e) => {
    e.preventDefault(); if (!name.value.trim()) return;
    p.groups.push({ id: uid('g'), name: name.value.trim(), sub: sub.value.trim() }); store.save(); done();
  } }, name, sub, h('button.btn.ghost.sm', { type: 'submit' }, 'Add group'));
}

// ---------- edit profile ----------
export function editProfileView() {
  const p = store.profile();
  const d = { ...p, interests: [...p.interests], ambitions: [...p.ambitions], avail: JSON.parse(JSON.stringify(p.avail)) };
  const form = h('form.page.formpage', { onsubmit: (e) => {
    e.preventDefault();
    if (!d.name.trim()) return toast('Add your name first.', 'err');
    store.updateProfile({ ...d, name: d.name.trim() }); toast('Profile saved.'); location.hash = '#/profile';
  } }, backLink('#/profile'), h('h1', 'Edit profile'),
    sectionAbout(d), sectionInterests(d), sectionAvail(d), sectionLocation(d),
    h('div.sticky-actions', h('a.btn.ghost', { href: '#/profile' }, 'Cancel'), h('button.btn.primary', { type: 'submit' }, 'Save')));
  return form;
}

// ---------- settings ----------
export function settingsView() {
  const st = store.get().settings;
  const installRow = h('div.setting');
  const paintInstall = () => {
    fill(installRow,h('div', h('strong', 'Install the app'), h('p.hint', isStandalone() ? 'You’re using the installed app.' :
      isIOS() ? 'On iPhone or iPad: tap the Share button, then “Add to Home Screen”.' :
      canInstall() ? 'Add Bulletin Board to your home screen or desktop. It works offline.' : 'Use your browser menu’s “Install app” or “Add to Home Screen” option.')),
      !isStandalone() && canInstall() && h('button.btn.primary.sm', { type: 'button', onclick: async () => { await requestInstall(); paintInstall(); } }, 'Install'));
  };
  paintInstall();
  window.addEventListener('bb:installable', paintInstall, { once: true });
  const restoreFile = h('input', { type: 'file', accept: 'application/json', hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { store.importAll(await f.text()); toast('Backup restored.'); location.hash = '#/discover'; location.reload(); } catch (err) { toast(err.message, 'err'); }
  } });
  return h('section.page.formpage', backLink('#/profile'), h('h1', 'Settings'),
    h('div.settings',
      installRow,
      toggle('Show sample listings', 'Built-in example opportunities near Bradenton and Sarasota, FL. They are labeled “Sample” and the organizations are fictional.', st.samples,
        (v) => store.setSetting('samples', v)),
      toggle('Remind me the day before', 'Shows a notification for things you’re going to or applied for. Reminders can only fire while the app is open.', st.remind,
        async (v, cb) => { if (v && !(await enableReminders())) { cb.checked = false; return toast('Notifications are blocked in this browser.', 'err'); } store.setSetting('remind', v); }),
      feedsBlock(),
      h('div.setting', h('div', h('strong', 'Hidden listings'), h('p.hint', 'Bring back anything you swiped away.')),
        h('button.btn.ghost.sm', { type: 'button', onclick: () => { store.restoreDismissed(); toast('Listings restored.'); } }, 'Restore')),
      h('div.setting', h('div', h('strong', 'Backup'), h('p.hint', 'Your account and pins live only on this device. Save a backup to move them to another device or browser.')),
        h('div.row.wrap', h('button.btn.ghost.sm', { type: 'button', onclick: () => download(`bulletin-board-backup-${new Date().toISOString().slice(0, 10)}.json`, store.exportAll(), 'application/json') }, icon('download'), 'Save backup'),
          h('button.btn.ghost.sm', { type: 'button', onclick: () => restoreFile.click() }, 'Restore'), restoreFile)),
      h('div.setting', h('div', h('strong', 'Signed in as'), h('p.hint', store.email())),
        h('button.btn.ghost.sm', { type: 'button', onclick: () => { store.signOut(); location.hash = '#/welcome'; } }, 'Sign out')),
      h('div.setting.danger', h('div', h('strong', 'Delete account'), h('p.hint', 'Removes your account, pins and postings from this device. This can’t be undone.')),
        h('button.btn.danger.sm', { type: 'button', onclick: async () => {
          if (await confirmDialog('Delete your account and everything saved on this device?', 'Delete everything')) { store.deleteAccount(); location.hash = '#/welcome'; }
        } }, 'Delete'))),
    h('p.muted.small', 'Bulletin Board keeps your data in this browser. The only requests it makes are the optional ZIP lookup and any listing feeds you add.'));
}
function toggle(title, hint, on, onChange) {
  const cb = h('input', { type: 'checkbox', role: 'switch', checked: on, id: 't-' + title.replace(/\W+/g, '-'), onchange: () => onChange(cb.checked, cb) });
  return h('div.setting', h('div', h('label', { for: cb.id }, h('strong', title)), h('p.hint', hint)), h('span.switch', cb, h('i')));
}

function feedsBlock() {
  const box = h('div.setting.feedrow');
  const draw = () => {
    const url = h('input', { type: 'url', placeholder: 'https://example.org/opportunities.json', 'aria-label': 'Feed address' });
    const add = h('button.btn.ghost.sm', { type: 'button', onclick: async () => {
      if (!url.value.trim()) return;
      add.disabled = true;
      try { const f = await loadFeed(url.value.trim()); toast(`Added ${f.items.length} listings from ${f.name}.`); draw(); }
      catch (e) { toast(e.name === 'TypeError' ? 'Couldn’t reach that address. It may block other sites (CORS) or you may be offline.' : e.message, 'err'); add.disabled = false; }
    } }, 'Add feed');
    fill(box, h('div', h('strong', 'Listing feeds'), h('p.hint', 'Schools, clubs and nonprofits can publish a JSON file of opportunities. Paste its address to pull those listings into Discover.')),
      store.feeds().length > 0 && h('ul.feedlist', store.feeds().map((f) => h('li', h('span', `${f.name} · ${f.items.length} listings`),
        h('button.btn.link.sm', { type: 'button', onclick: () => { store.removeFeed(f.url); draw(); } }, 'Remove')))),
      h('div.row', url, add));
  };
  draw(); return box;
}

function completeness(p) {
  const checks = [[!!p.name, 'Add your name'], [!!p.avatar, 'Add a photo'], [!!p.school, 'Add your school'], [!!p.bio, 'Write a short bio'], [p.interests.length >= 3, 'Pick at least 3 interests'],
    [p.ambitions.length >= 1, 'Choose an ambition'], [Object.values(p.avail).some((a) => a.length), 'Tick your free times'], [p.lat != null, 'Set your location'], [p.groups.length >= 1, 'Add a group']];
  const done = checks.filter((c) => c[0]).length; const pct = Math.round((done / checks.length) * 100);
  const todo = checks.find((c) => !c[0]);
  if (!todo) return null;
  return h('a.meter', { href: '#/profile/edit' }, h('div.meter-top', h('strong', `Profile ${pct}% complete`), h('span', todo[1], ' →')), h('div.meter-bar', h('i', { style: `width:${pct}%` })), h('p.hint', 'A fuller profile means sharper matches.'));
}
