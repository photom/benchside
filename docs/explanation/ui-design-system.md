# UI design system

The shared look of every benchside app. It lives in `@benchside/ui`: `theme.css`, `AppHeader`, `DropZone`, `Finding`, `Icon`, and `TableScroll`. Why: [0018](decisions/0018-shared-look.md), [0020](decisions/0020-modern-look.md).

```mermaid
flowchart TD
  tokens["Tokens<br/>color, type, space, radius, shadow"] --> base["Base<br/>page, headings, links, focus, code"]
  tokens --> parts["Shared parts<br/>header, cards, tiles, buttons, fields, drop zone,<br/>key-value list, tables, findings"]
  base & parts --> apps["Each app's style.css<br/>only its own parts"]
```

## Tokens

### Color

Contrast is the lowest over the surfaces the color is drawn on, light then dark.

| Token | Light | Dark | Use | Contrast |
|---|---|---|---|---|
| `--surface` | `#f5f6f8` | `#111419` | Page | — |
| `--surface-raised` | `#ffffff` | `#1a1e25` | Cards, buttons, fields | — |
| `--surface-sunken` | `#eceef2` | `#0b0d11` | Code blocks, tiles, plain findings | — |
| `--ground` | the surface below | the surface below | What a part sits on: the page, or its card | — |
| `--ink` | `#12161c` | `#eceff4` | Text | 15.6, 13.1 |
| `--muted` | `#525a67` | `#a3acba` | Labels, notes | 5.9, 6.6 |
| `--line` | `#dfe3e9` | `#2b313b` | Dividers, card edges | decorative |
| `--border` | `#7f8896` | `#6b7585` | Control edges | 3.0, 3.2 |
| `--accent` | `#2148c7` | `#93b0ff` | Links, focus ring, main button | 6.4, 7.1 |
| `--accent-hover`, `--on-accent` | `#1a3aa3`, `#ffffff` | `#b3c7ff`, `#0b1230` | Main button: hover fill, text | 7.4, 8.6 |
| `--accent-soft` | `#e9eefc` | `#1b2540` | Drop zone, checked option, link target | — |
| `--mat`, `--on-mat` | `#1d3fae`, `#ffffff` | `#172a63`, `#ffffff` | Home hero | 8.8, 13.5 |
| `--warning` | `#fab219` | same | Marks beside words | — |
| `--good-ink`, `--warning-ink`, `--critical-ink` | `#0a6e2c`, `#865300`, `#b3261e` | `#5fd08a`, `#f3bd4f`, `#ff938a` | Status words and icons | 5.5 or more |
| `--good-soft`, `--warning-soft`, `--critical-soft` | `#e5f4ea`, `#fdf1dc`, `#fdeae8` | `#14291d`, `#2e2413`, `#351b1a` | Tiles and findings with a status | — |

