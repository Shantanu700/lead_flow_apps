import { BlurTargetView } from "expo-blur"
import { Tabs } from "expo-router/js-tabs"

import { TabBar, blurTarget } from "@/components/screen"
import { useTokens } from "@/lib/theme"

// One bar for every tab, drawn once here, so switching tabs swaps only the screen above it. The bar's +
// opens the add-lead screen (lead/new).
export default function TabsLayout() {
  const t = useTokens()
  return (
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
  )
}
