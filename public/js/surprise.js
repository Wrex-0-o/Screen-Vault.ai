// "Surprise me" flourish. On the home page the wheel spins to a random winner, the poster
// pops with a burst of sparks, then a ring sweeps across the screen into the film's page.
// Elsewhere the burst comes from the button itself. Plain navigation if motion is reduced.
(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let busy = false;

  function burst(x, y) {
    const el = document.createElement("div");
    el.className = "burst";
    el.style.left = x + "px";
    el.style.top = y + "px";
    const colors = ["var(--accent)", "var(--accent-text)", "var(--fg)"];
    let html = '<span class="shock"></span>';
    for (let i = 0; i < 18; i++) {
      const a = i * 20 + (Math.random() * 10 - 5);
      const d = 90 + Math.random() * 90;
      html += `<span class="spark${i % 3 === 0 ? " is-long" : ""}" style="--a:${a}deg;--d:${d}px;--c:${colors[i % 3]}"></span>`;
    }
    el.innerHTML = html;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }

  function iris(x, y) {
    const el = document.createElement("div");
    el.className = "iris";
    el.style.setProperty("--x", x + "px");
    el.style.setProperty("--y", y + "px");
    el.innerHTML = `<span class="iris-ring"></span><span class="iris-fill"><span class="iris-label">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="7.5" r="1.6" fill="currentColor"/><circle cx="16.3" cy="13.5" r="1.6" fill="currentColor"/><circle cx="7.7" cy="13.5" r="1.6" fill="currentColor"/></svg>
      Rolling the reel…</span></span>`;
    document.body.appendChild(el);
    return wait(780);
  }

  function go(url) {
    try { sessionStorage.setItem("sv-iris", "1"); } catch (e) {}
    location.href = url;
  }

  async function surprise(link, e) {
    if (busy) return;
    busy = true;
    // Close the phone side panel first so the wheel is in view
    const panel = document.querySelector("[data-menu][data-open]");
    if (panel) { document.querySelector("[data-menu-close]").click(); await wait(320); }

    const wheel = window.SVWheel;
    if (wheel && wheel.cards.length) {
      const pick = Math.floor(Math.random() * wheel.cards.length);
      const card = await wheel.spinTo(pick, 1800);
      card.classList.add("is-chosen");
      // The panel's on-screen box is the union of its front strips
      const rects = [...card.querySelectorAll(".slice:not(.slice-back)")].map((n) => n.getBoundingClientRect());
      const left = Math.min(...rects.map((r) => r.left)), right = Math.max(...rects.map((r) => r.right));
      const top = Math.min(...rects.map((r) => r.top)), bottom = Math.max(...rects.map((r) => r.bottom));
      const x = (left + right) / 2, y = (top + bottom) / 2;
      await wait(120);
      burst(x, y);
      await wait(480);
      await iris(x, y);
      go(card.href);
    } else {
      const r = link.getBoundingClientRect();
      const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
      burst(x, y);
      await wait(320);
      await iris(x, y);
      go(link.href);
    }
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href="/surprise"]');
    if (!link || reduceMotion || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    surprise(link, e);
  });

  // Back button: if the browser restores this page from cache, clear the leftover overlay
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll(".iris, .burst").forEach((n) => n.remove());
    document.querySelectorAll(".is-chosen").forEach((n) => n.classList.remove("is-chosen"));
    busy = false;
  });
})();
