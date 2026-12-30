/* GODWIT GLOBAL — behaviour of the redesigned home page (home-new.php)

   Depends on languages.js for tr() and localizedCountry(), smooth-scroll.js
   for glideTo(), and globe.js. languages.js reads `places` and calls render()
   when the language changes, so both must stay global. Any section can be
   hidden in the admin panel, so its elements may be missing. */

const site = window.__SITE__ || {};
const places = site.places || [];           // [flag, name, region, description]
const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

const root = document.documentElement;
const list = $('#destinations');
const search = $('#search');
const service = $('#service');
const notice = $('#notice');

/* Two-letter code for a destination. Flags are drawn from letters, so one
   without a country code (Schengen) gives its own: the EU flag is "EU". */
const codeOf = p => countryCodes[places.indexOf(p)] ||
  [...p[0]].map(ch => String.fromCharCode(ch.codePointAt(0) - 0x1F1E6 + 65)).join('').replace(/[^A-Z]/g, '');

/* ------------------------------------------------------------------
   The two globes: a night one in the hero, which tours the destinations by
   itself, and a realistic earth beside the list, which follows the list.
   ------------------------------------------------------------------ */
const hero = $('.hero');
const visas = $('#visas');
const phone = matchMedia('(max-width: 899px)');   // matches the styles

/* Put a globe in `box`. `place(width, height)` returns its [x, y, radius]. */
function globeView(box, look, birdSrc, place) {
  const tag = box.querySelector('.tag');
  const bird = new Image();
  const globe = createGlobe(box.querySelector('canvas'), bird, look);
  const view = { globe, current: null, on: false };
  let tagWidth = 0;

  globe.setRoutes(places.map(codeOf));
  bird.onload = () => { if (calm.matches) globe.draw(); };
  bird.src = birdSrc;

  view.put = () => {
    const w = box.clientWidth;
    const [x, y, r] = place(w, box.clientHeight);
    globe.place(root.dir === 'rtl' ? w - x : x, y, r, 1);
    if (calm.matches) globe.draw();
  };
  view.label = () => {
    if (!view.current) return;
    tag.firstElementChild.textContent = localizedCountry(view.current);
    tagWidth = tag.offsetWidth;
  };
  view.fly = p => {
    if (!p || p === view.current) return;
    view.current = p;
    globe.select(codeOf(p));
    view.label();
    if (calm.matches) globe.draw();
  };
  view.wake = () => {
    const r = box.getBoundingClientRect();
    view.on = r.bottom > 0 && r.top < innerHeight && !document.hidden;
    globe.run(view.on && !calm.matches);
  };

  /* Keep the name and distance beside the destination, counting up in flight. */
  globe.onframe = end => {
    const show = end && end.shown && end.landed > 0.12;
    tag.classList.toggle('is-on', !!show);
    if (!show) return;
    const km = distanceFromDubai(codeOf(view.current)) * end.landed;
    tag.lastElementChild.textContent = '≈ ' + (Math.round(km / 100) * 100).toLocaleString('en') + ' ' + tr('km');
    const beside = end.x + 36 + tagWidth + 10 > box.clientWidth ? end.x - 36 - tagWidth : end.x + 36;
    tag.style.transform = `translate(${Math.max(10, beside).toFixed(1)}px,${(end.y - 24).toFixed(1)}px)`;
  };

  new ResizeObserver(view.put).observe(box);
  return view;
}

/* Hero: fitted between the header and the information bar, so it touches
   neither. On phones it fills the space left for it under the buttons. */
const infoBar = $('.quick');
const gap = $('.globe-gap');
const headHeight = $('.head-info') ? 112 : 72;   // matches .head-info + .head-main

const night = globeView($('#night'), 'night', 'assets/logo-mark-light.webp', w => {
  if (gap.offsetHeight) return [w / 2, gap.offsetTop + gap.offsetHeight / 2, gap.offsetHeight / 2 - 24];
  const top = headHeight + 34;
  const bottom = Math.min(innerHeight, infoBar ? infoBar.offsetTop : innerHeight) - 30;
  return [0.77 * w, (top + bottom) / 2, Math.max(120, Math.min(w * 0.2, (bottom - top) / 2))];
});

/* List: centred in its own column, with room for the glow around it. */
const atlas = $('#atlas') && globeView($('#atlas'), 'earth', 'assets/logo-mark-dark.webp',
  (w, h) => [w / 2, h / 2, Math.min(w, h) / 2.34]);

