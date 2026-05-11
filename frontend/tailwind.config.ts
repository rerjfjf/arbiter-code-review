import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        void: "#020617",
        terminal: "#22c55e",
        bug: "#facc15",
        security: "#ef4444",
        architecture: "#38bdf8",
      },
      boxShadow: {
        bug: "0 0 28px rgba(250, 204, 21, 0.18)",
        security: "0 0 28px rgba(239, 68, 68, 0.2)",
        architecture: "0 0 28px rgba(56, 189, 248, 0.18)",
        terminal: "0 0 32px rgba(34, 197, 94, 0.14)",
      },
      animation: {
        pulseSignal: "pulseSignal 1.6s ease-in-out infinite",
        scanline: "scanline 8s linear infinite",
      },
      keyframes: {
        pulseSignal: {
          "0%, 100%": {
            opacity: "0.55",
            transform: "scale(0.92)",
            boxShadow: "0 0 0 0 rgba(34, 197, 94, 0.5)",
          },
          "50%": {
            opacity: "1",
            transform: "scale(1.08)",
            boxShadow: "0 0 0 8px rgba(34, 197, 94, 0)",
          },
        },
        scanline: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
