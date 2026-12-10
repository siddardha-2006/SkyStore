/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        sky: {
          bg: '#FAF9F6',
          surface: '#F3F1EC',
          card: '#FFFFFF',
          blue: '#141413',
          aqua: '#0F766E',
          glow: '#115E59',
          text: '#141413',
          muted: '#6B6A65',
          border: '#E6E2DA',
          success: '#15803D',
          error: '#DC2626',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Bodoni Moda"', 'Didot', 'Georgia', 'serif'],
        thinDisplay: ['"Jost"', 'sans-serif'],
        wide: ['"Syne"', 'sans-serif'],
        script: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        aqua: '0 12px 32px -10px rgba(15, 118, 110, 0.16)',
        card: '0 14px 36px -14px rgba(20, 20, 19, 0.08), 0 2px 8px rgba(20, 20, 19, 0.04)',
      },
    },
  },
  plugins: [],
};
