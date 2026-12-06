/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        accent: '#6D28D9',
        accentSoft: '#EDE9FE',
        accentHover: '#5B21B6',
        ink: '#1A1326',
        inkDim: '#5B5168',
        inkFaint: '#8E8499',
        line: 'rgba(109, 40, 217, 0.08)',
        surface: 'rgba(255, 255, 255, 0.92)',
        danger: '#B91C1C',
        dangerSoft: '#FEE2E2',
        success: '#15803D',
        successSoft: '#DCFCE7',
        warning: '#B45309',
        warningSoft: '#FEF3C7',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(26,19,38,0.04), 0 8px 24px rgba(109,40,217,0.06)',
        ring: '0 0 0 2px rgba(167, 139, 250, 0.6)',
      },
      borderRadius: {
        md: '8px',
        lg: '12px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        '2xs': ['10px', '14px'],
      },
    },
  },
  plugins: [],
};
