import type { DmarcModeResult, PartialReport } from '@benchside/mail';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App.tsx';
import { REFERENCES, STEPS } from './views/citations.ts';
import type { WorkerHost } from './worker/host.ts';

let root: HTMLElement;
afterEach(() => {
  render(null, root);
  root.remove();
});

function mount(host: WorkerHost) {
  root = document.createElement('div');
  document.body.append(root);
  act(() => render(<App host={host} />, root));
  return root;
}

const emptyReport: PartialReport = {
  headers: [],
  hasBody: false,
  received: [],
  boundary: null,
  referenceTime: '2026-10-24T00:00:00.000Z',
  summary: [],
  receiver: { results: [], comparisons: [] },
  dkim: [],
  envelope: {},
  spf: {
    mailFrom: { result: 'none', counters: { dnsTerms: 0, voids: 0 }, findings: [] },
    helo: { result: 'none', counters: { dnsTerms: 0, voids: 0 }, findings: [] },
  },
  dmarc: {
    rfc9989: { result: 'none', testing: false, alignment: [], queryIds: [], findings: [] },
  },
  arc: { result: 'none', sets: [], findings: [] },
  dnsLog: [],
  findings: [],
};

async function choose(container: HTMLElement, content: string) {
  const input = container.querySelector('input[type=file]') as HTMLInputElement;
  const file = new File([content], 'm.eml', { type: 'message/rfc822' });
  Object.defineProperty(input, 'files', { value: [file] });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 0));
  });
}

/** PAGE-1: each tile as [method, result, detail]. */
const tiles = (c: Element) =>
  [...c.querySelectorAll('[aria-label="Summary"] .tile')].map((t) =>
    ['.name', '.word', '.detail'].map((part) => t.querySelector(part)?.textContent?.trim() ?? ''),
  );

/** The name-value pairs inside `e`, names as keys. */
const pairs = (e: Element | null | undefined) =>
  Object.fromEntries(
    [...(e?.querySelectorAll('dt') ?? [])].map((dt) => [
      dt.textContent,
      dt.nextElementSibling?.textContent,
    ]),
  );

