import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#12151C",
        paper: "#F7F6F2",
        panel: "#1B1F29",
        panelLight: "#FFFFFF",
        signal: "#E8A33D",
        signalDim: "#C98A2E",
        wire: "#2A3040",
        wireLight: "#E4E1D8",
        ok: "#4E9E6E",
        warn: "#D2632B",
        skip: "#9A8C6B",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      borderRadius: {
        sm: "3px",
      },
      keyframes: {
        pulseBar: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
        riseIn: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        pulseBar: "pulseBar 1.4s ease-in-out infinite",
        riseIn: "riseIn 0.25s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
