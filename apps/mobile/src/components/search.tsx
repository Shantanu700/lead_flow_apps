import type { Lead } from "@api"
import { useQuery } from "@tanstack/react-query"
import { router } from "expo-router"
import { useEffect, useState, type ReactNode } from "react"
import { BackHandler, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native"
import Animated, { FadeIn, FadeOut } from "react-native-reanimated"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ArrowRightIcon, CalendarIcon, ChartIcon, CloseIcon, HomeIcon, MoonIcon, PlusIcon, SearchIcon, SunIcon, UsersIcon } from "@/components/icons"
import { Dot, openLead } from "@/components/lead"
import { Skeleton, useTabBar } from "@/components/screen"
import { Text } from "@/components/text"
import { get, type Page } from "@/lib/api"
import { DOT } from "@/lib/leads"
import { FADE } from "@/lib/motion"
import { useScheme, useTheme, useTokens } from "@/lib/theme"

type Row = { key: string; run: () => void; view: ReactNode }

const SCREENS = [
  { to: "/home", label: "Dashboard", Icon: HomeIcon },
  { to: "/leads", label: "Leads", Icon: UsersIcon },
  { to: "/follow-ups", label: "Follow-ups", Icon: CalendarIcon },
  { to: "/reports", label: "Reports", Icon: ChartIcon },
] as const

/** The Dashboard's search: a pill that opens the search, and the orange button beside it. */
/** The search lens on an orange disc, inside the bar. */
const Lens = () => (
  <View className="items-center justify-center rounded-full bg-primary" style={{ width: 36, height: 36 }}>
    <SearchIcon size={18} color="#fff" />
  </View>
)

export function SearchBar({ onOpen }: { onOpen: () => void }) {
  return (
    <Pressable accessibilityRole="search" accessibilityLabel="Search leads" onPress={onOpen} style={{ height: 48, paddingLeft: 6 }} className="flex-row items-center gap-3 rounded-full bg-background pr-5 active:opacity-80">
      <Lens />
      <Text numberOfLines={1} className="flex-1 text-[15px] text-muted-foreground">
        Search leads, go to a tab…
      </Text>
    </Pressable>
  )
}

/** The web's ⌘K palette on a phone: find a lead, go to a tab, add a lead or switch the theme. The orange lens
 *  (or the keyboard's search key) runs the top result. */
export function SearchView({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    useTabBar.setState({ hidden: true })
    const back = BackHandler.addEventListener("hardwareBackPress", () => (onClose(), true))
    return () => (back.remove(), useTabBar.setState({ hidden: false }))
  }, [open, onClose])
  // Mounted only while open, so each opening starts empty.
  return open ? <Panel onClose={onClose} /> : null
}

function Panel({ onClose }: { onClose: () => void }) {
  const t = useTokens()
  const insets = useSafeAreaInsets()
  const scheme = useScheme()
  const setTheme = useTheme((s) => s.set)
  const [q, setQ] = useState("")
  const query = q.trim()

  const [search, setSearch] = useState("")
  useEffect(() => {
    const id = setTimeout(() => setSearch(query), 200)
    return () => clearTimeout(id)
  }, [query])
  const found = useQuery({
    queryKey: ["leads", "palette", search],
    queryFn: () => get<Page<Lead>>(`/api/leads/?q=${encodeURIComponent(search)}&ordering=recent&page_size=6`),
  })
  const leads = search === query ? (found.data?.results ?? []) : []

  const go = (fn: () => void) => () => (onClose(), fn())
  const matches = (label: string) => label.toLowerCase().includes(query.toLowerCase())
  const iconBox = (icon: ReactNode) => <View className="size-9 items-center justify-center">{icon}</View>

  const groups: { heading: string; rows: Row[] }[] = [
    {
      heading: query ? "Leads" : "Recent leads",
      rows: leads.map((l) => ({
        key: `lead-${l.id}`,
        run: go(() => openLead(l)),
        view: (
          <>
            {iconBox(<Dot color={DOT[l.status]} />)}
            <View className="flex-1">
              <Text numberOfLines={1} className="text-[15px]">
                {l.name}
              </Text>
              <Text numberOfLines={1} className="text-xs text-muted-foreground">
                {[l.company, l.status].filter(Boolean).join(" · ")}
              </Text>
            </View>
            <ArrowRightIcon size={14} color={t["muted-foreground"]} />
          </>
        ),
      })),
    },
    {
      heading: "Go to",
      rows: SCREENS.filter((s) => matches(s.label)).map(({ to, label, Icon }) => ({
        key: `go-${to}`,
        run: go(() => router.navigate(to)),
        view: (
          <>
            {iconBox(<Icon size={18} />)}
            <Text className="flex-1 text-[15px]">{label}</Text>
            <ArrowRightIcon size={14} color={t["muted-foreground"]} />
          </>
        ),
      })),
    },
    {
      heading: "Actions",
      rows: [
        { key: "add", label: "Add new lead", icon: <PlusIcon size={18} />, run: () => router.push("/lead/new") },
        { key: "theme", label: "Toggle light / dark theme", icon: scheme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />, run: () => setTheme(scheme === "dark" ? "light" : "dark") },
      ]
        .filter((a) => matches(a.label))
        .map((a) => ({
          key: a.key,
          run: go(a.run),
          view: (
            <>
              {iconBox(a.icon)}
              <Text className="flex-1 text-[15px]">{a.label}</Text>
            </>
          ),
        })),
    },
  ]
  const shown = groups.filter((g) => g.rows.length)
  const top = shown[0]?.rows[0]

  return (
    <Animated.View entering={FadeIn.duration(FADE)} exiting={FadeOut.duration(FADE)} style={[StyleSheet.absoluteFill, { backgroundColor: t.card, paddingTop: insets.top + 10 }]}>
      <View className="px-4">
        <View style={{ height: 48, paddingLeft: 6 }} className="flex-row items-center gap-3 rounded-full bg-background pr-1.5">
          <Pressable accessibilityRole="button" accessibilityLabel="Open the top result" onPress={() => top?.run()} className="active:opacity-85">
            <Lens />
          </Pressable>
          <TextInput
            autoFocus
            value={q}
            onChangeText={setQ}
            placeholder="Search leads, go to a tab…"
            placeholderTextColor={t["muted-foreground"]}
            accessibilityLabel="Search"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => top?.run()}
            className="h-full flex-1 font-sans text-[15px] text-foreground"
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Close search" onPress={onClose} className="size-9 items-center justify-center rounded-full active:bg-secondary">
            <CloseIcon size={16} />
          </Pressable>
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 8, paddingBottom: insets.bottom + 24 }}>
        {found.isPending && (
          <View className="gap-1.5 px-1 pt-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} width="100%" height={52} radius={18} />
            ))}
          </View>
        )}
        {!shown.length && !found.isFetching && <Text className="px-4 py-8 text-center text-sm text-muted-foreground">{`Nothing matches “${query}”.`}</Text>}
        {shown.map((g) => (
          <View key={g.heading} className="pt-2">
            <Text className="px-3 pb-1.5 pt-2 text-xs text-muted-foreground">{g.heading}</Text>
            {g.rows.map((r) => (
              <Pressable key={r.key} onPress={r.run} className={`flex-row items-center gap-3 rounded-tile px-3 py-2 active:bg-background ${r === top ? "bg-background" : ""}`}>
                {r.view}
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
    </Animated.View>
  )
}
