import type { Config } from "tailwindcss";

/**
 * EMDAD design tokens.
 *
 * Brand values come from the visual identity sheet: Royal Oasis Blue is the
 * primary action and artwork colour, Premium Navy the deep institutional tone,
 * and Light Sky Blue the supporting tint. The sheet prints those swatches as
 * #C27D47, #0B25KS and #DECAF7; the first and third do not match the blues they
 * render (and #0B25KS is not valid hex), so the palette takes the measured
 * swatch values instead: Royal Oasis Blue #1B3A63, Premium Navy #0B1E36,
 * Light Sky Blue #D9E6F4.
 *
 * The neutral scale is deliberately warm (paper, sand, rule) rather than pure
 * grey: institutional print — annual reports, audits, field sitreps — sits on
 * paper stock, not on a blue-white screen. Warm neutrals keep the navy from
 * reading cold and corporate, and they give the hairline rules something to
 * sit against.
 *
 * Compatibility aliases (`cream`, `linen`, `line`) are retained because the
 * administration dashboard and several records views reference them. They now
 * resolve to the institutional neutrals, so those screens pick up the new
 * surface treatment without a rewrite.
 */
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#111A26",
          soft: "#35414F",
          muted: "#5D6875",
          faint: "#8B95A1",
        },
        brand: {
          50: "#eef3f9",
          100: "#d7e3f0",
          200: "#b0c7de",
          300: "#82a3c4",
          400: "#51789f",
          500: "#2d5578",
          600: "#1B3A63", // Royal Oasis Blue — primary actions and artwork
          700: "#16304f",
          800: "#0B1E36", // Premium Navy — institutional bands, footer
          900: "#071426",
        },
        sky: { 50: "#f2f7fc", 100: "#d9e6f4", 200: "#c2d6e8", 300: "#9dbcd6" },
        clay: { 400: "#9aa7b8", 500: "#6f8096", 600: "#53657c" },
        // Institutional neutrals.
        paper: "#F6F5F1",
        sand: "#EDEAE2",
        rule: "#DCD8CE",
        rulecool: "#D6DEE7",
        cream: "#F6F5F1", // alias → paper
        linen: "#EDEAE2", // alias → sand
        line: "#DCD8CE", // alias → rule
        // A single restrained accent for verification states. Never used as a
        // decorative fill; only where an audited/awaiting distinction is made.
        ochre: { 50: "#f8f3e8", 100: "#efe3c6", 600: "#8a6a26", 700: "#6d531e" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "Segoe UI", "Tahoma", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "Segoe UI", "Tahoma", "sans-serif"],
        latin: ["var(--font-latin)", "var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        // Editorial scale: a 12-step system, no display size above 60px.
        kicker: ["0.6875rem", { lineHeight: "1.2", letterSpacing: "0.13em" }],
        micro: ["0.75rem", { lineHeight: "1.5" }],
        small: ["0.8125rem", { lineHeight: "1.6" }],
        base: ["0.9375rem", { lineHeight: "1.7" }],
        lede: ["1.0625rem", { lineHeight: "1.75" }],
        "h4": ["1.0625rem", { lineHeight: "1.45" }],
        "h3": ["1.25rem", { lineHeight: "1.35" }],
        "h2": ["1.75rem", { lineHeight: "1.25" }],
        "h1": ["2.5rem", { lineHeight: "1.12" }],
        "display": ["3.5rem", { lineHeight: "1.06" }],
      },
      maxWidth: { content: "80rem", measure: "38rem", wide: "90rem" },
      boxShadow: {
        // Hairline-first: surfaces are separated by rules, not by glow.
        card: "0 1px 2px rgba(17,26,38,.04)",
        lift: "0 1px 2px rgba(17,26,38,.05), 0 14px 32px -24px rgba(11,30,54,.35)",
      },
      borderRadius: { xl2: "0.25rem", card: "0.125rem" },
    },
  },
  plugins: [],
} satisfies Config;
