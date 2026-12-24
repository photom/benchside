# Requirements

What users need and why. Each record is written like an ADR.

```mermaid
flowchart LR
  req[Requirement<br/><i>what + why</i>] -- "specified by" --> spec[Specification<br/>docs/reference]
  req -- "constrains" --> adr[Design decision<br/>decisions/]
  req -- "acceptance criteria" --> test[Tests]
  spec -- "rules → scenarios" --> test
```

| Status | Meaning |
|---|---|
| Proposed | Under discussion |
| Accepted | Agreed; specs and tests follow it |
| Superseded | Replaced by another record (linked) |

## Whole site

| ID | Title | Status |
|---|---|---|
| [REQ-SITE-001](REQ-SITE-001-one-look.md) | One readable, accessible look across the tools | Accepted |
| [REQ-SITE-002](REQ-SITE-002-answer-first.md) | A clear, modern look that puts the answer first | Accepted |

## Mail analyzer

| ID | Title | Status |
|---|---|---|
| [REQ-MAIL-001](REQ-MAIL-001-local-only.md) | Analyze messages without sending them anywhere | Accepted |
| [REQ-MAIL-002](REQ-MAIL-002-explain-results.md) | Explain every result with evidence | Accepted |
| [REQ-MAIL-003](REQ-MAIL-003-spf.md) | Evaluate SPF | Accepted |
| [REQ-MAIL-004](REQ-MAIL-004-dkim.md) | Verify DKIM | Accepted |
| [REQ-MAIL-005](REQ-MAIL-005-dkim2.md) | Verify DKIM2 (experimental) | Accepted |
| [REQ-MAIL-006](REQ-MAIL-006-dmarc.md) | Evaluate DMARC under both versions | Accepted |
| [REQ-MAIL-007](REQ-MAIL-007-arc.md) | Validate ARC | Accepted |
| [REQ-MAIL-008](REQ-MAIL-008-receiver-results.md) | Compare with the receiver's results | Accepted |
| [REQ-MAIL-009](REQ-MAIL-009-delivery-details.md) | Inferred, editable delivery details | Accepted |
| [REQ-MAIL-010](REQ-MAIL-010-dns-control.md) | Control what DNS lookups reveal | Accepted |
| [REQ-MAIL-011](REQ-MAIL-011-export.md) | Export the report | Accepted |
| [REQ-MAIL-012](REQ-MAIL-012-robust-responsive.md) | Robust and responsive analysis | Accepted |
| [REQ-MAIL-013](REQ-MAIL-013-show-used-header-fields.md) | Show the header fields the checks read | Accepted |
| [REQ-MAIL-014](REQ-MAIL-014-cite-standards.md) | Cite the standard behind each step | Accepted |

## ZIP analyzer

| ID | Title | Status |
|---|---|---|
| [REQ-ZIP-001](REQ-ZIP-001-local-only.md) | Analyze archives without sending them anywhere | Accepted |
| [REQ-ZIP-002](REQ-ZIP-002-show-structure.md) | Show the archive's structure | Accepted |
| [REQ-ZIP-003](REQ-ZIP-003-zip64.md) | Read ZIP64 archives | Accepted |
| [REQ-ZIP-004](REQ-ZIP-004-nested-archives.md) | Open nested archives | Accepted |
| [REQ-ZIP-005](REQ-ZIP-005-robust-responsive.md) | Robust and responsive analysis | Accepted |
| [REQ-ZIP-006](REQ-ZIP-006-security-checks.md) | Warn about archives built to harm extraction | Accepted |
| [REQ-ZIP-007](REQ-ZIP-007-reader-disagreement.md) | Show where ZIP readers would disagree | Accepted |
| [REQ-ZIP-008](REQ-ZIP-008-parameters.md) | Adjustable analysis parameters | Accepted |
| [REQ-ZIP-009](REQ-ZIP-009-hex-view.md) | Hex view of records and fields | Accepted |
| [REQ-ZIP-010](REQ-ZIP-010-extra-fields.md) | Decode more extra fields | Accepted |

Not yet planned in detail: content checks (file types, CRC-32 of every entry).

## PDF analyzer

| ID | Title | Status |
|---|---|---|
| [REQ-PDF-001](REQ-PDF-001-local-only.md) | Analyze PDFs without sending them anywhere | Accepted |
| [REQ-PDF-002](REQ-PDF-002-show-structure.md) | Show the file structure | Accepted |
| [REQ-PDF-003](REQ-PDF-003-robust-responsive.md) | Robust and responsive analysis | Accepted |
| [REQ-PDF-004](REQ-PDF-004-show-document.md) | Show the document and its pages | Accepted |
| [REQ-PDF-005](REQ-PDF-005-actions.md) | Find the actions a PDF can perform | Accepted |
| [REQ-PDF-006](REQ-PDF-006-other-scripts.md) | Find scripts outside actions | Accepted |

Planned next: decrypting files with an empty user password, rebuilding broken files, embedded files, hex view.

## DMARC aggregate report analyzer

Aggregate reports only (RFC 9990; RFC 7489 §7.2). Failure reports (RFC 9991; RFC 7489 §7.3) are out of scope.

| ID | Title | Status |
|---|---|---|
| [REQ-DMARC-001](REQ-DMARC-001-local-only.md) | Read reports without sending them anywhere | Accepted |
| [REQ-DMARC-002](REQ-DMARC-002-both-formats.md) | Read both aggregate report formats and show which one each report uses | Accepted |
| [REQ-DMARC-003](REQ-DMARC-003-combine-reports.md) | Combine many reports from many receivers | Accepted |
| [REQ-DMARC-004](REQ-DMARC-004-source-table.md) | Show each sending source with its results | Accepted |
| [REQ-DMARC-005](REQ-DMARC-005-classify.md) | Classify delivery paths and causes of failure | Accepted |
| [REQ-DMARC-006](REQ-DMARC-006-enforcement.md) | Show what a stricter policy would change | Accepted |
| [REQ-DMARC-007](REQ-DMARC-007-visualize.md) | Visualize the combined reports | Accepted |
| [REQ-DMARC-008](REQ-DMARC-008-reverse-lookup.md) | Optional reverse lookup of source IPs | Accepted |
| [REQ-DMARC-009](REQ-DMARC-009-robust-responsive.md) | Robust and responsive analysis | Accepted |
| [REQ-DMARC-010](REQ-DMARC-010-live-results.md) | Show results while the analysis runs | Accepted |
| [REQ-DMARC-011](REQ-DMARC-011-bulk-input.md) | Take in many gzip reports at once | Accepted |

Not yet planned in detail: opening the report emails themselves (`.eml`), CSV export.
