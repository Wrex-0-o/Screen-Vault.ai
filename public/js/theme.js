// Light/dark toggle. The initial theme is set by the inline script in head.ejs.
(() => {
  const root = document.documentElement;
  const buttons = document.querySelectorAll("[data-theme-toggle]");
  const sync = () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    buttons.forEach((b) => b.setAttribute("aria-label", `Switch to ${next} theme`));
  };
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
      sync();
    })
  );
  sync();
})();
