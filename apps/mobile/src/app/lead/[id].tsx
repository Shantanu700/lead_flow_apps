import type { Discussion, DiscussionSaved, Lead } from "@api"
import { useQuery } from "@tanstack/react-query"
import { router, useLocalSearchParams } from "expo-router"
import { useState, type ReactNode } from "react"
import { Pressable, RefreshControl, ScrollView, View } from "react-native"
import Animated, { Easing, FadeInDown, FadeInLeft, ZoomIn } from "react-native-reanimated"
import Svg, { Path } from "react-native-svg"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ErrorNote, Input, PrimaryButton } from "@/components/form"
import { DateTimeSheet, pickDateTime } from "@/components/date-time-picker"
import { ArrowLeftIcon, CalendarClockIcon, CalendarIcon, CheckIcon, CloseIcon, PencilIcon } from "@/components/icons"
import { Dot } from "@/components/lead"
import { LeadForm } from "@/components/lead-form"
import { RoundButton, Skeleton, usePull } from "@/components/screen"
import { Sheet } from "@/components/sheet"
import { Text } from "@/components/text"
import { toast } from "@/components/toast"
import { ApiError, get, post, put, refreshLeads } from "@/lib/api"
import { ago, inr, stamp } from "@/lib/format"
import { KeyboardRoom, useKeyboardLift } from "@/lib/keyboard"
import { DOT, STATUSES, type Status } from "@/lib/leads"
import { queryClient } from "@/lib/query"
import { useTokens } from "@/lib/theme"

/** One lead: its details, a status change that saves straight away, a note with an optional follow-up, and the
 *  timeline, newest first. The web shows this in a drawer; on a phone it's a screen. */
export default function LeadScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id)
  const insets = useSafeAreaInsets()
  const t = useTokens()
  const keyboard = useKeyboardLift()
  const lead = useQuery({ queryKey: ["lead", id], queryFn: () => get<Lead>(`/api/leads/${id}/`) })
  const notes = useQuery({ queryKey: ["discussions", id], queryFn: () => get<Discussion[]>(`/api/leads/${id}/discussions/`) })
  const pull = usePull(() => Promise.all([lead.refetch(), notes.refetch()]))
  const [editing, setEditing] = useState(0)
  const [moving, setMoving] = useState<Status | null>(null)
  const l = lead.data

  const move = async (status: Status) => {
    if (!l || moving || status === l.status) return
    setMoving(status)
    try {
      const saved = await put<Lead>(`/api/leads/${id}/`, { status })
      queryClient.setQueryData(["lead", id], saved)
      refreshLeads(id)
      toast(`Moved to ${status}.`)
    } catch (e) {
      toast(e instanceof ApiError ? e.message : String(e), "error")
    } finally {
      setMoving(null)
    }
  }

  return (
    <View className="flex-1 bg-card">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, paddingHorizontal: 10, gap: 10 }}
        refreshControl={<RefreshControl {...pull} progressViewOffset={insets.top} />}
      >
        <KeyboardRoom {...keyboard}>
          <View className="flex-row items-center justify-between px-1 pb-2">
            <RoundButton size={48} bg={t.background} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/home"))}>
              <ArrowLeftIcon />
            </RoundButton>
            <RoundButton size={48} bg={t.background} label="Edit lead" onPress={() => l && setEditing((n) => n + 1)}>
              <PencilIcon size={18} />
            </RoundButton>
          </View>

          <View className="gap-1 px-2 pb-3">
            {l ? (
              <>
                <Text weight="light" accessibilityRole="header" className="text-[30px] leading-[36px]">
                  {l.name}
                </Text>
                <Text className="text-sm text-muted-foreground">{[l.company, l.phone, l.source, inr(l.value ?? 0)].filter(Boolean).join(" · ")}</Text>
              </>
            ) : (
              <>
                <Skeleton width="60%" height={30} />
                <Skeleton width="80%" height={16} style={{ marginTop: 8 }} />
              </>
            )}
          </View>

          <View className="gap-3 rounded-xl bg-background p-5">
            <Text weight="medium" className="text-[13px] text-muted-foreground">
              Status
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {STATUSES.map((s) => {
                const on = l?.status === s
                return (
                  <Pressable
                    key={s}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on, busy: moving === s }}
                    disabled={!l || !!moving}
                    onPress={() => move(s)}
                    className={`h-9 flex-row items-center gap-[7px] rounded-full px-3.5 ${on ? "bg-foreground" : "bg-card"} ${moving === s ? "opacity-60" : ""}`}
                  >
                    <Dot color={DOT[s]} />
                    <Text weight="medium" className={`text-[13px] ${on ? "text-background" : "text-foreground"}`}>
                      {s}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          <NoteForm id={id} />

          <View className="mt-2.5 gap-1 rounded-xl bg-background p-5">
            <Text weight="light" accessibilityRole="header" className="mb-3 text-2xl leading-[29px]">
              Timeline{"\n"}
              <Text weight="light" className="text-muted-foreground">
                Newest first
              </Text>
            </Text>
            {!notes.data || !l ? (
              [0, 1, 2].map((i) => <Skeleton key={i} width="100%" height={56} radius={18} color={t.card} style={{ marginBottom: 8 }} />)
            ) : (
              // A long history scrolls inside its panel, so the page stays short. The 4 dp of room (taken back by the
              // margin) keeps the newest dot's glow from being clipped by the scroller.
              <ScrollView style={{ maxHeight: TIMELINE_MAX, margin: -4 }} contentContainerStyle={{ padding: 4 }} nestedScrollEnabled showsVerticalScrollIndicator>
                <Timeline lead={l} notes={notes.data} />
              </ScrollView>
            )}
          </View>
        </KeyboardRoom>
      </ScrollView>
      <DateTimeSheet />
      <Sheet open={!!editing && !!l} onClose={() => setEditing(0)}>
        {!!editing && l && <LeadForm key={editing} lead={l} onDone={() => setEditing(0)} />}
      </Sheet>
    </View>
  )
}

