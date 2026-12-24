import type { Section } from './sections.ts';

/** PAGE-3: a link to every section on the page. */
export function SectionList({ sections }: { sections: readonly Section[] }) {
  return (
    <nav aria-label="Sections of this report" class="sections">
      <ul>
        {sections.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`}>{s.name}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
