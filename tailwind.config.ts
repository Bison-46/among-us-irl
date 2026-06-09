import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "ui-rounded", "system-ui", "sans-serif"],
      },
      boxShadow: {
        chunky: "0 8px 0 rgba(0,0,0,.34)",
        glow: "0 0 30px rgba(95, 255, 233, .35)",
      },
      animation: {
        floaty: "floaty 4s ease-in-out infinite",
        reveal: "reveal .55s cubic-bezier(.2,1.4,.4,1) both",
        pulseGlow: "pulseGlow 1.8s ease-in-out infinite",
        siren: "siren .75s ease-in-out infinite alternate",
      },
      keyframes: {
        floaty: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        reveal: {
          "0%": { transform: "scale(.7) rotate(-4deg)", opacity: "0" },
          "100%": { transform: "scale(1) rotate(0)", opacity: "1" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 18px rgba(95, 255, 233, .25)" },
          "50%": { boxShadow: "0 0 44px rgba(255, 230, 66, .55)" },
        },
        siren: {
          "0%": { transform: "rotate(-1.5deg)", filter: "brightness(1)" },
          "100%": { transform: "rotate(1.5deg)", filter: "brightness(1.25)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
