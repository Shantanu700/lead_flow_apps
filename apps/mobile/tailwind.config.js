const { light, radius } = require("./tokens")

// Colours are CSS variables, set from tokens.js on the root view (lib/theme.ts), so one class serves both themes.
const colors = Object.fromEntries(Object.keys(light).map((k) => [k, `rgb(var(--${k}) / <alpha-value>)`]))

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors,
      borderRadius: Object.fromEntries(Object.entries(radius).map(([k, v]) => [k, `${v}px`])),
      // One family per weight: Android can't pick weights out of a custom font.
      fontFamily: {
        sans: ["PlusJakartaSans_400Regular"],
        "sans-light": ["PlusJakartaSans_300Light"],
        "sans-medium": ["PlusJakartaSans_500Medium"],
      },
    },
  },
  plugins: [],
}