/** "What was discussed?", and optionally when to follow up, picked in the web's date-then-time sheet. */
function NoteForm({ id }: { id: number }) {
  const t = useTokens()
  const [note, setNote] = useState("")
  const [follow, setFollow] = useState(false)
  const [at, setAt] = useState<Date | null>(null)
  // Tomorrow at 11:00 as the first suggestion, as a follow-up is rarely for right now.
  const pick = () => pickDateTime(at ?? new Date(new Date().setHours(24 + 11, 0, 0, 0)), (d) => (setAt(d), setError("")))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const save = async () => {
    if (!note.trim() || busy) return
    if (follow && !at) return setError("Pick a date and time for the follow-up.")
    setBusy(true)
    setError("")
    try {
      await post<DiscussionSaved>(`/api/leads/${id}/discussions/`, { note: note.trim(), follow_up_at: follow && at ? at.toISOString() : null })
      refreshLeads(id)
      toast(follow ? "Note and follow-up saved." : "Note added.")
      setNote("")
      setFollow(false)
      setAt(null)
    } catch (e) {
      // What was typed stays; only the reason shows.
      setError(e instanceof ApiError ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="mt-2.5 gap-3 rounded-xl bg-background p-5">
      <Input multiline value={note} onChangeText={(v) => (setNote(v), setError(""))} placeholder="What was discussed?" className="bg-card" />
      <View className="flex-row items-center gap-2">
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: follow }}
          onPress={() => (setFollow(!follow), setError(""), !follow && !at && pick())}
          className="h-11 flex-row items-center gap-2.5 rounded-full bg-card pl-2 pr-4"
        >
          <View className={`size-7 items-center justify-center rounded-full ${follow ? "bg-primary" : "bg-secondary"}`}>{follow && <CheckIcon size={14} color="#fff" />}</View>
          <Text weight="medium" className="text-sm">
            Set follow-up
          </Text>
        </Pressable>
        {follow && (
          <Pressable accessibilityRole="button" accessibilityLabel="Pick the follow-up date and time" onPress={pick} className="h-11 flex-1 flex-row items-center gap-2 rounded-full bg-card px-4">
            <CalendarClockIcon size={16} color={t.primary} />
            <Text numberOfLines={1} className={`flex-1 text-sm ${at ? "text-foreground" : "text-muted-foreground"}`}>
              {at ? stamp(at) : "Pick date and time"}
            </Text>
            {at && (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear the follow-up time" onPress={() => setAt(null)} hitSlop={8}>
                <CloseIcon size={14} />
              </Pressable>
            )}
          </Pressable>
        )}
      </View>
      <ErrorNote text={error} />
      <PrimaryButton label="Save note" busyLabel="Saving…" busy={busy} disabled={!note.trim()} onPress={save} />
    </View>
  )
}

