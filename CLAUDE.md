# Website Design Recreation

Goal: turn a reference image (screenshot or mockup) into a single page that looks the same.

## Workflow

When the user provides a reference image, plus optional CSS classes, style tokens or notes:

1. **Inspect the reference.** Note its width in px. That's the desktop viewport to test at.
   List its sections top to bottom (e.g. nav, hero, features, pricing, footer), the fonts, the color
   palette as hex values, and anything you can't tell from the image (hover states, hidden menus,
   the mobile layout). If something important is ambiguous, ask once before building.
2. **Generate** `index.html` with Tailwind via CDN. Put every content block in a top-level element
   with `data-section="<name>"` (e.g. `data-section="hero"`) so each one can be screenshotted on its own.
3. **Screenshot** the page:
   `node scripts/screenshot.mjs index.html <reference-width>,390`
   This saves full-page and per-section PNGs to `.tmp/screens/`.
   Open them with the Read tool and look at them. Never compare from memory of the code.
4. **Compare** your screenshot with the reference, section by section, checking:
   - Spacing and padding (in px)
   - Font family, size, weight, line height and letter spacing
   - Colors (exact hex values)
   - Alignment, positioning and element order
   - Border radii, borders, shadows and effects
   - Image and icon size, crop and placement
   - Text content (copy it word for word from the reference)
   - Responsive behavior at 390px wide
5. **Write down every mismatch** before fixing anything, specifically:
   "hero heading is 32px, reference is 40px", "gap between cards is 16px, should be 24px".
6. **Fix** each one in the HTML/Tailwind code.
7. **Re-screenshot and compare again.** Repeat steps 3–7.

**When to stop:** do at least 2 comparison rounds. Stop when no visible differences remain
(everything within ~2–3px of the reference), or when the user says so. After 5 rounds, stop and
report what still differs and why, instead of looping forever.

**Each round, report:** the round number, what you fixed, and what's still off.

## Technical defaults

- Tailwind CSS via CDN: `<script src="https://cdn.tailwindcss.com"></script>`.
  Put custom colors and fonts in `tailwind.config` inside a `<script>` tag. Avoid guessing with
  arbitrary values everywhere.
- Fonts: use the matching Google Font. If you can't identify it, pick the closest one and say which.
- Images: use `https://placehold.co/<width>x<height>` at the reference's exact sizes when no
  source images are given.
- Icons: inline SVG (Heroicons or Lucide style). No icon font libraries.
- Mobile-first responsive layout.
- One self-contained `index.html` unless the user asks otherwise.
- Screenshots and other scratch files go in `.tmp/`, never in the project root.

## Rules

- Match the reference exactly. Don't "improve" the design.
- Don't add features, sections or content that aren't in the reference.
- If the user gives CSS classes or style tokens, use them verbatim.
- Keep the code clean but simple: inline Tailwind classes are fine, and no components or build step
  unless asked.
- Use semantic HTML (`header`, `nav`, `main`, `section`, `footer`), real `<button>` and `<a>`
  elements, and `alt` text on images.
- When describing mismatches, always give the measured value and the target value.
- If you can't verify something (e.g. a hover state the image doesn't show), say so rather than guess.

## Setup (first time only)

```
npm install puppeteer
```
