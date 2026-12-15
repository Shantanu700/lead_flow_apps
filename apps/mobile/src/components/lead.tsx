import type { Lead } from "@api"
import { router } from "expo-router"
import type { ReactNode } from "react"
import { Pressable, View, type ViewProps } from "react-native"

import { CheckIcon } from "@/components/icons"
import { Skeleton } from "@/components/screen"
import { Text } from "@/components/text"
import { toast } from "@/components/toast"
import { ApiError, put, refreshLeads } from "@/lib/api"
import { queryClient } from "@/lib/query"
import { ago, hhmm, initials, inr, lastAt, nextOf } from "@/lib/format"
import { DOT, type Status } from "@/lib/leads"
import { Dark, useScheme, useTokens } from "@/lib/theme"
import tokens from "../../tokens"

export const Dot = ({ color, size = 8 }: { color: string; size?: number }) => <View className="rounded-full" style={{ width: size, height: size, backgroundColor: color }} />

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View className="items-center justify-center rounded-full bg-secondary" style={{ width: size, height: size }}>
      <Text weight="medium" className="text-[13px]">
        {initials(name)}
      </Text>
    </View>
  )
}

/** A status: its dot in a neutral pill, the text always shown. */
export function StatusPill({ status }: { status: Status }) {
  return (
    <View className="flex-row items-center gap-1.5 self-start rounded-full bg-secondary px-2.5 py-1">
      <Dot color={DOT[status]} size={7} />
      <Text weight="medium" className="text-xs">
        {status}
      </Text>
    </View>
  )
}

/** A top-level panel: white (dark grey in dark mode) with the one card shadow. */
export function Card({ className = "", style, ...props }: ViewProps & { className?: string }) {
  return <View className={`rounded-xl bg-card p-5 ${className}`} style={[{ boxShadow: tokens.shadow[useScheme()] }, style]} {...props} />
}

/** The dark block every tab opens with, dark in both themes as on the web. */
export function Hero({ children }: { children: ReactNode }) {
  return (
    <Dark style={{ borderRadius: 32, overflow: "hidden" }}>
      <View className="bg-background p-6">{children}</View>
    </Dark>
  )
}

/** Two-tone titles: ink on the first line, the muted qualifier below. */
export function Title({ title, sub, big }: { title: string; sub: string; big?: boolean }) {
  return (
    <Text weight="light" accessibilityRole="header" className={big ? "text-[30px] leading-[36px]" : "text-2xl leading-[29px]"}>
      {title}
      {"\n"}
      <Text weight="light" className="text-muted-foreground">
        {sub}
      </Text>
    </Text>
  )
}

/** A label above a big light number, as the hero's callouts. */
/** A small figure under its label; a skeleton while `value` is still loading. */
export function Stat({ label, value }: { label: string; value?: string }) {
  return (
    <View className="gap-1">
      <Text className="text-xs text-muted-foreground">{label}</Text>
      {value === undefined ? (
        <Skeleton width={56} height={18} style={{ marginVertical: 3 }} />
      ) : (
        <Text weight="light" className="text-xl">
          {value}
        </Text>
      )}
    </View>
  )
}

export const Empty = ({ title, sub }: { title: string; sub?: string }) => (
  <View className="items-center gap-1 py-8">
    <Text weight="medium">{title}</Text>
    {sub && <Text className="text-center text-sm text-muted-foreground">{sub}</Text>}
  </View>
)

export const openLead = (l: Lead) => router.push({ pathname: "/lead/[id]", params: { id: l.id } })

/** A lead card: name, company, status, the latest note and when, the value and any open follow-up. */
export function LeadRow({ lead: l, onCard }: { lead: Lead; onCard?: boolean }) {
  const next = nextOf(l)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${l.name}, ${l.status}`} onPress={() => openLead(l)} className={`gap-2 rounded-row px-4 py-3.5 active:opacity-80 ${onCard ? "bg-background" : "bg-card"}`}>
      <View className="flex-row items-start gap-3">
        <View className="flex-1 gap-0.5">
          <Text weight="medium" numberOfLines={1} className="text-[15px]">
            {l.name}
          </Text>
          <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
            {l.company || "—"}
          </Text>
        </View>
        <StatusPill status={l.status} />
      </View>
      <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
        {l.last_note?.note ?? "No notes yet"}
        {" · "}
        {ago(lastAt(l))}
      </Text>
      <View className="flex-row items-center justify-between">
        <Text weight="medium" className="text-sm">
          {inr(l.value ?? 0)}
        </Text>
        {!!next && <Text className="text-xs text-primary">{next}</Text>}
      </View>
    </Pressable>
  )
}

/** Tick a follow-up off, or reopen it; every list reloads from the server's answer. */
/** Ticks today's follow-up off (or reopens it) on screen at once; the server's reply confirms it, and a failure
 *  puts the tick back. */
export async function toggleFollowUp(l: Lead) {
  const done = !l.follow_up_done_at
  const key = ["follow-ups", "today"]
  const flip = (at: string | null) => queryClient.setQueryData<Lead[]>(key, (list) => list?.map((x) => (x.id === l.id ? { ...x, follow_up_done_at: at } : x)))
  await queryClient.cancelQueries({ queryKey: key }) // a refetch already on its way would undo the flip
  flip(done ? new Date().toISOString() : null)
  try {
    await put<Lead>(`/api/leads/${l.id}/`, { follow_up_done: done })
    toast(done ? "Follow-up done." : "Follow-up reopened.")
  } catch (e) {
    flip(l.follow_up_done_at ?? null)
    toast(e instanceof ApiError ? e.message : String(e), "error")
  }
  refreshLeads(l.id)
}

/** A follow-up row: avatar, name · company, status and latest note, the time, and the tick. */
export function FollowUpRow({ lead: l, time }: { lead: Lead; time?: string }) {
  const done = !!l.follow_up_done_at
  return (
    <View className={`flex-row items-center gap-3 rounded-row bg-card py-3 pl-3.5 pr-3 ${done ? "opacity-55" : ""}`}>
      <Avatar name={l.name} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Open ${l.name}`} onPress={() => openLead(l)} className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="text-sm">
          <Text weight="medium" className={`text-sm ${done ? "line-through" : ""}`}>
            {l.name}
          </Text>
          {!!l.company && <Text className="text-sm text-muted-foreground">{" · " + l.company}</Text>}
        </Text>
        <View className="flex-row items-center gap-1.5">
          <Dot color={DOT[l.status]} size={7} />
          <Text numberOfLines={1} className="flex-1 text-xs text-muted-foreground">
            <Text className="text-xs">{l.status}</Text>
            {" · " + (l.last_note ? `${l.last_note.note} · ${ago(lastAt(l))}` : "No notes yet")}
          </Text>
        </View>
      </Pressable>
      <Text weight="light" className="text-[15px]" style={{ fontVariant: ["tabular-nums"] }}>
        {time ?? hhmm(l.next_follow_up_at)}
      </Text>
      <Tick done={done} onPress={() => toggleFollowUp(l)} />
    </View>
  )
}

export function Tick({ done, onPress }: { done: boolean; onPress: () => void }) {
  const t = useTokens()
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={done ? "Mark as not done" : "Mark as done"} onPress={onPress} className={`size-9 items-center justify-center rounded-full ${done ? "bg-foreground" : "bg-secondary"}`}>
      <CheckIcon size={16} color={done ? t.card : t["muted-foreground"]} />
    </Pressable>
  )
}
