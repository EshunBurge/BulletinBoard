// Welcome / sign up / sign in, and the first-run onboarding.
import { h, toast, isEmail } from './util.js';
import * as store from './store.js';
import { field, logo, PIN_SVG, ring } from './ui.js';
import { sectionAbout, sectionInterests, sectionAvail, sectionLocation } from './views-profile.js';

export function welcomeView(mode = 'signup') {
  const signup = mode === 'signup';
  const err = h('p.form-error', { role: 'alert' });
  const email = h('input', { type: 'email', id: 'a-email', autocomplete: 'email', required: true, placeholder: 'you@example.com' });
  const pw = h('input', { type: 'password', id: 'a-pw', autocomplete: signup ? 'new-password' : 'current-password', required: true, placeholder: signup ? 'At least 8 characters' : 'Your password', minlength: signup ? 8 : 1 });
  const pw2 = h('input', { type: 'password', id: 'a-pw2', autocomplete: 'new-password', required: true, placeholder: 'Type it again' });
  const show = h('input', { type: 'checkbox', onchange: (e) => { pw.type = pw2.type = e.target.checked ? 'text' : 'password'; } });
  const btn = h('button.btn.primary.block.lg', { type: 'submit' }, signup ? 'Create my account' : 'Sign in');
  const form = h('form.authcard', { novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); err.textContent = '';
    if (!isEmail(email.value.trim())) return (err.textContent = 'Enter a valid email address.', email.focus());
    if (signup && pw.value.length < 8) return (err.textContent = 'Use at least 8 characters for your password.', pw.focus());
    if (signup && pw.value !== pw2.value) return (err.textContent = 'The passwords don’t match.', pw2.focus());
    btn.disabled = true;
    try {
      if (signup) await store.signUp(email.value, pw.value); else await store.signIn(email.value, pw.value);
      location.hash = store.profile().onboarded ? '#/discover' : '#/welcome/setup';
    } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
  } },
    h('h2', signup ? 'Create your account' : 'Welcome back'),
    h('p.muted.authsub', signup ? 'Free, and it takes about a minute. You’ll set up your profile next.' : 'Sign in to see your board and your matches.'),
    h('div.field', h('label', { for: 'a-email' }, 'Email'), email),
    h('div.field', h('label', { for: 'a-pw' }, 'Password'), pw),
    signup && h('div.field', h('label', { for: 'a-pw2' }, 'Confirm password'), pw2),
    h('label.check.showpw', show, ' Show password'),
    err, btn,
    h('p.switch-auth', signup ? 'Already have an account? ' : 'New here? ',
      h('a', { href: signup ? '#/signin' : '#/signup' }, signup ? 'Sign in' : 'Create an account')),
    h('p.hint.private', h('span', { html: LOCK }), 'Your account and data stay on this device. There’s no password reset, so save a backup from Settings to move it.'));
  const prev = (type, t, org, when, score) => h('div.prevcard', h('div.pv-main', h('span.badge.t-' + type, type), h('h3', t), h('p.muted', org), h('p.pv-meta', when)), ring(score));
  return h('section.landing',
    h('a.backlink', { href: '../index.html' }, '← Back to the website'),
    h('div.hero',
      h('div.logo.big', h('span.wordmark', 'Bulletin'), h('span.logo-pin', { html: PIN_SVG })),
      h('h1', 'Every opportunity, pinned in one place.'),
      h('p.lede', 'Find volunteer work, internships, events and leadership roles near you, ranked by how well each one fits you.'),
      h('div.previews', { 'aria-label': 'Example matches', role: 'img' },
        prev('volunteer', 'Saturday Beach Cleanup', 'Sample · Gulf Shore Alliance', 'Sat 8:00 AM · 4 mi', 92),
        prev('internship', 'Web Design Intern', 'Sample · Harbor Print & Web Studio', 'Flexible · 9 mi', 78)),
      h('ul.perks',
        h('li', h('strong', 'Matched to you'), 'A 0–100 score from your interests, goals, schedule and distance, with every part shown.'),
        h('li', h('strong', 'Your own board'), 'Pin it, apply, show up, then log your hours.'),
        h('li', h('strong', 'Works anywhere'), 'Install it on your phone or computer. It runs offline.'))),
    form);
}

const LOCK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="11" width="17" height="10.5" rx="2"/><path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11"/></svg>';

const STEPS = ['About you', 'Interests', 'Schedule', 'Location'];
export function onboardingView() {
  const p = store.profile();
  const d = { ...p, interests: [...p.interests], ambitions: [...p.ambitions], avail: JSON.parse(JSON.stringify(p.avail)) };
  let step = 0;
  const root = h('section.page.onboard');
  const draw = () => {
    const last = step === STEPS.length - 1;
    root.replaceChildren(
      h('div.logo-row', logo()),
      h('ol.steps', { 'aria-label': 'Progress' }, STEPS.map((s, i) => h('li' + (i === step ? '.cur' : i < step ? '.done' : ''), { 'aria-current': i === step ? 'step' : false }, h('span', i + 1), s))),
      h('h1', ['Tell us about you', 'What lights you up?', 'When can you help?', 'Where should we look?'][step]),
      h('form.stepform', { onsubmit: (e) => {
        e.preventDefault();
        if (step === 0 && !d.name.trim()) return toast('Add your name to continue.', 'err');
        if (!last) { step++; draw(); window.scrollTo(0, 0); return; }
        store.updateProfile({ ...d, name: d.name.trim(), onboarded: true });
        toast('You’re all set.'); location.hash = '#/discover';
      } },
        [sectionAbout, sectionInterests, sectionAvail, sectionLocation][step](d),
        h('div.sticky-actions',
          step > 0 ? h('button.btn.ghost', { type: 'button', onclick: () => { step--; draw(); } }, 'Back') : h('span'),
          h('button.btn.primary', { type: 'submit' }, last ? 'Finish' : 'Next'))));
  };
  draw();
  return root;
}
