# UI

Requirements: [REQ-MAIL-002](../requirements/REQ-MAIL-002-explain-results.md), [REQ-MAIL-009](../requirements/REQ-MAIL-009-delivery-details.md), [REQ-MAIL-010](../requirements/REQ-MAIL-010-dns-control.md).

## Layout

```
┌──────────────────┬───────────────────────────┬────────────────────────────┐
│ InputPanel       │ OptionsPanel              │ EnvelopePanel              │
│ drop / paste     │ DMARC mode, DoH, offline, │ IP, HELO, MAIL FROM,       │
│                  │ sensitive queries, time   │ RCPT TO, boundary picker   │
├──────────────────┴───────────────────────────┴────────────────────────────┤
│ Summary: SPF pass · DKIM 1 pass 1 fail · DKIM2 none · DMARC pass · ARC none │
├──────────────────────────────────────────────┬────────────────────────────┤
│ MethodDetail                                 │ SourceView                 │
│   TraceTree                                  │   header block,            │
│   FindingList                                │   highlighted evidence     │
├──────────────────────────────────────────────┼────────────────────────────┤
│ DnsLog                                       │ ExportButton               │
└──────────────────────────────────────────────┴────────────────────────────┘
```

## Component tree

```mermaid
flowchart TD
  App --> InputPanel & OptionsPanel & EnvelopePanel & Summary
  Summary --> MethodDetail
  MethodDetail --> TraceTree & FindingList
  App --> SourceView & DnsLog & ExportButton
  TraceTree & FindingList & DnsLog -- "select(evidence)" --> SourceView
```

## Evidence selection

```mermaid
sequenceDiagram
  actor U as User
  participant F as FindingList
  participant S as store
  participant V as SourceView

  U->>F: click finding
  F->>S: select(evidence[0])
  S-->>V: selected = bytes(1203, 1290)
  V->>V: scroll line into view, highlight range
  V-->>U: focus moves to highlighted line
```

| Evidence | Target |
|---|---|
| `header` | SourceView, whole field |
| `bytes` | SourceView, exact range |
| `dns` | DnsLog row |

## SourceView

| Concern | Design |
|---|---|
| Size | Header block only by default; body on demand |
| Rendering | Virtual scrolling: fixed line height, render visible lines + 20 above and below |
| Text | `TextDecoder('utf-8', { fatal: false })` per line; control characters shown as `␍`, `␊`, `·` |
| Highlight | Ranges mapped to (line, column) by binary search over line starts |

## Accessibility

| Rule |
|---|
| Every result shows a text label, not only color |
| Summary lines are buttons; Enter expands |
| Trace is a `tree` role with arrow-key navigation |
| Selecting evidence moves focus to SourceView and announces the field name |
| Experimental results (DKIM2) carry a visible "experimental" label |

## Current build (SPF, DKIM, DMARC, ARC)

The full layout above is the target. The page grows towards it method by method.

```mermaid
flowchart TD
  App --> Drop["DropZone<br/>prompt, then file row (SITE-12)"]
  App --> Options["Options<br/>DMARC modes"]
  Options -- "change re-runs the last file" --> App
  App --> Summary["Summary<br/>one tile per line, then errors (PAGE-1, PAGE-2)"]
  App --> Nav["SectionList<br/>one link per section (PAGE-3)"]
  App --> Delivery["DeliveryDetails<br/>client IP, HELO, MAIL FROM"]
  App --> Receiver[Receiver results]
  App --> Spf["SpfDetail<br/>one tree per identity"]
  App --> Dkim["DkimDetail<br/>one card per signature"]
  App --> Dmarc["DmarcDetail<br/>one section per mode:<br/>DMARCbis, DMARC1"]
  App --> Arc["ArcDetail<br/>one row per hop"]
  App --> Notes["Notes<br/>findings of no single result"]
  App --> Headers["Header fields<br/>id=field-N, value + used by"]
  App --> Refs["References<br/>RFC list"]
  Delivery & Spf & Dkim & Dmarc & Arc & Receiver --> Steps["HowChecked<br/>steps + RFC links (CITE-1)"]
  App --> DnsLog["DnsLog<br/>id=dns-qN"]
  Delivery & Spf & Dkim & Dmarc & Arc -- "evidence link" --> Headers & DnsLog
```

