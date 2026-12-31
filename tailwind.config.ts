import type { Config } from 'tailwindcss';

// Every colour is a CSS variable (light/dark are defined in app/globals.css).
// color-mix lets opacity modifiers such as border-bad/40 keep working.
const c = (v: string) => `color-mix(in srgb, var(--${v}) calc(<alpha-value> * 100%), transparent)`;
const names = ['bg', 'surface', 'surface2', 'ink', 'muted', 'line', 'accent', 'accent-ink', 'accent-soft', 'blue', 'blue-soft', 'yellow', 'yellow-soft', 'bad', 'bad-soft', 'warn', 'warn-soft', 'ok', 'ok-soft', 'info', 'info-soft', 'rail', 'rail-ink', 'rail-dim', 'rail-act'];

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(names.map((n) => [n, c(n)])),
      fontFamily: {
        display: ["'Bricolage Grotesque'", "'Segoe UI'", 'system-ui', 'sans-serif'],
        sans: ["'IBM Plex Sans'", "'Segoe UI'", 'system-ui', 'sans-serif'],
        mono: ["'IBM Plex Mono'", 'ui-monospace', 'monospace'],
      },
      boxShadow: { card: 'var(--shadow)' },
    },
  },
  plugins: [],
};
export default config;
