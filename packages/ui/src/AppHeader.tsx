import type { ComponentChildren } from 'preact';
import { Icon } from './Icon.tsx';

/** The top of every tool page (0018): a link home, the title, and what leaves the browser (SITE-1). */
export function AppHeader({
  title,
  privacy,
  children,
}: {
  title: string;
  privacy: string;
  children?: ComponentChildren;
}) {
  return (
    <header class="app-header">
      <a class="home brand" href="../">
        <Icon name="brand" />
        benchside
      </a>
      <h1>{title}</h1>
      <p class="privacy">
        <Icon name="lock" />
        <span>{privacy}</span>
      </p>
      {children}
    </header>
  );
}