const POP = Easing.out(Easing.back(2.5))

/** The web's drawer timeline: newest first down a rail, each note in a bubble. The newest dot is orange; a note that
 *  scheduled a follow-up carries it in a notch, solid orange while it's still the lead's open follow-up. */
function Timeline({ lead, notes }: { lead: Lead; notes: Discussion[] }) {
  const entries = [...notes.map((n) => ({ key: `n${n.id}`, at: n.created_at, note: n.note, follow: n.follow_up_at, system: false })), { key: "created", at: lead.created_at, note: "Lead created", follow: null, system: true }]
  const open = !lead.follow_up_done_at && lead.next_follow_up_at
  return (
    <View>
      {entries.map((e, i) => {
        const rel = ago(e.at)
        const current = !!e.follow && !!open && new Date(e.follow).getTime() === new Date(open).getTime()
        return (
          <Animated.View key={e.key} entering={FadeInDown.delay(120 + i * 50).duration(400).easing(Easing.out(Easing.poly(4)))} style={{ flexDirection: "row", gap: 12, paddingBottom: 20 }}>
            {i < entries.length - 1 && <View className="absolute bottom-0 w-px bg-border" style={{ top: 20, left: 6.5 }} />}
            <Animated.View
              entering={ZoomIn.delay(160 + i * 50).duration(450).easing(POP)}
              className={`rounded-full ${i === 0 ? "bg-primary" : e.system ? "border-2 border-muted-foreground/40 bg-card" : "bg-muted-foreground/30"}`}
              // In dp (NativeWind's rem is 14), so the dot centres on the rail at left 6.5.
              style={[{ width: 14, height: 14, marginTop: 4 }, i === 0 && { boxShadow: "0 0 0 4px rgba(247,88,49,0.18)" }]}
            />
            <View className="flex-1 gap-2">
              <Text weight="medium" className="text-xs">
                {stamp(e.at)}
                {/* After a week ago() gives a date, which the stamp already shows. */}
                {/ago$|now$|^Yesterday$/.test(rel) && <Text className="text-xs text-muted-foreground">{` · ${rel}`}</Text>}
              </Text>
              <View className="rounded-[18px] bg-muted px-4 py-3" style={e.follow ? { paddingBottom: 46 } : undefined}>
                <Text className={`text-sm leading-[23px] ${e.system ? "italic text-muted-foreground" : ""}`}>{e.note}</Text>
                {!!e.follow && (
                  <Notch>
                    <Animated.View entering={FadeInLeft.delay(220 + i * 50).duration(350)} className={`h-8 flex-row items-center gap-1.5 rounded-full px-3 ${current ? "bg-primary" : "bg-primary/[0.12]"}`}>
                      <CalendarIcon size={13} color={current ? "#fff" : PRIMARY} />
                      <Text weight="medium" className={`text-xs ${current ? "text-primary-foreground" : "text-primary"}`}>
                        Follow-up {stamp(e.follow)}
                      </Text>
                    </Animated.View>
                  </Notch>
                )}
              </View>
            </View>
          </Animated.View>
        )
      })}
    </View>
  )
}

const PRIMARY = "#F75831"
const TIMELINE_MAX = 440
const R = 22 // the pill's 16 px ends + the 6 px gap, so the curves run parallel (as the web)

/** The web's bottom-right Notch: a cut, in the timeline panel's colour, into the bubble's corner holding the pill, with two fillets
 *  curving the bubble's edges into it. */
function Notch({ children }: { children: ReactNode }) {
  const t = useTokens()
  const fillet = (style: object) => (
    <Svg width={R} height={R} style={[{ position: "absolute" }, style]} pointerEvents="none">
      <Path d={`M0 ${R} A${R} ${R} 0 0 0 ${R} 0 L${R} ${R} Z`} fill={t.background} />
    </Svg>
  )
  return (
    // 1 dp past the bubble's right and bottom edges (padded back), so its anti-aliased edge can't show beside the pill.
    <View className="absolute bg-background" style={{ right: -1, bottom: -1, borderTopLeftRadius: R, paddingTop: 6, paddingLeft: 6, paddingRight: 1, paddingBottom: 1 }}>
      {children}
      {fillet({ right: 0, top: -R })}
      {fillet({ bottom: 0, left: -R })}
    </View>
  )
}
