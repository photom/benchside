import { Icon } from '@benchside/ui';
import { resultText, resultTone, TONE_ICONS, type Tone } from './labels.ts';

/** Icon and word at the end of a heading; the tone only colors them (PAGE-5). */
export function State({ tone, word }: { tone: Tone; word: string }) {
  return (
    <span class="state" data-tone={tone}>
      <Icon name={TONE_ICONS[tone]} /> {word}
    </span>
  );
}

/** The state of a method result: "Not evaluated (offline)". */
export function ResultState({ result, reason }: { result: string; reason?: string | undefined }) {
  return <State tone={resultTone(result)} word={resultText(result, reason)} />;
}
