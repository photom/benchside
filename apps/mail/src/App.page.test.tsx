import type { DkimSignatureResult, Finding, PartialReport } from '@benchside/mail';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App.tsx';

let root: HTMLElement;
afterEach(() => {
  render(null, root);
  root.remove();
});

async function show(report: PartialReport) {
  root = document.createElement('div');
  document.body.append(root);
  act(() => render(<App host={{ analyze: async () => report }} />, root));
  const input = root.querySelector('input[type=file]') as HTMLInputElement;
  Object.defineProperty(input, 'files', { value: [new File(['x'], 'm.eml')] });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 0));
  });
}

/** Picks a file whose bytes arrive through `read`. */
async function pickFile(name: string, read: () => Promise<ArrayBuffer>) {
  const input = root.querySelector('input[type=file]') as HTMLInputElement;
  const file = new File(['x'], name);
  Object.defineProperty(file, 'arrayBuffer', { value: read });
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 0));
  });
}
const bytesOf = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer;

/** Mounts the app with a host that records each message it gets and answers with one naming it. */
function mountRecording() {
  const calls: string[] = [];
  root = document.createElement('div');
  document.body.append(root);
  const analyze = async (bytes: Uint8Array) => {
    const text = new TextDecoder().decode(bytes);
    calls.push(text);
    return { ...least, headers: [{ index: 0, name: text, usedBy: [] }] };
  };
  act(() => render(<App host={{ analyze }} />, root));
  return calls;
}

const error = (message: string): Finding => ({
  id: 'x.error',
  severity: 'error',
  message,
  evidence: [{ kind: 'header', index: 0 }],
});
const signature = (d: string | undefined, findings: Finding[]): DkimSignatureResult => ({
  field: 0,
  result: 'fail',
  ...(d === undefined ? {} : { d }),
  findings,
  trace: { tags: [], selectedHeaders: [] },
});
const spf = (findings: Finding[]) => ({
  result: 'none' as const,
  counters: { dnsTerms: 0, voids: 0 },
  findings,
});
const dmarc = (findings: Finding[]) => ({
  result: 'none' as const,
  testing: false,
  alignment: [],
  queryIds: [],
  findings,
});

/** Only the sections that are always there (PAGE-4). */
const least: PartialReport = {
  headers: [{ index: 0, name: 'From', usedBy: [] }],
  hasBody: false,
  received: [],
  boundary: null,
  referenceTime: '2026-10-24T00:00:00.000Z',
  summary: [],
  receiver: { results: [], comparisons: [] },
  dkim: [],
  envelope: {},
  spf: { mailFrom: spf([]), helo: spf([]) },
  dmarc: { rfc9989: dmarc([]) },
  arc: { result: 'none', sets: [], findings: [] },
  dnsLog: [],
  findings: [],
};
/** Every section. */
const full: PartialReport = {
  ...least,
  dkim: [signature('example.com', [])],
  dmarc: { rfc9989: dmarc([]), rfc7489: dmarc([]) },
  arc: { result: 'fail', sets: [], findings: [] },
  dnsLog: [
    {
      queryId: 'q1',
      name: 'example.com',
      type: 'TXT',
      sensitivity: 'domain',
      purpose: 'SPF record',
      rcode: 'NOERROR',
      records: [],
      authenticated: false,
      durationMs: 1,
      cacheHit: false,
    },
  ],
  findings: [{ ...error('LF converted.'), severity: 'warning' }],
};

const links = () => [
  ...root.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Sections of this report"] a'),
];
const errors = () =>
  [...root.querySelectorAll('[aria-label="Summary"] .finding')].map((li) => li.textContent);

