import * as SecureStore from "expo-secure-store"
import { vars } from "nativewind"
import { createContext, useContext, type ReactNode } from "react"
import { useColorScheme, View, type ViewProps } from "react-native"
import { create } from "zustand"

import tokens from "../../tokens"

export type Palette = typeof tokens.light
export type Choice = "system" | "light" | "dark"

const KEY = "lf.theme"
const triplet = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ")
const toVars = (p: Palette) => vars(Object.fromEntries(Object.entries(p).map(([k, v]) => [`--${k}`, triplet(v)])))
const VARS = { light: toVars(tokens.light), dark: toVars(tokens.dark) }

/** System, Light or Dark, as on the web's theme toggle; kept between launches. */
export const useTheme = create<{ choice: Choice; set: (c: Choice) => void; load: () => Promise<void> }>((set) => ({
  choice: "system",
  set: (choice) => {
    set({ choice })
    SecureStore.setItemAsync(KEY, choice).catch(() => {})
  },
  load: async () => {
    const c = await SecureStore.getItemAsync(KEY).catch(() => null)
    if (c === "light" || c === "dark") set({ choice: c })
  },
}))

const Forced = createContext<"dark" | null>(null)

export function useScheme(): "light" | "dark" {
  const choice = useTheme((s) => s.choice)
  const system = useColorScheme()
  const forced = useContext(Forced)
  return forced ?? (choice === "system" ? (system === "dark" ? "dark" : "light") : choice)
}

/** The current palette, for what classes can't reach: SVG, placeholders, spinners. */
export const useTokens = (): Palette => tokens[useScheme()]

/** The theme's colours as CSS variables for everything inside. */
export function Themed({ style, ...props }: ViewProps) {
  return <View style={[VARS[useScheme()], style]} {...props} />
}

/** Always dark inside, whatever the theme: the web's hero and rail. */
export function Dark({ children, style, ...props }: ViewProps & { children: ReactNode }) {
  return (
    <Forced.Provider value="dark">
      <View style={[VARS.dark, style]} {...props}>
        {children}
      </View>
    </Forced.Provider>
  )
}
