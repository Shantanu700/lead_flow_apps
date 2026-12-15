import { useEffect } from "react"
import { View } from "react-native"
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { create } from "zustand"

import { Text } from "@/components/text"
import { ENTER, FADE } from "@/lib/motion"

type Toast = { id: number; text: string; kind: "success" | "error" }

/** The web's toasts ("Lead saved.", "Moved to Won."): one at a time, at the top, gone after 2.5 s. */
export const useToast = create<{ toast: Toast | null }>(() => ({ toast: null }))
export const toast = (text: string, kind: Toast["kind"] = "success") => useToast.setState({ toast: { id: Date.now(), text, kind } })

export function Toaster() {
  const t = useToast((s) => s.toast)
  const insets = useSafeAreaInsets()
  useEffect(() => {
    if (!t) return
    const id = setTimeout(() => useToast.setState((s) => (s.toast?.id === t.id ? { toast: null } : s)), 2500)
    return () => clearTimeout(id)
  }, [t])
  if (!t) return null
  return (
    <Animated.View key={t.id} entering={FadeInUp.duration(ENTER.duration).easing(ENTER.easing)} exiting={FadeOutUp.duration(FADE)} pointerEvents="none" style={{ position: "absolute", top: insets.top + 8, left: 16, right: 16, alignItems: "center" }}>
      <View accessibilityLiveRegion="polite" className={`rounded-full px-5 py-3 ${t.kind === "error" ? "bg-attention" : "bg-foreground"}`} style={{ boxShadow: "0 8px 24px rgba(0,0,0,0.2)" }}>
        <Text weight="medium" className={`text-sm ${t.kind === "error" ? "text-attention-foreground" : "text-background"}`}>
          {t.text}
        </Text>
      </View>
    </Animated.View>
  )
}
