import type { BottomTabBarProps } from "expo-router/js-tabs"
import { createRef, useEffect, useState, type ComponentRef, type ReactNode, type RefObject } from "react"
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ViewStyle } from "react-native"
import { BlurView } from "expo-blur"
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { create } from "zustand"

import { CalendarIcon, ChartIcon, HomeIcon, PlusIcon, UsersIcon } from "@/components/icons"
import { Text } from "@/components/text"
import { ENTER, MORPH, SLIDE, STAGGER } from "@/lib/motion"
import { useScheme, useTokens } from "@/lib/theme"

/** Blocks rise in one after another (the web's entrance: power3.out, 40ms apart); only fade with reduced motion. */
export function Rise({ i, style, children }: { i: number; style?: ViewStyle; children: ReactNode }) {
  const reduced = useReducedMotion()
  const entering = reduced ? undefined : FadeInDown.delay(i * STAGGER).duration(ENTER.duration).easing(ENTER.easing)
  return (
    <Animated.View style={style} entering={entering}>
      {children}
    </Animated.View>
  )
}

export function RoundButton({ size, bg, label, onPress, children }: { size: number; bg: string; label: string; onPress?: () => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: size, height: size, backgroundColor: bg }} className="items-center justify-center rounded-full active:opacity-80">
      {children}
    </Pressable>
  )
}

export const tabButtonSize = (width: number) => (width < 360 ? 44 : 50)

/** A screen sets `hidden` while a sheet or the search is open, and the tab bar drops away under it. Screens set
 *  `adding` to open the add-lead sheet from the bar's + button. */
export const useTabBar = create<{ hidden: boolean; adding: number }>(() => ({ hidden: false, adding: 0 }))

// Each tab's screen sits in a BlurTargetView (the tabs layout), so the bar can frost what scrolls under it on
// Android too.
const targets: Record<string, RefObject<ComponentRef<typeof View> | null>> = {}
export const blurTarget = (route: string) => (targets[route] ??= createRef<ComponentRef<typeof View>>())

// The bar's own palette, so it keeps the theme's look whatever scrolls under it: a near-opaque frost, a rim, a
// neutral capsule (the foreground at low alpha, as the web's dark borders are) and a soft lift.
const BAR = {
  light: { wash: "rgba(255,255,255,0.82)", rim: "rgba(255,255,255,0.95)", fill: "rgba(27,27,27,0.07)", shadow: "0 1px 3px rgba(27,27,27,0.08), 0 12px 32px rgba(27,27,27,0.14)" },
  dark: { wash: "rgba(27,27,27,0.86)", rim: "rgba(255,255,255,0.09)", fill: "rgba(255,255,255,0.1)", shadow: "0 1px 3px rgba(0,0,0,0.4), 0 12px 32px rgba(0,0,0,0.5)" },
}

function Frost({ route }: { route: string }) {
  const scheme = useScheme()
  return (
    <>
      <BlurView tint={scheme} intensity={70} blurMethod="dimezisBlurViewSdk31Plus" blurTarget={blurTarget(route)} style={[StyleSheet.absoluteFill, { borderRadius: 999 }]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 999, backgroundColor: BAR[scheme].wash }]} />
    </>
  )
}

const TABS = [
  { to: "home", label: "Home", Icon: HomeIcon },
  { to: "leads", label: "Leads", Icon: UsersIcon },
  { to: "follow-ups", label: "Follow-ups", Icon: CalendarIcon },
  { to: "reports", label: "Reports", Icon: ChartIcon },
] as const

const SLOT = 44

const ICON = 21
const GAP = 6

type TabProps = { label: string; Icon: (typeof TABS)[number]["Icon"]; on: boolean; open: number; height: number; onPress: () => void }

/** One tab. Everything follows its width as it animates between SLOT and `open`: the capsule fades in, the icon
 *  brightens, the content slides from a centred icon to a centred icon-and-label, and the label (measured once at
 *  its natural width, so it is never squeezed) shows only over the last 30%. Leaving plays the same in reverse. */
