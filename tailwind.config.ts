import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1B2A4A',
          light: '#2A3F6E',
          dark: '#111B30',
        },
        amber: {
          accent: '#F59E0B',
        },
        status: {
          error: '#EF4444',
          success: '#22C55E',
        },
      },
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      fontSize: {
        base: ['18px', { lineHeight: '1.5' }],
        heading: ['24px', { lineHeight: '1.3', fontWeight: '700' }],
      },
    },
  },
  plugins: [],
};

export default config;
