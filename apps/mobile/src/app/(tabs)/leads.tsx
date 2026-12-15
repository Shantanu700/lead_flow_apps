import type { Lead, LeadsStats } from "@api"
import { useInfiniteQuery, useQuery } from "@tanstack/react-query"
import { useLocalSearchParams } from "expo-router"
import { useEffect, useRef, useState } from "react"
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, TextInput, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { CloseIcon, SearchIcon } from "@/components/icons"
import { Dot, Empty, Hero, LeadRow, Stat } from "@/components/lead"
import { Rise, Skeleton, usePull } from "@/components/screen"
import { Segmented } from "@/components/segmented"
import { Text } from "@/components/text"
import { get, type Page } from "@/lib/api"
import { inr, pct } from "@/lib/format"
import { DOT, SORTS, STATUSES, type Sort, type Status } from "@/lib/leads"
import { useTokens } from "@/lib/theme"

const PAGE = 20

/** Every lead: filter by status, search and sort on the server, and scroll for more. The header stays pinned;
 *  only the cards move. */
export default function Leads() {
  const insets = useSafeAreaInsets()
  const t = useTokens()
  const params = useLocalSearchParams<{ status?: string }>()
  const [status, setStatus] = useState<Status | "All">("All")
  // The Dashboard's "View all leads" opens this tab on its filter.
  useEffect(() => {
    if (params.status) setStatus(params.status as Status | "All")
  }, [params.status])
  const [sort, setSort] = useState<Sort>("recent")
  const [q, setQ] = useState("")
  const [search, setSearch] = useState("")
  useEffect(() => {
    const id = setTimeout(() => setSearch(q.trim()), 200)
    return () => clearTimeout(id)
  }, [q])

  // A new filter, search or sort starts at the top; the old offset could sit past the end of a shorter list.
  const listRef = useRef<FlatList<Lead>>(null)
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false })
  }, [status, search, sort])

  const stats = useQuery({ queryKey: ["stats", "leads"], queryFn: () => get<LeadsStats>("/api/stats/leads/") })
  const list = useInfiniteQuery({
    queryKey: ["leads", "list", status, search, sort],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      get<Page<Lead>>(`/api/leads/?page=${pageParam}&page_size=${PAGE}&ordering=${sort}${status === "All" ? "" : `&status=${encodeURIComponent(status)}`}${search ? `&q=${encodeURIComponent(search)}` : ""}`),
    getNextPageParam: (last, all) => (last.next ? all.length + 1 : undefined),
  })
  const pull = usePull(() => Promise.all([stats.refetch(), list.refetch()]))
  const rows = list.data?.pages.flatMap((p) => p.results) ?? []
  const by = stats.data?.by_status
  const total = by ? Object.values(by).reduce((a, n) => a + n, 0) : undefined

  return (
    <View className="flex-1 bg-card" style={{ paddingTop: insets.top + 10 }}>
      <Rise i={0} style={{ gap: 12, paddingHorizontal: 12, paddingBottom: 10 }}>
        <View className="flex-row items-end justify-between">
          <Text weight="light" accessibilityRole="header" className="text-[30px] leading-[36px]">
            Leads
          </Text>
          {list.data ? <Text className="pb-1 text-[13px] text-muted-foreground">{`${list.data.pages[0].count} shown`}</Text> : <Skeleton width={56} height={12} style={{ marginBottom: 6 }} />}
        </View>
        <View style={{ height: 48 }} className="flex-row items-center gap-3 rounded-full bg-background pl-5 pr-1.5">
          <SearchIcon size={18} color={t["muted-foreground"]} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search leads" placeholderTextColor={t["muted-foreground"]} accessibilityLabel="Search leads" autoCorrect={false} returnKeyType="search" className="h-full flex-1 font-sans text-[15px] text-foreground" />
          {!!q && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQ("")} className="size-9 items-center justify-center rounded-full active:bg-secondary">
              <CloseIcon size={16} />
            </Pressable>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} style={{ marginHorizontal: -12 }} contentContainerClassName="px-3">
          {(["All", ...STATUSES] as const).map((s) => {
            const on = status === s
            return (
              <Pressable key={s} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setStatus(s)} className={`h-9 flex-row items-center gap-[7px] rounded-full px-3.5 ${on ? "bg-foreground" : "bg-background"}`}>
                {s !== "All" && <Dot color={DOT[s]} />}
                <Text weight="medium" className={`text-[13px] ${on ? "text-background" : "text-foreground"}`}>
                  {s}
                </Text>
                {(s === "All" ? total : by?.[s]) == null ? <Skeleton width={14} height={10} /> : <Text className={`text-[13px] opacity-70 ${on ? "text-background" : "text-foreground"}`}>{s === "All" ? total : by?.[s]}</Text>}
              </Pressable>
            )
          })}
        </ScrollView>
        <Segmented fill label="Sort leads" value={sort} onChange={setSort} options={SORTS} />
      </Rise>
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(l) => String(l.id)}
        renderItem={({ item }) => <LeadRow lead={item} onCard />}
        contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: insets.bottom + 110, gap: 6 }}
        refreshControl={<RefreshControl {...pull} />}
        onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View className="mb-1">
            <Hero>
              <View className="flex-row flex-wrap justify-between gap-y-4">
                <View className="w-1/2">
                  <Stat label="Open value" value={stats.data && inr(stats.data.open_value)} />
                </View>
                <View className="w-1/2">
                  <Stat label="Open leads" value={stats.data && String(stats.data.open_leads)} />
                </View>
                <View className="w-1/2">
                  <Stat label="Avg. lead value" value={stats.data && inr(stats.data.avg_value)} />
                </View>
                <View className="w-1/2">
                  <Stat label="Win rate (closed)" value={stats.data && pct(stats.data.win_rate)} />
                </View>
              </View>
            </Hero>
          </View>
        }
        ListEmptyComponent={list.isPending ? <View className="gap-1.5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={104} radius={18} color={t.background} />)}</View> : <Empty title="No leads match this filter." />}
        ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator color={t.primary} style={{ padding: 16 }} /> : undefined}
      />
    </View>
  )
}