function Tab({ label, Icon, on, open, height, onPress }: TabProps) {
  const t = useTokens()
  const fill = BAR[useScheme()].fill
  const w = useSharedValue(on ? open : SLOT)
  useEffect(() => {
    w.value = withTiming(on ? open : SLOT, SLIDE)
  }, [on, open, w])
  const [labelW, setLabelW] = useState(0)
  const fits = labelW > 0 && ICON + GAP + labelW + 24 <= open
  const from = (SLOT - ICON) / 2
  const to = (open - (fits ? ICON + GAP + labelW : ICON)) / 2
  const span = Math.max(open - SLOT, 1)
  const box = useAnimatedStyle(() => ({ width: w.value }))
  const capsule = useAnimatedStyle(() => ({ opacity: (w.value - SLOT) / span }))
  const slide = useAnimatedStyle(() => ({ paddingLeft: from + ((w.value - SLOT) / span) * (to - from) }))
  const show = useAnimatedStyle(() => ({ opacity: fits ? Math.min(Math.max(((w.value - SLOT) / span - 0.7) / 0.3, 0), 1) : 0 }))
  return (
    <Animated.View style={[{ height, borderRadius: 999, overflow: "hidden" }, box]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fill }, capsule]} />
      <Pressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={on ? undefined : onPress} style={{ flex: 1 }}>
        {/* As wide as the open tab, so the label measures at its natural width even while clipped. */}
        <Animated.View style={[{ width: open, flex: 1, flexDirection: "row", alignItems: "center", gap: GAP }, slide]}>
          {/* The bright icon fades over the muted one with the capsule, so neither tab flips colour mid-move. */}
          <View style={{ width: ICON, height: ICON }}>
            <Icon size={ICON} color={t["muted-foreground"]} />
            <Animated.View style={[StyleSheet.absoluteFill, capsule]}>
              <Icon size={ICON} color={t.foreground} weight={2.25} />
            </Animated.View>
          </View>
          <Animated.View style={show} onLayout={(e) => setLabelW(e.nativeEvent.layout.width)}>
            <Text weight="medium" numberOfLines={1} className="text-[13.5px]">
              {label}
            </Text>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  )
}

/** A frosted pill of tabs: the open one widens into a tinted capsule with its label, the rest are bare outline
 *  icons. The label drops when the open tab is too narrow for it. The orange + beside the pill adds a lead. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  const bar = BAR[useScheme()]
  const active = state.routes[state.index].name
  const { width } = useWindowDimensions()
  const b = tabButtonSize(width)
  const hidden = useTabBar((s) => s.hidden)
  const down = useSharedValue(0)
  useEffect(() => {
    down.value = withTiming(hidden ? 1 : 0, SLIDE)
  }, [hidden, down])
  const drop = useAnimatedStyle(() => ({ opacity: 1 - down.value, transform: [{ translateY: down.value * (b + 12 + insets.bottom + 12) }] }))
  // Widths are worked out here, not left to flex: Reanimated's layout transitions miss flex changes on Android.
  // The bar is the screen less its 12dp margins, the 10dp gap, the + button, its own padding and border.
  const open = width - 24 - 10 - (b + 12) - 12 - 2 - SLOT * (TABS.length - 1)

  return (
    <Animated.View pointerEvents={hidden ? "none" : "auto"} style={[{ position: "absolute", left: 12, right: 12, bottom: insets.bottom + 12, flexDirection: "row", gap: 10 }, drop]}>
      <View className="flex-1 flex-row items-center justify-between rounded-full border p-1.5" style={{ height: b + 12, borderColor: bar.rim, boxShadow: bar.shadow }}>
        <Frost route={active} />
        {TABS.map(({ to, label, Icon }) => (
          <Tab key={to} label={label} Icon={Icon} on={to === active} open={open} height={b} onPress={() => navigateToTab(state.routes.find((r) => r.name === to)!.key)} />
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add new lead"
        onPress={() => useTabBar.setState((s) => ({ adding: s.adding + 1 }))}
        style={{ width: b + 12, height: b + 12, boxShadow: bar.shadow }}
        className="items-center justify-center rounded-full bg-primary active:opacity-85"
      >
        <PlusIcon size={24} color="#fff" weight={2.25} />
      </Pressable>
    </Animated.View>
  )
}

/** The pull-down spinner shows only while a refresh the user pulled for runs. Background refetches stay silent,
 *  and loading anywhere else shows skeletons. */
/** Covers the status bar so scrolled content doesn't run under the clock. */
export function StatusScrim() {
  const insets = useSafeAreaInsets()
  return <View pointerEvents="none" className="absolute inset-x-0 top-0 bg-card" style={{ height: insets.top }} />
}

export function usePull(refresh: () => Promise<unknown>) {
  const t = useTokens()
  const [refreshing, setRefreshing] = useState(false)
  const onRefresh = () => {
    setRefreshing(true)
    refresh().finally(() => setRefreshing(false))
  }
  return { refreshing, onRefresh, tintColor: t.primary, colors: ["#fff"], progressBackgroundColor: t.primary }
}

/** A placeholder block that breathes on the morph curve while its content loads. */
/** A list that stops at `max` dp and scrolls inside its panel, so a long one doesn't stretch the page. The 4 dp of room
 * (taken back by the margin) keeps glows at its edges from being clipped. */
export function Capped({ max = 440, children }: { max?: number; children: ReactNode }) {
  return (
    <ScrollView style={{ maxHeight: max, margin: -4 }} contentContainerStyle={{ padding: 4 }} nestedScrollEnabled>
      {children}
    </ScrollView>
  )
}

export function Skeleton({ width, height, color, radius = 999, style }: { width: ViewStyle["width"]; height: number; color?: string; radius?: number; style?: ViewStyle }) {
  const t = useTokens()
  const opacity = useSharedValue(1)
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.4, MORPH), -1, true)
  }, [opacity])
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }))
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: color ?? t.secondary }, style, pulse]} />
}
