import "../global.css"


// Deep imports: the package's index pulls in all 16 weights.
import { PlusJakartaSans_300Light } from "@expo-google-fonts/plus-jakarta-sans/300Light"
import { PlusJakartaSans_400Regular } from "@expo-google-fonts/plus-jakarta-sans/400Regular"
import { PlusJakartaSans_500Medium } from "@expo-google-fonts/plus-jakarta-sans/500Medium"
import { QueryClientProvider } from "@tanstack/react-query"
import { useFonts } from "expo-font"
import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { useEffect } from "react"

import { Toaster } from "@/components/toast"
import { usePush } from "@/lib/push"
import { queryClient } from "@/lib/query"
import { useSession } from "@/lib/session"
import { Themed, useScheme, useTheme, useTokens } from "@/lib/theme"

/** Push registration and notification taps, while signed in. */
function Push() {
  usePush()
  return null
}

export default function RootLayout() {
  const [fontsReady] = useFonts({ PlusJakartaSans_300Light, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium })
  const { ready, load, session } = useSession()
  const loadTheme = useTheme((s) => s.load)
  const scheme = useScheme()
  const t = useTokens()
  useEffect(() => {
    load()
    loadTheme()
  }, [load, loadTheme])
  if (!fontsReady || !ready) return null
  const signedIn = !!session
  return (
    <QueryClientProvider client={queryClient}>
      <Themed style={{ flex: 1, backgroundColor: t.background }}>
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.background } }}>
          {/* Signing out (or an expired session) drops back to sign-in; signing in leaves it. */}
          <Stack.Protected guard={!signedIn}>
            <Stack.Screen name="index" />
            <Stack.Screen name="register/index" />
            <Stack.Screen name="register/password" />
          </Stack.Protected>
          <Stack.Protected guard={signedIn}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="lead/new" />
            <Stack.Screen name="lead/[id]" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="notifications" />
          </Stack.Protected>
        </Stack>
        {signedIn && <Push />}
        <Toaster />
      </Themed>
    </QueryClientProvider>
  )
}
