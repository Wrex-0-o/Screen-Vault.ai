// Title / IMDb ID toggle for every search bar on the page.
document.querySelectorAll("[data-search]").forEach((form) => {
  const pill = form.querySelector("[data-pill]");
  const modeInput = form.querySelector("[data-mode-input]");
  const input = form.querySelector('input[name="q"]');
  const buttons = [...form.querySelectorAll("[data-mode]")];

  function select(btn, focus) {
    buttons.forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
    modeInput.value = btn.dataset.mode;
    input.placeholder = input.dataset[btn.dataset.mode === "id" ? "placeholderId" : "placeholderTitle"];
    pill.style.width = btn.offsetWidth + "px";
    pill.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
    if (focus) input.focus();
  }

  buttons.forEach((b) => b.addEventListener("click", () => select(b, true)));
  // Pasting an IMDb ID or link flips the toggle for you
  input.addEventListener("input", () => {
    if (/\btt\d{7,9}\b/i.test(input.value)) select(buttons.find((b) => b.dataset.mode === "id"));
  });
  form.addEventListener("submit", () => form.setAttribute("data-loading", ""));
  // Coming back with the browser's Back button shouldn't leave the button disabled
  addEventListener("pageshow", () => form.removeAttribute("data-loading"));

  const initial = buttons.find((b) => b.getAttribute("aria-checked") === "true") || buttons[0];
  document.fonts.ready.then(() => select(initial));
  select(initial);
});
