import { Text as RNText, type TextProps } from "react-native"

const FACE = {
  light: "font-sans-light",
  regular: "font-sans",
  medium: "font-sans-medium",
} as const

// A text-* class that isn't a size or alignment sets the colour; without one, the text takes the theme's ink.
const COLOURED = /\btext-(?!(xs|sm|base|lg|\d?xl|left|right|center)\b|\[\d)/

/** Text in Plus Jakarta Sans, in the theme's ink. React Native text doesn't inherit a font, so every label goes
 *  through this. The web app uses no bold: light for big numbers and titles, medium for labels. */
export function Text({ weight = "regular", className = "", ...props }: TextProps & { weight?: keyof typeof FACE }) {
  return <RNText className={`${FACE[weight]} ${COLOURED.test(className) ? "" : "text-foreground"} ${className}`} {...props} />
}
