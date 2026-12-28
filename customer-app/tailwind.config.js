/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7ff',
          100: '#d9edff',
          200: '#bce0ff',
          300: '#8ecdff',
          400: '#59b0ff',
          500: '#3490fc',
          600: '#1a6ff1',
          700: '#1459de',
          800: '#1749b4',
          900: '#19408e',
          950: '#142856'
        },
        gold: {
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04'
        }
      },
      fontFamily: {
        arabic: ['Cairo', 'Tajawal', 'sans-serif']
      }
    }
  },
  plugins: []
};
