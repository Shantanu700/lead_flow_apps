import { useQueryClient } from "@tanstack/react-query"
import { router } from "expo-router"
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ArrowLeftIcon, BellIcon } from "@/components/icons"
import { RoundButton, Skeleton, usePull } from "@/components/screen"
import { Text } from "@/components/text"
import { ago } from "@/lib/format"
import { markAllRead, openNotice, useInbox, type Notice } from "@/lib/push"
import { useTokens } from "@/lib/theme"

/** The inbox: every notification, newest first. Tapping one opens its screen and marks it read. */
export default function NotificationsScreen() {
  const insets = useSafeAreaInsets()
  const t = useTokens()
  const qc = useQueryClient()
  const inbox = useInbox()
  const pull = usePull(() => inbox.refetch())
  const rows = inbox.data?.pages.flatMap((p) => p.results) ?? []
  const unread = inbox.data?.pages[0].unread ?? 0

  return (
    <View className="flex-1 bg-card" style={{ paddingTop: insets.top + 10 }}>
      <View className="flex-row items-center justify-between px-[11px] pb-2">
        <RoundButton size={48} bg={t.background} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/home"))}>
          <ArrowLeftIcon />
        </RoundButton>
        {unread > 0 && (
          <Pressable accessibilityRole="button" onPress={() => markAllRead(qc)} className="h-10 justify-center rounded-full bg-background px-4 active:opacity-80">
            <Text weight="medium" className="text-[13px]">
              Mark all as read
            </Text>
          </Pressable>
        )}
      </View>
      <FlatList
        data={rows}
        keyExtractor={(n) => String(n.id)}
        contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: insets.bottom + 24, gap: 6 }}
        refreshControl={<RefreshControl {...pull} />}
        onEndReached={() => inbox.hasNextPage && !inbox.isFetchingNextPage && inbox.fetchNextPage()}
        ListHeaderComponent={
          <Text weight="light" accessibilityRole="header" className="px-3 pb-3 pt-2 text-[30px] leading-[36px]">
            Notifications
          </Text>
        }
        renderItem={({ item }) => <Row n={item} onPress={() => openNotice(qc, item)} />}
        ListEmptyComponent={
          inbox.isPending ? (
            <View className="gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} width="100%" height={76} radius={18} color={t.background} />
              ))}
            </View>
          ) : (
            <View className="items-center gap-3 rounded-xl bg-background px-6 py-10">
              <BellIcon size={28} color={t["muted-foreground"]} />
              <Text className="text-center text-sm text-muted-foreground">
                {inbox.isError ? "Couldn't load notifications. Pull down to try again." : "Nothing yet. Follow-up reminders and teammates' notes on your leads show up here."}
              </Text>
            </View>
          )
        }
        ListFooterComponent={inbox.isFetchingNextPage ? <ActivityIndicator color={t.primary} style={{ padding: 16 }} /> : undefined}
      />
    </View>
  )
}

function Row({ n, onPress }: { n: Notice; onPress: () => void }) {
  const unread = !n.read_at
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${unread ? "Unread. " : ""}${n.title}. ${n.body}`}
      onPress={onPress}
      className="flex-row items-start gap-3 rounded-row bg-background px-4 py-3.5 active:opacity-80"
    >
      <View className={`mt-1.5 size-2 rounded-full ${unread ? "bg-primary" : "bg-transparent"}`} />
      <View className="flex-1 gap-0.5">
        <Text weight={unread ? "medium" : undefined} className="text-[15px]">
          {n.title}
        </Text>
        <Text className="text-sm text-muted-foreground">{n.body}</Text>
      </View>
      <Text className="text-xs text-muted-foreground">{ago(n.created_at)}</Text>
    </Pressable>
  )
}
