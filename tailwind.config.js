/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/**/*.{html,js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'shift-early': '#22C55E',
        'shift-late': '#F59E0B',
        'shift-night': '#6366F1',
      },
      screens: {
        print: { raw: 'print' },
      },
    },
  },
  plugins: [],
};
