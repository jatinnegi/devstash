const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ── Chaos icons ──────────────────────────────────────── */

const CRUISE_SPEED = 38; // px per second
const MAX_SPEED = 420;
const CURSOR_RADIUS = 130; // px from the cursor to the middle of an icon
const CURSOR_FORCE = 2600; // px per second², right at the cursor
const ICON_FORCE = 260; // keeps icons from piling up
const CALM_DOWN = 1.6; // how fast a pushed icon slows down again

const chaos = document.getElementById("chaos");
const cursor = { x: 0, y: 0, active: false };
const area = { width: 0, height: 0 };

let icons = [];
let frame = 0;
let lastTime = 0;
let isOnScreen = false;

function createIcon(element) {
  const direction = Math.random() * Math.PI * 2;

  return {
    element,
    size: element.offsetWidth,
    x: element.offsetLeft,
    y: element.offsetTop,
    vx: Math.cos(direction) * CRUISE_SPEED,
    vy: Math.sin(direction) * CRUISE_SPEED,
    phase: Math.random() * Math.PI * 2,
    spin: 0.5 + Math.random() * 0.5,
  };
}

/** Pushes the icon away from a point, harder the closer it is. */
function pushAway(icon, x, y, radius, force, seconds) {
  const dx = icon.x + icon.size / 2 - x;
  const dy = icon.y + icon.size / 2 - y;
  const distance = Math.hypot(dx, dy) || 1;
  if (distance >= radius) return;

  const push = force * (1 - distance / radius) * seconds;
  icon.vx += (dx / distance) * push;
  icon.vy += (dy / distance) * push;
}

/** Brings a pushed icon back to its normal speed, without stopping it. */
function adjustSpeed(icon, seconds) {
  const speed = Math.hypot(icon.vx, icon.vy) || 1;
  const eased = CRUISE_SPEED + (speed - CRUISE_SPEED) * Math.exp(-CALM_DOWN * seconds);
  const scale = Math.min(eased, MAX_SPEED) / speed;
  icon.vx *= scale;
  icon.vy *= scale;
}

function bounceOffWalls(icon) {
  const maxX = area.width - icon.size;
  const maxY = area.height - icon.size;

  if (icon.x < 0) icon.vx = Math.abs(icon.vx);
  if (icon.x > maxX) icon.vx = -Math.abs(icon.vx);
  if (icon.y < 0) icon.vy = Math.abs(icon.vy);
  if (icon.y > maxY) icon.vy = -Math.abs(icon.vy);

  icon.x = Math.min(Math.max(icon.x, 0), maxX);
  icon.y = Math.min(Math.max(icon.y, 0), maxY);
}

function drawIcon(icon, time) {
  const angle = Math.sin(time * icon.spin + icon.phase) * 12;
  const scale = 1 + Math.sin(time * 1.4 + icon.phase) * 0.06;
  icon.element.style.transform =
    `translate(${icon.x}px, ${icon.y}px) rotate(${angle}deg) scale(${scale})`;
}

function animateChaos(now) {
  // A long pause, for example in a hidden tab, must not make the icons jump.
  const seconds = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  for (const icon of icons) {
    if (cursor.active) {
      pushAway(icon, cursor.x, cursor.y, CURSOR_RADIUS, CURSOR_FORCE, seconds);
    }
    for (const other of icons) {
      if (other === icon) continue;
      const middle = other.size / 2;
      pushAway(icon, other.x + middle, other.y + middle, icon.size * 1.3, ICON_FORCE, seconds);
    }

    adjustSpeed(icon, seconds);
    icon.x += icon.vx * seconds;
    icon.y += icon.vy * seconds;
    bounceOffWalls(icon);
    drawIcon(icon, now / 1000);
  }

  frame = requestAnimationFrame(animateChaos);
}

/** Runs the animation only while the box is on screen and motion is allowed. */
function updateChaos() {
  cancelAnimationFrame(frame);

  if (reducedMotion.matches) {
    chaos.classList.remove("is-animated");
    for (const icon of icons) icon.element.style.transform = "";
    icons = [];
    return;
  }
  if (!isOnScreen) return;

  if (icons.length === 0) {
    icons = Array.from(chaos.children, createIcon);
    chaos.classList.add("is-animated");
  }
  lastTime = performance.now();
  frame = requestAnimationFrame(animateChaos);
}

chaos.addEventListener("pointermove", (event) => {
  const box = chaos.getBoundingClientRect();
  cursor.x = event.clientX - box.left - chaos.clientLeft;
  cursor.y = event.clientY - box.top - chaos.clientTop;
  cursor.active = true;
});

for (const type of ["pointerleave", "pointercancel"]) {
  chaos.addEventListener(type, () => {
    cursor.active = false;
  });
}

new ResizeObserver(() => {
  area.width = chaos.clientWidth;
  area.height = chaos.clientHeight;
  // The icons are smaller on phones.
  for (const icon of icons) icon.size = icon.element.offsetWidth;
}).observe(chaos);

new IntersectionObserver(([entry]) => {
  isOnScreen = entry.isIntersecting;
  updateChaos();
}).observe(chaos);

reducedMotion.addEventListener("change", updateChaos);

/* ── Fade in on scroll ────────────────────────────────── */

const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("is-waiting");
      revealObserver.unobserve(entry.target);
    }
  },
  { rootMargin: "0px 0px -10% 0px" },
);

if (!reducedMotion.matches) {
  for (const element of document.querySelectorAll("[data-reveal]")) {
    // Leave what is already on screen or above it, for example after a reload further down.
    if (element.getBoundingClientRect().top < window.innerHeight) continue;
    element.classList.add("is-waiting");
    revealObserver.observe(element);
  }
}

/* ── Navigation ───────────────────────────────────────── */

const nav = document.querySelector(".nav");
const mobileMenu = document.getElementById("mobile-menu");

function updateNav() {
  nav.classList.toggle("is-scrolled", window.scrollY > 16);
}

window.addEventListener("scroll", updateNav, { passive: true });
updateNav();

mobileMenu.addEventListener("click", (event) => {
  if (event.target.closest("a")) mobileMenu.hidePopover();
});

/* ── Footer ───────────────────────────────────────────── */

document.getElementById("year").textContent = String(new Date().getFullYear());
