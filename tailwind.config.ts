import type { Config } from "tailwindcss";

// DECISION: flat "developer tool" aesthetic — no gradients/neon. Dark mode via `class`
// so we can default the app shell to dark (credible IDE feel) while keeping light usable.
const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        // neutral-forward palette; semantic accents stay muted
        forge: {
          bg: "#0b0d10",
          panel: "#14171c",
          border: "#222730",
          muted: "#8a929e",
          text: "#e6e9ee",
          accent: "#5b9dff",
          pass: "#3ecf8e",
          fail: "#ff6b6b",
          warn: "#ffb454",
        },
      },
    },
  },
  plugins: [],
};

export default config;
