/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        china: '#34D399',
        flowIn: '#F5B841',
        flowOut: '#38BDF8',
        flowBoth: '#A78BFA',
        key: '#F472B6',
        canvas: '#0B0F1A',
        panel: '#121A2B'
      }
    }
  },
  plugins: []
};