- Text tokens reach 4.5:1 (WCAG 1.4.3). Control borders reach 3:1 (WCAG 1.4.11).
- Status color never carries meaning alone. A word ("Warning", "differs", "Trusted") sits beside it.
- Chart colors are not here. They belong to the app that draws the chart (DMARC: [UI design](dmarc-aggregate-design/ui.md#color)).

### Type, space, shape

| Token | Value | Use |
|---|---|---|
| `--font` | `system-ui, sans-serif` | All text. No web fonts: they would be a request to another host |
| `--mono` | `ui-monospace, …` | Code, hex, header values |
| `--text-s`, base, `--text-l`, `--text-xl` | 0.875, 1, 1.25, 1.375 rem | Labels and table heads; body; h2; tile words |
| `--space-1` … `--space-7` | 0.25, 0.5, 0.75, 1, 1.5, 2, 3 rem | All margins and padding |
| `--radius-s`, `--radius-m` | 0.5, 0.875 rem | Controls, tiles, findings; cards, drop zone |
| `--shadow`, `--shadow-lift` | soft, two sizes | Cards; a home card under the pointer |
| `--page` | 72 rem | Widest content |

## Shared parts

| Part | Markup | States |
|---|---|---|
| App header | `AppHeader title privacy` | — |
| Icon | `Icon name`: an inline SVG in the text color, hidden from assistive technology (SITE-13) | — |
| Card | every `main > section`; `.card` for a nested part | — |
| Tile | `.tiles` around `.tile`: a name, then a large word (`.word`) or number | — |
| Button | `<button>`, or `.button` on a label that wraps a file input; `.main` for the page's first action | hover: ink border; focus: accent ring (on the label while its input has focus); disabled: half opacity |
| Link-like button | `button.link` | as a link |
| Field | `select`, `input[type=number]`, `input[type=text]` | focus: accent ring |
| Check box, radio | native, `accent-color` | — |
| Group | `fieldset` + `legend` | — |
| Drop zone | `DropZone icon prompt accept`; DMARC `Input` uses the class `.drop` | `data-active="true"`: solid border, stronger tint; `data-chosen="true"`: one row with the file name (SITE-12) |
| Key-value list | `dl` with `dt`, `dd` pairs | two columns: label, value; one column under 30 rem |
| Item | `.item`: one of several results in a card, with a line between them | — |
| Table | `TableScroll label` around a `table`; numbers use tabular figures; column heads small, row heads at body size; `td.long` for a one-token cell; `.nowrap` for dates and times | the area scrolls sideways when the table is wider than the page (SITE-9); a soft shadow marks each edge with more to scroll |
| Finding | `Finding severity` in `ul.findings`: icon, severity word, text | error, warning: tinted; info: sunken |
| Note | `.note` | muted text |
| Error | `.error` | critical ink |

- Buttons and fields are at least 24 px tall. Link-like buttons in table rows and check boxes inside their label use the WCAG 2.5.8 exceptions (SITE-7).
- Focus shows a 2 px accent ring outside the element.
- Motion: a transition sits inside `@media (prefers-reduced-motion: no-preference)`, so it never runs for users who turned motion off.
- Inside a card, children stack with one space between them. A part with its own layout (`.filters`) sets its children's margins itself.

## App header

```text
▤ benchside               ← link to home, with the brand icon
ZIP analyzer              ← the page's only h1
🔒 Your file stays …      ← privacy line, muted, with a lock icon
[extra lines]             ← optional, after the privacy line
```

| App | Privacy line |
|---|---|
| Mail | Your message stays in this browser. Only DNS lookups of domain names go out, over DNS-over-HTTPS. |
| ZIP, PDF | Your file stays in this browser. This page cannot connect anywhere. |
| DMARC aggregate | Your files never leave this browser. If you turn on host-name lookup, source IP addresses go to the DNS provider you pick. |

Each line states what leaves the browser, opt-in features included ([privacy model](privacy-model.md), SITE-2).

## Home

```mermaid
flowchart TD
  bar["Bar: brand, source link"] --> hero["Hero on the mat<br/>h1, promise, drawing of a file in layers"]
  hero --> cards["One card per tool<br/>icon, name, sentence, Opens, Sends (SITE-3)"]
```

- The tool's name is the link; the sentence and the facts stay plain, selectable text.
- The drawing is decoration. It hides under 60 rem.
- Home has no script. Its `style.css` imports `theme.css`, and its HTML holds the icons inline.

## How changes are checked

| Check | Where | Catches |
|---|---|---|
| Contrast of every text and border color on every surface it is drawn on | `theme.test.ts` reads `theme.css` (SITE-5), in CI | A token edit that drops below 4.5:1 or 3:1 |
| Keyboard reach and focus ring | browser tests (SITE-6, SITE-9), in CI | Hidden inputs, missing rings, unreachable scroll areas |
| Home cards and icons | `test/repo/home.test.ts` reads home's HTML (SITE-3, SITE-13), in CI | A missing fact, an icon that differs from `icons.ts` |
| Mail results at 390 px and 1280 px | browser tests (SITE-9, PAGE-3), in CI | Sideways scrolling, a section list on top of the sections |
| Label in name | component tests (SITE-10), in CI | A chart part whose name leaves out its visible words |
| Automated scan | axe-core, by hand: five pages with a sample loaded, light, dark, and a 640 px viewport (200% zoom) | Missing names and roles, reflow |
| Look | screenshots, by hand: five pages at 1280 and 390 px, light and dark | Overlap, clipping, and wrapping that tests do not measure |

- The last scan (2026-11-13) covered the look before [0020](decisions/0020-modern-look.md). It found no violations except one false positive. The scan and the screenshots are due again for the current look.
- axe's experimental label-in-name rule (`label-content-name-mismatch`) joins the separate SVG text of a chart part without a space ("mail227"). No name can match that, so the rule flags DMARC cause bars whose names do hold their visible words. SITE-10 tests that property directly.

## Rules for app stylesheets

| Do | Don't |
|---|---|
| Use tokens: `var(--muted)`, `var(--space-3)` | Hard-code a hex value or a spacing number |
| Add a part to `theme.css` once a second app needs it | Copy a rule from another app |
| Use classes and data attributes | Use `style` attributes (blocked by the CSP) |
| Mix a status color into a background with `color-mix()` | Pick a new tint per app |
