/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Clarity brand — Navy
        primary: {
          50:  '#eef1f7',
          100: '#d5dce9',
          200: '#aab8d3',
          300: '#7f95bc',
          400: '#5471a6',
          500: '#2e5090',
          600: '#1B2B4B',
          700: '#152238',
          800: '#0f1926',
          900: '#090f14',
        },
        // Clarity brand — Mint
        accent: {
          50:  '#edfafa',
          100: '#d0f2f0',
          200: '#a1e5e1',
          300: '#71d8d1',
          400: '#4ECDC4',
          500: '#3ab8b0',
          600: '#2b9991',
          700: '#1f7a73',
          800: '#145c57',
          900: '#0a3e3b',
        },
      },
    },
  },
  plugins: [],
};
