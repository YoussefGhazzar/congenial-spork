/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dce8ff',
          200: '#b9d1ff',
          300: '#8fb3ff',
          400: '#5e8bff',
          500: '#3b66f5',
          600: '#2549e6',
          700: '#1d39c4',
          800: '#1d349e',
          900: '#1c327d',
          950: '#141f4d',
        },
        ink: {
          50: '#f6f8fc',
          100: '#eef2f9',
          200: '#dbe3f0',
          300: '#b9c6dd',
          400: '#8595b5',
          500: '#5f6f92',
          600: '#485675',
          700: '#38435c',
          800: '#242c40',
          900: '#141a28',
        },
        mint: {
          50: '#e9fbf4',
          100: '#cdf6e6',
          400: '#35d3a6',
          500: '#14b98a',
          600: '#0f9a73',
          700: '#0e7c5e',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(20, 26, 40, 0.04), 0 12px 32px -12px rgba(20, 26, 40, 0.12)',
        card: '0 1px 3px rgba(20, 26, 40, 0.05), 0 18px 40px -24px rgba(20, 26, 40, 0.25)',
        glow: '0 12px 36px -10px rgba(59, 102, 245, 0.45)',
        sidebar: '0 0 0 1px rgba(20, 26, 40, 0.04), 16px 0 48px -32px rgba(20, 26, 40, 0.25)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out both',
        'fade-up': 'fade-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both',
        'scale-in': 'scale-in 0.25s ease-out both',
      },
    },
  },
  plugins: [],
};
