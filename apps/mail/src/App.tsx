import type { AuthResult, DmarcMode, FieldUse, Finding, PartialReport } from '@benchside/mail';
import { AppHeader, DropZone } from '@benchside/ui';
import { useRef, useState } from 'preact/hooks';
import { ArcDetail } from './views/ArcDetail.tsx';
import { DeliveryDetails } from './views/DeliveryDetails.tsx';
import { DkimDetail } from './views/DkimDetail.tsx';
import { DmarcDetail } from './views/DmarcDetail.tsx';
import { DnsLog } from './views/DnsLog.tsx';
import { FieldValue } from './views/FieldValue.tsx';
import { FindingList } from './views/Findings.tsx';
import { HowChecked, References } from './views/HowChecked.tsx';
import { entryText } from './views/labels.ts';
import { SectionList } from './views/SectionList.tsx';
import { SourceLinks } from './views/SourceLinks.tsx';
import { SpfDetail } from './views/SpfDetail.tsx';
import { State } from './views/State.tsx';
import { Summary } from './views/Summary.tsx';
import { notesOf, sectionsOf } from './views/sections.ts';
import type { WorkerHost } from './worker/host.ts';

type Status =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'done'; report: PartialReport }
  | { kind: 'failed'; message: string };

export function App({ host }: { host: WorkerHost }) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [modes, setModes] = useState<readonly DmarcMode[]>(['rfc9989', 'rfc7489']);
  // The latest modes, for a run that started before the user changed them.
  const currentModes = useRef(modes);
  // The bytes of the file named on the page, so an option change can analyze it again.
  const last = useRef<Uint8Array | null>(null);
  // Counts the chosen files: a read or a report of an earlier one is dropped (SITE-12).
  const choice = useRef(0);

  async function analyze(file: File) {
    choice.current++;
    last.current = null;
    await run(async () => new Uint8Array(await file.arrayBuffer()));
  }

  async function run(read: () => Promise<Uint8Array>) {
    const mine = choice.current;
    setStatus({ kind: 'running' });
    try {
      const bytes = await read();
      if (mine !== choice.current) return;
      last.current = bytes;
      const report = await host.analyze(bytes, { dmarcModes: currentModes.current });
      if (mine !== choice.current) return;
      setStatus({ kind: 'done', report });
    } catch (error) {
      if (mine !== choice.current) return;
      // A newer request for the same file replaced this one; its own result will be shown.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setStatus({ kind: 'failed', message: String(error) });
    }
  }

  return (
    <main>
      <AppHeader
        title="Mail analyzer"
        privacy="Your message stays in this browser. Only DNS lookups of domain names go out, over DNS-over-HTTPS."
      />
      {/* One element before and after the choice, so the file picker inside keeps its focus (SITE-12). */}
      <div class={status.kind === 'idle' ? 'answer' : 'answer card'}>
        <DropZone
          icon="mail"
          prompt="Drop an .eml file here"
          accept=".eml,message/rfc822"
          onFile={(file) => void analyze(file)}
        />
        {status.kind === 'running' && <p role="status">Analyzing…</p>}
        {status.kind === 'failed' && <p role="alert">Analysis failed: {status.message}</p>}
        {status.kind === 'done' && <Summary report={status.report} />}
      </div>
      <Options
        modes={modes}
        onChange={(next) => {
          setModes(next);
          currentModes.current = next;
          const bytes = last.current;
          if (bytes) void run(async () => bytes);
        }}
      />
      {status.kind === 'done' && <Report report={status.report} />}
    </main>
  );
}

const MODE_OPTIONS: readonly { mode: DmarcMode; label: string }[] = [
  { mode: 'rfc9989', label: 'RFC 9989 (DMARCbis)' },
  { mode: 'rfc7489', label: 'RFC 7489 (DMARC1)' },
];

