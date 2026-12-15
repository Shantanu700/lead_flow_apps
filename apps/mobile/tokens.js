// LeadFlow's palette, taken from the web app's apps/web/app/globals.css (`:root` and `.dark`), its oklch values
// converted to hex. Tailwind (tailwind.config.js) and code (lib/theme.ts) both read it.
// Dark `border` and `input` are the web's white 10% / 15% laid over the dark card, made opaque.
const light = {
  background: "#F1F1F3",
  foreground: "#1B1B1B",
  card: "#FFFFFF",
  primary: "#F75831",
  "primary-hover": "#E04A22",
  "primary-foreground": "#FFFFFF",
  secondary: "#E6E8F1",
  muted: "#F1F1F3",
  "muted-foreground": "#64666F",
  "brand-surface": "#E5532F",
  "brand-ink": "#1B1B1B",
  highlight: "#F75831",
  attention: "#F9D3C0",
  "attention-foreground": "#1B1B1B",
  destructive: "#E7000B",
  border: "#E6E8F1",
  input: "#C6C6C8",
  ring: "#F75831",
}

const dark = {
  ...light,
  background: "#111111",
  foreground: "#F1F1F3",
  card: "#1B1B1B",
  secondary: "#313131",
  muted: "#262626",
  "muted-foreground": "#9AA0AE",
  destructive: "#FF6467",
  border: "#323232",
  input: "#3D3D3D",
}

// Lead statuses: dot colour only, the same in both themes.
const status = {
  New: "#5B7BE0",
  Contacted: "#9B5FD6",
  Qualified: "#C98418",
  "Proposal Sent": "#F75831",
  Won: "#24964A",
  Lost: "#878992",
}

// The web's radius scale (sm badges, md rows and chips, lg nested blocks, xl panels) and the dashboard's own.
const radius = { sm: 12, md: 18, lg: 24, xl: 32, frame: 44, attention: 28, tile: 20, row: 18 }

const shadow = {
  light: "0 1px 2px rgba(27,27,27,0.04), 0 8px 24px rgba(27,27,27,0.05)",
  dark: "0 1px 2px rgba(0,0,0,0.3), 0 10px 28px rgba(0,0,0,0.28)",
}

module.exports = { light, dark, status, radius, shadow }