describe('App', () => {
  it('SITE-1, SITE-2: given the page, when opened, then the home link, one h1, and the mail privacy line', () => {
    mount({ analyze: async () => emptyReport });
    expect(root.querySelector('header a.home')?.getAttribute('href')).toBe('../');
    expect([...root.querySelectorAll('h1')].map((h) => h.textContent)).toEqual(['Mail analyzer']);
    expect(root.querySelector('header .privacy')?.textContent).toBe(
      'Your message stays in this browser. Only DNS lookups of domain names go out, over DNS-over-HTTPS.',
    );
  });

  it('REQ-MAIL-001: given a chosen file, when analyzed, then its bytes go to the worker host', async () => {
    let received: Uint8Array | undefined;
    const host: WorkerHost = {
      analyze: async (bytes) => {
        received = bytes;
        return emptyReport;
      },
    };
    await choose(mount(host), 'From: a\r\n\r\n');
    expect(new TextDecoder().decode(received)).toBe('From: a\r\n\r\n');
  });

  it('SITE-12: given a chosen file, when analyzed, then its name shows and the same picker stays in the page', async () => {
    const container = mount({ analyze: async () => emptyReport });
    const picker = container.querySelector('input[type=file]');
    expect(container.querySelector('.drop')?.textContent).toBe(
      'Drop an .eml file here Choose a file',
    );
    await choose(container, 'x');
    expect(container.querySelector('.drop')?.textContent).toBe('m.eml Open another file');
    expect(container.querySelector('input[type=file]')).toBe(picker);
  });

  it('given a report, when shown, then every header name is listed in order', async () => {
    const report: PartialReport = {
      ...emptyReport,
      headers: [
        { index: 0, name: 'From', usedBy: [] },
        { index: 1, name: '', usedBy: [] },
        { index: 2, name: 'Subject', usedBy: [] },
      ],
      hasBody: true,
    };
    const container = mount({ analyze: async () => report });
    await choose(container, 'x');
    const items = [...container.querySelectorAll('[aria-label="Header fields"] li')].map(
      (li) => li.textContent,
    );
    expect(items).toEqual(['From', '(malformed line)', 'Subject']);
    expect(container.textContent).toContain('3 header fields');
    expect(container.textContent).toContain('Body present.');
  });

  it('REQ-MAIL-013: given fields a check reads, when shown, then each shows who reads it and its value; other fields show the name only', async () => {
    const report: PartialReport = {
      ...emptyReport,
      headers: [
        { index: 0, name: 'From', usedBy: ['dkim', 'dmarc'], value: ' a@example.com' },
        { index: 1, name: 'X-Mailer', usedBy: [] },
        { index: 2, name: 'Received', usedBy: ['delivery'], value: ' from a by b' },
      ],
    };
    const container = mount({ analyze: async () => report });
    await choose(container, 'x');
    const [from, mailer, received] = [
      ...container.querySelectorAll('[aria-label="Header fields"] li'),
    ];
    expect(from?.textContent).toContain('Read by: DKIM, DMARC');
    expect(from?.querySelector('pre')?.textContent).toBe(' a@example.com');
    expect(mailer?.textContent).toBe('X-Mailer');
    expect(received?.textContent).toContain('Read by: Delivery details');
  });

  it('REQ-MAIL-013: given a folded value with tabs, when shown, then each fold is a line and its indent and every tab are marked', async () => {
    const report: PartialReport = {
      ...emptyReport,
      headers: [{ index: 0, name: 'Subject', usedBy: ['dkim'], value: ' a\tb c\r\n\t <d>\r\n  e' }],
    };
    const container = mount({ analyze: async () => report });
    await choose(container, 'x');
    const pre = container.querySelector('[aria-label="Header fields"] pre');
    expect(pre?.textContent).toBe(' a<TAB>b c\n<TAB><SP><d>\n<SP><SP>e');
    expect(
      [...(pre?.querySelectorAll('.ws') ?? [])].map((m) => m.getAttribute('aria-label')),
    ).toEqual(['tab', 'tab', 'space', 'space', 'space']);
  });

  it('REQ-MAIL-012: given a failing analysis, when shown, then an alert explains it', async () => {
    const container = mount({ analyze: async () => Promise.reject(new Error('boom')) });
    await choose(container, 'x');
    expect(container.querySelector('[role=alert]')?.textContent).toContain('boom');
  });

  it('AR-10: given receiver results, when shown, then each lists authserv-id, a trust label, and method=result entries', async () => {
    const report: PartialReport = {
      ...emptyReport,
      receiver: {
        comparisons: [],
        results: [
          {
            field: 4,
            trusted: true,
            authservId: 'mx.example.org',
            entries: [
              {
                method: 'dkim',
                result: 'pass',
                props: { 'header.d': 'example.com', 'header.s': 'sel1' },
              },
              { method: 'spf', result: 'fail', reason: 'not permitted', props: {} },
            ],
          },
          {
            field: 9,
            trusted: false,
            authservId: 'mx.attacker.example',
            entries: [{ method: 'dmarc', result: 'pass', props: {} }],
          },
        ],
      },
      findings: [
        {
          id: 'authres.untrusted',
          severity: 'info',
          message: 'Untrusted-finding text.',
          evidence: [{ kind: 'header', index: 9 }],
        },
      ],
    };
    const container = mount({ analyze: async () => report });
    await choose(container, 'x');
    const section = container.querySelector('[aria-label="Receiver results"]') as HTMLElement;
    const [trusted, untrusted] = [...section.querySelectorAll('article')];
    expect(trusted?.textContent).toContain('mx.example.org');
    expect(trusted?.textContent).toContain('Trusted');
    expect([...(trusted?.querySelectorAll('li') ?? [])].map((li) => li.textContent)).toEqual([
      'dkim=pass header.d=example.com header.s=sel1',
      'spf=fail reason: not permitted',
    ]);
    expect(untrusted?.textContent).toContain('Untrusted');
    expect(trusted?.textContent).toContain('Header field 5');
    expect(trusted?.textContent).not.toContain('Untrusted-finding text.');
    expect(untrusted?.textContent).toContain('Header field 10');
    expect(untrusted?.textContent).toContain('Untrusted-finding text.');
  });

  it('AR-10: given no receiver results, when shown, then the section says none were found', async () => {
    const container = mount({ analyze: async () => emptyReport });
    await choose(container, 'x');
    expect(container.querySelector('[aria-label="Receiver results"]')?.textContent).toContain(
      'No Authentication-Results field',
    );
  });

  it('IN-13: given findings not tied to a receiver result, when shown, then they are listed under Notes', async () => {
    const report: PartialReport = {
      ...emptyReport,
      findings: [
        {
          id: 'input.lf-converted',
          severity: 'warning',
          message: 'LF converted.',
          evidence: [{ kind: 'bytes', range: { start: 4, end: 5 } }],
        },
      ],
    };
    const container = mount({ analyze: async () => report });
    await choose(container, 'x');
    const notes = container.querySelector('[aria-label="Notes"]');
    expect(notes?.textContent).toContain('Warning');
    expect(notes?.textContent).toContain('LF converted.');
  });

  it('REQ-MAIL-012: given an analysis superseded by a newer one, when it rejects with AbortError, then no alert is shown', async () => {
    const container = mount({
      analyze: async () => Promise.reject(new DOMException('Superseded', 'AbortError')),
    });
    await choose(container, 'x');
    expect(container.querySelector('[role=alert]')).toBeNull();
  });

  describe('DKIM', () => {
    const dkimReport: PartialReport = {
      ...emptyReport,
      headers: [
        { index: 0, name: 'DKIM-Signature', usedBy: [] },
        { index: 1, name: 'From', usedBy: [] },
      ],
      summary: [{ method: 'dkim', result: 'fail', counts: { fail: 1, 'not-evaluated': 1 } }],
      dkim: [
        {
          field: 0,
          result: 'fail',
          d: 'example.com',
          s: 'sel',
          keyQueryId: 'q1',
          findings: [
            {
              id: 'dkim.body-hash-mismatch',
              severity: 'error',
              message: 'The body was changed.',
              evidence: [
                { kind: 'header', index: 0 },
                { kind: 'dns', queryId: 'q1' },
              ],
            },
          ],
          trace: {
            tags: [
              ['d', 'example.com'],
              ['s', 'sel'],
            ],
            selectedHeaders: [1],
            body: { canonical: 'Hallo\r\n', length: 7, computed: 'AAA=', expected: 'BBB=' },
          },
        },
        {
          field: 0,
          result: 'not-evaluated',
          reason: 'offline',
          d: 'other.example',
          s: 'k1',
          findings: [],
          trace: { tags: [], selectedHeaders: [] },
        },
      ],
      dnsLog: [
        {
          queryId: 'q1',
          name: 'sel._domainkey.example.com',
          type: 'TXT',
          sensitivity: 'domain',
          purpose: 'DKIM key for sel._domainkey.example.com',
          rcode: 'NOERROR',
          records: ['v=DKIM1; p=abc'],
          authenticated: false,
          durationMs: 12,
          cacheHit: false,
        },
      ],
    };

    async function show(report: PartialReport) {
      const container = mount({ analyze: async () => report });
      await choose(container, 'x');
      return container;
    }

    it('SUM-2, REQ-MAIL-002: given DKIM results, when shown, then the summary line has the result and the counts', async () => {
      const c = await show(dkimReport);
      expect(tiles(c)).toEqual([['DKIM', 'Fail', '1 fail, 1 not evaluated']]);
    });

    it('SUM-2: given no signatures, when shown, then the summary says none', async () => {
      const c = await show({
        ...emptyReport,
        summary: [{ method: 'dkim', result: 'none', counts: {} }],
      });
      expect(tiles(c)).toEqual([['DKIM', 'None', '']]);
    });

    it('REQ-MAIL-002: given a signature, when shown, then its card has d=, s=, the result in words, and its findings', async () => {
      const c = await show(dkimReport);
      const [first] = [...c.querySelectorAll('[aria-label="DKIM"] article')];
      expect(first?.textContent).toContain('d=example.com');
      expect(first?.textContent).toContain('s=sel');
      expect(first?.textContent).toContain('Fail');
      expect(first?.textContent).toContain('The body was changed.');
    });

    it('REQ-MAIL-002: given a not-evaluated signature, when shown, then it reads as not evaluated with its reason', async () => {
      const c = await show(dkimReport);
      const second = c.querySelectorAll('[aria-label="DKIM"] article')[1];
      expect(second?.textContent).toContain('Not evaluated (offline)');
      expect(second?.textContent).not.toContain('Fail');
    });

    it('REQ-MAIL-002: given finding evidence, when shown, then it links to the header field and the DNS log row', async () => {
      const c = await show(dkimReport);
      const links = [...c.querySelectorAll('[aria-label="DKIM"] article a')].map((a) =>
        a.getAttribute('href'),
      );
      expect(links).toContain('#field-1');
      expect(links).toContain('#dns-q1');
      expect(c.querySelector('#field-1')?.textContent).toBe('DKIM-Signature');
      expect(c.querySelector('#dns-q1')?.textContent).toContain('sel._domainkey.example.com');
    });

    it('REQ-MAIL-004: given a body hash mismatch, when shown, then the canonicalized body and both hashes are shown open', async () => {
      const c = await show(dkimReport);
      const body = c.querySelector(
        '[aria-label="DKIM"] details[data-part="body"]',
      ) as HTMLDetailsElement;
      expect(body.open).toBe(true);
      expect(body.textContent).toContain('Hallo');
      expect(body.textContent).toContain('AAA=');
      expect(body.textContent).toContain('BBB=');
    });

    it('DNS-15: given DNS queries, when shown, then the log lists name, type, result, DNSSEC, and cache hit', async () => {
      const c = await show(dkimReport);
      const row = c.querySelector('#dns-q1');
      expect(row?.textContent).toContain('TXT');
      expect(row?.textContent).toContain('NOERROR');
      expect(row?.textContent).toContain('not authenticated');
    });

    it('REQ-MAIL-004: given hashes that differ without a mismatch finding, when shown, then the body is still open', async () => {
      const [first] = dkimReport.dkim;
      if (!first) throw new Error('fixture');
      const c = await show({ ...dkimReport, dkim: [{ ...first, findings: [] }] });
      expect((c.querySelector('details[data-part="body"]') as HTMLDetailsElement).open).toBe(true);
    });

    it('DKIM-16: given a body longer than the 64 KiB shown, when shown, then the cut is marked', async () => {
      const [first] = dkimReport.dkim;
      if (!first?.trace.body) throw new Error('fixture');
      const body = { ...first.trace.body, length: 200_000 };
      const c = await show({
        ...dkimReport,
        dkim: [{ ...first, trace: { ...first.trace, body } }],
      });
      expect(c.querySelector('details[data-part="body"]')?.textContent).toContain(
        'first 65536 bytes shown',
      );
    });

    it('DNS-15: given a query that was never sent, when shown, then DNSSEC reads n/a', async () => {
      const [entry] = dkimReport.dnsLog;
      if (!entry) throw new Error('fixture');
      const c = await show({ ...dkimReport, dnsLog: [{ ...entry, rcode: 'BLOCKED' }] });
      expect(c.querySelector('#dns-q1')?.textContent).toContain('n/a');
      expect(c.querySelector('#dns-q1')?.textContent).not.toContain('not authenticated');
    });

    it('REQ-MAIL-002: given a note with DNS evidence, when shown, then it links to the DNS log row', async () => {
      const c = await show({
        ...dkimReport,
        findings: [
          {
            id: 'dns.unauthenticated',
            severity: 'info',
            message: 'Not DNSSEC-authenticated.',
            evidence: [{ kind: 'dns', queryId: 'q1' }],
          },
        ],
      });
      expect(c.querySelector('[aria-label="Notes"] a')?.getAttribute('href')).toBe('#dns-q1');
    });
  });

  it('REQ-MAIL-002: given a receiver result, when shown, then its header field is a link', async () => {
    const container = mount({
      analyze: async () => ({
        ...emptyReport,
        receiver: {
          comparisons: [],
          results: [{ field: 4, trusted: true, authservId: 'mx.example.org', entries: [] }],
        },
      }),
    });
    await choose(container, 'x');
    expect(container.querySelector('[aria-label="Receiver results"] a')?.getAttribute('href')).toBe(
      '#field-5',
    );
  });

  describe('ARC summary', () => {
    async function summaryOf(line: PartialReport['summary'][number]) {
      const container = mount({ analyze: async () => ({ ...emptyReport, summary: [line] }) });
      await choose(container, 'x');
      return tiles(container)[0];
    }

    it('SUM-5: given one ARC set, when shown, then the count reads "1 set"', async () => {
      expect(await summaryOf({ method: 'arc', result: 'pass', counts: { sets: 1 } })).toEqual([
        'ARC',
        'Pass',
        '1 set',
      ]);
    });

    it('SUM-5: given two ARC sets, when shown, then the count reads "2 sets"', async () => {
      expect(await summaryOf({ method: 'arc', result: 'fail', counts: { sets: 2 } })).toEqual([
        'ARC',
        'Fail',
        '2 sets',
      ]);
    });

    it('SUM-5, REQ-MAIL-002: given a not-evaluated chain, when shown, then the reason is shown', async () => {
      expect(
        await summaryOf({
          method: 'arc',
          result: 'not-evaluated',
          reason: 'offline',
          counts: { sets: 1 },
        }),
      ).toEqual(['ARC', 'Not evaluated', 'offline; 1 set']);
    });
  });

  describe('ARC', () => {
    const arcReport: PartialReport = {
      ...emptyReport,
      headers: [
        { index: 0, name: 'ARC-Seal', usedBy: [] },
        { index: 1, name: 'ARC-Message-Signature', usedBy: [] },
        { index: 2, name: 'ARC-Authentication-Results', usedBy: [] },
      ],
      arc: {
        result: 'fail',
        oldestPass: 0,
        sets: [
          {
            instance: 1,
            aar: {
              field: 2,
              authservId: 'mx.list.example',
              entries: [{ method: 'spf', result: 'pass', props: {} }],
            },
            ams: { field: 1, result: 'pass', d: 'list.example', s: 'k1', keyQueryId: 'q1' },
            seal: {
              field: 0,
              result: 'fail',
              d: 'list.example',
              s: 'k1',
              t: '1790000000',
              cv: 'none',
              keyQueryId: 'q1',
            },
          },
        ],
        findings: [
          {
            id: 'arc.seal-mismatch',
            severity: 'error',
            message: 'Seal-mismatch text.',
            evidence: [{ kind: 'header', index: 0 }],
          },
        ],
      },
    };

    async function show(report: PartialReport) {
      const container = mount({ analyze: async () => report });
      await choose(container, 'x');
      return container.querySelector('[aria-label="ARC"]');
    }

    it('REQ-MAIL-007, ARC-10: given a chain, when shown, then each hop is a row with sealer, time, cv, both results, and its own results', async () => {
      const section = await show(arcReport);
      const row = section?.querySelector('tbody tr');
      expect(row?.querySelector('td')?.textContent).toBe('1');
      expect(row?.textContent).toContain('d=list.example s=k1');
      expect(row?.textContent).toContain('2026-09-21 14:13:20 UTC');
      expect(row?.textContent).toContain('none');
      expect(row?.textContent).toContain('Pass');
      expect(row?.textContent).toContain('Fail');
      expect(row?.textContent).toContain('mx.list.example: spf=pass');
    });

    it('REQ-MAIL-002: given a failed chain, when shown, then the result and the finding that explains it are shown', async () => {
      const section = await show(arcReport);
      expect(section?.querySelector('h2')?.textContent).toContain('Fail');
      expect(section?.textContent).toContain('Seal-mismatch text.');
      const links = [...(section?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href'));
      expect(links).toContain('#field-1');
      expect(links).toContain('#dns-q1');
    });

    it('ARC-6: given a second hop that changed the message, when shown, then hop 2 is named as the oldest that still verifies', async () => {
      const [set] = arcReport.arc.sets;
      if (!set) throw new Error('fixture');
      const section = await show({
        ...arcReport,
        arc: { ...arcReport.arc, oldestPass: 2, sets: [set, { ...set, instance: 2 }] },
      });
      expect(section?.textContent).toContain('hop 2');
    });

    const withSet = (change: (set: PartialReport['arc']['sets'][number]) => object) => {
      const [set] = arcReport.arc.sets;
      if (!set) throw new Error('fixture');
      return { ...arcReport, arc: { ...arcReport.arc, sets: [{ ...set, ...change(set) }] } };
    };

    it('ARC-10: given a t= that is not a decimal number, when shown, then it is shown as written', async () => {
      for (const t of ['', '0x6A', '1e9']) {
        const section = await show(withSet((set) => ({ seal: { ...set.seal, t } })));
        expect(section?.querySelector('tbody tr')?.textContent).not.toContain('UTC');
        root.remove();
      }
    });

    it('ARC-10: given AAR entries with a reason and properties, when shown, then they are shown like receiver results', async () => {
      const section = await show(
        withSet((set) => ({
          aar: {
            ...set.aar,
            entries: [
              { method: 'dkim', result: 'pass', props: { 'header.d': 'example.com' } },
              { method: 'spf', result: 'fail', reason: 'not permitted', props: {} },
            ],
          },
        })),
      );
      const text = section?.querySelector('tbody tr')?.textContent;
      expect(text).toContain('dkim=pass header.d=example.com');
      expect(text).toContain('spf=fail reason: not permitted');
    });

    it('ARC-10: given an AAR without entries, when shown, then it says so', async () => {
      const section = await show(withSet((set) => ({ aar: { ...set.aar, entries: [] } })));
      expect(section?.querySelector('tbody tr')?.textContent).toContain('(no results)');
    });

    it('ARC-3: given a hop without its seal, when shown, then the sealer and time come from its message signature', async () => {
      const section = await show(
        withSet((set) => ({ seal: undefined, ams: { ...set.ams, t: '1790000000' } })),
      );
      const text = section?.querySelector('tbody tr')?.textContent;
      expect(text).toContain('d=list.example s=k1');
      expect(text).toContain('2026-09-21 14:13:20 UTC');
    });

    it('REQ-MAIL-002: given a not-evaluated chain, when shown, then its reason is shown', async () => {
      const section = await show({
        ...arcReport,
        arc: { ...arcReport.arc, result: 'not-evaluated', reason: 'offline', findings: [] },
      });
      expect(section?.querySelector('h2')?.textContent).toContain('Not evaluated (offline)');
    });

    it('ARC-10: given a signature that was not checked, when shown, then it reads Not checked', async () => {
      const [set] = arcReport.arc.sets;
      if (!set?.seal) throw new Error('fixture');
      const section = await show({
        ...arcReport,
        arc: {
          ...arcReport.arc,
          sets: [{ ...set, seal: { ...set.seal, result: 'not-checked' } }],
        },
      });
      expect(section?.querySelector('tbody tr')?.textContent).toContain('Not checked');
    });

    it('ARC-1: given no ARC fields, when shown, then there is no ARC section', async () => {
      expect(await show(emptyReport)).toBeNull();
    });
  });

  describe('Delivery details', () => {
    async function show(envelope: PartialReport['envelope']) {
      const container = mount({ analyze: async () => ({ ...emptyReport, envelope }) });
      await choose(container, 'x');
      return container.querySelector('[aria-label="Delivery details"]');
    }

    it('REQ-MAIL-009, ENV-15: given envelope values, when shown, then each has its value, header field link, and rule', async () => {
      const section = await show({
        clientIp: { value: '192.0.2.1', source: { field: 7, rule: 'ENV-11' } },
        helo: { value: 'out.example.com', source: { field: 7, rule: 'ENV-12' } },
        mailFrom: { value: 'bounce@example.com', source: { field: 1, rule: 'ENV-13' } },
      });
      expect(pairs(section)).toEqual({
        'Client IP': '192.0.2.1 Header field 8 (ENV-11)',
        HELO: 'out.example.com Header field 8 (ENV-12)',
        'MAIL FROM': 'bounce@example.com Header field 2 (ENV-13)',
      });
      expect(section?.querySelector('a')?.getAttribute('href')).toBe('#field-8');
    });

    it('ENV-13: given a null reverse-path and missing values, when shown, then they read <> and not found', async () => {
      const section = await show({ mailFrom: { value: '', source: { field: 1, rule: 'ENV-13' } } });
      expect(pairs(section)).toEqual({
        'Client IP': 'Not found',
        HELO: 'Not found',
        'MAIL FROM': '<> (null reverse-path) Header field 2 (ENV-13)',
      });
    });
  });

  describe('SPF', () => {
    const spfReport: PartialReport = {
      ...emptyReport,
      spf: {
        mailFrom: {
          result: 'fail',
          domain: 'example.com',
          sender: 'bounce@example.com',
          counters: { dnsTerms: 2, voids: 0 },
          explanation: 'Not allowed.',
          findings: [
            {
              id: 'spf.wide-range',
              severity: 'warning',
              message: 'Wide-range text.',
              evidence: [{ kind: 'dns', queryId: 'q1' }],
            },
          ],
          trace: {
            domain: 'example.com',
            record: 'v=spf1 include:_spf.example.net -all',
            queryId: 'q1',
            result: 'fail',
            terms: [
              {
                term: 'include:_spf.example.net',
                outcome: 'no-match',
                queryIds: [],
                child: {
                  domain: '_spf.example.net',
                  record: 'v=spf1 ip4:198.51.100.0/24 ~all',
                  queryId: 'q2',
                  result: 'softfail',
                  terms: [
                    { term: 'ip4:198.51.100.0/24', outcome: 'no-match', queryIds: [] },
                    { term: '~all', outcome: 'match', queryIds: [] },
                  ],
                },
              },
              { term: '-all', outcome: 'match', queryIds: [] },
            ],
          },
        },
        helo: {
          result: 'not-evaluated',
          reason: 'missing-delivery-detail',
          counters: { dnsTerms: 0, voids: 0 },
          findings: [],
        },
      },
    };

    async function show(report: PartialReport) {
      const container = mount({ analyze: async () => report });
      await choose(container, 'x');
      return container.querySelector('[aria-label="SPF"]');
    }

    it('REQ-MAIL-003, SPF-19: given SPF results, when shown, then each identity has its domain, result, counters, and findings', async () => {
      const section = await show(spfReport);
      const [mailFrom, helo] = [...(section?.querySelectorAll('article') ?? [])];
      expect(mailFrom?.querySelector('h3')?.textContent).toContain('MAIL FROM: example.com');
      expect(mailFrom?.querySelector('h3')?.textContent).toContain('Fail');
      expect(mailFrom?.textContent).toContain('Wide-range text.');
      expect(pairs(mailFrom)).toEqual({
        Sender: 'bounce@example.com',
        Limits: '2 / 10 DNS-querying terms, 0 / 2 void lookups',
        Explanation: 'Not allowed.',
      });
      expect(helo?.querySelector('h3')?.textContent).toContain(
        'Not evaluated (missing-delivery-detail)',
      );
    });

    it('SPF-18: given a trace, when shown, then records nest under includes and the matching term is marked', async () => {
      const section = await show(spfReport);
      const records = [...(section?.querySelectorAll('[data-part="spf-record"]') ?? [])];
      expect(records.map((r) => r.querySelector('code')?.textContent)).toEqual([
        'v=spf1 include:_spf.example.net -all',
        'v=spf1 ip4:198.51.100.0/24 ~all',
      ]);
      const terms = [...(section?.querySelectorAll('[data-outcome]') ?? [])].map((t) => [
        t.getAttribute('data-outcome'),
        t.querySelector('code')?.textContent,
      ]);
      expect(terms).toContainEqual(['match', '-all']);
      expect(section?.textContent).toContain('-all: match');
      const links = [...(section?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href'));
      expect(links).toContain('#dns-q1');
      expect(links).toContain('#dns-q2');
    });
  });

  describe('DMARC', () => {
    const dmarcReport: PartialReport = {
      ...emptyReport,
      summary: [
        { method: 'dmarc', mode: 'rfc9989', result: 'fail', disposition: 'reject', counts: {} },
      ],
      dmarc: {
        rfc9989: {
          result: 'fail',
          authorDomain: 'example.com',
          recordAt: 'example.com',
          record: 'v=DMARC1; p=reject; adkim=s',
          orgDomain: 'example.com',
          orgDomainRule: 'shortest name with a DMARC record',
          policy: 'reject',
          policySource: 'p',
          testing: false,
          disposition: 'reject',
          alignment: [
            {
              identifier: 'dkim',
              domain: 'mail.example.com',
              authResult: 'pass',
              mode: 'strict',
              aligned: false,
              counts: false,
            },
          ],
          queryIds: ['q1'],
          findings: [
            {
              id: 'dmarc.no-rua',
              severity: 'info',
              message: 'No-rua text.',
              evidence: [{ kind: 'dns', queryId: 'q1' }],
            },
          ],
        },
      },
    };

    async function show(report: PartialReport) {
      const container = mount({ analyze: async () => report });
      await choose(container, 'x');
      return container;
    }

    it('SUM-4: given a DMARC fail, when shown, then the summary line has the disposition', async () => {
      const c = await show(dmarcReport);
      expect(tiles(c)).toEqual([['DMARC (RFC 9989)', 'Fail', 'disposition reject']]);
    });

    it('REQ-MAIL-006: given a DMARC result, when shown, then the author domain, record, organizational domain, policy, disposition, and findings are shown', async () => {
      const section = (await show(dmarcReport)).querySelector('[aria-label="DMARC (RFC 9989)"]');
      expect(section?.querySelector('h3')?.textContent).toContain('example.com');
      expect(section?.querySelector('h3')?.textContent).toContain('Fail');
      expect(pairs(section)).toEqual({
        Record: 'v=DMARC1; p=reject; adkim=s at _dmarc.example.com',
        'Organizational domain': 'example.com (shortest name with a DMARC record)',
        Policy: 'reject (p)',
        Disposition: 'reject',
        'DNS queries': 'DNS q1',
      });
      expect(section?.textContent).toContain('No-rua text.');
      expect(section?.querySelector('a[href="#dns-q1"]')).not.toBeNull();
    });

    it('REQ-MAIL-006: given alignment rows, when shown, then each row has identifier, domain, result, mode, and alignment', async () => {
      const section = (await show(dmarcReport)).querySelector('[aria-label="DMARC (RFC 9989)"]');
      const cells = [...(section?.querySelectorAll('tbody tr td') ?? [])].map(
        (td) => td.textContent,
      );
      expect(cells).toEqual(['DKIM', 'mail.example.com', 'Pass', 'strict', '', 'no', 'no']);
    });

    it('DMARC-17: given test mode, when shown, then the policy says so', async () => {
      const mode = {
        ...(dmarcReport.dmarc.rfc9989 as DmarcModeResult),
        testing: true,
        declaredPolicy: 'reject' as const,
        policy: 'quarantine' as const,
      };
      const section = (await show({ ...dmarcReport, dmarc: { rfc9989: mode } })).querySelector(
        '[aria-label="DMARC (RFC 9989)"]',
      );
      expect(pairs(section).Policy).toBe('quarantine (p, lowered by t=y)');
    });

    it('DMARC-17: given test mode with p=none, when shown, then the policy is not called lowered', async () => {
      const mode = {
        ...(dmarcReport.dmarc.rfc9989 as DmarcModeResult),
        testing: true,
        declaredPolicy: 'none' as const,
        policy: 'none' as const,
      };
      const section = (await show({ ...dmarcReport, dmarc: { rfc9989: mode } })).querySelector(
        '[aria-label="DMARC (RFC 9989)"]',
      );
      expect(pairs(section).Policy).toBe('none (p)');
    });

    it('REQ-MAIL-002: given a not-evaluated DMARC, when shown, then its reason is shown', async () => {
      const mode = {
        result: 'not-evaluated' as const,
        reason: 'offline' as const,
        testing: false,
        alignment: [],
        queryIds: [],
        findings: [],
      };
      const c = await show({
        ...emptyReport,
        summary: [
          {
            method: 'dmarc',
            mode: 'rfc9989',
            result: 'not-evaluated',
            reason: 'offline',
            counts: {},
          },
        ],
        dmarc: { rfc9989: mode },
      });
      expect(c.querySelector('[aria-label="DMARC (RFC 9989)"] h3')?.textContent).toContain(
        'Not evaluated (offline)',
      );
      expect(tiles(c)).toEqual([['DMARC (RFC 9989)', 'Not evaluated', 'offline']]);
    });
  });

  describe('DMARC (RFC 7489)', () => {
    const dmarc1: DmarcModeResult = {
      result: 'fail',
      authorDomain: 'mail.example.co.uk',
      recordAt: 'example.co.uk',
      record: 'v=DMARC1; p=reject; pct=30',
      orgDomain: 'example.co.uk',
      orgDomainRule: 'PSL rule co.uk',
      pslVersion: '2026-10-22_08-36-41_UTC',
      policy: 'reject',
      policySource: 'p',
      testing: false,
      disposition: 'reject',
      dispositions: [
        { disposition: 'reject', weight: 30 },
        { disposition: 'quarantine', weight: 70 },
      ],
      alignment: [],
      queryIds: [],
      findings: [],
    };
    const both: PartialReport = {
      ...emptyReport,
      summary: [
        { method: 'dmarc', mode: 'rfc9989', result: 'none', counts: {} },
        { method: 'dmarc', mode: 'rfc7489', result: 'fail', disposition: 'reject', counts: {} },
      ],
      dmarc: { ...emptyReport.dmarc, rfc7489: dmarc1 },
    };
    async function show(report: PartialReport) {
      const container = mount({ analyze: async () => report });
      await choose(container, 'x');
      return container;
    }

    it('DMARC-27, SUM-4: given both modes, when shown, then each has its own summary line and its own section', async () => {
      const c = await show(both);
      expect(tiles(c)).toEqual([
        ['DMARC (RFC 9989)', 'None', ''],
        ['DMARC (RFC 7489)', 'Fail', 'disposition reject'],
      ]);
      expect(c.querySelector('[aria-label="DMARC (RFC 9989)"] h2')?.textContent).toBe(
        'DMARC (RFC 9989, DMARCbis)',
      );
      expect(c.querySelector('[aria-label="DMARC (RFC 7489)"] h2')?.textContent).toBe(
        'DMARC (RFC 7489, DMARC1)',
      );
    });

    it('DMARC-7, DMARC-18: given an RFC 7489 result, when shown, then the PSL rule and version and the weighted dispositions are shown', async () => {
      const section = (await show(both)).querySelector('[aria-label="DMARC (RFC 7489)"]');
      expect(pairs(section)).toMatchObject({
        'Organizational domain': 'example.co.uk (PSL rule co.uk; list 2026-10-22_08-36-41_UTC)',
        Disposition: 'reject (30%), quarantine (70%)',
      });
    });

    it('DMARC-3: given several author domains, when shown, then each domain has its own line', async () => {
      const perDomain = [
        { ...dmarc1, authorDomain: 'x.example', policy: 'quarantine' as const },
        { ...dmarc1, authorDomain: 'y.example' },
      ];
      const section = (
        await show({ ...both, dmarc: { rfc7489: { ...dmarc1, perDomain } } })
      ).querySelector('[aria-label="DMARC (RFC 7489)"]');
      const items = [...(section?.querySelectorAll('[data-part="per-domain"] li') ?? [])];
      expect(items.map((li) => li.textContent)).toEqual([
        'x.example: Fail (policy quarantine)',
        'y.example: Fail (policy reject)',
      ]);
    });

    it('DMARC-27: given only RFC 9989, when shown, then there is no RFC 7489 section', async () => {
      const c = await show(emptyReport);
      expect(c.querySelector('[aria-label="DMARC (RFC 7489)"]')).toBeNull();
    });
  });

  describe('Options', () => {
    it('DMARC-27: given the page, when shown, then both modes are checked', () => {
      const c = mount({ analyze: async () => emptyReport });
      const boxes = [...c.querySelectorAll('[aria-label="Options"] input[type=checkbox]')];
      expect(
        boxes.map((b) => [b.parentElement?.textContent, (b as HTMLInputElement).checked]),
      ).toEqual([
        ['RFC 9989 (DMARCbis)', true],
        ['RFC 7489 (DMARC1)', true],
      ]);
    });

    it('DMARC-27: given an analyzed file, when RFC 7489 is unchecked, then the file is analyzed again with RFC 9989 only', async () => {
      const calls: unknown[] = [];
      const c = mount({
        analyze: async (_bytes, options) => {
          calls.push(options);
          return emptyReport;
        },
      });
      await choose(c, 'x');
      const box = c.querySelectorAll(
        '[aria-label="Options"] input[type=checkbox]',
      )[1] as HTMLInputElement;
      await act(async () => {
        box.click();
        await new Promise((r) => setTimeout(r, 0));
      });
      expect(calls).toEqual([{ dmarcModes: ['rfc9989', 'rfc7489'] }, { dmarcModes: ['rfc9989'] }]);
    });

    it('DMARC-27: given one mode checked, when shown, then its checkbox cannot be unchecked', async () => {
      const c = mount({ analyze: async () => emptyReport });
      const boxes = () => [
        ...c.querySelectorAll<HTMLInputElement>('[aria-label="Options"] input[type=checkbox]'),
      ];
      expect(boxes().map((b) => b.disabled)).toEqual([false, false]);
      await act(async () => {
        boxes()[1]?.click();
      });
      expect(boxes().map((b) => b.disabled)).toEqual([true, false]);
    });

    it('DMARC-27: given a mode change while a file is still being read, when the read ends, then the new modes are used', async () => {
      const calls: unknown[] = [];
      const c = mount({
        analyze: async (_bytes, options) => {
          calls.push(options);
          return emptyReport;
        },
      });
      let finish: (b: ArrayBuffer) => void = () => {};
      const file = new File(['x'], 'm.eml');
      Object.defineProperty(file, 'arrayBuffer', {
        value: () => new Promise<ArrayBuffer>((r) => (finish = r)),
      });
      const input = c.querySelector('input[type=file]') as HTMLInputElement;
      Object.defineProperty(input, 'files', { value: [file] });
      await act(async () => {
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await act(async () => {
        (
          c.querySelectorAll('[aria-label="Options"] input[type=checkbox]')[1] as HTMLElement
        ).click();
      });
      await act(async () => {
        finish(new ArrayBuffer(1));
        await new Promise((r) => setTimeout(r, 0));
      });
      expect(calls).toEqual([{ dmarcModes: ['rfc9989'] }]);
    });
  });

  describe('Reading files', () => {
    it('REQ-MAIL-012: given a file that cannot be read, when chosen, then an alert explains it', async () => {
      const c = mount({ analyze: async () => emptyReport });
      const file = new File(['x'], 'm.eml');
      Object.defineProperty(file, 'arrayBuffer', {
        value: () => Promise.reject(new Error('gone')),
      });
      const input = c.querySelector('input[type=file]') as HTMLInputElement;
      Object.defineProperty(input, 'files', { value: [file] });
      await act(async () => {
        input.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((r) => setTimeout(r, 0));
      });
      expect(c.querySelector('[role=alert]')?.textContent).toContain('gone');
    });
  });

  describe('Citations', () => {
    const report: PartialReport = {
      ...emptyReport,
      dkim: [{ field: 0, result: 'pass', findings: [], trace: { tags: [], selectedHeaders: [] } }],
      arc: { result: 'pass', sets: [], findings: [] },
      dmarc: {
        ...emptyReport.dmarc,
        rfc7489: { result: 'none', testing: false, alignment: [], queryIds: [], findings: [] },
      },
    };
    async function show() {
      const container = mount({ analyze: async () => report });
      await choose(container, 'x');
      return container;
    }
    const stepsIn = (c: HTMLElement, selector: string) => [
      ...(c.querySelector(selector)?.querySelectorAll('details[data-part="steps"] li') ?? []),
    ];

    it('REQ-MAIL-014, CITE-1: given results, when shown, then each method section lists its steps with links and reasons', async () => {
      const c = await show();
      const sections = {
        delivery: '[aria-label="Delivery details"]',
        spf: '[aria-label="SPF"]',
        dkim: '[aria-label="DKIM"]',
        rfc9989: '[aria-label="DMARC (RFC 9989)"]',
        rfc7489: '[aria-label="DMARC (RFC 7489)"]',
        arc: '[aria-label="ARC"]',
        receiver: '[aria-label="Receiver results"]',
      } as const;
      for (const [key, selector] of Object.entries(sections)) {
        const items = stepsIn(c, selector);
        const steps = STEPS[key as keyof typeof sections];
        expect(items.length, key).toBe(steps.length);
        expect(items[0]?.textContent, key).toContain(steps[0]?.text);
        expect(items[0]?.textContent, key).toContain(steps[0]?.why);
        expect(items[0]?.textContent, key).toContain(steps[0]?.cites[0]);
      }
    });

    it('CITE-2, CITE-4: given a step, when shown, then its link opens the RFC section in a new tab without a referrer', async () => {
      const c = await show();
      const link = stepsIn(c, '[aria-label="SPF"]')
        .flatMap((li) => [...li.querySelectorAll('a')])
        .find((a) => a.textContent === 'RFC 7208 §4.6.4');
      expect(link?.textContent).toBe('RFC 7208 §4.6.4');
      expect(link?.getAttribute('href')).toBe(
        'https://www.rfc-editor.org/rfc/rfc7208#section-4.6.4',
      );
      expect(link?.getAttribute('target')).toBe('_blank');
      expect(link?.getAttribute('rel')).toBe('noreferrer');
    });

    it('CITE-3: given results, when shown, then the last section lists every RFC with its title and link', async () => {
      const c = await show();
      const sections = c.querySelectorAll('section');
      const last = sections[sections.length - 1];
      expect(last?.getAttribute('aria-label')).toBe('References');
      const items = [...(last?.querySelectorAll('li') ?? [])];
      expect(items.map((li) => li.textContent)).toEqual(
        REFERENCES.map((r) => `RFC ${r.rfc}: ${r.title}`),
      );
      expect(items[0]?.querySelector('a')?.getAttribute('href')).toBe(
        'https://www.rfc-editor.org/rfc/rfc5321',
      );
    });
  });
});
