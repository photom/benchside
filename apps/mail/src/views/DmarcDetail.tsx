import type { DmarcMode, DmarcModeResult, DmarcResults } from '@benchside/mail';
import { TableScroll } from '@benchside/ui';
import { type ComponentChildren, Fragment } from 'preact';
import { FindingList } from './Findings.tsx';
import { HowChecked } from './HowChecked.tsx';
import { resultText } from './labels.ts';
import { ResultState } from './State.tsx';
import { DMARC_NAMES } from './sections.ts';

const TITLES: Record<DmarcMode, string> = {
  rfc9989: 'DMARC (RFC 9989, DMARCbis)',
  rfc7489: 'DMARC (RFC 7489, DMARC1)',
};

/** One section per evaluated mode: result, record, policy, disposition, and alignment (REQ-MAIL-006). */
export function DmarcDetail({ dmarc }: { dmarc: DmarcResults }) {
  return (
    <>
      {(['rfc9989', 'rfc7489'] as const).map((key) => {
        const mode = dmarc[key];
        if (!mode) return null;
        return (
          <section key={key} aria-label={DMARC_NAMES[key]} class="card" id={`dmarc-${key}`}>
            <h2>{TITLES[key]}</h2>
            <Mode mode={mode} />
            <HowChecked method={key} />
          </section>
        );
      })}
    </>
  );
}

function Mode({ mode }: { mode: DmarcModeResult }) {
  return (
    <article class="item">
      <h3 class="item-head">
        <span>{mode.authorDomain ?? 'No author domain'}</span>{' '}
        <ResultState result={mode.result} reason={mode.reason} />
      </h3>
      {mode.perDomain && (
        // DMARC-3: the mode result above comes from the deciding domain.
        <ul data-part="per-domain">
          {mode.perDomain.map((d) => (
            <li key={d.authorDomain}>
              {d.authorDomain}: {resultText(d.result, d.reason)}
              {d.policy !== undefined && ` (policy ${d.policy})`}
            </li>
          ))}
        </ul>
      )}
      <Facts mode={mode} />
      <FindingList findings={mode.findings} />
      {mode.alignment.length > 0 && (
        <TableScroll label="Alignment">
          <table>
            <thead>
              <tr>
                <th>Identifier</th>
                <th>Domain</th>
                <th>Result</th>
                <th>Alignment</th>
                <th>Organizational domain</th>
                <th>Aligned</th>
                <th>Counts</th>
              </tr>
            </thead>
            <tbody>
              {mode.alignment.map((row, i) => (
                <tr key={i}>
                  <td>{row.identifier.toUpperCase()}</td>
                  <td>{row.domain}</td>
                  <td>{resultText(row.authResult)}</td>
                  <td>{row.mode}</td>
                  <td>{row.orgDomain ?? ''}</td>
                  <td>{row.aligned ? 'yes' : 'no'}</td>
                  <td>{row.counts ? 'yes' : 'no'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </article>
  );
}

/** The record, how the domain and the policy were chosen, and the outcome, as name-value pairs. */
function Facts({ mode }: { mode: DmarcModeResult }) {
  const facts: [string, ComponentChildren][] = [];
  if (mode.record !== undefined) {
    facts.push([
      'Record',
      <>
        <code>{mode.record}</code> at _dmarc.{mode.recordAt}
      </>,
    ]);
  }
  if (mode.orgDomain !== undefined) {
    const list = mode.pslVersion === undefined ? '' : `; list ${mode.pslVersion}`;
    facts.push(['Organizational domain', `${mode.orgDomain} (${mode.orgDomainRule}${list})`]);
  }
  if (mode.policy !== undefined) {
    const lowered = mode.testing && mode.declaredPolicy !== mode.policy ? ', lowered by t=y' : '';
    facts.push(['Policy', `${mode.policy} (${mode.policySource}${lowered})`]);
  }
  if (mode.disposition !== undefined) {
    facts.push([
      'Disposition',
      mode.dispositions
        ? mode.dispositions.map((d) => `${d.disposition} (${d.weight}%)`).join(', ')
        : mode.disposition,
    ]);
  }
  if (mode.queryIds.length > 0) {
    facts.push([
      'DNS queries',
      mode.queryIds.map((id, i) => [
        i > 0 && ', ',
        <a key={id} href={`#dns-${id}`}>
          DNS {id}
        </a>,
      ]),
    ]);
  }
  if (facts.length === 0) return null;
  return (
    <dl>
      {facts.map(([name, value]) => (
        <Fragment key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
