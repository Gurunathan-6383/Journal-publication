/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EAF1F8',
          100: '#D6E5F3',
          200: '#B9D2E8',
          300: '#8EB4D6',
          400: '#4A7FAF',
          500: '#24558A',
          600: '#163A63',
          700: '#112E4F',
          800: '#0B1F3A',
          900: '#071525',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['Merriweather', 'ui-serif', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 2px 15px rgba(0,0,0,0.06)',
      },
    },
  },
  plugins: [],
};
