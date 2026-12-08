/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        court: {
          DEFAULT: "#1B4332", // hijau lapangan - warna utama
          dark: "#0F2E22",
          light: "#2D6A4F",
          soft: "#E8EFEA",
        },
        ember: {
          DEFAULT: "#FF6B35", // oranye bola - warna aksen/CTA
          dark: "#E85A2A",
          text: "#C94316", // kontras AA (>= 4.5:1) di atas putih/chalk
        },
        chalk: "#F7F5F0", // putih garis lapangan - background
        ink: "#14231D", // teks utama
        line: "#D8D2C4", // border/pemisah
      },
      fontFamily: {
        display: ["Oswald", "sans-serif"],
        body: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
