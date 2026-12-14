// Listing feeds: anyone can publish a JSON file of opportunities and students can subscribe to it.
// Format: an array, or { "name": "...", "opportunities": [ ... ] }, of objects shaped like a posting
// (title, org, type, desc, interests[], careers[], start/end ISO dates or slots[], remote or place{name,address,lat,lng}, contact...).
import * as store from './store.js';
import { cleanOpp } from './views-post.js';

export async function loadFeed(url, existing) {
  const u = new URL(url); // throws on junk
  if (!/^https?:$/.test(u.protocol)) throw new Error('Feed addresses must start with http:// or https://');
  const res = await fetch(u.href, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`The feed answered with an error (${res.status}).`);
  const json = await res.json();
  const list = Array.isArray(json) ? json : json.opportunities;
  if (!Array.isArray(list)) throw new Error('That file isn’t a listings feed. Expected a list of opportunities.');
  const key = u.href.replace(/\W+/g, '').slice(-10);
  const items = [];
  list.slice(0, 500).forEach((raw, i) => {
    try { const o = cleanOpp(raw, { keepId: true }); o.id = `f-${key}-${String(raw.id ?? i).replace(/\W+/g, '').slice(0, 24)}`; o.sample = false; o.feed = (json.name || existing?.name || u.hostname); items.push(o); } catch { /* skip bad rows */ }
  });
  if (!items.length) throw new Error('No usable listings were found in that feed.');
  const feed = { url: u.href, name: String(json.name || existing?.name || u.hostname).slice(0, 60), items, fetched: Date.now() };
  store.setFeed(feed); return feed;
}

export async function refreshStaleFeeds(maxAgeMs = 6 * 3600000) {
  if (!navigator.onLine) return;
  for (const f of store.feeds()) if (Date.now() - (f.fetched || 0) > maxAgeMs) { try { await loadFeed(f.url, f); } catch { /* keep old copy */ } }
}
