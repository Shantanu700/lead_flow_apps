import type { DashboardStats, Lead } from "@api"
import { useQuery } from "@tanstack/react-query"
import { router } from "expo-router"
import { useCallback, useEffect, useState } from "react"
import { Pressable, RefreshControl, View } from "react-native"
import Animated, { FadeIn, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ArrowLeftIcon, ArrowRightIcon, BellIcon } from "@/components/icons"
import { Dot, Empty, FollowUpRow, Hero, LeadRow, openLead, Stat, Title } from "@/components/lead"
import { Logo } from "@/components/logo"
import { Capped, Rise, RoundButton, Skeleton, usePull } from "@/components/screen"
import { SearchBar, SearchView } from "@/components/search"
import { Text } from "@/components/text"
import { get, type Page } from "@/lib/api"
import { initials, inr, overdueNote, pct, weekday } from "@/lib/format"
import { DOT, STATUSES, type Status } from "@/lib/leads"
import { ENTER, SLIDE } from "@/lib/motion"
import { useInbox } from "@/lib/push"
import { useSession } from "@/lib/session"
import { useTokens } from "@/lib/theme"

const HIDE = 64 // the logo row, 52 + 12
const HEADER = HIDE + 48 + 12

/** The Dashboard: the pipeline hero, the overdue card, today's follow-ups, the status filter and recent leads. */
/** The inbox's button, with how many notifications are unread. */
function Bell() {
  const t = useTokens()
  const unread = useInbox().data?.pages[0].unread ?? 0
  return (
    <View>
      <RoundButton size={48} bg={t.background} label={unread ? `Notifications, ${unread} unread` : "Notifications"} onPress={() => router.push("/notifications")}>
        <BellIcon />
      </RoundButton>
      {unread > 0 && (
        <View pointerEvents="none" className="absolute -right-0.5 -top-0.5 h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1" style={{ borderWidth: 2, borderColor: t.card }}>
          <Text weight="medium" className="text-[10px] leading-[12px] text-primary-foreground">
            {unread > 9 ? "9+" : unread}
          </Text>
        </View>
      )}
    </View>
  )
}

/** Skeleton colour on the peach and brand cards, whose text is near-black. */
const INK = "rgba(27,27,27,0.12)"

