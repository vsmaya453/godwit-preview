/* GODWIT GLOBAL — smooth scrolling
   Eases the mouse wheel and glides to sections when an in-page link is used.

   Touch, touchpad, keyboard and scrollbar scrolling stay native, as they are
   smooth already and easing them only adds delay. So does everything for
   visitors who ask their system to reduce motion, and the wheel on Apple
   devices, which already smooth it themselves.

   Load before site.js, which calls glideTo(). */

/* Tuning. WHEEL_EASE: higher settles sooner, lower floats longer.
   The GLIDE times are in milliseconds; longer distances take longer. */
const WHEEL_EASE = 8;
const GLIDE_MIN = 600;
const GLIDE_MAX = 1300;

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const appleDevice = /Mac|iPhone|iPad/.test(navigator.platform);

let scrollFrame = 0;      // running animation frame, 0 when idle
let wheelActive = false;  // true while the wheel animation is running
let wheelPos = 0;
let wheelTarget = 0;

function stopScroll() {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
  wheelActive = false;
}

/* 'instant' matters: base.css sets scroll-behavior:smooth, which would
   otherwise animate every single frame of our own animation. */
function jumpTo(y) {
  scrollTo({ top: y, behavior: 'instant' });
}

function maxScroll() {
  return document.documentElement.scrollHeight - innerHeight;
}

/* Glide until `el` sits just below the header, then call `done`. */
function glideTo(el, done) {
  stopScroll();

  if (lessMotion.matches) {
    el.scrollIntoView({ behavior: 'instant' });
    if (done) done();
    return;
  }

  // Measured on every frame, because the header shrinks as the page scrolls.
  const gap = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const destination = () =>
    Math.max(0, Math.min(maxScroll(), el.getBoundingClientRect().top + scrollY - gap));

  const from = scrollY;
  const duration = Math.min(GLIDE_MAX, GLIDE_MIN + Math.abs(destination() - from) * 0.15);
  const start = performance.now();

  const step = now => {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    jumpTo(from + (destination() - from) * eased);
    if (t < 1) {
      scrollFrame = requestAnimationFrame(step);
    } else {
      scrollFrame = 0;
      if (done) done();
    }
  };
  scrollFrame = requestAnimationFrame(step);
}

/* In-page links. The skip link is left alone so keyboard users jump at once. */
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]:not(.skip)');
  if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

  const hash = link.getAttribute('href');
  const el = document.getElementById(hash.slice(1));
  if (!el) return;

  e.preventDefault();
  // Setting the hash on arrival keeps the address bar, the Back button and
  // keyboard focus order working as they do for a normal link.
  glideTo(el, () => { location.hash = hash; });
});

/* Can something under the pointer, such as a long message in the enquiry
   form, scroll this way itself? Then the page should leave the wheel to it. */
function innerScroller(node, deltaY) {
  for (; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    if (node.scrollHeight <= node.clientHeight) continue;
    if (!/auto|scroll/.test(getComputedStyle(node).overflowY)) continue;
    if (deltaY < 0 ? node.scrollTop > 0 : node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
  }
  return false;
}

function wheelLoop(last) {
  scrollFrame = requestAnimationFrame(now => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    wheelPos += (wheelTarget - wheelPos) * (1 - Math.exp(-WHEEL_EASE * dt));

    if (Math.abs(wheelTarget - wheelPos) < 0.5) {
      jumpTo(wheelTarget);
      stopScroll();
      return;
    }
    jumpTo(wheelPos);
    wheelLoop(now);
  });
}

/* A mouse wheel turns in whole notches of 120 units; a touchpad sends many
   small amounts. Decided once per movement, because a fast swipe can land on
   a whole notch by chance. */
let lastWheel = 0;
let isMouse = true;
function fromMouse(e) {
  const now = performance.now();
  if (now - lastWheel > 180) {
    isMouse = e.deltaMode !== 0 || !e.wheelDeltaY || (e.wheelDeltaY % 120 === 0 && Math.abs(e.deltaY) >= 40);
  }
  lastWheel = now;
  return isMouse;
}

if (!appleDevice) {  addEventListener('wheel', e => {
    if (lessMotion.matches || e.defaultPrevented || !e.cancelable) return;
    if (e.ctrlKey || e.shiftKey || e.metaKey) return;               // zoom, sideways
    if (!e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (!fromMouse(e) || innerScroller(e.target, e.deltaY)) { stopScroll(); return; }

    e.preventDefault();

    // Some browsers report lines or pages instead of pixels.
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight * 0.9 : 1;
    const delta = e.deltaY * unit;

    const wasActive = wheelActive;
    if (!wasActive) {
      stopScroll();   // the wheel always wins over a glide in progress
      wheelPos = wheelTarget = scrollY;
    }
    // Turning the wheel back responds at once rather than finishing first.
    if ((wheelTarget - wheelPos) * delta < 0) wheelTarget = wheelPos;
    wheelTarget = Math.max(0, Math.min(maxScroll(), wheelTarget + delta));

    if (!wasActive) {
      wheelActive = true;
      wheelLoop(performance.now());
    }
  }, { passive: false });
}

/* Any other way of scrolling takes over immediately. */
['pointerdown', 'touchstart', 'keydown'].forEach(type =>
  addEventListener(type, stopScroll, { passive: true }));
