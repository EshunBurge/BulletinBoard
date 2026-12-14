// Reusable pieces of interface.
import { h, DAYS, PARTS, whenText, daysUntil } from './util.js';
import { TYPES } from './data.js';
import { STATUSES } from './store.js';
import { WEIGHTS, PART_LABELS } from './match.js';

export const PIN_SVG = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 6a15 15 0 0 0-15 15c0 11 15 29 15 29s15-18 15-29A15 15 0 0 0 24 6z"/><circle cx="24" cy="21" r="5.5"/><path d="M40 30a13 13 0 0 1 10 12c0 9-10 18-10 18" opacity=".55"/></svg>';
export const icon = (name) => h('span.ico', { html: ICONS[name] || '', 'aria-hidden': 'true' });
const s = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  discover: s('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  board: s('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
  post: s('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
  profile: s('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6 8-6s7 1.5 8 6"/>'),
  pin: s('<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>'),
  pinFill: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2" fill="#fff"/></svg>',
  chevron: s('<path d="m9 6 6 6-6 6"/>'),
  back: s('<path d="m15 6-6 6 6 6"/>'),
  clock: s('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  mapPin: s('<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>'),
  mail: s('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  share: s('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
  calendar: s('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  settings: s('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  trash: s('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  edit: s('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  download: s('<path d="M12 3v12M8 11l4 4 4-4M5 21h14"/>'),
  ext: s('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  x: s('<path d="M6 6l12 12M18 6 6 18"/>'),
};

export function logo(small) {
  return h('a.logo' + (small ? '.small' : ''), { href: '#/discover', 'aria-label': 'Bulletin Board home' },
    h('span.wordmark', 'Bulletin'), h('span.logo-pin', { html: PIN_SVG }));
}

export const typeLabel = (t) => (TYPES.find((x) => x[0] === t) || [t, t])[1];
export const statusLabel = (t) => (STATUSES.find((x) => x[0] === t) || [t, t])[1];

export function chips({ options, selected, onChange, max, name, scroll }) {
  const wrap = h('div.chips' + (scroll ? '.scroll' : ''), { role: 'group', 'aria-label': name || 'Options' });
  let popped = null;
  const render = () => {
    wrap.replaceChildren(...options.map((o) => {
      const [val, label] = Array.isArray(o) ? o : [o, o];
      const on = selected.includes(val);
      return h('button.chip' + (on ? '.on' : '') + (on && popped === val ? '.pop' : ''), {
        type: 'button', 'aria-pressed': on ? 'true' : 'false',
        onclick: () => {
          const i = selected.indexOf(val);
          if (i >= 0) selected.splice(i, 1);
          else if (!max || selected.length < max) selected.push(val);
          popped = val; onChange && onChange([...selected]); render();
        },
      }, label);
    }));
  };
  render();
  return wrap;
}

export function availGrid(avail, onChange) {
  const tbl = h('table.avail');
  tbl.append(h('caption.sr', 'Weekly availability'),
    h('thead', h('tr', h('td'), PARTS.map(([, l]) => h('th', { scope: 'col' }, l)))));
  const body = h('tbody');
  DAYS.forEach(([d, dl]) => {
    body.append(h('tr', h('th', { scope: 'row' }, dl), PARTS.map(([p, pl]) => {
      const cb = h('input', { type: 'checkbox', 'aria-label': `${dl} ${pl}`, checked: (avail[d] || []).includes(p),
        onchange: () => {
          const set = new Set(avail[d] || []);
          cb.checked ? set.add(p) : set.delete(p);
          avail[d] = [...set]; onChange && onChange(avail);
        } });
      return h('td', h('label.cell', cb, h('span')));
    })));
  });
  tbl.append(body);
  return tbl;
}

export function ring(score) {
  return h('div.ring.' + (score >= 80 ? 'hi' : score >= 55 ? 'mid' : 'lo'), { style: `--p:${score}`, role: 'img', 'aria-label': `${score}% match` }, h('span', score + '%'));
}

export function field(label, input, hint, id) {
  const inp = input;
  if (!inp.id && id !== false) inp.id = 'f-' + label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return h('div.field', h('label', { for: inp.id }, label), inp, hint && h('p.hint', hint));
}

export function setPinned(btn, on) {
  btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.replaceChildren(icon(on ? 'pinFill' : 'pin'));
  btn.closest('.card')?.classList.toggle('is-pinned', on);
  if (on) { btn.classList.remove('burst'); void btn.offsetWidth; btn.classList.add('burst'); }
}

export function oppCard(o, m, pinned, { onPin, href, n = 0 }) {
  const when = whenText(o);
  const left = o.start ? daysUntil(o.start) : null;
  return h('article.card' + (pinned ? '.is-pinned' : ''), { style: `--n:${Math.min(n, 9)}` },
    h('a.card-main', { href },
      h('div.card-top',
        h('span.badge.t-' + o.type, typeLabel(o.type)),
        o.sample && h('span.badge.sample', 'Sample'),
        o.group && h('span.badge.group', 'For ' + o.group),
        left != null && left >= 0 && left <= 7 && h('span.badge.soon', left === 0 ? 'Today' : left === 1 ? 'Tomorrow' : `In ${left} days`)),
      h('h3', o.title),
      h('p.org', o.org),
      h('ul.meta',
        h('li', icon('clock'), when),
        h('li', icon('mapPin'), o.remote ? 'Remote' : o.place ? `${o.place.name}${m.miles != null ? ` · ${m.miles < 10 ? m.miles.toFixed(1) : Math.round(m.miles)} mi` : ''}` : 'Location TBD')),
      m.reasons.length > 0 && h('p.why', m.reasons.slice(0, 3).join(' · '))),
    h('div.card-side', ring(m.score),
      h('button.pinbtn' + (pinned ? '.on' : ''), { type: 'button', 'aria-pressed': pinned ? 'true' : 'false',
        'aria-label': `Pin ${o.title}`, onclick: (e) => { e.preventDefault(); onPin(e.currentTarget); } },
        icon(pinned ? 'pinFill' : 'pin'))));
}

export function confirmDialog(message, okLabel = 'Delete') {
  return new Promise((resolve) => {
    const dlg = h('dialog.dlg', { 'aria-label': 'Confirm' },
      h('p', message),
      h('div.row.end', h('button.btn.ghost', { type: 'button', onclick: () => dlg.close('no') }, 'Cancel'),
        h('button.btn.danger', { type: 'button', onclick: () => dlg.close('yes') }, okLabel)));
    dlg.addEventListener('close', () => { resolve(dlg.returnValue === 'yes'); dlg.remove(); });
    document.body.append(dlg); dlg.showModal();
  });
}

export const empty = (title, text, action) => h('div.empty', h('div.empty-pin', { html: PIN_SVG }), h('h3', title), text && h('p', text), action);
export function backLink(href, label = 'Back') {
  return h('a.back', { href }, icon('back'), label);
}

/** Bars showing how many points each factor contributed to a match score. */
export function breakdown(m) {
  return h('ul.bars', Object.keys(WEIGHTS).map((k) => {
    const v = m.parts[k] || 0; const max = WEIGHTS[k]; const neg = v < 0;
    return h('li', h('span.bl', PART_LABELS[k]), h('span.bt', h('i' + (neg ? '.neg' : ''), { style: `width:${Math.min(100, Math.abs(v) / max * 100)}%` })), h('span.bn', `${v > 0 && k === 'learned' ? '+' : ''}${v.toFixed(1)} / ${k === 'learned' ? '±' : ''}${max}`));
  }));
}
