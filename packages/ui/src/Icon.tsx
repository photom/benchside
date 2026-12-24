import { ICONS, type IconName } from './icons.ts';

/** Decoration beside words, never instead of them (SITE-13). */
export function Icon({ name }: { name: IconName }) {
  return (
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}
