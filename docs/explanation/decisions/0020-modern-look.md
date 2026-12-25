# 0020: A modern look with cards, a mat, and the answer first

## Context

- [REQ-SITE-002](../requirements/REQ-SITE-002-answer-first.md) asks for a clearer look. [0018](0018-shared-look.md) stays: one theme in `@benchside/ui`, system fonts, no `style` attributes.
- A [mock-up](../ui-mockups/modern-look.html) of home, the mail start page, and the mail results was reviewed and accepted.
- The mock-up covers three pages. The shared theme changes all five.

## Decision

```mermaid
flowchart TD
  mock["Mock-up<br/>home, mail start, mail results"] --> theme["theme.css<br/>tokens, cards, drop zone, tiles, findings"]
  mock --> parts["@benchside/ui<br/>Icon, Finding, DropZone, AppHeader"]
  theme & parts --> all["mail, zip, pdf, dmarc-aggregate"]
  theme --> home[home]
  mock --> mail["Mail only<br/>tiles, section list, name-value lists"]
```

| Choice | Why |
|---|---|
| Every top-level `section` of `main` is a card. `.card` gives the same look to a nested part | A new section cannot forget the look. View files stay as they are |
| The mat, a blue surface with a fine grid, appears only on the home hero and, as a tint, on the drop zone | It marks the place where a file is laid down. Elsewhere it would be decoration |
| `DropZone` keeps one `label` and one `input`. Choosing a file changes only its texts and its CSS | The input stays in the page, so keyboard focus stays on it, and drops still work (SITE-12) |
| `DropZone` remembers the file's name itself | No app needs it for anything else |
| The theme keeps `prefers-color-scheme` blocks. The mock-up used `light-dark()` | One block per theme is what 0018 set up and what the contrast test reads. `light-dark()` would only spell the same values differently |
| `Icon` draws inline SVG paths in `currentColor` | No request, no `data:` URL, and the icons follow the theme and forced colors |
| `Finding` in `@benchside/ui` replaces three copies | Mail, ZIP, and PDF each had the same markup and severity words |
| `--ground` names the color a part sits on. A card sets it to its own color | The table edge shadows and the chart marks must match their background, in a card and outside one |
| The section list is in the mail app only | It is the longest report. The part moves to `@benchside/ui` when a second app needs it |
| Tile words are 1.375 rem, not the mock-up's 1.75 rem | Five tiles share a row. "Permanent error" would split inside a word at the larger size |
| The ARC hops stay a table. The mock-up showed one hop as a list | A chain is read by comparing hops. There is no single result per hop to put in a heading |

## Consequences

- The charts sit on white (light) or `#1a1e25` (dark) now. The path colors were checked again on both ([DMARC UI design](../dmarc-aggregate-design/ui.md#color)).
- Home repeats five icon paths in its HTML, because it has no script. A change to an icon in `icons.ts` must be made there too; a test compares them.
- A card takes 34 px of a phone's width. A 320 px page leaves 254 px for a chart, above the 240 px a chart needs (SITE-11).
