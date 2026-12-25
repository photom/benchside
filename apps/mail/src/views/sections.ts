import type { DmarcMode, Finding, PartialReport, SummaryLine } from '@benchside/mail';

/** DMARC section names; the tiles and the section list use the same words. */
export const DMARC_NAMES: Record<DmarcMode, string> = {
  rfc9989: 'DMARC (RFC 9989)',
  rfc7489: 'DMARC (RFC 7489)',
};

export interface Section {
  /** The element's id, for links. */
  readonly id: string;
  readonly name: string;
}

/** IN-13: findings not shown with a receiver result (those carry its field as evidence). */
export function notesOf(report: PartialReport): Finding[] {
  const resultFields = new Set(report.receiver.results.map((r) => r.field));
  return report.findings.filter(
    (f) => !f.evidence.some((e) => e.kind === 'header' && resultFields.has(e.index)),
  );
}

/** PAGE-4: the sections the page shows for a report, in page order. */
export function sectionsOf(report: PartialReport): Section[] {
  const { dmarc } = report;
  const all: [boolean, string, string][] = [
    [true, 'delivery', 'Delivery details'],
    [true, 'receiver', 'Receiver results'],
    [true, 'spf', 'SPF'],
    [report.dkim.length > 0, 'dkim', 'DKIM'],
    [dmarc.rfc9989 !== undefined, 'dmarc-rfc9989', DMARC_NAMES.rfc9989],
    [dmarc.rfc7489 !== undefined, 'dmarc-rfc7489', DMARC_NAMES.rfc7489],
    [report.arc.result !== 'none', 'arc', 'ARC'],
    [notesOf(report).length > 0, 'notes', 'Notes'],
    [true, 'fields', 'Header fields'],
    [report.dnsLog.length > 0, 'dns', 'DNS queries'],
    [true, 'references', 'References'],
  ];
  return all.filter(([shown]) => shown).map(([, id, name]) => ({ id, name }));
}

/** The id of the section a summary line is about; the page may not have it (PAGE-1). */
export const sectionId = (line: SummaryLine) =>
  line.mode ? `${line.method}-${line.mode}` : line.method;

/** An error with the place it belongs to, if it belongs to one. */
export interface PlacedError {
  readonly place?: string;
  readonly finding: Finding;
}

/** PAGE-2: every finding of severity `error`, in page order. */
export function errorsOf(report: PartialReport): PlacedError[] {
  const { spf, dkim, dmarc, arc } = report;
  const groups: [string | undefined, readonly Finding[]][] = [
    ['SPF MAIL FROM', spf.mailFrom.findings],
    ['SPF HELO', spf.helo.findings],
    ...dkim.map((r, i): [string, readonly Finding[]] => [
      `DKIM signature ${i + 1}${r.d === undefined ? '' : ` (${r.d})`}`,
      r.findings,
    ]),
    [DMARC_NAMES.rfc9989, dmarc.rfc9989?.findings ?? []],
    [DMARC_NAMES.rfc7489, dmarc.rfc7489?.findings ?? []],
    ['ARC', arc.findings],
    [undefined, report.findings],
  ];
  return groups.flatMap(([place, findings]) =>
    findings
      .filter((f) => f.severity === 'error')
      .map((finding) => (place === undefined ? { finding } : { place, finding })),
  );
}
