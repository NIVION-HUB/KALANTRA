import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        parchment: "#F3E2BD",
        panel: "#FBF5E8",
        ink: "#3B2A1E",
        "ink-muted": "#6E5846",
        oxblood: "#7A1F14",
        "atlas-gold": "#A47528",
        "atlas-border": "#D8C59E",
        ocean: "#2F6F8F",
        land: "#DCEBC4",
        arid: "#F8EBC8",
      },
      fontFamily: {
        serif: ["var(--font-eb-garamond)", "Georgia", "serif"],
        display: ["var(--font-cormorant)", "Georgia", "serif"],
        devanagari: ["var(--font-noto-devanagari)", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
