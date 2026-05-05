import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        goose: {
          50: "#FFF8F0",
          100: "#FFF0DB",
          200: "#FFE0B8",
          300: "#FFD094",
          400: "#FFC071",
          500: "#FF9F43",
          600: "#E8872B",
          700: "#C66E1A",
          800: "#A45510",
          900: "#823C08",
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
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
