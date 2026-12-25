import { readdirSync, readFileSync } from 'node:fs';
import { Window } from 'happy-dom';
import { createServer } from 'vite';
import { describe, expect, it } from 'vitest';
import { ICONS } from '../../packages/ui/src/icons.ts';

const window = new Window();
const document = new window.DOMParser().parseFromString(
  readFileSync('apps/home/index.html', 'utf8'),
  'text/html',
);
const cards = [...document.querySelectorAll('ul.tools > li')];
const text = (e: { textContent: string | null } | null | undefined) =>
  (e?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('Home (SITE-3)', () => {
  it('SITE-3: given home, when read, then each tool has its name as a link, one sentence, and what it opens and sends', () => {
    expect(
      cards.map((c) => [
        c.querySelector('h2 a')?.getAttribute('href'),
        text(c.querySelector('h2')),
        ...[...c.querySelectorAll('dt')].map(text),
        ...[...c.querySelectorAll('dd')].map(text),
      ]),
    ).toEqual([
      ['mail/', 'Mail analyzer', 'Opens', 'Sends', '.eml', 'DNS lookups of domain names only'],
      ['zip/', 'ZIP analyzer', 'Opens', 'Sends', '.zip .jar .apk .docx .xlsx and more', 'Nothing'],
      ['pdf/', 'PDF analyzer', 'Opens', 'Sends', '.pdf', 'Nothing'],
      [
        'dmarc-aggregate/',
        'DMARC aggregate report analyzer',
        'Opens',
        'Sends',
        '.xml .gz .zip .tar or a folder',
        'Nothing, unless you turn on host-name lookup',
      ],
    ]);
    for (const c of cards) expect(text(c.querySelector('p'))).toMatch(/\.$/);
  });

  it('SITE-3: given the apps in the repository, when compared, then home lists every tool', () => {
    const apps = readdirSync('apps').filter((a) => a !== 'home');
    const links = cards.map((c) => c.querySelector('h2 a')?.getAttribute('href'));
    expect(links.sort()).toEqual(apps.map((a) => `${a}/`).sort());
  });

  it('SITE-13: given the icons on home, when compared, then each is hidden and drawn as in icons.ts (0020)', () => {
    const icons = [...document.querySelectorAll('svg.icon')];
    expect(icons.map((i) => i.querySelector('path')?.getAttribute('d'))).toEqual([
      ICONS.brand,
      ICONS.mail,
      ICONS.zip,
      ICONS.pdf,
      ICONS.report,
    ]);
    for (const svg of document.querySelectorAll('svg'))
      expect(svg.getAttribute('aria-hidden')).toBe('true');
  });

  it('SITE-8: given home, when read, then it has one h1, no script, and no style attribute', () => {
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(document.querySelectorAll('script, style, [style]')).toHaveLength(0);
  });

  // The dev server answers an unknown address with the page itself and status 200.
  it('SITE-8: given home on the dev server, when its stylesheets load, then they are CSS and hold the shared theme', async () => {
    const server = await createServer({
      root: 'apps/home',
      logLevel: 'silent',
      server: { host: '127.0.0.1', port: 0 },
    });
    try {
      await server.listen();
      const page = server.resolvedUrls?.local[0] ?? '';
      const html = await (await fetch(page)).text();
      const links = new window.DOMParser()
        .parseFromString(html, 'text/html')
        .querySelectorAll('link[rel="stylesheet"]');
      const sheets = await Promise.all(
        [...links].map(async (link) => {
          const url = new URL(link.getAttribute('href') ?? '', page);
          const response = await fetch(url, { headers: { accept: 'text/css,*/*;q=0.1' } });
          return { type: response.headers.get('content-type'), css: await response.text() };
        }),
      );
      expect(sheets.map((s) => s.type)).toEqual(sheets.map(() => 'text/css'));
      expect(sheets.map((s) => s.css).join('\n')).toContain('--surface-raised:');
    } finally {
      await server.close();
    }
  });
});
