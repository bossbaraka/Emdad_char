import type { Config } from "tailwindcss";

/**
 * EMDAD design tokens — Deniz Feneri "Bi A'yunina" reference palette.
 *
 * Measured from https://orphans.denizfeneri.org (frontend/css/style.css):
 * blue #005D9F carries navigation, links and section headings, bright blue
 * #089CF4 accents programme titles, and the navy band #00294B–#002E54 anchors
 * the footer and dark sections. The action colour — CTAs, kickers and stat
 * figures — is the deep navy #002E54 (user-selected replacement for red).
 * Surfaces are white pages alternating with the
 * pale-blue #F7F9FC; the front door sits on #E6ECF2.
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
        // Deniz Feneri / Bi A'yunina palette: blue primary, red action, navy bands.
        ink: {
          DEFAULT: "#00294B", // deep institutional navy — headings & body
          soft: "#5B6B7A", // slate — secondary copy
          muted: "#8B95A1", // faint supporting text
          faint: "#AFBECB", // light blue-grey — on dark surfaces
        },
        brand: {
          50: "#EAF2FA",
          100: "#D4E6F4",
          200: "#B6D3EC",
          300: "#89BBE0",
          400: "#089CF4", // bright blue — titles & accents
          500: "#2E84C2",
          600: "#005D9F", // sub-colour — nav, links, headings
          700: "#024E85",
          800: "#002E54", // deep navy — bands & footer
          900: "#00182F", // darkest — platform band
        },
        sky: { 50: "#F2F7FC", 100: "#E5F0F9", 200: "#C2D6E8", 300: "#9DBCD6" },
        clay: { 400: "#9aa7b8", 500: "#6f8096", 600: "#53657c" },
        // Cool institutional neutrals: white page, pale-blue sections, hairline rules.
        paper: "#FFFFFF",
        sand: "#F7F9FC",
        rule: "#E6ECF2",
        rulecool: "#D6DEE7",
        cream: "#FFFFFF", // alias → paper
        linen: "#F7F9FC", // alias → sand
        line: "#E6ECF2", // alias → rule
        hero: "#E6ECF2", // pale blue-grey front-door field (reference section_home)
        // The single action colour: red, reserved for CTAs and emphasis.
        accent: {
          50: "#EEF3F8",
          100: "#DCE6F0",
          200: "#B9CDDD",
          300: "#8FAFC7",
          400: "#5F89AB",
          500: "#2E587E",
          600: "#002E54", // deep navy — the single action colour (CTAs, kickers, figures)
          700: "#00243F",
          800: "#001A2E",
          900: "#00101F",
        },
        // Retained for verification states in the records views.
        ochre: { 50: "#f8f3e8", 100: "#efe3c6", 600: "#8a6a26", 700: "#6d531e" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "Segoe UI", "Tahoma", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "Segoe UI", "Tahoma", "sans-serif"],
        latin: ["var(--font-latin)", "var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        // Reference scale: 16px body, large blue section headings (~44px).
        kicker: ["0.6875rem", { lineHeight: "1.2", letterSpacing: "0.13em" }],
        micro: ["0.75rem", { lineHeight: "1.5" }],
        small: ["0.875rem", { lineHeight: "1.6" }],
        base: ["1rem", { lineHeight: "1.7" }],
        lede: ["1.125rem", { lineHeight: "1.75" }],
        "h4": ["1.125rem", { lineHeight: "1.45" }],
        "h3": ["1.375rem", { lineHeight: "1.35" }],
        "h2": ["2.5rem", { lineHeight: "1.2" }],
        "h1": ["2.75rem", { lineHeight: "1.12" }],
        "display": ["3.5rem", { lineHeight: "1.06" }],
      },
      maxWidth: { content: "80rem", measure: "38rem", wide: "90rem" },
      boxShadow: {
        // Hairline-first: surfaces are separated by rules, not by glow.
        card: "0 1px 2px rgba(17,26,38,.04)",
        lift: "0 1px 2px rgba(17,26,38,.05), 0 14px 32px -24px rgba(11,30,54,.35)",
      },
      borderRadius: { xl2: "10px", card: "10px" },
    },
  },
  plugins: [],
} satisfies Config;
