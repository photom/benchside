/**
 * Icon outlines on a 24-unit grid, one path each, drawn in the text color (0020).
 * Home has no script, so its HTML repeats the ones it shows; test/repo/home.test.ts compares them.
 */
export const ICONS = {
  brand: 'M12 2.5 21 7l-9 4.5L3 7zM3 12l9 4.5 9-4.5M3 17l9 4.5 9-4.5',
  lock: 'M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3',
  mail: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3.5 7l8.5 6 8.5-6',
  zip: 'M4 8h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM3 4h18v4H3zM12 8v2m0 2v2m-1.5 0h3v3h-3z',
  pdf: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4',
  report: 'M4 4v16h16M8 16v-4m4 4V7m4 9v-6',
  pass: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM8 12.5l2.7 2.7L16 9.5',
  fail: 'M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3zM9 9l6 6m0-6-6 6',
  warning: 'M12 4l9 16H3zM12 10v4m0 3v.01',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 11v5m0-8v.01',
  none: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM8 12h8',
} as const;

export type IconName = keyof typeof ICONS;
