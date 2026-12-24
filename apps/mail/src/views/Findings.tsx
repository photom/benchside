import type { Finding as FindingData } from '@benchside/mail';
import { Finding } from '@benchside/ui';
import { EvidenceLinks } from './Evidence.tsx';
import type { PlacedError } from './sections.ts';

/** The one way findings are shown: severity, message, and evidence links (REQ-MAIL-002). */
export function FindingList({ findings }: { findings: readonly FindingData[] }) {
  return <PlacedFindingList items={findings.map((finding) => ({ finding }))} />;
}

/** The same list, each finding with the place it belongs to (PAGE-2). */
export function PlacedFindingList({ items }: { items: readonly PlacedError[] }) {
  if (items.length === 0) return null;
  return (
    <ul class="findings">
      {items.map(({ place, finding }, i) => (
        <Finding key={i} severity={finding.severity}>
          {place !== undefined && `${place}: `}
          {finding.message}
          <EvidenceLinks evidence={finding.evidence} />
        </Finding>
      ))}
    </ul>
  );
}
