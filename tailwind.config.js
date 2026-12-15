/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        masjid: {
          50: '#f0f9f4',
          100: '#daf1e3',
          200: '#b7e2ca',
          300: '#87cca8',
          400: '#53af82',
          500: '#2f9365',
          600: '#1f754f',
          700: '#146c43',
          800: '#0f5132',
          900: '#0c3f27',
          950: '#062417',
        },
        emas: {
          50: '#fdfaf0',
          100: '#f9f0d0',
          200: '#f2de9b',
          300: '#e9c75e',
          400: '#d4af37',
          500: '#c59b27',
          600: '#a37b1d',
          700: '#825f19',
          800: '#6a4c1b',
          900: '#59401a',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
