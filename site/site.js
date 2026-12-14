// Bulletin Board website: scroll animations, hero parallax, yarn, and the live matching demo.
import { ranker, learnAffinity, WEIGHTS, PART_LABELS } from '../app/js/match.js';
import { sampleOpportunities, INTERESTS, AMBITIONS, CITIES } from '../app/js/data.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ---------- reveal on scroll, counters ----------
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) {
    e.target.classList.add('in'); io.unobserve(e.target);
    const n = $('[data-count]', e.target) || (e.target.matches('[data-count]') ? e.target : null); if (n) count(n);
  }
}, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
$$('[data-reveal]').forEach((n) => io.observe(n));
function count(n) {
  const to = +n.dataset.count, suf = n.dataset.suffix || '';
  if (reduce) { n.textContent = to + suf; return; }
  const t0 = performance.now(), dur = 1200;
  const tick = (t) => { const k = Math.min(1, (t - t0) / dur); n.textContent = Math.round(to * (1 - (1 - k) ** 3)) + suf; if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
if (reduce) $$('[data-count]').forEach(count);


// ---------- nav: progress bar + menu ----------
const bar = $('#progress');
let ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    yarnUpdate(); ticking = false;
  });
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { yarnBuild(); onScroll(); });
const menuBtn = $('#menuBtn'), linksBox = $('#links');
menuBtn.onclick = () => { const o = linksBox.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { linksBox.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); } });

const board = $('#board');
if (board) {
// ---------- 16 pinholes, drag flyers, click to add a pin ----------
for (let i = 0; i < 16; i++) { const h = el('i', 'hole'); h.style.left = `${5 + Math.random() * 90}%`; h.style.top = `${5 + Math.random() * 90}%`; board.append(h); }
let drag = null;
board.addEventListener('pointerdown', (e) => {
  const f = e.target.closest('.flyer'); if (!f || e.target.closest('a,button')) return;
  drag = { f, x: e.clientX, y: e.clientY, dx: parseFloat(f.style.getPropertyValue('--dx')) || 0, dy: parseFloat(f.style.getPropertyValue('--dy')) || 0, moved: false };
  f.setPointerCapture(e.pointerId); f.classList.add('drag');
});
board.addEventListener('pointermove', (e) => {
  if (!drag) return; const mx = e.clientX - drag.x, my = e.clientY - drag.y; if (Math.abs(mx) + Math.abs(my) > 3) drag.moved = true;
  drag.f.style.setProperty('--dx', `${drag.dx + mx}px`); drag.f.style.setProperty('--dy', `${drag.dy + my}px`);
});
const endDrag = () => { if (drag) { drag.f.classList.remove('drag'); drag = null; } };
board.addEventListener('pointerup', endDrag); board.addEventListener('pointercancel', endDrag);
let freePins = 0;
board.addEventListener('click', (e) => {
  if (e.target.closest('.flyer,.indexcard,.replay,.pinhand') || freePins >= 40) return;
  const r = board.getBoundingClientRect(); const p = el('i', 'pin free ' + ['', 'c-yellow', 'c-blue', 'c-red', 'c-green'][freePins % 5]);
  p.style.left = `${e.clientX - r.left}px`; p.style.top = `${e.clientY - r.top}px`; board.append(p); freePins++;
});

}

// ---------- yarn between the three step pins ----------
const stepsBox = $('#steps'), yarn = $('#yarn'), yPath = $('#yarnPath'); let yLen = 0;
function yarnBuild() {
  if (!stepsBox) return;
  const box = stepsBox.getBoundingClientRect();
  const pts = $$('.step .pin', stepsBox).map((p) => { const r = p.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
  if (pts.length < 3 || !box.width) return;
  yarn.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  const wide = box.width > 800; let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    if (wide) { const lift = Math.min(70, Math.abs(x1 - x0) * 0.16); d += ` C${x0 + (x1 - x0) * 0.25},${Math.min(y0, y1) - lift} ${x0 + (x1 - x0) * 0.75},${Math.min(y0, y1) - lift} ${x1},${y1}`; }
    else { const bulge = (i % 2 ? 1 : -1) * 46; d += ` C${x0 + bulge},${y0 + (y1 - y0) * 0.3} ${x1 + bulge},${y0 + (y1 - y0) * 0.7} ${x1},${y1}`; }
  }
  yPath.setAttribute('d', d); yLen = yPath.getTotalLength(); yPath.style.strokeDasharray = yLen; yarnUpdate();
}
function yarnUpdate() {
  if (!stepsBox || !yLen) return;
  if (reduce) { yPath.style.strokeDashoffset = 0; return; }
  const r = stepsBox.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (innerHeight * 0.78 - r.top) / (r.height * 0.9)));
  yPath.style.strokeDashoffset = yLen * (1 - p);
}
addEventListener('load', () => { yarnBuild(); onScroll(); });
[400, 900, 1600, 2600].forEach((t) => setTimeout(yarnBuild, t)); stepsBox?.addEventListener('animationend', yarnBuild); stepsBox?.addEventListener('transitionend', yarnBuild);

