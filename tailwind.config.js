/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Overrides Tailwind's teal so every screen shares the same brand colour.
        teal: {
          50: '#eef8f8',
          100: '#d6efee',
          200: '#b0e0de',
          300: '#82ccca',
          400: '#5fbab8',
          500: '#48aeac',
          600: '#329795',
          700: '#277c7b',
          800: '#216463',
          900: '#1d5251',
          950: '#0c302f',
        },
      },
      boxShadow: {
        sm: '0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 18px rgba(15, 23, 42, 0.05)',
      },
    },
  },
  plugins: [],
};
