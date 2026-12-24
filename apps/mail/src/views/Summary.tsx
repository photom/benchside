import type { PartialReport, SummaryLine } from '@benchside/mail';
import { Icon } from '@benchside/ui';
import { PlacedFindingList } from './Findings.tsx';
import { resultPhrase, resultText, resultTone, TONE_ICONS } from './labels.ts';
import { DMARC_NAMES, errorsOf, sectionId, sectionsOf } from './sections.ts';

const METHOD_NAMES = { spf: 'SPF', dkim: 'DKIM', dmarc: 'DMARC', arc: 'ARC' } as const;
/** PAGE-2 */
const MAX_ERRORS = 5;

/** The answer first (REQ-MAIL-002, REQ-SITE-002): a tile per method, then the errors behind them. */
export function Summary({ report }: { report: PartialReport }) {
  if (report.summary.length === 0) return null;
  const shown = new Set(sectionsOf(report).map((s) => s.id));
  const errors = errorsOf(report);
  const more = errors.length - MAX_ERRORS;
  return (
    <section aria-label="Summary">
      <h2 class="visually-hidden">Summary</h2>
      <ul class="tiles">
        {report.summary.map((line) => (
          <Tile key={sectionId(line)} line={line} linked={shown.has(sectionId(line))} />
        ))}
      </ul>
      <PlacedFindingList items={errors.slice(0, MAX_ERRORS)} />
      {more > 0 && (
        <p class="note more">
          {more === 1 ? '1 more error is' : `${more} more errors are`} listed in the sections below.
        </p>
      )}
    </section>
  );
}

/** PAGE-1: one line per method; SUM-4 adds one per DMARC mode. */
function Tile({ line, linked }: { line: SummaryLine; linked: boolean }) {
  const name = line.mode ? DMARC_NAMES[line.mode] : METHOD_NAMES[line.method];
  const tone = resultTone(line.result);
  // "offline; 1 set": the reason first, then the disposition and counts.
  const detail = [
    line.reason,
    line.disposition && `disposition ${line.disposition}`,
    Object.entries(line.counts)
      .map(([key, n]) => countText(key, n))
      .join(', '),
  ]
    .filter(Boolean)
    .join('; ');
  return (
    <li class="tile" data-tone={tone}>
      {linked ? (
        <a class="name" href={`#${sectionId(line)}`}>
          {name}
        </a>
      ) : (
        <span class="name">{name}</span>
      )}
      <p class="word">
        <Icon name={TONE_ICONS[tone]} /> {resultText(line.result)}
      </p>
      {detail && <p class="detail">{detail}</p>}
    </li>
  );
}

/** `sets` counts ARC instances; every other key is a result. */
function countText(key: string, n: number): string {
  if (key === 'sets') return n === 1 ? '1 set' : `${n} sets`;
  return `${n} ${resultPhrase(key)}`;
}
