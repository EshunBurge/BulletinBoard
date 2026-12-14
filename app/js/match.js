// The matching engine. Every listing gets a 0-100 score built from eight transparent parts:
//   interests 28 · ambitions 14 · keywords (BM25 text relevance) 14 · schedule 16 · distance 16
//   · learned taste ±6 (from what you pin, finish and hide) · timing 4 · group 8   (capped at 100)
// Sorting by "best" then re-ranks with a diversity pass so the top of the feed isn't one kind of thing.
import { haversine, slotOf } from './util.js';

export const WEIGHTS = { interests: 28, ambitions: 14, text: 14, availability: 16, distance: 16, learned: 6, urgency: 4, group: 8 };
export const PART_LABELS = { interests: 'Interests', ambitions: 'Ambitions', text: 'Keywords', availability: 'Schedule', distance: 'Distance', learned: 'Your history', urgency: 'Timing', group: 'Group' };

// ---------- text helpers ----------
const STOP = new Set('the and for with from that this you your are will can who our out all any has have not but into about their they them students student help more get one new per its was were been being also each other some such than then these those what when where which while within without just very'.split(' '));
export function stem(w) {
  for (const suf of ['ing', 'ers', 'er', 'ed', 'es', 's', 'ly']) if (w.length - suf.length >= 4 && w.endsWith(suf)) return w.slice(0, -suf.length);
  return w;
}
export const tokens = (s) => (String(s || '').toLowerCase().match(/[a-z][a-z-]{2,}/g) || []).filter((w) => !STOP.has(w)).map(stem);

// What each interest/ambition "sounds like" in listing text.
const SYN = {
  'Environment': 'environment beach shoreline cleanup conservation garden wildlife marine ocean estuary recycling nature plant',
  'Animals': 'animal dog cat shelter rescue veterinary pet wildlife kennel adoption',
  'Health & Medicine': 'health hospital clinic medical patient nurse care wellness public-health',
  'STEM': 'science research lab data robotics engineering math experiment citizen',
  'Education & Tutoring': 'tutor teach reading literacy classroom mentor kids learn',
  'Arts & Music': 'art music mural paint design creative band theater',
  'Community Service': 'community neighbor volunteer service local nonprofit',
  'Sports & Fitness': 'swim sport fitness team coach athletic pool',
  'Technology & Coding': 'code coding software web app computer hackathon scratch programming digital',
  'Business': 'business startup entrepreneur pitch marketing social-media founder',
  'Law & Government': 'law court government council civic policy legal attorney',
  'Writing & Media': 'write writing essay journalism media editing translate social-media',
  'Hunger & Housing': 'food pantry hunger housing shelter meal build home',
  'Seniors': 'senior elderly older neighbors center',
  'Culture & Faith': 'culture language translate faith community heritage',
  'Healthcare': 'health hospital clinic medical patient nurse doctor care',
  'Engineering': 'engineer build robotics design wiring',
  'Software': 'software code coding web developer programming app',
  'Teaching': 'teach tutor classroom reading mentor',
  'Science & Research': 'science research lab data specimen sampling experiment',
  'Law & Policy': 'law court policy government civic attorney',
  'Business & Startups': 'business startup entrepreneur pitch marketing',
  'Art & Design': 'art design mural graphic creative portfolio',
  'Journalism & Media': 'journalism media writing editing social-media',
  'Veterinary': 'veterinary animal clinic pet',
  'Public Service': 'public service community government nonprofit',
};

function docText(o) { return `${o.title} ${o.title} ${o.title} ${o.org} ${o.desc} ${(o.interests || []).join(' ')} ${(o.careers || []).join(' ')} ${o.requirements || ''}`; }

function buildIndex(opps) {
  const docs = new Map(); const df = new Map(); let total = 0;
  const add = (o) => {
    const tf = new Map(); const toks = tokens(docText(o));
    toks.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
    docs.set(o.id, { tf, len: toks.length });
    return docs.get(o.id);
  };
  opps.forEach((o) => { const d = add(o); total += d.len; d.tf.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)); });
  return { docs, df, N: opps.length || 1, avg: total / (opps.length || 1) || 1, add };
}

function buildQuery(p) {
  const q = new Map(); const put = (t, w) => q.set(t, Math.max(q.get(t) || 0, w));
  (p.interests || []).forEach((i) => tokens(`${i} ${SYN[i] || ''}`).forEach((t) => put(t, 1)));
  (p.ambitions || []).forEach((a) => tokens(`${a} ${SYN[a] || ''}`).forEach((t) => put(t, 0.8)));
  tokens(`${p.headline || ''} ${p.bio || ''}`).forEach((t) => put(t, 0.5));
  return q;
}

function bm25(doc, query, idx) {
  const k1 = 1.2, b = 0.75; let s = 0;
  query.forEach((w, t) => {
    const f = doc.tf.get(t); if (!f) return;
    const df = idx.df.get(t) || 0;
    const idf = Math.log(1 + (idx.N - df + 0.5) / (df + 0.5));
    s += w * idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * doc.len) / idx.avg)));
  });
  return 1 - Math.exp(-s / 7); // saturate to 0..1
}

// ---------- learning from behavior ----------
/** Interest -> weight in [-1, 1], from what the student pinned, applied to, finished (+) and hid (-). */
export function learnAffinity(board, dismissedIds, findOpp) {
  const W = { saved: 0.6, applied: 1, going: 1, done: 1.4 }; const w = {};
  for (const [id, pin] of Object.entries(board || {})) { const o = findOpp(id); (o?.interests || []).forEach((i) => (w[i] = (w[i] || 0) + (W[pin.status] || 0.6))); }
  for (const id of dismissedIds || []) { const o = findOpp(id); (o?.interests || []).forEach((i) => (w[i] = (w[i] || 0) - 1)); }
  const max = Math.max(1, ...Object.values(w).map(Math.abs));
  Object.keys(w).forEach((k) => (w[k] /= max));
  return w;
}

