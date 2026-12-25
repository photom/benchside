import type { Finding as FindingData } from '@benchside/pdf';
import { Finding, offset } from '@benchside/ui';

export function Findings({ findings }: { findings: readonly FindingData[] }) {
  return (
    <section aria-label="Findings">
      <h2>Findings</h2>
      {findings.length === 0 ? (
        <p>No findings.</p>
      ) : (
        <ul class="findings">
          {findings.map((f, i) => (
            <Finding key={i} severity={f.severity}>
              {f.message} <code>{f.id}</code>
              {f.clause && <> · ISO 32000-1 {f.clause}</>}
              {f.offset !== undefined && <> · offset {offset(f.offset)}</>}
              {f.object !== undefined && <> · object {f.object}</>}
            </Finding>
          ))}
        </ul>
      )}
    </section>
  );
}
