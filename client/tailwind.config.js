/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        nord: {
          50: '#e6faf7',
          100: '#b3f0e8',
          200: '#80e6d9',
          300: '#4ddcca',
          400: '#26d4be',
          500: '#2EC4B6',
          600: '#26a69a',
          700: '#1d8a80',
          800: '#156d66',
          900: '#0e514c',
          950: '#073432',
        },
        navy: {
          50: '#e8ecf1',
          100: '#c5cdd8',
          200: '#9eaabf',
          300: '#7787a6',
          400: '#596d93',
          500: '#3b5380',
          600: '#354b78',
          700: '#2d416c',
          800: '#263861',
          900: '#1A2744',
          950: '#0D1B2A',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
