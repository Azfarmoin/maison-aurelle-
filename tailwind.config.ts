import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { chalk: "#e9eae5", paper: "#f3f3ef", ink: "#0d1411", moss: "#1d352d", signal: "#b53b22", mist: "#c7cec7", fog: "#58625a", rule: "#cdd2cb" },
      fontFamily: { display: ["Fraunces", "Georgia", "serif"], sans: ["Inter Tight", "system-ui", "sans-serif"], mono: ["IBM Plex Mono", "ui-monospace", "monospace"] },
      transitionTimingFunction: { lux: "cubic-bezier(.22,.8,.2,1)" },
    },
  },
  plugins: [],
} satisfies Config;
