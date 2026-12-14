// Router, chrome (header + tabs), service-worker registration.
import { h, $, toast, fill } from './util.js';
import * as store from './store.js';
import { logo, icon } from './ui.js';
import { welcomeView, onboardingView } from './views-auth.js';
import { discoverView, detailView, importView } from './views-discover.js';
import { boardView } from './views-board.js';
import { postView } from './views-post.js';
import { profileView, editProfileView, settingsView } from './views-profile.js';
import { canInstall, requestInstall, isStandalone } from './app-shell.js';
import { checkReminders } from './reminders.js';
import { refreshStaleFeeds } from './sources.js';

const TABS = [['discover', 'Discover', '#/discover'], ['board', 'Board', '#/board'], ['post', 'Post', '#/post'], ['profile', 'Profile', '#/profile']];
const PUBLIC = new Set(['welcome', 'signin', 'signup']);

function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [name = '', a, ...rest] = hash.split('/');
  const arg = [a, ...rest].filter(Boolean).join('/');
  const app = $('#app');
  const signedIn = !!store.email();
  const prof = signedIn && store.profile();

  let view, tab = name, bare = false;
  if (!signedIn) {
    if (!PUBLIC.has(name)) { location.replace('#/signup'); return; }
    view = welcomeView(name === 'signin' ? 'signin' : 'signup'); bare = true;
  } else if (!prof.onboarded) {
    if (!(name === 'welcome' && a === 'setup')) { location.replace('#/welcome/setup'); return; }
    view = onboardingView(); bare = true;
  } else {
    switch (name) {
      case 'discover': view = discoverView(); break;
      case 'opp': view = detailView(arg); tab = 'discover'; break;
      case 'import': view = importView(arg); tab = 'discover'; break;
      case 'board': view = boardView(); break;
      case 'post': view = postView(arg || null); tab = 'post'; break;
      case 'profile': view = a === 'edit' ? editProfileView() : profileView(); tab = 'profile'; break;
      case 'settings': view = settingsView(); tab = 'profile'; break;
      default: location.replace('#/discover'); return;
    }
  }
  app.classList.toggle('bare', bare);
  $('#view').replaceChildren(view);
  paintChrome(tab);
  window.scrollTo(0, 0);
  const t = $('#view h1'); document.title = (t ? t.textContent + ' · ' : '') + 'Bulletin Board';
}

function paintChrome(tab) {
  const top = $('#top'), tabs = $('#tabs');
  const p = store.email() && store.profile();
  const installBtn = canInstall() && !isStandalone() ? h('button.btn.ghost.sm', { type: 'button', onclick: requestInstall }, 'Install') : null;
  fill(top,logo(), h('div.top-actions', installBtn, p && h('a', { href: '#/profile', 'aria-label': 'Your profile' }, h('span.avatar', { style: 'width:38px;height:38px;font-size:1.1rem;border-width:2px' }, p.avatar ? h('img', { src: p.avatar, alt: '' }) : (p.name || '?')[0].toUpperCase()))));
  tabs.replaceChildren(...TABS.map(([k, label, href]) => h('a', { href, 'aria-current': tab === k ? 'page' : false }, icon(k), label)));
}

window.addEventListener('hashchange', route);
window.addEventListener('bb:installable', () => { if (store.email()) paintChrome(location.hash.split('/')[1]); });
window.addEventListener('bb:savefail', () => toast('Storage is full or blocked, so changes may not be saved.', 'err'));
window.addEventListener('offline', () => toast('You’re offline. Everything saved still works.'));
window.addEventListener('online', () => toast('Back online.'));
if (!location.hash) location.replace(store.email() ? '#/discover' : '#/signup');
route();
setTimeout(() => refreshStaleFeeds(), 3000); setTimeout(checkReminders, 1500); setInterval(checkReminders, 10 * 60 * 1000);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW failed', e)));
}
