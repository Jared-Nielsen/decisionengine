import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      screens: {
        '3xl': '1920px',
        '4xl': '2560px',
        ultrawide: '3440px',
      },
      colors: {
        ink: {
          950: '#070b14',
          900: '#0b1220',
          850: '#0e1626',
          800: '#121b2e',
          700: '#1a2542',
          600: '#243155',
          500: '#33416d',
        },
        accent: {
          DEFAULT: '#22d3ee',
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
        },
        warn: '#f59e0b',
        danger: '#ef4444',
        ok: '#10b981',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(34, 211, 238, 0.3), 0 8px 30px rgba(34, 211, 238, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