| Element | Shows | REQ |
|---|---|---|
| Options | DMARC modes as two checkboxes, RFC 9989 and RFC 7489, both checked by default. At least one stays checked. A change re-runs the analysis of the last file | DMARC-27 |
| File row | The drop zone after a file is chosen: its name and "Open another file" (SITE-12). It shares one card with the summary | REQ-SITE-002 |
| Summary | One tile per line: the method as a link to its section, the result in words with an icon, and a detail line. DKIM: "Pass", "1 pass, 1 fail"; "None" without signatures. ARC: "Pass", "2 sets". DMARC (RFC 9989): "Fail", "disposition reject", and a second tile for RFC 7489 when that mode is selected. A `not-evaluated` reason comes before the counts: "offline; 1 set". Under the tiles: up to 5 errors from all sections, each with its place | REQ-MAIL-002, PAGE-1, PAGE-2, PAGE-5, SUM-1, SUM-2, SUM-4, SUM-5 |
| Section list | Links to the sections shown, beside them from 64 rem up, where it stays in view; above them in one scrolling row on narrower pages | PAGE-3, PAGE-4 |
| Delivery details | Client IP, HELO, MAIL FROM, each with the header field and rule it came from (ENV-15), or "not found" | REQ-MAIL-009 |
| SPF | Per identity (MAIL FROM, HELO): domain, result in words with its reason, counters (DNS terms / 10, void lookups / 2), findings, and the record tree: each record with its domain, each term with its outcome and DNS links; `include`/`redirect` nest; the matching term is marked | REQ-MAIL-003, SPF-18, SPF-19 |
| DKIM card | `d=`, `s=`, result as text, the `not-evaluated` reason, findings with severity | REQ-MAIL-002, REQ-MAIL-004 |
| Trace (`<details>`) | Tags, signed header fields, key query, header hash input, body hash computed vs `bh=` | DKIM-16 |
| Canonical body | Shown open when the computed body hash differs from `bh=`; marked when only the first 64 KiB is shown | REQ-MAIL-004 |
| DMARC | One section per selected mode: "DMARC (RFC 9989, DMARCbis)" and "DMARC (RFC 7489, DMARC1)", each with its own "How this is checked" steps. Each shows: author domain, result in words with its reason, where the record was found and its text, the organizational domain and how it was chosen, the policy in effect (`p`/`sp`/`np`, test mode), the disposition (with `pct` weights: `reject (50%), quarantine (50%)`), findings, and an alignment table: identifier, domain, its SPF/DKIM result, strict or relaxed, organizational domain, aligned, counts. RFC 7489 adds the PSL rule and version, and with several author domains one line per domain | REQ-MAIL-006, DMARC-3, DMARC-7, DMARC-18 |
| ARC chain | Chain result in words with its reason; the oldest hop whose message signature still verifies (ARC-6); the chain's findings; a table with one row per hop: instance, sealer `d=` and `s=` and seal time (`t=` in UTC, as written when it is not decimal seconds; from the message signature when the seal is missing), `cv=`, message signature result, seal result, the hop's own results (AAR authserv-id and its entries worded as in receiver results, or "(no results)"), links to the ARC fields and key queries | REQ-MAIL-007, ARC-10 |
| Evidence | In-page links: `header` → the header list item, `dns` → the DNS log row. Every finding list (SPF, DKIM, DMARC, ARC, receiver results, Notes) uses the same `FindingList` view | REQ-MAIL-002 |
| Header fields | Every field's name in order. A field some check reads (REP-9) also shows which checks read it ("Read by: DKIM, DMARC") and its value as written (REP-10): one line per folded line, wrapping. Each whitespace character that starts a continuation line shows as a `<SP>` or `<TAB>` marker, and so does every other tab. Markers are styled spans with an `aria-label` ("space", "tab"), so they never read as header text | REQ-MAIL-013 |
| How this is checked | A closed `<details>` at the end of each method section: an ordered list of steps, each with its RFC links and its reason (CITE-1, CITE-2). The data lives in `views/citations.ts`; a test checks it against the citations reference page | REQ-MAIL-014 |
| References | Last section on the page: each RFC with number, title, and link (CITE-3) | REQ-MAIL-014 |
| DNS log | Query ID, name, type, result, DNSSEC flag (`n/a` when no answer was received), cache hit, purpose | DNS-15 |

- The heading, the drop zone, the options, and the results stack top to bottom without overlapping, at any width. A browser test checks their boxes.
- Result words are always text; color and icon are only further cues (PAGE-5).
- `views/sections.ts` decides which sections a report has. The section list and the tile links both read it; a test compares it with the page.
- `not-evaluated` reads "Not evaluated (offline)", never like a failure.
- Views live in `apps/mail/src/views/`; `summarizeDkim` (SUM-2) lives in the package.