const views = [night, atlas].filter(Boolean);
document.fonts?.ready.then(() => views.forEach(v => { v.label(); v.put(); }));

let tour = 0;
function nextStop() {
  if (document.hidden || !places.length || (calm.matches && tour)) return;
  if (night.on || !tour) night.fly(places[tour % places.length]);
  // On phones the globe is above the list, so it tours what the list shows.
  if (atlas && phone.matches && rows.length) atlas.fly(rows[tour % rows.length][1]);
  tour++;
}

if (matchMedia('(hover: hover)').matches) {
  addEventListener('pointermove', ev => {
    views.forEach(v => v.globe.look(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2));
  }, { passive: true });
}
/* ------------------------------------------------------------------
   Destination list
   ------------------------------------------------------------------ */
let region = 'All';
let rows = [];               // [element, destination]

function choose(selectedService, destination = '') {
  if (!service) {            // contact section hidden: open an email instead
    location.href = 'mailto:' + site.email + '?subject=' +
      encodeURIComponent('Enquiry: ' + selectedService + (destination ? ' – ' + destination : ''));
    return;
  }
  service.value = selectedService;
  $('#destination').value = destination;
  glideTo($('#contact'));
  setTimeout(() => $('#enquiry [name=name]').focus({ preventScroll: true }), 1300);
}

function element(name, className, text) {
  const el = document.createElement(name);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function render() {
  views.forEach(v => v.label());
  requestAnimationFrame(() => views.forEach(v => v.put()));   // text lengths have changed
  if (!list) return;
  const q = search.value.trim().toLowerCase();
  const shown = places.filter(p => (region === 'All' || region === p[2]) &&
    (p[1].toLowerCase().includes(q) || localizedCountry(p).toLowerCase().includes(q)));

  rows = shown.map(p => {
    const row = element('button', 'route');
    row.type = 'button';
    const text = element('span', 'route-text');
    text.append(element('b', '', localizedCountry(p)), element('span', '', tr(p[3] || 'Visa application assistance')));
    row.append(element('span', 'route-code', codeOf(p)), text, element('span', 'route-go', tr('Enquire now')));
    row.addEventListener('click', () => choose('Global Visa Services', localizedCountry(p)));
    row.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') pick(p); });
    row.addEventListener('focus', () => pick(p));
    return [row, p];
  });
  list.replaceChildren(...(rows.length ? rows.map(r => r[0])
    : [element('p', 'empty', tr('No matching destinations. Try another search or contact our team.'))]));
  mark(marked);
}

let marked = null;
function mark(p) {
  marked = p;
  for (const [el, place] of rows) el.classList.toggle('is-active', place === p);
}
function pick(p) { mark(p); atlas.fly(p); }

/* While scrolling, the row nearest the middle of the screen is the active
   one, so the globe turns through the list even without a mouse. */
function pickByScroll() {
  if (!rows.length || !atlas) return;
  const area = visas.getBoundingClientRect();
  if (area.top > innerHeight * 0.55 || area.bottom < 0) return;
  let best = null, nearest = Infinity;
  for (const [el, p] of rows) {
    const r = el.getBoundingClientRect();
    const d = Math.abs(r.top + r.height / 2 - innerHeight * 0.52);
    if (d < nearest) { nearest = d; best = p; }
  }
  if (best !== marked) (phone.matches ? mark : pick)(best);
}

search?.addEventListener('input', () => { render(); if (rows.length) pick(rows[0][1]); });

document.querySelectorAll('.chip').forEach(chip => chip.addEventListener('click', () => {
  region = chip.dataset.region;
  document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
  render();
  if (rows.length) pick(rows[0][1]);
}));

document.querySelectorAll('[data-service]').forEach(b => b.addEventListener('click', () => choose(b.dataset.service)));

/* ------------------------------------------------------------------
   Header and menu
   ------------------------------------------------------------------ */
const head = $('#head');
const toggle = $('.menu-toggle');

function setMenu(open) {
  root.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', open);
}
toggle.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
$('#menu').addEventListener('click', ev => { if (ev.target.closest('a')) setMenu(false); });
addEventListener('keydown', ev => { if (ev.key === 'Escape') setMenu(false); });

/* ------------------------------------------------------------------
   Scroll-linked motion
   ------------------------------------------------------------------ */
const about = $('.about');
const panels = [...document.querySelectorAll('.panel')];

/* Artwork that is off screen is paused by the styles. */
if ('IntersectionObserver' in window) {
  const near = new IntersectionObserver(entries => {
    for (const en of entries) en.target.classList.toggle('is-near', en.isIntersecting);
  });
  panels.forEach(el => near.observe(el));
} else {
  panels.forEach(el => el.classList.add('is-near'));
}

/* Runs on every scroll frame: measure everything first, then change styles,
   so the browser never has to lay the page out twice. */
const progress = $('.head-progress');
const panelsIn = panels.map(el => el.firstElementChild);
let scales = [], opened = '';

function onScroll() {
  const max = root.scrollHeight - innerHeight;
  const y = scrollY;
  const aboutBox = about && !calm.matches && about.getBoundingClientRect();
  const boxes = calm.matches ? [] : panels.map(el => el.getBoundingClientRect());
  views.forEach(v => { v.globe.scrolled(); v.wake(); });
  pickByScroll();

  progress.style.transform = `scaleX(${max > 0 ? clamp(y / max).toFixed(4) : 0})`;
  head.classList.toggle('is-solid', y > 30);

  // Each service panel settles back a little as the next one slides over it.
  boxes.forEach((b, i) => {
    const next = boxes[i + 1];
    const covered = next ? clamp(1 - (next.top - b.top) / b.height) : 0;
    const scale = (1 - covered * 0.05).toFixed(4);
    if (scale !== scales[i]) panelsIn[i].style.transform = `scale(${scales[i] = scale})`;
  });

  if (aboutBox) {
    const span = aboutBox.height - innerHeight;
    const open = clamp((-aboutBox.top + innerHeight * 0.25) / (span * 0.62 + innerHeight * 0.25));
    const value = (open * open * (3 - 2 * open)).toFixed(4);
    if (value !== opened) {
      about.style.setProperty('--open', opened = value);
      about.classList.toggle('is-open', open > 0.72);
    }
  }
}
let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; onScroll(); });
}, { passive: true });
addEventListener('resize', () => { views.forEach(v => v.put()); onScroll(); });
document.addEventListener('visibilitychange', () => views.forEach(v => v.wake()));

