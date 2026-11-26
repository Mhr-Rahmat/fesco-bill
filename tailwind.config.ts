import type { Config } from 'tailwindcss';
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: { colors: { ink: '#122f3e', accent: 'var(--accent)', mist: 'var(--mist)' } } },
  plugins: [],
} satisfies Config;
