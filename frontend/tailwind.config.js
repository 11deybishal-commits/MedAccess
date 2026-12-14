module.exports = {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        "primary": "#0066FF",
        "primary-container": "#0052CC",
        "primary-navy": "#0F2958",
        "primary-fixed": "#DCE8FF",
        "secondary": "#475569",
        "secondary-container": "#E2E8F0",
        "tertiary": "#0D7377",
        "tertiary-container": "#005F63",
        "on-tertiary-container": "#A7F3D0",
        "surface": "#F4F5F7",
        "surface-bright": "#F7F8FA",
        "surface-container-lowest": "#FFFFFF",
        "surface-container-low": "#F2F4F7",
        "surface-container": "#ECEEF2",
        "surface-container-high": "#E5E7EB",
        "obsidian": "#0A0B0D",
        "obsidian-card": "#14161A",
        "on-surface": "#111315",
        "on-surface-variant": "#5A6270",
        "outline": "#94A3B8",
        "outline-variant": "#CBD5E1",
        "crimson": "#EF233C",
        "error": "#DC2626",
      },
      fontFamily: {
        "headline": ["Manrope", "Inter", "sans-serif"],
        "body": ["Inter", "sans-serif"],
        "label": ["Inter", "sans-serif"],
        "manrope": ["Manrope", "sans-serif"],
        "inter": ["Inter", "sans-serif"]
      },
      borderRadius: {
        "DEFAULT": "0.5rem",
        "lg": "1rem",
        "xl": "1.25rem",
        "2xl": "1.5rem",
        "3xl": "1.75rem",
        "full": "9999px"
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/container-queries')
  ],
};