/** DMARC-27: the DMARC modes to evaluate; at least one stays checked. */
function Options({
  modes,
  onChange,
}: {
  modes: readonly DmarcMode[];
  onChange: (modes: readonly DmarcMode[]) => void;
}) {
  return (
    <section aria-label="Options" class="options">
      <fieldset>
        <legend>DMARC versions to check</legend>
        {MODE_OPTIONS.map(({ mode, label }) => {
          const checked = modes.includes(mode);
          return (
            <label key={mode}>
              <input
                type="checkbox"
                checked={checked}
                disabled={checked && modes.length === 1}
                onChange={() =>
                  onChange(
                    MODE_OPTIONS.map((o) => o.mode).filter((m) =>
                      m === mode ? !checked : modes.includes(m),
                    ),
                  )
                }
              />
              {label}
            </label>
          );
        })}
      </fieldset>
    </section>
  );
}

/** PAGE-3, PAGE-4: the section list and the sections it links to. */
function Report({ report }: { report: PartialReport }) {
  return (
    <div class="report">
      <SectionList sections={sectionsOf(report)} />
      <div class="cards">
        <DeliveryDetails envelope={report.envelope} />
        <ReceiverResults results={report.receiver.results} findings={report.findings} />
        <SpfDetail spf={report.spf} />
        <DkimDetail results={report.dkim} />
        <DmarcDetail dmarc={report.dmarc} />
        <ArcDetail arc={report.arc} />
        <Notes notes={notesOf(report)} />
        <HeaderFields report={report} />
        <DnsLog entries={report.dnsLog} />
        <References />
      </div>
    </div>
  );
}

function ReceiverResults({
  results,
  findings,
}: {
  results: readonly AuthResult[];
  findings: readonly Finding[];
}) {
  // Findings about one field (authres.untrusted, authres.syntax) are shown with it.
  const about = (field: number) =>
    findings.filter((f) => f.evidence.some((e) => e.kind === 'header' && e.index === field));
  return (
    <section aria-label="Receiver results" class="card" id="receiver">
      <h2>Receiver results</h2>
      {results.length === 0 && <p>No Authentication-Results field.</p>}
      {results.map((r) => (
        <article key={r.field} class="item">
          <h3 class="item-head">
            <span>{r.authservId || '(no authserv-id)'}</span>{' '}
            <State
              tone={r.trusted ? 'good' : 'warning'}
              word={r.trusted ? 'Trusted' : 'Untrusted'}
            />
          </h3>
          <p>
            <SourceLinks field={r.field} />
          </p>
          <FindingList findings={about(r.field)} />
          <ul class="entries">
            {r.entries.map((e, i) => (
              <li key={i}>{entryText(e)}</li>
            ))}
          </ul>
        </article>
      ))}
      <HowChecked method="receiver" />
    </section>
  );
}

/** Findings of no single receiver result (notesOf). */
function Notes({ notes }: { notes: readonly Finding[] }) {
  if (notes.length === 0) return null;
  return (
    <section aria-label="Notes" class="card" id="notes">
      <h2>Notes</h2>
      <FindingList findings={notes} />
    </section>
  );
}

const FIELD_USE_NAMES: Record<FieldUse, string> = {
  delivery: 'Delivery details',
  dkim: 'DKIM',
  dmarc: 'DMARC',
  arc: 'ARC',
  receiver: 'Receiver results',
};

/** REQ-MAIL-013: every field's name; the fields a check reads also show who reads them and the value. */
function HeaderFields({ report }: { report: PartialReport }) {
  return (
    <section aria-label="Header fields" class="card" id="fields">
      <h2>{report.headers.length} header fields</h2>
      <ol class="fields">
        {report.headers.map((h) => (
          <li key={h.index} id={`field-${h.index + 1}`}>
            {h.name || '(malformed line)'}
            {h.usedBy.length > 0 && (
              <>
                {' '}
                <span class="used-by">
                  Read by: {h.usedBy.map((u) => FIELD_USE_NAMES[u]).join(', ')}
                </span>
                <FieldValue value={h.value ?? ''} />
              </>
            )}
          </li>
        ))}
      </ol>
      <p>{report.hasBody ? 'Body present.' : 'Headers only.'}</p>
    </section>
  );
}
