import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        night: {
          DEFAULT: "#1A1A2E",
          50: "#E8E8F0",
          100: "#C8C8DC",
          200: "#9898B8",
          300: "#686894",
          400: "#3E3E6A",
          500: "#1A1A2E",
          600: "#141422",
          700: "#0E0E18",
          800: "#08080E",
          900: "#030305",
        },
        gold: {
          DEFAULT: "#C8973A",
          50: "#FDF5E8",
          100: "#F8E5C3",
          200: "#EFCA88",
          300: "#E5AF4D",
          400: "#C8973A",
          500: "#A67A2A",
          600: "#845E1B",
          700: "#62430D",
          800: "#402B05",
          900: "#1E1400",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
      backgroundImage: {
        "gradient-hero": "linear-gradient(135deg, #1A1A2E 0%, #16213E 50%, #0F3460 100%)",
      },
    },
  },
  plugins: [],
};
export default config;
