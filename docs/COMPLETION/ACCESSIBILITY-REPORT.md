# Accessibility report

The target is WCAG 2.2 level AA, and every page must pass all axe checks.

## Automated checks (axe-core 4.14 through `@axe-core/playwright`)

The checks are in `frontend/e2e/accessibility.spec.ts`. They use these rule tags: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` and `best-practice`.

Pages checked:
- The dashboard
- `/paths`
- A domain page (`/learn/angular`)
- Two lesson pages, one with code and a quiz
- `/diagrams`
- An interactive diagram
- `/library`
- `/interview`
- `/login` and `/register`
- The 404 page
- The signed-in account page

Each page was checked in **dark and light themes**, at a **desktop size (1280×800) and a mobile size (390×844)**. Two more checks cover open overlays at 390 px: the mobile navigation menu and the Ctrl+K search dialog.

**Result: 53 checks, 0 violations.** Colour contrast is part of these checks, in both themes.

## Keyboard and focus (checked in the E2E journeys)

- Ctrl+K opens the search dialog. Typing filters the results, and Enter opens one.
- Interactive diagrams move between steps with ArrowLeft and ArrowRight. Each diagram has a text version of all its steps in a `<details>` element, for screen reader users and for anyone who prefers text.
- Quiz answers are native radio buttons grouped in `fieldset`/`legend`. The score is announced through `role="status"`.
- Toggle buttons such as Bookmark and Mark complete expose `aria-pressed`.
- Theme changes are remembered and applied before the first paint, so the page does not flash in the wrong colours.

## Limitations

- Only automated checks and keyboard paths covered by the scripted journeys were done. **No manual testing with a screen reader** (NVDA, JAWS or VoiceOver) was done. Automated tools find only part of all WCAG problems.
- Zooming to 200% and 400% (reflow) was not checked page by page. The 390 px mobile run partly covers it.
- Every example's code output is shown as preformatted text. Very long lines scroll sideways inside their own box rather than wrap.
