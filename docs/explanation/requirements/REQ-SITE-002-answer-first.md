# REQ-SITE-002: A clear, modern look that puts the answer first

Status: Accepted

## Need

```mermaid
flowchart LR
  q1["Which tool opens my file?<br/>What does it send?"] --> home[Home]
  q2["What is the answer?"] --> top["Top of the results"]
  q3["Where is the detail?"] --> list["Section list, cards"]
```

- The first shared look ([REQ-SITE-001](REQ-SITE-001-one-look.md)) made the pages consistent, but plain. Every section looked alike, so nothing stood out as the answer.
- After a file was chosen, the drop zone stayed as large as before and did not say which file the results were for.
- Home did not say which files a tool opens or what it sends. Users learned that only after opening the tool.
- Mail results are up to eleven sections long. The only way to a section was to scroll.

## Requirement

- Home must say, for each tool, which files it opens and what it sends.
- The results must name the file they are for and offer the next file, without taking the space of the first choice.
- Mail results must start with one clear answer per method and the errors behind it, and must lead to every section.
- Pages must separate their sections clearly, in the light and the dark theme.
- Everything REQ-SITE-001 asks for still holds: contrast, keyboard, phone widths, and no request to another host.

## Rationale

- People triage first and read details second. The page should be built in that order.
- The choice of a tool depends on what it opens and what it sends, so home should answer both.

## Alternatives rejected

| Alternative | Why not |
|---|---|
| Restyle only home and mail | The tools would look different from each other again |
| Tabs for the mail sections | Hides evidence. Links between findings and header fields would jump between tabs |
| Web fonts and photos for a stronger brand | A request to another host, or a larger page |

## Acceptance

- Home shows "Opens" and "Sends" for every tool.
- After a file is chosen, its name and "Open another file" replace the prompt. Drag and drop still works, and keyboard focus stays on the file picker.
- Mail results show one tile per summary line with its result in words. Every section on the page has a link in the section list, and every link has its section.
- All color pairs of the new surfaces meet SITE-5, checked by a test that reads `theme.css`.
- In a real browser at 390 px, mail results do not scroll sideways.

## Specified in

- [Site-wide UI specification](../../reference/site/README.md): SITE-1, SITE-3, SITE-5, SITE-12, SITE-13
- [Mail report, results page](../../reference/mail/report.md#results-page): PAGE-1 to PAGE-5
- [0020](../decisions/0020-modern-look.md)
