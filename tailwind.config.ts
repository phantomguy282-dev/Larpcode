import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#000000",
          900: "#0a0a0a",
          850: "#111111",
          800: "#171717",
          750: "#1f1f1f",
          700: "#2a2a2a",
        },
        line: "rgba(255,255,255,0.12)",
        muted: "#a1a1aa",
        accent: {
          DEFAULT: "#ffffff",
          soft: "#e4e4e7",
          deep: "#a1a1aa",
        },
      },
      fontFamily: {
        sans: ["Cascadia Code", "Cascadia Mono", "Consolas", "ui-monospace", "monospace"],
        mono: ["Cascadia Code", "Cascadia Mono", "Consolas", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(255,255,255,0.04) inset, 0 12px 32px rgba(0,0,0,0.4)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
      },
      animation: {
        "fade-in": "fade-in 240ms ease-out both",
        "pulse-soft": "pulse-soft 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;