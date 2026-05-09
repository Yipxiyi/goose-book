import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        goose: {
          50: "#FFF8E6",
          100: "#FFF1CC",
          200: "#FFE39A",
          300: "#FFD468",
          400: "#FFC546",
          500: "#FBB929",
          600: "#E89B00",
          700: "#B97800",
          800: "#895900",
          900: "#5D3C00",
        },
        warm: {
          50: "#FEFCF9",
          100: "#FDF8F0",
          200: "#FBF0E0",
          300: "#F7E5CB",
        },
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
        sans: [
          "JiangChengYuanTi",
          "PingFang SC",
          "Hiragino Sans GB",
          "system-ui",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
