/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './*.{ts,tsx,jsx}',
    './components/**/*.{ts,tsx,jsx}',
    './services/**/*.{ts,tsx,jsx}',
    './utils/**/*.{ts,tsx,jsx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
