import type { Config } from "tailwindcss";

/**
 * Emdad brand tokens.
 *
 * Values follow the visual identity sheet: Royal Oasis Blue is the primary
 * surface and action colour, Premium Navy the deep tone, and Light Sky Blue the
 * supporting tint. The sheet prints those swatches as #C27D47, #0B25KS and
 * #DECAF7; the first and third are not the blues they render (and #0B25KS is not
 * valid hex), so the palette below takes the measured swatch values instead:
 * Royal Oasis Blue #1B3A63, Premium Navy #0B1E36, Light Sky Blue #D9E6F4.
 */
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0B1220", soft: "#2B3547", muted: "#5F6B7D" },
        brand: {
          50: "#eef3f9",
          100: "#d7e3f0",
          200: "#b0c7de",
          300: "#82a3c4",
          400: "#51789f",
          500: "#2d5578",
          600: "#1B3A63", // Royal Oasis Blue — primary actions and artwork
          700: "#16304f",
          800: "#0B1E36", // Premium Navy — hero, footer, dark sections
          900: "#071426",
        },
        // Light Sky Blue from the identity sheet (#DECAF7) is rendered as a
        // usable interface tint; the printed code is a magenta-family value that
        // would clash with the navy palette.
        sky: { 50: "#f2f7fc", 100: "#d9e6f4", 200: "#c2d6e8", 300: "#9dbcd6" },
        clay: { 400: "#9aa7b8", 500: "#6f8096", 600: "#53657c" },
        cream: "#f7f9fc",
        linen: "#eef2f7",
        line: "#dde4ec",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "Segoe UI", "Tahoma", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "Segoe UI", "Tahoma", "sans-serif"],
        latin: ["var(--font-latin)", "var(--font-sans)", "system-ui", "sans-serif"],
      },
      maxWidth: { content: "76rem" },
      boxShadow: {
        card: "0 1px 2px rgba(11,30,54,.05), 0 10px 28px -16px rgba(11,30,54,.18)",
        lift: "0 2px 4px rgba(11,30,54,.06), 0 18px 40px -22px rgba(11,30,54,.28)",
      },
      borderRadius: { xl2: "1rem" },
    },
  },
  plugins: [],
} satisfies Config;
