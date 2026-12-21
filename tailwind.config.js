/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serifAccent: ['Cormorant', 'Georgia', 'serif'],
      },
      colors: {
        ink: {
          950: '#000000',
          900: '#0a0a0a',
          800: '#121212',
          700: '#1c1c1c',
          600: '#2a2a2a',
        },
        brand: {
          400: '#ffffff',
          500: '#ffffff',
          600: '#e5e5e5',
        },
      },
    },
  },
  plugins: [],
};
