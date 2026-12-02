/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Deep spruce for chrome and text, a teal-green primary, and a cool "mist" canvas
        ink: { DEFAULT: '#0d2926', 800: '#133632', 700: '#1a4640', 600: '#24584f' },
        turf: {
          50: '#effaf6', 100: '#d6f1e6', 200: '#addfcc', 300: '#78c8ae', 400: '#41ae8d',
          500: '#1f9477', 600: '#157a63', 700: '#136351', 800: '#124f42', 900: '#0d2926',
        },
        mist: { DEFAULT: '#edf2f0', 100: '#f5f8f7', 200: '#e3eae7', 300: '#d2dcd8' },
        sand: { DEFAULT: '#e6d9b8', 600: '#b99a43' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