export default function Home() {
  const insets = useSafeAreaInsets()
  const t = useTokens()
  const user = useSession((s) => s.session?.user)
  const [filter, setFilter] = useState<Status | "All">("All")

  const dash = useQuery({ queryKey: ["stats", "dashboard"], queryFn: () => get<DashboardStats>("/api/stats/dashboard/") })
  const today = useQuery({ queryKey: ["follow-ups", "today"], queryFn: () => get<Lead[]>("/api/follow-ups/today/") })
  const overdue = useQuery({ queryKey: ["follow-ups", "overdue"], queryFn: () => get<Lead[]>("/api/follow-ups/overdue/") })
  const recent = useQuery({
    queryKey: ["leads", "recent", filter],
    queryFn: () => get<Page<Lead>>(`/api/leads/?ordering=recent&page_size=5${filter === "All" ? "" : `&status=${encodeURIComponent(filter)}`}`),
  })
  const pull = usePull(() => Promise.all([dash.refetch(), today.refetch(), overdue.refetch(), recent.refetch()]))
  const [searching, setSearching] = useState(false)
  const closeSearch = useCallback(() => setSearching(false), [])

  // How far the logo row has slid up: follows each scroll step, back to 0 at the top, and settles fully shown or
  // fully hidden once the finger lifts. The search stays pinned.
  const shift = useSharedValue(0)
  const lastY = useSharedValue(0)
  const settle = () => {
    "worklet"
    shift.value = withTiming(shift.value > HIDE / 2 && lastY.value > HIDE ? HIDE : 0, SLIDE)
  }
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      const y = e.contentOffset.y
      shift.value = y <= 0 ? 0 : Math.min(HIDE, Math.max(0, shift.value + y - lastY.value))
      lastY.value = y
    },
    onEndDrag: settle,
    onMomentumEnd: settle,
  })
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: -shift.value }] }))
  const fade = useAnimatedStyle(() => ({ opacity: 1 - shift.value / HIDE }))

  const d = dash.data
  const counts = d?.by_status
  const all = counts ? Object.values(counts).reduce((a, n) => a + n, 0) : 0
  const left = today.data?.filter((l) => !l.follow_up_done_at).length ?? 0
  const pick = (s: Status | "All") => setFilter((f) => (f === s ? "All" : s))

  return (
    <View className="flex-1 bg-card">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: insets.top + 10 + HEADER, paddingBottom: insets.bottom + 110, paddingHorizontal: 10, gap: 10 }}
        refreshControl={<RefreshControl {...pull} progressViewOffset={insets.top + 10 + HEADER} />}
      >
        <Rise i={1}>
          <Hero>
            <Title big title="Pipeline" sub="Open deals" />
            <View className="mt-4 flex-row items-baseline gap-3">
              {d ? (
                <Text weight="light" className="shrink text-[44px] leading-[50px]" adjustsFontSizeToFit numberOfLines={1}>
                  {inr(d.open_value)}
                </Text>
              ) : (
                <Skeleton width={180} height={44} style={{ marginVertical: 3 }} />
              )}
              <Text weight="medium" className="shrink-0 text-[15px] text-muted-foreground">
                open value
              </Text>
            </View>
            <View className="mt-5 flex-row justify-between">
              <Stat label="Conversion rate" value={d && pct(d.conversion_rate)} />
              <Stat label="Avg. first response" value={d && (d.avg_first_response_hours == null ? "—" : d.avg_first_response_hours + "h")} />
              <Stat label="Active leads" value={d && String(d.active_leads)} />
            </View>
            <StatusBars counts={counts} filter={filter} onPick={pick} />
          </Hero>
        </Rise>

        <Rise i={2}>
          <OverdueCard leads={overdue.data} />
        </Rise>

        <Rise i={3}>
          <View className="gap-4 rounded-xl bg-background p-5">
            <View className="flex-row items-start justify-between">
              <Title title="Today's" sub="Follow-ups" />
              <View className="flex-row items-baseline gap-1.5">
                {today.data ? (
                  <Text weight="light" className="text-[44px] leading-[48px]">
                    {left}
                  </Text>
                ) : (
                  <Skeleton width={36} height={38} radius={12} style={{ marginBottom: 5 }} />
                )}
                <Text weight="medium" className="text-[13px] text-muted-foreground">
                  left
                </Text>
              </View>
            </View>
            <Capped>
              <View className="gap-1.5">
                {!today.data && [0, 1, 2].map((i) => <Skeleton key={i} width="100%" height={64} radius={18} color={t.card} />)}
                {today.data?.length === 0 && <Text className="px-1 text-sm text-muted-foreground">No follow-ups today.</Text>}
                {today.data?.map((l) => <FollowUpRow key={l.id} lead={l} />)}
              </View>
            </Capped>
          </View>
        </Rise>

        <Rise i={4}>
          <View className="gap-4 rounded-xl bg-brand-surface p-5">
            <View className="flex-row items-start justify-between">
              <Text weight="light" className="text-2xl leading-[29px] text-brand-ink">
                Filter{"\n"}
                <Text weight="light" className="text-brand-ink/70">
                  By status
                </Text>
              </Text>
              {recent.data ? (
                <Text weight="medium" className="text-[13px] text-brand-ink">
                  {`${recent.data.count} shown`}
                </Text>
              ) : (
                <Skeleton width={56} height={12} color={INK} />
              )}
            </View>
            <View className="flex-row flex-wrap gap-2">
              {(["All", ...STATUSES] as const).map((s) => {
                const on = filter === s
                return (
                  <Pressable
                    key={s}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => setFilter(s)}
                    className={`h-9 flex-row items-center gap-[7px] rounded-full border px-3.5 ${on ? "border-brand-ink bg-brand-ink" : "border-brand-ink/35"}`}
                  >
                    {s !== "All" && <Dot color={DOT[s]} />}
                    <Text weight="medium" className={`text-[13px] ${on ? "text-brand-surface" : "text-brand-ink"}`}>
                      {s} <Text className={`text-[13px] opacity-70 ${on ? "text-brand-surface" : "text-brand-ink"}`}>{s === "All" ? all : (counts?.[s] ?? 0)}</Text>
                    </Text>
                  </Pressable>
                )
              })}
            </View>
            <View className="gap-0.5 border-t border-brand-ink/25 pt-4">
              <Text weight="medium" className="text-[13px] text-brand-ink">
                Won this month
              </Text>
              <Text weight="light" className="text-[40px] leading-[44px] text-brand-ink" adjustsFontSizeToFit numberOfLines={1}>
                {inr(d?.won_this_month ?? 0)}
              </Text>
            </View>
          </View>
        </Rise>

        <Rise i={5}>
          <View className="gap-3.5 rounded-xl bg-background p-5">
            <View className="flex-row items-start justify-between gap-3">
              <Title title="Leads" sub={filter === "All" ? "All statuses" : filter} />
              <Pressable
                accessibilityRole="button"
                onPress={() => router.navigate({ pathname: "/leads", params: { status: filter } })}
                className="h-11 flex-row items-center gap-2 rounded-full bg-card px-[18px] active:opacity-80"
              >
                <Text weight="medium" className="text-sm">
                  View all leads
                </Text>
                <ArrowRightIcon size={16} />
              </Pressable>
            </View>
            <View className="gap-1.5">
              {!recent.data && [0, 1, 2].map((i) => <Skeleton key={i} width="100%" height={104} radius={18} color={t.card} />)}
              {recent.data?.results.length === 0 && <Empty title="No leads match this filter." />}
              {recent.data?.results.map((l) => <LeadRow key={l.id} lead={l} />)}
            </View>
          </View>
        </Rise>
      </Animated.ScrollView>

      {/* Pinned over the cards; the strip above it hides the logo row as it slides up under the clock. */}
      <Animated.View style={[{ position: "absolute", top: 0, left: 0, right: 0, paddingTop: insets.top + 10, paddingHorizontal: 12, paddingBottom: 12, backgroundColor: t.card }, slide]}>
        <Rise i={0}>
          <Animated.View style={[{ height: 52, marginBottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, fade]}>
            <View className="flex-row items-center gap-3">
              <Logo small />
              <Text className="text-[13px] text-muted-foreground">{weekday(new Date())}</Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Bell />
              <RoundButton size={48} bg={t.attention} label="Profile" onPress={() => router.push("/profile")}>
                <Text weight="medium" className="text-[15px] text-attention-foreground">
                  {initials(user?.name || user?.email || "")}
                </Text>
              </RoundButton>
            </View>
          </Animated.View>
          <SearchBar onOpen={() => setSearching(true)} />
        </Rise>
      </Animated.View>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 10, backgroundColor: t.card }} />
      <SearchView open={searching} onClose={closeSearch} />
    </View>
  )
}

