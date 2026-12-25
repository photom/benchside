import type { PartialReport } from '@benchside/mail';
import { h, render } from 'preact';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '@benchside/ui/theme.css';
import { App } from '../../apps/mail/src/App.tsx';
import '../../apps/mail/src/style.css';

/** One token with no place to break (no spaces or hyphens), wider than a phone. */
const LONG = `${'x'.repeat(50)}.${'y'.repeat(50)}.example.com`;

const none = { counters: { dnsTerms: 0, voids: 0 }, findings: [] };
const report: PartialReport = {
  headers: Array.from({ length: 12 }, (_, index) => ({
    index,
    name: 'DKIM-Signature',
    usedBy: ['dkim'],
    value: ` v=1; d=${LONG};\r\n\tbh=${'A'.repeat(200)}`,
  })),
  hasBody: true,
  received: [],
  boundary: null,
  referenceTime: '2026-10-24T00:00:00.000Z',
  summary: [
    { method: 'spf', result: 'permerror', reason: 'missing-delivery-detail', counts: {} },
    { method: 'dkim', result: 'fail', counts: { fail: 1, 'not-evaluated': 1 } },
    { method: 'dmarc', mode: 'rfc9989', result: 'fail', disposition: 'quarantine', counts: {} },
    { method: 'dmarc', mode: 'rfc7489', result: 'temperror', reason: 'timeout', counts: {} },
    { method: 'arc', result: 'pass', counts: { sets: 1 } },
  ],
  receiver: {
    comparisons: [],
    results: [
      {
        field: 1,
        trusted: true,
        authservId: LONG,
        entries: [{ method: 'dkim', result: 'pass', props: { 'header.d': LONG } }],
      },
    ],
  },
  dkim: [
    {
      field: 0,
      result: 'fail',
      d: LONG,
      s: 'sel',
      keyQueryId: 'q1',
      findings: [
        {
          id: 'dkim.body-hash-mismatch',
          severity: 'error',
          message: `The body of ${LONG} was changed.`,
          evidence: [{ kind: 'header', index: 0 }],
        },
      ],
      trace: {
        tags: [['d', LONG]],
        selectedHeaders: [0],
        body: {
          canonical: `${'B'.repeat(300)}\r\n`,
          length: 302,
          computed: 'A'.repeat(43),
          expected: 'C'.repeat(43),
        },
      },
    },
  ],
  envelope: { clientIp: { value: '192.0.2.1', source: { field: 1, rule: 'ENV-11' } } },
  spf: {
    mailFrom: { result: 'permerror', domain: LONG, ...none },
    helo: { result: 'none', ...none },
  },
  dmarc: {
    rfc9989: {
      result: 'fail',
      authorDomain: LONG,
      recordAt: LONG,
      record: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${LONG}`,
      policy: 'quarantine',
      policySource: 'p',
      disposition: 'quarantine',
      testing: false,
      alignment: [
        {
          identifier: 'dkim',
          domain: LONG,
          authResult: 'pass',
          mode: 'relaxed',
          aligned: false,
          counts: false,
        },
      ],
      queryIds: ['q1'],
      findings: [],
    },
  },
  arc: { result: 'pass', sets: [], findings: [] },
  dnsLog: [
    {
      queryId: 'q1',
      name: `sel._domainkey.${LONG}`,
      type: 'TXT',
      sensitivity: 'domain',
      purpose: `DKIM key for sel._domainkey.${LONG}`,
      rcode: 'NOERROR',
      records: [],
      authenticated: false,
      durationMs: 1,
      cacheHit: false,
    },
  ],
  findings: [],
};

let root: HTMLElement;
afterEach(() => {
  render(null, root);
  root.remove();
});

/** How many lines `word` takes in `text`: more than one means it was split. */
function linesOf(text: Text, word: string): number {
  const range = document.createRange();
  const at = text.data.indexOf(word);
  range.setStart(text, at);
  range.setEnd(text, at + word.length);
  return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
}

const box = (selector: string) =>
  (root.querySelector(selector) as HTMLElement).getBoundingClientRect();

/** Opens the app at a width; `choose` then shows the report. */
async function open(width: number) {
  await page.viewport(width, 900);
  root = document.createElement('div');
  document.body.append(root);
  render(h(App, { host: { analyze: async () => report } }), root);
}

async function choose() {
  const input = root.querySelector('input[type=file]') as HTMLInputElement;
  const files = new DataTransfer();
  files.items.add(new File(['x'], `${LONG}.eml`));
  input.files = files.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await expect.poll(() => root.querySelector('.report')).not.toBeNull();
}

describe('Mail results in a browser', () => {
  for (const width of [320, 390, 1280]) {
    it(`REQ-SITE-002, SITE-9: given results with long names on a ${width} px page, when laid out, then the page does not scroll sideways and no card or tile spills`, async () => {
      await open(width);
      await choose();
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
      for (const e of root.querySelectorAll<HTMLElement>('.card, .tile, .finding, .item')) {
        expect(e.scrollWidth, `${e.className} ${e.id}`).toBeLessThanOrEqual(e.clientWidth + 1);
      }
    });
  }

  for (const width of [320, 768, 1024, 1280]) {
    it(`PAGE-1: given five tiles with the longest results on a ${width} px page, when laid out, then no result word is split`, async () => {
      await open(width);
      await choose();
      const words = [...root.querySelectorAll('.tile .word')];
      expect(words).toHaveLength(5);
      for (const e of words) {
        const texts = [...e.childNodes].filter((n): n is Text => n instanceof Text);
        for (const text of texts) {
          for (const word of text.data.split(/\s+/).filter(Boolean)) {
            expect(linesOf(text, word), `${word} at ${width} px`).toBe(1);
          }
        }
        // An unsplit word that is too long would stick out instead.
        expect(e.scrollWidth, e.textContent ?? '').toBeLessThanOrEqual(e.clientWidth + 1);
      }
    });
  }

  it('PAGE-3: given a 1280 px page, when laid out, then the section list sits beside the sections', async () => {
    await open(1280);
    await choose();
    expect(box('.sections').right).toBeLessThanOrEqual(box('.cards').left);
    expect(Math.abs(box('.sections').top - box('.cards').top)).toBeLessThan(2);
  });

  it('PAGE-3: given a 390 px page, when laid out, then the section list is one row above the sections', async () => {
    await open(390);
    await choose();
    expect(box('.sections').bottom).toBeLessThanOrEqual(box('.cards').top);
    expect(box('.sections').height).toBeLessThan(64);
  });

  it('SITE-12: given the page, when a file is chosen, then the large zone becomes a small row', async () => {
    await open(1280);
    expect(box('.drop').height).toBeGreaterThanOrEqual(256);
    await choose();
    expect(box('.drop').height).toBeLessThan(120);
  });
});
