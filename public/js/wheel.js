// 3D poster wheel: spins with the mouse wheel, drag/swipe, arrow keys, and slowly on its own.
(() => {
  const stage = document.querySelector("[data-wheel]");
  if (!stage) return;
  const ring = stage.querySelector("[data-ring]");
  const cards = [...ring.querySelectorAll("[data-card]")];
  const N = cards.length;
  const STEP = 360 / N;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let angle = 0;          // current rotation in degrees
  let velocity = 0;       // degrees per frame
  let lastInput = 0;      // timestamp of the last user interaction
  let tilt = -20, radius = 700;
  const AUTO = reduceMotion ? 0 : -0.045;
  // Ring radius as a share of the screen width. Smaller = more compact (panels never overlap).
  const RING_SIZE = { desktop: 0.28, phone: 0.9 };
  // Sideways tilt of the whole ring in degrees (positive = clockwise / to the right).
  const ROLL = 30;
  // Poster size multiplier (1 = original size).
  const CARD_SCALE = 1.5;
  const S = Number(getComputedStyle(ring).getPropertyValue("--S")) || 4; // strips per panel

  // The ring orbits the hero text: its centre sits on the headline, the back of the ring shows
  // above it, and the front passes just below the search bar.
  function layout() {
    const w = innerWidth, h = innerHeight;
    const small = w < 640;
    const content = document.querySelector("[data-hero-content]");
    const rect = content ? content.getBoundingClientRect() : { top: h * 0.35, bottom: h * 0.6 };
    const top = rect.top + scrollY, bottom = rect.bottom + scrollY;
    const cy = (top + bottom) / 2;
    // Big panels: the front one may tuck its top quarter behind the search bar.
    const footerGap = small ? 52 : 46, tuck = 0.25;
    const [minH, maxH] = small ? [240, 340] : [300, 440];
    const baseH = Math.max(minH, Math.min(maxH, (h - footerGap - bottom) / (1 - tuck)));
    const cardH = Math.round(baseH * CARD_SCALE);
    const cardW = Math.round(cardH / 1.5);
    const gap = small ? 16 : 24;
    radius = Math.round(Math.max((N * (cardW + gap)) / (2 * Math.PI), w * (small ? RING_SIZE.phone : RING_SIZE.desktop)));
    const P = small ? 950 : 1400;          // perspective
    const oy = cy - h * 0.32;              // camera looks down from above the ring
    // Find the tilt that puts the front panel's centre at the target height
    const target = bottom + baseH * (0.5 - tuck);
    let deg = 3;
    for (; deg < 55; deg += 0.25) {
      const t = (deg * Math.PI) / 180;
      const s = P / (P - radius * (Math.cos(t) - 1));
      if (oy + (cy + radius * Math.sin(t) - oy) * s >= target) break;
    }
    tilt = -deg;
    const set = (k, v) => stage.style.setProperty(k, v);
    set("--card-w", cardW + "px");
    set("--card-h", cardH + "px");
    set("--radius", radius + "px");
    set("--step", STEP + "deg");
    set("--slice-a", ((cardW / S / radius) * 180) / Math.PI + "deg");
    set("--ring-y", Math.round(cy) + "px");
    set("--persp", P + "px");
    set("--po-y", Math.round(oy) + "px");
  }

  function render() {
    ring.style.transform = `translateZ(${-radius}px) rotateZ(${ROLL}deg) rotateX(${tilt}deg) rotateY(${angle}deg)`;
  }

  // Scripted spin (used by "Surprise me"): eases from the current angle to a target.
  let spin = null;
  function spinTo(index, duration = 2200) {
    // Card i faces the viewer when angle = -i * STEP (mod 360). Spin at least 2 full turns.
    const base = -index * STEP;
    const target = base + 360 * Math.floor((angle - 720 - base) / 360);
    return new Promise((resolve) => {
      spin = { from: angle, to: target, start: performance.now(), duration: reduceMotion ? 1 : duration, resolve };
    });
  }
  window.SVWheel = { spinTo, cards };

  function tick(now) {
    const idle = now - lastInput > 2200;
    if (spin) {
      const t = Math.min(1, (now - spin.start) / spin.duration);
      const prev = angle;
      angle = spin.from + (spin.to - spin.from) * (1 - (1 - t) ** 4); // ease-out
      velocity = angle - prev;
      if (t >= 1) {
        velocity = 0;
        lastInput = now + 5000; // stay put on the chosen poster
        const done = spin.resolve; spin = null; done(cards[((Math.round(-angle / STEP) % N) + N) % N]);
      }
    } else if (!dragging) {
      angle += velocity;
      velocity *= 0.94;
      if (idle) velocity += (AUTO - velocity) * 0.02;
    }
    render();
    requestAnimationFrame(tick);
  }

  // Mouse wheel / trackpad
  addEventListener("wheel", (e) => {
    if (spin) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    velocity = Math.max(-6, Math.min(6, velocity - d * 0.01));
    lastInput = performance.now();
  }, { passive: true });

  // Drag / swipe (horizontal); vertical touch still scrolls the page
  let dragging = false, startX = 0, lastX = 0, moved = 0, pointerId = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || spin) return;
    dragging = true; moved = 0; startX = lastX = e.clientX; pointerId = e.pointerId;
    velocity = 0; lastInput = performance.now();
  });
  addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    moved = Math.max(moved, Math.abs(e.clientX - startX));
    if (moved > 4) stage.classList.add("is-dragging");
    const k = innerWidth < 640 ? 0.32 : 0.16;
    angle += dx * k;
    velocity = dx * k;
    lastInput = performance.now();
  });
  const endDrag = () => { dragging = false; stage.classList.remove("is-dragging"); lastInput = performance.now(); };
  addEventListener("pointerup", endDrag);
  addEventListener("pointercancel", endDrag);
  // A drag that ends on a poster shouldn't count as a click on it
  stage.addEventListener("click", (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);

  // Arrow keys spin it by one poster (but not while typing)
  addEventListener("keydown", (e) => {
    if (spin || e.target.closest("input, textarea")) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      velocity += (e.key === "ArrowLeft" ? 1 : -1) * STEP * 0.06;
      lastInput = performance.now();
    }
  });

  // Swap in real posters when the server has them
  fetch("/api/posters")
    .then((r) => (r.ok ? r.json() : []))
    .then((list) => {
      const byId = new Map(list.map((m) => [m.id, m.poster]));
      cards.forEach((card) => {
        const id = card.dataset.id;
        const src = byId.get(id);
        if (!src) return;
        const img = new Image();
        img.onload = () => {
          card.style.setProperty("--img", `url("${src.replace(/"/g, "%22")}")`);
          card.classList.add("has-poster");
        };
        img.src = src;
      });
    })
    .catch(() => { });

  layout();
  addEventListener("resize", layout);
  document.fonts?.ready.then(layout); // hero height changes once the web fonts load
  requestAnimationFrame(tick);
})();
