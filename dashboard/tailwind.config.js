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
        ld: {
          midnight: '#0e0e0e',
          carbon: '#191919',
          deep: '#131316',
          smoke: '#2c2c2c',
          graphite: '#414042',
          steel: '#58595b',
          slate: '#6d6e71',
          fog: '#a7a9ac',
          ash: '#d1d3d4',
          paper: '#ffffff',
          voltage: '#405bff',
          signal: '#7084ff',
          plasma: '#3dd6f5',
        },
      },
    },
  },
  plugins: [],
};
