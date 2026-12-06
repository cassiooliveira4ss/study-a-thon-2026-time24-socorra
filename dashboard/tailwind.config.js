/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        editorial: {
          navy: '#0B2545',
          ink: '#0F172A',
          canvas: '#F8FAFC',
          crimson: '#B91C1C',
          teal: '#0F766E',
          cobalt: '#1D4ED8',
          amber: '#B45309',
        },
      },
    },
  },
  plugins: [],
};
