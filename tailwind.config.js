/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pokemon: {
          red: '#E53935',
          blue: '#1E88E5',
          yellow: '#FDD835',
          green: '#43A047',
          purple: '#8E24AA',
          orange: '#FB8C00',
          pink: '#EC407A',
          brown: '#8D6E63',
          gray: '#90A4AE',
        }
      },
    },
  },
  plugins: [],
}