/** One bar per status, height by count (22% floor), growing up as the web's do; a tap filters the leads below. */
function StatusBars({ counts, filter, onPick }: { counts?: DashboardStats["by_status"]; filter: Status | "All"; onPick: (s: Status) => void }) {
  const max = Math.max(1, ...Object.values(counts ?? {}))
  return (
    <View className="mt-8 flex-row items-end gap-1.5" style={{ height: 190 }}>
      {STATUSES.map((s, i) => (
        <Bar key={s} i={i} status={s} count={counts?.[s]} share={counts ? Math.max(22, ((counts[s] ?? 0) / max) * 100) : 22} on={filter === s} dim={filter !== "All" && filter !== s} onPress={() => onPick(s)} />
      ))}
    </View>
  )
}

function Bar({ i, status, count, share, on, dim, onPress }: { i: number; status: Status; count?: number; share: number; on: boolean; dim: boolean; onPress: () => void }) {
  const reduced = useReducedMotion()
  const h = useSharedValue(reduced ? share : 0)
  useEffect(() => {
    h.value = reduced ? share : withDelay(150 + i * 40, withTiming(share, { duration: 600, easing: ENTER.easing }))
  }, [share, i, h, reduced])
  const grow = useAnimatedStyle(() => ({ height: `${h.value}%` }))
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${status}, ${count ?? 0}`} accessibilityState={{ selected: on }} onPress={onPress} className="h-full flex-1 justify-end gap-2.5">
      <Animated.View style={[{ minHeight: 56, opacity: dim ? 0.45 : 1 }, grow]}>
        <View className={`flex-1 items-center rounded-tile py-3 ${on ? "bg-foreground" : "bg-card"}`}>
          {count == null ? (
            <Skeleton width={22} height={16} style={{ marginTop: 4 }} />
          ) : (
            <Text weight="light" className={`text-xl ${on ? "text-background" : "text-foreground"}`}>
              {count}
            </Text>
          )}
        </View>
      </Animated.View>
      <View className="items-center">
        <Dot color={DOT[status]} />
      </View>
    </Pressable>
  )
}

/** The peach card: one overdue lead at a time, stepped with the arrows. */
function OverdueCard({ leads }: { leads?: Lead[] }) {
  const [at, setAt] = useState(0)
  const list = leads ?? []
  const i = Math.min(at, Math.max(0, list.length - 1))
  const lead = list[i]
  const step = (n: number) => setAt((i + n + list.length) % list.length)
  return (
    <View className="gap-3.5 rounded-attention bg-attention px-[22px] py-5">
      <View className="flex-row items-center justify-between">
        <Text weight="medium" className="text-[13px] text-attention-foreground">
          Overdue{lead ? ` · ${i + 1} of ${list.length}` : ""}
        </Text>
        <View className="flex-row gap-1.5">
          {(
            [
              [-1, "Previous", ArrowLeftIcon],
              [1, "Next", ArrowRightIcon],
            ] as const
          ).map(([n, label, Icon]) => (
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} disabled={list.length < 2} onPress={() => step(n)} className="size-9 items-center justify-center rounded-full bg-attention-foreground disabled:opacity-40">
              <Icon size={16} color="#F9D3C0" />
            </Pressable>
          ))}
        </View>
      </View>
      {!leads ? (
        <Skeleton width="70%" height={26} color={INK} />
      ) : lead ? (
        <Animated.View key={lead.id} entering={FadeIn.duration(250)}>
          <Pressable accessibilityRole="button" onPress={() => openLead(lead)}>
            <Text weight="light" className="text-[22px] leading-[26px] text-attention-foreground">
              {lead.name}
            </Text>
            <Text className="text-sm text-attention-foreground/70">{overdueNote(lead)}</Text>
          </Pressable>
        </Animated.View>
      ) : (
        <View>
          <Text weight="light" className="text-[22px] leading-[26px] text-attention-foreground">
            Nothing overdue
          </Text>
          <Text className="text-sm text-attention-foreground/70">Every follow-up is on time.</Text>
        </View>
      )}
    </View>
  )
}

