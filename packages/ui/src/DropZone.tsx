import { useState } from 'preact/hooks';
import { Icon } from './Icon.tsx';
import type { IconName } from './icons.ts';

/**
 * Accepts one file by drag and drop or the file picker. Once a file is chosen, the zone shrinks to
 * a row with the file's name (SITE-12). The markup stays the same in both states, so the input is
 * never replaced and keeps the keyboard focus; theme.css draws the difference (0020).
 */
export function DropZone({
  icon,
  prompt,
  accept,
  onFile,
}: {
  icon: IconName;
  prompt: string;
  accept: string;
  onFile: (file: File) => void;
}) {
  const [active, setActive] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const take = (file: File | undefined) => {
    if (!file) return;
    setName(file.name);
    onFile(file);
  };
  return (
    <label
      class="drop"
      data-active={active}
      data-chosen={name !== null}
      onDragOver={(e) => {
        e.preventDefault();
        setActive(true);
      }}
      onDragLeave={() => setActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setActive(false);
        take(e.dataTransfer?.files[0]);
      }}
    >
      <Icon name={icon} />
      <span class="prompt">{name ?? prompt}</span>{' '}
      <span class={name === null ? 'button main' : 'button'}>
        {name === null ? 'Choose a file' : 'Open another file'}
      </span>
      <input type="file" accept={accept} onChange={(e) => take(e.currentTarget.files?.[0])} />
    </label>
  );
}
