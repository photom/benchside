import { DropZone } from '@benchside/ui';
import { h, render } from 'preact';
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import '@benchside/ui/theme.css';
import '../../apps/dmarc-aggregate/src/style.css';
import { Input } from '../../apps/dmarc-aggregate/src/views/Input.tsx';

describe('Keyboard focus (SITE-6)', () => {
  it('SITE-6: given the DMARC drop zone, when Tab is pressed, then the Add files picker takes focus and its label shows a 2 px ring', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    render(h(Input, { onAdd: () => {}, onClear: () => {}, onError: () => {} }), root);
    await userEvent.tab();
    const focused = document.activeElement as HTMLElement;
    expect(focused.matches('input[type=file]')).toBe(true);
    const label = focused.closest('label.button') as HTMLElement;
    expect(label.textContent).toContain('Add files');
    const ring = getComputedStyle(label);
    expect(ring.outlineStyle).toBe('solid');
    expect(ring.outlineWidth).toBe('2px');
    render(null, root);
    root.remove();
  });

  it('SITE-6, SITE-12: given the shared drop zone, when Tab is pressed, then the picker takes focus and the button shows a 2 px ring, before and after a file is chosen', async () => {
    const root = document.createElement('main');
    document.body.append(root);
    render(
      h(DropZone, { icon: 'zip', prompt: 'Drop it here', accept: '', onFile: () => {} }),
      root,
    );
    await userEvent.tab();
    const input = root.querySelector('input[type=file]') as HTMLInputElement;
    const ring = () => {
      const style = getComputedStyle(root.querySelector('.button') as HTMLElement);
      return [style.outlineStyle, style.outlineWidth];
    };
    expect(document.activeElement).toBe(input);
    expect(ring()).toEqual(['solid', '2px']);
    const files = new DataTransfer();
    files.items.add(new File(['x'], 'a.zip'));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await expect.poll(() => root.querySelector('.prompt')?.textContent).toBe('a.zip');
    expect(document.activeElement).toBe(input);
    expect(ring()).toEqual(['solid', '2px']);
    render(null, root);
    root.remove();
  });
});