export function oppSlots(o) {
  if (o.slots && o.slots.length) return o.slots;
  if (o.start) return [slotOf(new Date(o.start))];
  return [];
}
export function distanceTo(o, p) {
  if (o.remote || !o.place || o.place.lat == null || p.lat == null) return null;
  return haversine({ lat: p.lat, lng: p.lng }, o.place);
}
export const isPast = (o) => (o.end ? new Date(o.end) : o.start ? new Date(o.start) : null)?.getTime() < Date.now();
export const deadlinePassed = (o) => o.deadline && new Date(o.deadline).getTime() < Date.now();

/**
 * Build a scorer for one student over one set of listings.
 * ctx: { affinity } from learnAffinity(). Returns { score(o), rank(items) }.
 */
export function ranker(p, opps, ctx = {}) {
  const idx = buildIndex(opps); const query = buildQuery(p); const aff = ctx.affinity || {};
  const userHasAvail = Object.values(p.avail || {}).some((a) => a.length);
  const has = (s) => ((p.avail || {})[s.day] || []).includes(s.part);
  const radius = p.radius || 25;
  const dayMs = 86400000;

  function score(o) {
    const parts = {}; const reasons = [];
    // interests
    const sharedI = (o.interests || []).filter((i) => (p.interests || []).includes(i));
    parts.interests = Math.min(1, sharedI.length / Math.min(2, Math.max(1, (o.interests || []).length))) * WEIGHTS.interests;
    if (sharedI.length) reasons.push(`Interested in ${sharedI.slice(0, 2).join(' & ')}`);
    // ambitions
    const sharedA = (o.careers || []).filter((c) => (p.ambitions || []).includes(c));
    parts.ambitions = (o.careers || []).length ? (sharedA.length ? WEIGHTS.ambitions : 0) : WEIGHTS.ambitions / 2;
    if (sharedA.length) reasons.push(`Builds toward ${sharedA[0]}`);
    // keywords: BM25 of the student's profile against the listing text
    const doc = idx.docs.get(o.id) || idx.add(o);
    const rel = query.size ? bm25(doc, query, idx) : 0.5;
    parts.text = rel * WEIGHTS.text;
    if (rel > 0.55 && !sharedI.length) reasons.push('Wording matches your profile');
    // schedule
    const slots = oppSlots(o);
    if (!slots.length) { parts.availability = WEIGHTS.availability * 0.8; reasons.push('Flexible schedule'); }
    else if (!userHasAvail) parts.availability = WEIGHTS.availability * 0.5;
    else { const hit = slots.filter(has).length; parts.availability = hit ? WEIGHTS.availability * (0.7 + 0.3 * (hit / slots.length)) : 0; if (hit) reasons.push('Fits your availability'); }
    // distance
    const miles = distanceTo(o, p);
    if (o.remote) { parts.distance = WEIGHTS.distance * 0.8; reasons.push('Do it from anywhere'); }
    else if (miles == null) parts.distance = WEIGHTS.distance * 0.5;
    else if (miles <= radius) { parts.distance = WEIGHTS.distance * (1 - 0.6 * (miles / radius)); reasons.push(miles < 5 ? 'Very close to you' : 'Within your range'); }
    else parts.distance = Math.max(0, WEIGHTS.distance * 0.3 - (miles - radius) / 10);
    // learned taste
    const ints = o.interests || [];
    const a = ints.length ? ints.reduce((t, i) => t + (aff[i] || 0), 0) / ints.length : 0;
    parts.learned = a * WEIGHTS.learned;
    if (a > 0.35) reasons.push('Like things you’ve pinned');
    // timing: soon-starting events and closing deadlines float up
    const soon = [o.start, o.deadline].filter(Boolean).map((d) => (new Date(d) - Date.now()) / dayMs).filter((d) => d >= 0 && d <= 14);
    parts.urgency = soon.length ? WEIGHTS.urgency * (1 - Math.min(...soon) / 14) : 0;
    if (soon.length && Math.min(...soon) <= 7) reasons.push(o.deadline && !o.start ? 'Deadline coming up' : 'Happening soon');
    // group
    parts.group = o.group && (p.groups || []).some((g) => g.name === o.group) ? WEIGHTS.group : 0;
    if (parts.group) reasons.push(`For ${o.group}`);

    const total = Object.values(parts).reduce((t, v) => t + v, 0);
    return { score: Math.round(Math.max(0, Math.min(100, total))), miles, reasons, parts, within: !!o.remote || miles == null || miles <= radius };
  }

  /** Greedy re-rank: near-ties are broken so the top of the feed mixes types and organizations. */
  function diversify(items, depth = 12) {
    const left = [...items].sort((a, b) => b.m.score - a.m.score); const out = []; const types = {}; const orgs = {};
    while (left.length) {
      let bi = 0, best = -Infinity;
      const look = out.length < depth ? Math.min(left.length, 8) : 1;
      for (let i = 0; i < look; i++) {
        const { o, m } = left[i];
        const adj = m.score - (out.length < depth ? Math.max(0, (types[o.type] || 0) - 2) * 4 + (orgs[o.org] || 0) * 5 : 0);
        if (adj > best) { best = adj; bi = i; }
      }
      const pick = left.splice(bi, 1)[0]; out.push(pick);
      types[pick.o.type] = (types[pick.o.type] || 0) + 1; orgs[pick.o.org] = (orgs[pick.o.org] || 0) + 1;
    }
    return out;
  }
  return { score, diversify };
}
