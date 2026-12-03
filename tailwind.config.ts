import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#111827", soft: "#374151", muted: "#6b7280" },
        brand: {
          50: "#eef4f1", 100: "#d6e6df", 200: "#aecdbf", 300: "#7fae9b",
          400: "#538c76", 500: "#3a7159", 600: "#2c5947", 700: "#234739",
          800: "#1b372d", 900: "#122620",
        },
        clay: { 400: "#c98b62", 500: "#b6734a", 600: "#985c38" },
        cream: "#faf8f4",
        line: "#e5e1d8",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "Segoe UI", "Tahoma", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      maxWidth: { content: "76rem" },
      boxShadow: { card: "0 1px 2px rgba(17,24,39,.04), 0 8px 24px -12px rgba(17,24,39,.12)" },
      borderRadius: { xl2: "1.25rem" },
    },
  },
  plugins: [],
} satisfies Config;
