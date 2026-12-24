import type { ComponentChildren } from 'preact';
import { Icon } from './Icon.tsx';

const SEVERITY = {
  error: { word: 'Error', icon: 'fail' },
  warning: { word: 'Warning', icon: 'warning' },
  info: { word: 'Info', icon: 'info' },
} as const;

/** One finding in a `ul.findings`: the word carries the severity; icon and tint only help (SITE-5). */
export function Finding({
  severity,
  children,
}: {
  severity: keyof typeof SEVERITY;
  children: ComponentChildren;
}) {
  const { word, icon } = SEVERITY[severity];
  return (
    <li class="finding" data-severity={severity}>
      <Icon name={icon} />
      <div>
        <strong>{word}:</strong> {children}
      </div>
    </li>
  );
}
