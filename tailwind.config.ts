import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF6EF', cream: '#F9E3C6', sand: '#F1E7D8',
        walnut: { DEFAULT: '#3C1B0B', soft: '#5A3A24', muted: '#7A5C44' },
        gold: { DEFAULT: '#A87434', dark: '#8A5E28', light: '#C99A5B' },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        body: ['ui-sans-system', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      boxShadow: { soft: '0 10px 30px rgba(60,27,11,0.08)' },
    },
  },
  plugins: [],
};
export default config;
