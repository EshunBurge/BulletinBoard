// Local-first store. Everything lives in this browser's localStorage under one key.
import { uid } from './util.js';
import { sampleOpportunities } from './data.js';
const SAMPLES = sampleOpportunities();

const KEY = 'bulletin-board:v1';
const blank = () => ({ v: 1, users: {}, session: null, profiles: {}, board: {}, posted: [], imported: [], hidden: {}, settings: { samples: true, remind: false }, notified: {}, feeds: [] });

let state;
try { state = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { state = blank(); }
const listeners = new Set();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { console.warn('Could not save', e); window.dispatchEvent(new CustomEvent('bb:savefail')); }
  listeners.forEach((f) => f());
}
export const onChange = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const get = () => state;

// ---- accounts (stored on this device only) ----
const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function derive(password, saltHex) {
  const salt = Uint8Array.from(saltHex.match(/../g).map((x) => parseInt(x, 16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256));
}
export async function signUp(email, password) {
  email = email.trim().toLowerCase();
  if (state.users[email]) throw new Error('An account with that email already exists on this device. Try signing in.');
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  state.users[email] = { salt, hash: await derive(password, salt), created: Date.now() };
  state.profiles[email] = { email, name: '', grade: '', school: '', headline: '', bio: '', city: '', lat: null, lng: null, radius: 25,
    interests: [], ambitions: [], avail: {}, avatar: '', groups: [], onboarded: false };
  state.board[email] = {};
  state.session = email;
  save();
}
export async function signIn(email, password) {
  email = email.trim().toLowerCase();
  const u = state.users[email];
  if (!u || (await derive(password, u.salt)) !== u.hash) throw new Error('That email and password do not match an account on this device.');
  state.session = email; save();
}
export function signOut() { state.session = null; save(); }
export function deleteAccount() {
  const e = state.session; if (!e) return;
  delete state.users[e]; delete state.profiles[e]; delete state.board[e]; delete state.hidden[e];
  state.posted = state.posted.filter((o) => o.owner !== e);
  state.session = null; save();
}

export const email = () => state.session;
export const profile = () => state.profiles[state.session];
export const myBoard = () => (state.board[state.session] ||= {});
export function updateProfile(patch) { Object.assign(profile(), patch); save(); }

// ---- opportunities ----
export function allOpportunities() {
  const mine = state.session;
  const hidden = new Set(state.hidden[mine] || []);
  const base = state.settings.samples ? SAMPLES : [];
  return [...base, ...feedItems(), ...state.imported, ...state.posted].filter((o) => !hidden.has(o.id));
}
export function findOpp(id) {
  return [...SAMPLES, ...feedItems(), ...state.imported, ...state.posted].find((o) => o.id === id) || null;
}
export function savePosted(opp) {
  const i = state.posted.findIndex((o) => o.id === opp.id);
  if (i >= 0) state.posted[i] = opp; else state.posted.push({ ...opp, id: opp.id || uid('p'), owner: state.session, created: Date.now() });
  save();
}
export function removePosted(id) {
  state.posted = state.posted.filter((o) => o.id !== id);
  delete myBoard()[id]; save();
}
export function importOpp(opp) {
  const copy = { ...opp, id: opp.id && !opp.id.startsWith('s-') ? opp.id : uid('i'), sample: !!opp.sample, imported: true };
  if (!state.imported.some((o) => o.id === copy.id) && !state.posted.some((o) => o.id === copy.id)) state.imported.push(copy);
  save(); return copy;
}
export const dismissedIds = () => state.hidden[state.session] || [];
export function dismiss(id) { (state.hidden[state.session] ||= []).push(id); save(); }
export function restoreDismissed() { state.hidden[state.session] = []; save(); }

// ---- board (pins + status) ----
export const STATUSES = [['saved', 'Saved'], ['applied', 'Applied'], ['going', 'Going'], ['done', 'Done']];
export function pin(id, status = 'saved') {
  const b = myBoard(); b[id] = { hours: 0, note: '', ...b[id], status, updated: Date.now() }; save();
}
export function restorePin(id, data) { myBoard()[id] = data; save(); }
export function undismiss(id) { state.hidden[state.session] = (state.hidden[state.session] || []).filter((x) => x !== id); save(); }
export function unpin(id) { delete myBoard()[id]; save(); }
export function updatePin(id, patch) { const b = myBoard(); if (b[id]) { Object.assign(b[id], patch, { updated: Date.now() }); save(); } }

// ---- settings / backup ----
export function setSetting(k, v) { state.settings[k] = v; save(); }
export function exportAll() { return JSON.stringify(state, null, 2); }
export function importAll(text) {
  const next = JSON.parse(text);
  if (!next || next.v !== 1 || typeof next.users !== 'object') throw new Error('That file is not a Bulletin Board backup.');
  state = { ...blank(), ...next }; save();
}
export function markNotified(id) { state.notified[id] = Date.now(); save(); }

// ---- external listing feeds (JSON files published by schools, clubs, nonprofits) ----
const feedItems = () => state.feeds.flatMap((f) => f.items || []);
export const feeds = () => state.feeds;
export function setFeed(feed) { const i = state.feeds.findIndex((f) => f.url === feed.url); if (i >= 0) state.feeds[i] = feed; else state.feeds.push(feed); save(); }
export function removeFeed(url) { state.feeds = state.feeds.filter((f) => f.url !== url); save(); }
