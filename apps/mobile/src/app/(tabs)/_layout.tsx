import { BlurTargetView } from "expo-blur"
import { Tabs } from "expo-router/js-tabs"
import { useEffect, useState } from "react"
import { View } from "react-native"

import { LeadForm } from "@/components/lead-form"
import { TabBar, blurTarget, useTabBar } from "@/components/screen"
import { Sheet } from "@/components/sheet"
import { useTokens } from "@/lib/theme"

// One bar for every tab, drawn once here, so switching tabs swaps only the screen above it. The bar's +
// opens the add-lead sheet over whichever tab is showing.
export default function TabsLayout() {
  const t = useTokens()
  const adding = useTabBar((s) => s.adding)
  const [open, setOpen] = useState(false)
  // Each press opens a fresh form (its key), so a closed draft never comes back half-filled.
  useEffect(() => {
    if (!adding) return
    setOpen(true)
    useTabBar.setState({ hidden: true })
  }, [adding])
  const close = () => {
    setOpen(false)
    useTabBar.setState({ hidden: false })
  }
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        backBehavior="firstRoute"
        screenLayout={({ children, route }) => (
          <BlurTargetView ref={blurTarget(route.name)} style={{ flex: 1, backgroundColor: t.background }}>
            {children}
          </BlurTargetView>
        )}
        screenOptions={{ headerShown: false, animation: "none", sceneStyle: { backgroundColor: t.background } }}
      >
        <Tabs.Screen name="home" />
        <Tabs.Screen name="leads" />
        <Tabs.Screen name="follow-ups" />
        <Tabs.Screen name="reports" />
      </Tabs>
      <Sheet open={open} onClose={close}>
        <LeadForm key={adding} onDone={close} />
      </Sheet>
    </View>
  )
}
