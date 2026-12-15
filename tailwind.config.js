/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  corePlugins: { preflight: false },
  theme: {
    colors: {
      surface: "var(--cp-surface)",
      border: "var(--cp-border)",
      primary: "var(--cp-accent)",
      foreground: "var(--cp-text)",
      muted: "var(--cp-text-muted)"
    }
  }
}
