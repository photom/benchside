import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DropZone } from './DropZone.tsx';

let container: HTMLElement;
afterEach(() => {
  render(null, container);
  container.remove();
});

function mount(onFile: (file: File) => void = vi.fn()) {
  container = document.createElement('div');
  document.body.append(container);
  act(() =>
    render(
      <DropZone icon="zip" prompt="Drop a ZIP file here" accept=".zip" onFile={onFile} />,
      container,
    ),
  );
  return container.querySelector('label.drop') as HTMLLabelElement;
}

const dragEvent = (type: string, files: File[] = []) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { files } });
  return event;
};
const inputOf = (zone: HTMLElement) => zone.querySelector('input[type=file]') as HTMLInputElement;
const texts = (zone: HTMLElement) =>
  ['.prompt', '.button'].map((s) => zone.querySelector(s)?.textContent);

function choose(zone: HTMLElement, file: File) {
  const input = inputOf(zone);
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  act(() => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

describe('drop zone', () => {
  it('0002: given a chosen file, when the input changes, then onFile gets it', () => {
    const onFile = vi.fn();
    const zone = mount(onFile);
    expect(inputOf(zone).accept).toBe('.zip');
    const file = new File(['x'], 'a.zip');
    choose(zone, file);
    expect(onFile).toHaveBeenCalledWith(file);
  });

  it('0002: given a file dragged over, when dropped, then onFile gets it and the zone is no longer active', () => {
    const onFile = vi.fn();
    const zone = mount(onFile);
    act(() => {
      zone.dispatchEvent(dragEvent('dragover'));
    });
    expect(zone.dataset.active).toBe('true');
    const file = new File(['x'], 'a.zip');
    act(() => {
      zone.dispatchEvent(dragEvent('drop', [file]));
    });
    expect(onFile).toHaveBeenCalledWith(file);
    expect(zone.dataset.active).toBe('false');
  });

  it('SITE-12: given no file yet, when shown, then the prompt and "Choose a file"', () => {
    const zone = mount();
    expect(texts(zone)).toEqual(['Drop a ZIP file here', 'Choose a file']);
    expect(zone.dataset.chosen).toBe('false');
  });

  it('SITE-12: given a chosen file, when shown, then its name and "Open another file"', () => {
    const zone = mount();
    choose(zone, new File(['x'], 'a.zip'));
    expect(texts(zone)).toEqual(['a.zip', 'Open another file']);
    expect(zone.dataset.chosen).toBe('true');
  });

  it('SITE-12: given a chosen file, when another is dropped, then onFile gets it and its name replaces the first', () => {
    const onFile = vi.fn();
    const zone = mount(onFile);
    choose(zone, new File(['x'], 'a.zip'));
    const second = new File(['y'], 'b.zip');
    act(() => {
      zone.dispatchEvent(dragEvent('drop', [second]));
    });
    expect(onFile).toHaveBeenLastCalledWith(second);
    expect(texts(zone)[0]).toBe('b.zip');
  });

  it('SITE-12: given a drop without a file, when dropped, then the prompt stays and onFile is not called', () => {
    const onFile = vi.fn();
    const zone = mount(onFile);
    act(() => {
      zone.dispatchEvent(dragEvent('drop'));
    });
    expect(onFile).not.toHaveBeenCalled();
    expect(texts(zone)[0]).toBe('Drop a ZIP file here');
  });

  it('SITE-12: given focus on the picker, when a file is chosen, then the same picker keeps the focus', () => {
    const zone = mount();
    const input = inputOf(zone);
    input.focus();
    choose(zone, new File(['x'], 'a.zip'));
    expect(inputOf(zone)).toBe(input);
    expect(document.activeElement).toBe(input);
  });

  it('SITE-10: given either state, when named, then the picker is labeled by the words shown', () => {
    const zone = mount();
    expect(inputOf(zone).labels?.[0]).toBe(zone);
    expect(zone.textContent).toBe('Drop a ZIP file here Choose a file');
  });
});