describe('Results page', () => {
  it('PAGE-3, PAGE-4: given a report with every section, when shown, then the list names them in page order', async () => {
    await show(full);
    expect(links().map((a) => a.textContent)).toEqual([
      'Delivery details',
      'Receiver results',
      'SPF',
      'DKIM',
      'DMARC (RFC 9989)',
      'DMARC (RFC 7489)',
      'ARC',
      'Notes',
      'Header fields',
      'DNS queries',
      'References',
    ]);
  });

  it('PAGE-3, PAGE-4: given a report without signatures, chain, notes, or queries, when shown, then the list leaves those sections out', async () => {
    await show(least);
    expect(links().map((a) => a.textContent)).toEqual([
      'Delivery details',
      'Receiver results',
      'SPF',
      'DMARC (RFC 9989)',
      'Header fields',
      'References',
    ]);
  });

  for (const [name, report] of [
    ['every section', full],
    ['the fewest sections', least],
  ] as const) {
    it(`PAGE-3: given a report with ${name}, when shown, then links and sections match one to one, in order`, async () => {
      await show(report);
      expect(links().length).toBeGreaterThan(0);
      expect(links().map((a) => a.getAttribute('href'))).toEqual(
        [...root.querySelectorAll('.cards > section')].map((s) => `#${s.id}`),
      );
      expect(links().map((a) => a.textContent)).toEqual(
        [...root.querySelectorAll('.cards > section')].map((s) => s.getAttribute('aria-label')),
      );
    });
  }

  it('PAGE-1: given a method with a section and one without, when shown, then only the first tile is a link', async () => {
    await show({
      ...least,
      summary: [
        { method: 'spf', result: 'pass', counts: {} },
        { method: 'dkim', result: 'none', counts: {} },
        { method: 'dmarc', mode: 'rfc9989', result: 'none', counts: {} },
        { method: 'arc', result: 'none', counts: {} },
      ],
    });
    expect(
      [...root.querySelectorAll('.tile')].map((t) => t.querySelector('a')?.getAttribute('href')),
    ).toEqual(['#spf', undefined, '#dmarc-rfc9989', undefined]);
  });

  it('PAGE-5, SITE-5: given each result, when shown as a tile, then its tone follows the result and the word is there', async () => {
    const expected = {
      pass: ['good', 'Pass'],
      fail: ['critical', 'Fail'],
      permerror: ['critical', 'Permanent error'],
      softfail: ['warning', 'Softfail'],
      temperror: ['warning', 'Temporary error'],
      neutral: ['none', 'Neutral'],
      none: ['none', 'None'],
      'not-evaluated': ['none', 'Not evaluated'],
    } as const;
    for (const [result, [tone, word]] of Object.entries(expected)) {
      await show({
        ...least,
        summary: [{ method: 'spf', result: result as keyof typeof expected, counts: {} }],
      });
      const tile = root.querySelector('.tile') as HTMLElement;
      expect(tile.dataset.tone, result).toBe(tone);
      expect(tile.querySelector('.word')?.textContent?.trim(), result).toBe(word);
      expect(tile.querySelector('.word svg'), result).not.toBeNull();
      render(null, root);
      root.remove();
    }
  });

  it('PAGE-2: given errors in several sections, when shown, then the summary lists them in order, each with its place', async () => {
    await show({
      ...least,
      summary: [{ method: 'spf', result: 'fail', counts: {} }],
      spf: { mailFrom: spf([error('A.')]), helo: spf([error('B.')]) },
      dkim: [signature('example.com', []), signature(undefined, [error('C.')])],
      dmarc: { rfc9989: dmarc([error('D.')]) },
      arc: {
        result: 'fail',
        sets: [],
        findings: [{ ...error('Not an error.'), severity: 'info' }],
      },
      findings: [error('E.')],
    });
    expect(errors()).toEqual([
      'Error: SPF MAIL FROM: A. (header field 1)',
      'Error: SPF HELO: B. (header field 1)',
      'Error: DKIM signature 2: C. (header field 1)',
      'Error: DMARC (RFC 9989): D. (header field 1)',
      'Error: E. (header field 1)',
    ]);
  });

  it('PAGE-2: given a signature with a domain, when it has an error, then the domain is part of its place', async () => {
    await show({
      ...least,
      summary: [{ method: 'dkim', result: 'fail', counts: {} }],
      dkim: [signature('example.com', [error('The body was changed.')])],
    });
    expect(errors()).toEqual([
      'Error: DKIM signature 1 (example.com): The body was changed. (header field 1)',
    ]);
  });

  it('PAGE-2: given 7 errors, when shown, then 5 are listed and a line says 2 more follow', async () => {
    await show({
      ...least,
      summary: [{ method: 'spf', result: 'fail', counts: {} }],
      findings: Array.from({ length: 7 }, (_, i) => error(`E${i}.`)),
    });
    expect(errors()).toHaveLength(5);
    expect(root.querySelector('[aria-label="Summary"] .more')?.textContent).toBe(
      '2 more errors are listed in the sections below.',
    );
  });

  it('PAGE-2: given 6 errors, when shown, then the line reads "1 more error is"', async () => {
    await show({
      ...least,
      summary: [{ method: 'spf', result: 'fail', counts: {} }],
      findings: Array.from({ length: 6 }, (_, i) => error(`E${i}.`)),
    });
    expect(root.querySelector('[aria-label="Summary"] .more')?.textContent).toBe(
      '1 more error is listed in the sections below.',
    );
  });

  it('SITE-12: given an analyzed file, when the next one cannot be read and an option changes, then the first is not analyzed again under the new name', async () => {
    const calls = mountRecording();
    await pickFile('a.eml', async () => bytesOf('A'));
    await pickFile('b.eml', () => Promise.reject(new Error('gone')));
    await act(async () => {
      root.querySelectorAll<HTMLInputElement>('[aria-label="Options"] input')[1]?.click();
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(calls).toEqual(['A']);
    expect(root.querySelector('.prompt')?.textContent).toBe('b.eml');
    expect(root.querySelector('[role=alert]')?.textContent).toContain('gone');
    expect(root.querySelector('.report')).toBeNull();
  });

  it('SITE-12: given a file still being read, when another is chosen and read first, then only the second is analyzed and shown', async () => {
    const calls = mountRecording();
    let finish: (b: ArrayBuffer) => void = () => {};
    await pickFile('a.eml', () => new Promise((r) => (finish = r)));
    await pickFile('b.eml', async () => bytesOf('B'));
    await act(async () => {
      finish(bytesOf('A'));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(calls).toEqual(['B']);
    expect(root.querySelector('.prompt')?.textContent).toBe('b.eml');
    expect(root.querySelector('#field-1')?.textContent).toBe('B');
  });

  it('SITE-12: given a file still being read, when another is shown and the first read fails, then no alert replaces the results', async () => {
    mountRecording();
    let fail: (e: Error) => void = () => {};
    await pickFile('a.eml', () => new Promise((_, reject) => (fail = reject)));
    await pickFile('b.eml', async () => bytesOf('B'));
    await act(async () => {
      fail(new Error('gone'));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(root.querySelector('[role=alert]')).toBeNull();
    expect(root.querySelector('#field-1')?.textContent).toBe('B');
  });

  it('REQ-SITE-002: given an option change, when the file is analyzed again, then the changed option keeps the focus', async () => {
    await show(least);
    const box = root.querySelectorAll<HTMLInputElement>('[aria-label="Options"] input')[1];
    box?.focus();
    await act(async () => {
      box?.click();
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(document.activeElement).toBe(box);
  });
});
