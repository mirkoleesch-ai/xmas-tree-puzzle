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
        obsidian: "#040712",
        cyberBlue: "#00F5FF",
        cyberGreen: "#00FF9C",
        cyberPink: "#FF2EF5",
        cyberGold: "#FFD700",
      },
      boxShadow: {
        "neon-cyan": "0 0 25px rgba(0, 245, 255, 0.28)",
        "neon-green": "0 0 28px rgba(0, 255, 156, 0.32)",
        "neon-gold": "0 0 28px rgba(255, 215, 0, 0.35)",
      },
      animation: {
        "pulse-slow": "pulse 3.2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        float: "float 6s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