/* ------------------------------------------------------------------
   Reveals. The hidden state is only in the styles under html.js, and only
   for things below the first screen.
   ------------------------------------------------------------------ */
const reveals = document.querySelectorAll('.reveal, .panel');
if ('IntersectionObserver' in window && !calm.matches) {
  const seen = new IntersectionObserver(entries => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-in'); seen.unobserve(en.target); }
  }, { rootMargin: '0px 0px -10% 0px' });
  reveals.forEach(el => seen.observe(el));
} else {
  reveals.forEach(el => el.classList.add('is-in'));
}
requestAnimationFrame(() => hero.classList.add('is-ready'));
setTimeout(() => hero.classList.add('is-ready'), 500);   // in case the tab is in the background

/* ------------------------------------------------------------------
   Enquiry form. Posts to enquiry.php; if that fails it opens an email draft.
   ------------------------------------------------------------------ */
$('#enquiry')?.addEventListener('submit', async ev => {
  ev.preventDefault();
  const form = ev.target;
  const f = new FormData(form);
  const button = form.querySelector('button[type=submit]');
  button.disabled = true;
  notice.textContent = '';
  notice.classList.remove('is-error');
  try {
    const res = await fetch('enquiry.php', { method: 'POST', body: f });
    const data = await res.json();
    notice.textContent = data.message;
    notice.classList.toggle('is-error', !data.ok);
    if (data.ok) form.reset();
  } catch {
    notice.textContent = tr('Your email draft is ready to open. Please send it from your email app.');
    const body = ['Name: ' + f.get('name'), 'Email: ' + f.get('email'), 'Service: ' + f.get('service'),
      'Destination: ' + f.get('destination'), '', f.get('message')].join('\n');
    location.href = 'mailto:' + site.email + '?subject=' +
      encodeURIComponent('Enquiry: ' + f.get('service') + (f.get('destination') ? ' – ' + f.get('destination') : '')) +
      '&body=' + encodeURIComponent(body);
  } finally {
    button.disabled = false;
  }
});

/* ------------------------------------------------------------------ */
initLanguage();
onScroll();
nextStop();
setInterval(nextStop, 5200);
