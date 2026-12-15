/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#060b16",
          900: "#0b1324",
          850: "#101b33",
          800: "#162442",
          700: "#1e325c",
        },
      },
    },
  },
  plugins: [],
};