if ($('#ranked')) {
// ---------- live matching demo (uses the app's real ranking code) ----------
const COLORS = { interests: '#e0356b', ambitions: '#7a4bb8', text: '#f08aa8', availability: '#3b5bdb', distance: '#2f7d6d', learned: '#c9730a', urgency: '#1b1820', group: '#4a90e2' };
const opps = sampleOpportunities();
const AVAIL = [['sat-morning', 'Sat morning'], ['sat-afternoon', 'Sat afternoon'], ['sun-afternoon', 'Sun afternoon'], ['tue-afternoon', 'Tue afternoon'], ['thu-afternoon', 'Thu afternoon'], ['wed-evening', 'Wed evening']];
const DEMO_CITIES = ['Bradenton, FL', 'Sarasota, FL', 'Tampa, FL', 'Orlando, FL', 'Chicago, IL'];
const st = { interests: new Set(['Technology & Coding', 'Environment']), ambitions: new Set(['Software']), avail: new Set(['sat-morning', 'tue-afternoon']), city: 'Bradenton, FL', radius: 25, learn: false };

$('#legend').append(...Object.keys(WEIGHTS).map((k) => { const s = el('span'); const i = el('i'); i.style.background = COLORS[k]; s.append(i, `${PART_LABELS[k]} `, Object.assign(el('small'), { textContent: k === 'learned' ? '±6' : String(WEIGHTS[k]) })); return s; }));
function chipset(host, items, set, multiMax) {
  const draw = () => host.replaceChildren(...items.map(([v, label]) => {
    const b = el('button', 'chip', label); b.type = 'button'; b.setAttribute('aria-pressed', set.has(v));
    b.onclick = () => { if (set.has(v)) set.delete(v); else if (set.size < multiMax) set.add(v); draw(); render(); };
    return b;
  }));
  draw();
}
chipset($('#c-interests'), INTERESTS.slice(0, 10).map((i) => [i, i]), st.interests, 4);
chipset($('#c-ambitions'), AMBITIONS.slice(0, 8).map((i) => [i, i]), st.ambitions, 2);
chipset($('#c-avail'), AVAIL, st.avail, 6);
const citySel = $('#c-city'); DEMO_CITIES.forEach((c) => citySel.append(new Option(c === 'Chicago, IL' ? 'Chicago, IL (far away)' : c, c)));
citySel.onchange = () => { st.city = citySel.value; render(); };
$('#c-radius').oninput = (e) => { st.radius = +e.target.value; $('#c-radius-out').textContent = `${st.radius} miles`; render(); };
$('#c-learn').onchange = (e) => { st.learn = e.target.checked; render(); };

const rows = new Map(); const list = $('#ranked');
function profile() {
  const c = CITIES.find((x) => x[0] === st.city); const avail = {};
  st.avail.forEach((a) => { const [d, p] = a.split('-'); (avail[d] ||= []).push(p); });
  return { lat: c[1], lng: c[2], radius: st.radius, interests: [...st.interests], ambitions: [...st.ambitions], avail, groups: [], headline: '', bio: '' };
}
function makeRow(o) {
  const li = el('li', 'dr enter'); const rk = el('span', 'rk'); const mid = el('div'); const h = el('h4', null, o.title); const org = el('div', 'org', o.org.replace('Sample · ', '')); const why = el('div', 'why');
  mid.append(h, org, why);
  const ring = el('div', 'ring'); ring.append(el('span'));
  const stack = el('div', 'stack'); stack.setAttribute('aria-hidden', 'true');
  Object.keys(WEIGHTS).forEach((k) => { const b = el('b'); b.style.background = COLORS[k]; b.title = PART_LABELS[k]; b.dataset.k = k; stack.append(b); });
  li.append(rk, mid, ring, stack); li._ = { rk, why, ring, stack }; return li;
}
function render() {
  const p = profile();
  const find = (id) => opps.find((o) => o.id === id);
  const affinity = st.learn ? learnAffinity({ 's-beach': { status: 'done' }, 's-garden': { status: 'going' }, 's-remote-data': { status: 'saved' } }, [], find) : {};
  const R = ranker(p, opps, { affinity });
  const top = R.diversify(opps.map((o) => ({ o, m: R.score(o) }))).slice(0, 8);
  const first = new Map([...rows].map(([id, r]) => [id, r.getBoundingClientRect().top]));
  const keep = new Set(top.map(({ o }) => o.id));
  rows.forEach((r, id) => { if (!keep.has(id)) { r.remove(); rows.delete(id); } });
  top.forEach(({ o, m }, i) => {
    let r = rows.get(o.id); if (!r) { r = makeRow(o); rows.set(o.id, r); }
    r._.rk.textContent = i + 1; r._.why.textContent = m.reasons.slice(0, 2).join(' · ');
    r._.ring.style.setProperty('--p', m.score); r._.ring.firstChild.textContent = m.score;
    $$('b', r._.stack).forEach((b) => { const v = Math.max(0, m.parts[b.dataset.k]); b.style.width = `${v}%`; b.title = `${PART_LABELS[b.dataset.k]}: ${m.parts[b.dataset.k].toFixed(1)}`; });
    list.append(r);
  });
  if (reduce) return;
  top.forEach(({ o }) => { const r = rows.get(o.id); const prev = first.get(o.id); if (prev == null) return; const dy = prev - r.getBoundingClientRect().top; if (!dy) return;
    r.style.transition = 'none'; r.style.transform = `translateY(${dy}px)`; requestAnimationFrame(() => requestAnimationFrame(() => { r.style.transition = 'transform .55s cubic-bezier(.2,.8,.2,1)'; r.style.transform = ''; })); });
}
render();

}
