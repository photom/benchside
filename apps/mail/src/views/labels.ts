import type { AuthResultEntry } from '@benchside/mail';
import type { IconName } from '@benchside/ui';

/** Result words shown to users. Always text, so color is never the only cue. */
const RESULT_WORDS: Record<string, string> = {
  pass: 'Pass',
  fail: 'Fail',
  softfail: 'Softfail',
  permerror: 'Permanent error',
  temperror: 'Temporary error',
  neutral: 'Neutral',
  'not-evaluated': 'Not evaluated',
  none: 'None',
  'not-checked': 'Not checked',
};

/** "Not evaluated (offline)": never worded like a failure (REQ-MAIL-002). */
export function resultText(result: string, reason?: string): string {
  const word = RESULT_WORDS[result] ?? result;
  return reason === undefined ? word : `${word} (${reason})`;
}

/** Lowercase form for running text: "1 not evaluated". */
export function resultPhrase(result: string): string {
  return (RESULT_WORDS[result] ?? result).toLowerCase();
}

/** PAGE-5: how a result is colored; the icon and the word say the same. */
export type Tone = 'good' | 'warning' | 'critical' | 'none';

const TONES: Record<string, Tone> = {
  pass: 'good',
  fail: 'critical',
  permerror: 'critical',
  softfail: 'warning',
  temperror: 'warning',
};

export const resultTone = (result: string): Tone => TONES[result] ?? 'none';

export const TONE_ICONS: Record<Tone, IconName> = {
  good: 'pass',
  warning: 'warning',
  critical: 'fail',
  none: 'none',
};

/** One AR-1 entry as written: "spf=fail reason: not permitted smtp.mailfrom=x". */
export function entryText(e: AuthResultEntry): string {
  const reason = e.reason !== undefined ? ` reason: ${e.reason}` : '';
  const props = Object.entries(e.props).map(([k, v]) => ` ${k}=${v}`);
  return `${e.method}=${e.result}${reason}${props.join('')}`;
}
