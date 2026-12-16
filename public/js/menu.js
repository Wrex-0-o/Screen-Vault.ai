// Phone side panel for the header buttons.
(() => {
  const panel = document.querySelector("[data-menu]");
  const backdrop = document.querySelector("[data-menu-backdrop]");
  const openBtn = document.querySelector("[data-menu-open]");
  if (!panel || !openBtn) return;
  const focusables = () => [...panel.querySelectorAll("a, button")];

  function open() {
    panel.inert = false;
    panel.setAttribute("data-open", "");
    backdrop.setAttribute("data-open", "");
    openBtn.setAttribute("aria-expanded", "true");
    document.documentElement.style.overflow = "hidden";
    focusables()[0]?.focus();
  }
  function close(returnFocus = true) {
    if (!panel.hasAttribute("data-open")) return;
    panel.removeAttribute("data-open");
    backdrop.removeAttribute("data-open");
    panel.inert = true;
    openBtn.setAttribute("aria-expanded", "false");
    document.documentElement.style.overflow = "";
    if (returnFocus) openBtn.focus();
  }

  openBtn.addEventListener("click", open);
  backdrop.addEventListener("click", () => close());
  panel.querySelector("[data-menu-close]").addEventListener("click", () => close());

  addEventListener("keydown", (e) => {
    if (!panel.hasAttribute("data-open")) return;
    if (e.key === "Escape") return close();
    if (e.key === "Tab") {
      // Keep keyboard focus inside the panel while it's open
      const items = focusables(), first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // Rotating to a wider screen shows the normal header again
  matchMedia("(min-width: 640px)").addEventListener("change", (e) => e.matches && close(false));
  // Coming back with the Back button shouldn't show the panel still open
  addEventListener("pageshow", () => close(false));
})();
