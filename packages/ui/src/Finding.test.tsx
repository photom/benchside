import { render } from 'preact';
import { afterEach, describe, expect, it } from 'vitest';
import { Finding } from './Finding.tsx';

let container: HTMLElement;
afterEach(() => {
  render(null, container);
  container.remove();
});

describe('Finding', () => {
  for (const [severity, word] of [
    ['error', 'Error'],
    ['warning', 'Warning'],
    ['info', 'Info'],
  ] as const) {
    it(`SITE-5, SITE-13: given a finding of severity ${severity}, when shown, then the word names it and the icon is hidden`, () => {
      container = document.createElement('ul');
      document.body.append(container);
      render(<Finding severity={severity}>The text.</Finding>, container);
      const item = container.querySelector('li.finding') as HTMLElement;
      expect(item.dataset.severity).toBe(severity);
      expect(item.textContent).toBe(`${word}: The text.`);
      expect(item.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    });
  }
});
