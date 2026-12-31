const CRUISE_SPEED = 38; // px per second
const MAX_SPEED = 420;
const CURSOR_RADIUS = 130; // px from the cursor to the middle of an icon
const CURSOR_FORCE = 2600; // px per second², right at the cursor
const ICON_FORCE = 260; // keeps icons from piling up
const CALM_DOWN = 1.6; // how fast a pushed icon slows down again

interface ChaosIcon {
  element: HTMLElement;
  size: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  spin: number;
}

interface Point {
  x: number;
  y: number;
}

function createIcon(element: HTMLElement): ChaosIcon {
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

function getMiddle({ x, y, size }: ChaosIcon): Point {
  return { x: x + size / 2, y: y + size / 2 };
}

// Pushes the icon away from a point, harder the closer it is.
function pushAway(icon: ChaosIcon, from: Point, radius: number, force: number, seconds: number) {
  const middle = getMiddle(icon);
  const dx = middle.x - from.x;
  const dy = middle.y - from.y;
  const distance = Math.hypot(dx, dy) || 1;
  if (distance >= radius) return;

  const push = force * (1 - distance / radius) * seconds;
  icon.vx += (dx / distance) * push;
  icon.vy += (dy / distance) * push;
}

// Brings a pushed icon back to its normal speed, without stopping it.
function adjustSpeed(icon: ChaosIcon, seconds: number) {
  const speed = Math.hypot(icon.vx, icon.vy) || 1;
  const eased = CRUISE_SPEED + (speed - CRUISE_SPEED) * Math.exp(-CALM_DOWN * seconds);
  const scale = Math.min(eased, MAX_SPEED) / speed;
  icon.vx *= scale;
  icon.vy *= scale;
}

function bounceOffWalls(icon: ChaosIcon, box: HTMLElement) {
  const maxX = box.clientWidth - icon.size;
  const maxY = box.clientHeight - icon.size;

  if (icon.x < 0) icon.vx = Math.abs(icon.vx);
  if (icon.x > maxX) icon.vx = -Math.abs(icon.vx);
  if (icon.y < 0) icon.vy = Math.abs(icon.vy);
  if (icon.y > maxY) icon.vy = -Math.abs(icon.vy);

  icon.x = Math.min(Math.max(icon.x, 0), maxX);
  icon.y = Math.min(Math.max(icon.y, 0), maxY);
}

function drawIcon({ element, x, y, phase, spin }: ChaosIcon, time: number) {
  const angle = Math.sin(time * spin + phase) * 12;
  const scale = 1 + Math.sin(time * 1.4 + phase) * 0.06;
  element.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${scale})`;
}

function moveIcons(icons: ChaosIcon[], box: HTMLElement, cursor: Point | null, seconds: number) {
  for (const icon of icons) {
    if (cursor) pushAway(icon, cursor, CURSOR_RADIUS, CURSOR_FORCE, seconds);
    for (const other of icons) {
      if (other !== icon) {
        pushAway(icon, getMiddle(other), icon.size * 1.3, ICON_FORCE, seconds);
      }
    }

    adjustSpeed(icon, seconds);
    icon.x += icon.vx * seconds;
    icon.y += icon.vy * seconds;
    bounceOffWalls(icon, box);
  }
}

// Lets the children of the box drift around, bounce off its walls and move away from the cursor.
// Runs only while the box is on screen and motion is allowed. While it runs, the box has
// `data-animated`, which must place the icons in the top left corner. Returns a function that stops
// it and puts the icons back.
export function startChaosAnimation(box: HTMLElement): () => void {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const { signal } = listeners;
  let icons: ChaosIcon[] = [];
  let cursor: Point | null = null;
  let isOnScreen = false;
  let frame = 0;
  let lastTime = 0;

  function animate(now: number) {
    // A long pause, for example in a hidden tab, must not make the icons jump.
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    moveIcons(icons, box, cursor, seconds);
    for (const icon of icons) drawIcon(icon, now / 1000);
    frame = requestAnimationFrame(animate);
  }

  function reset() {
    cancelAnimationFrame(frame);
    delete box.dataset.animated;
    for (const icon of icons) icon.element.style.transform = "";
    icons = [];
  }

  function update() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) return reset();
    if (!isOnScreen) return;

    if (icons.length === 0) {
      icons = Array.from(box.children as HTMLCollectionOf<HTMLElement>, createIcon);
      box.dataset.animated = "";
    }
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function handlePointerMove(event: PointerEvent) {
    const { left, top } = box.getBoundingClientRect();
    cursor = {
      x: event.clientX - left - box.clientLeft,
      y: event.clientY - top - box.clientTop,
    };
  }

  function forgetCursor() {
    cursor = null;
  }

  // The icons are smaller on phones.
  const resizeObserver = new ResizeObserver(() => {
    for (const icon of icons) icon.size = icon.element.offsetWidth;
  });
  const screenObserver = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    update();
  });

  resizeObserver.observe(box);
  screenObserver.observe(box);
  reducedMotion.addEventListener("change", update, { signal });
  box.addEventListener("pointermove", handlePointerMove, { signal });
  box.addEventListener("pointerleave", forgetCursor, { signal });
  box.addEventListener("pointercancel", forgetCursor, { signal });

  return () => {
    resizeObserver.disconnect();
    screenObserver.disconnect();
    listeners.abort();
    reset();
  };
}
