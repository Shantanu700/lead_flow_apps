import { useEffect, useMemo, useState } from "react"
import { Keyboard, Pressable, View, type GestureResponderEvent } from "react-native"
import Animated, { FadeIn, FadeInLeft, FadeInRight, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated"
import { create } from "zustand"

import { ChevronLeftIcon, ChevronRightIcon, MinusIcon, PlusIcon } from "@/components/icons"
import { Sheet } from "@/components/sheet"
import { Text } from "@/components/text"

// The web's DateTimePicker (components/date-time-picker.tsx) in a bottom sheet: a Date | Time header, the month
// calendar, then a clock dial with hour and minute boxes and AM/PM. Past days are off, and Set stays off for a time
// in the past.

type Step = "date" | "time"
type Unit = "hour" | "minute"

const pad = (n: number) => String(n).padStart(2, "0")
const dayLabel = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
const timeLabel = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0))

/** Opening value: the current one, else the next whole hour (as the web). */
const defaultDraft = (value: Date | null) => {
  if (value) return new Date(value)
  const d = new Date()
  d.setHours(d.getHours() + 1, 0, 0, 0)
  return d
}

/** One sheet per screen, opened from anywhere below it: the form that asks stays where it is in its scroll view,
 *  while the sheet covers the whole screen. */
const usePicker = create<{ opened: number; open: boolean; value: Date | null; onSet: (d: Date) => void }>(() => ({ opened: 0, open: false, value: null, onSet: () => {} }))

export const pickDateTime = (value: Date | null, onSet: (d: Date) => void) => {
  Keyboard.dismiss()
  usePicker.setState((s) => ({ opened: s.opened + 1, open: true, value, onSet }))
}

/** Draw once at the screen's root. */
export function DateTimeSheet() {
  const { opened, open, value, onSet } = usePicker()
  const close = () => usePicker.setState({ open: false })
  return (
    <Sheet open={open} onClose={close}>
      {/* A fresh draft each time it opens. */}
      <Picker key={opened} value={value} onSet={(d) => (onSet(d), close())} onCancel={close} />
    </Sheet>
  )
}

function Picker({ value, onSet, onCancel }: { value: Date | null; onSet: (d: Date) => void; onCancel: () => void }) {
  const [step, setStep] = useState<Step>("date")
  const [draft, setDraft] = useState(() => defaultDraft(value))
  // "Now" as of opening; the server re-checks the time on save anyway.
  const [now] = useState(() => Date.now())
  const inPast = draft.getTime() <= now

  return (
    <View>
      {/* Header: the two halves of the value; each opens its step. */}
      <View className="flex-row gap-1.5">
        {(["date", "time"] as const).map((s) => {
          const on = step === s
          return (
            <Pressable key={s} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setStep(s)} className={`flex-1 rounded-[14px] px-3 py-2 ${on ? "bg-primary/[0.12]" : ""}`}>
              <Text className={`text-[11px] uppercase tracking-wide opacity-80 ${on ? "text-primary" : "text-muted-foreground"}`}>{s}</Text>
              <Text weight="medium" className={`text-sm ${on ? "text-primary" : "text-muted-foreground"}`}>
                {s === "date" ? dayLabel(draft) : timeLabel(draft)}
              </Text>
            </Pressable>
          )
        })}
      </View>

      {/* The step's body comes in from the side it lies on. */}
      <Animated.View key={step} entering={(step === "date" ? FadeInLeft : FadeInRight).duration(200)} className="pt-3">
        {step === "date" ? (
          <Month
            value={draft}
            onPick={(day) => {
              const next = new Date(draft)
              next.setFullYear(day.getFullYear(), day.getMonth(), day.getDate())
              setDraft(next)
              setStep("time")
            }}
          />
        ) : (
          <TimeDial value={draft} onChange={setDraft} />
        )}
      </Animated.View>

      <View className="mt-3 flex-row items-center justify-between gap-3 border-t border-border pt-3">
        <Text accessibilityLiveRegion="polite" className={`flex-1 text-xs text-muted-foreground ${inPast ? "opacity-100" : "opacity-0"}`}>
          Pick a time in the future
        </Text>
        <Pressable accessibilityRole="button" onPress={onCancel} className="h-10 justify-center rounded-full px-4 active:bg-muted">
          <Text weight="medium" className="text-sm">
            Cancel
          </Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: inPast }} disabled={inPast} onPress={() => onSet(draft)} className={`h-10 justify-center rounded-full bg-primary px-5 ${inPast ? "opacity-50" : "active:opacity-85"}`}>
          <Text weight="medium" className="text-sm text-primary-foreground">
            Set
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

const ARROW = 36 // the month arrows, in dp
const STEP = 48 // the time picker's − and +
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

/** The web's shadcn calendar: month caption between arrows, weekday initials, rounded day cells. Today sits on a
 *  muted fill, the chosen day is orange, and past days are faded and off. */
function Month({ value, onPick }: { value: Date; onPick: (day: Date) => void }) {
  const [view, setView] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1))
  const today = startOfToday()
  const y = view.getFullYear()
  const m = view.getMonth()
  const cells = useMemo(() => {
    const lead = Array.from({ length: new Date(y, m, 1).getDay() }, () => null)
    const days = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1))
    const all: (Date | null)[] = [...lead, ...days]
    while (all.length % 7) all.push(null)
    return all
  }, [y, m])
  const canGoBack = y > today.getFullYear() || (y === today.getFullYear() && m > today.getMonth())
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString()

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between" style={{ height: ARROW }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" disabled={!canGoBack} onPress={() => setView(new Date(y, m - 1, 1))} className={`items-center justify-center rounded-full bg-primary ${canGoBack ? "active:opacity-85" : "opacity-40"}`} style={{ width: ARROW, height: ARROW }}>
          <ChevronLeftIcon size={16} color="#fff" />
        </Pressable>
        <Text weight="medium" className="text-sm">
          {view.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => setView(new Date(y, m + 1, 1))} className="items-center justify-center rounded-full bg-primary active:opacity-85" style={{ width: ARROW, height: ARROW }}>
          <ChevronRightIcon size={16} color="#fff" />
        </Pressable>
      </View>
      <View className="flex-row gap-1.5">
        {WEEKDAYS.map((d) => (
          <Text key={d} className="flex-1 text-center text-[13px] text-muted-foreground">
            {d}
          </Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, row) => (
        <View key={row} className="flex-row gap-1.5">
          {cells.slice(row * 7, row * 7 + 7).map((day, i) => {
            if (!day) return <View key={i} className="aspect-square flex-1" />
            const past = day < today
            const picked = same(day, value)
            const isToday = same(day, today)
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={day.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
                accessibilityState={{ selected: picked, disabled: past }}
                disabled={past}
                onPress={() => onPick(day)}
                className={`aspect-square flex-1 items-center justify-center rounded-[12px] ${picked ? "bg-primary" : isToday ? "bg-muted" : "active:bg-muted"} ${past ? "opacity-50" : ""}`}
              >
                <Text weight={picked ? "medium" : "regular"} className={`text-sm ${picked ? "text-primary-foreground" : past ? "text-muted-foreground" : "text-foreground"}`}>
                  {day.getDate()}
                </Text>
              </Pressable>
            )
          })}
        </View>
      ))}
    </View>
  )
}

const DIAL = 224
const RING = 86 // radius of the numbers
const BUBBLE = 36
const MARK = 32 // a number's box; set in dp, since NativeWind's rem is 14 and size-8 would be 28
const PIVOT = 8

/** The web's clock dial. The hour and minute boxes switch the dial between the two; tap or drag on the dial to
 *  pick, and picking the hour moves on to the minutes. The hand turns to each pick, except while dragging. */
function TimeDial({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [unit, setUnit] = useState<Unit>("hour")
  const h24 = value.getHours()
  const pm = h24 >= 12
  const h12 = h24 % 12 || 12
  const minute = value.getMinutes()

  const set = (hour24: number, min: number) => {
    const next = new Date(value)
    next.setHours(((hour24 % 24) + 24) % 24, ((min % 60) + 60) % 60, 0, 0)
    onChange(next)
  }

  // − and +: one hour or one minute, whichever box is chosen, wrapping round the clock.
  const step = (by: number) => (unit === "hour" ? set(h24 + by, minute) : set(h24, minute + by))
  const stepper = (by: number) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`One ${unit} ${by < 0 ? "earlier" : "later"}`} onPress={() => step(by)} className="items-center justify-center rounded-full bg-primary active:opacity-85" style={{ width: STEP, height: STEP }}>
      {by < 0 ? <MinusIcon size={22} color="#fff" /> : <PlusIcon size={22} color="#fff" />}
    </Pressable>
  )

  const [dragging, setDragging] = useState(false)
  // Touch → value: the angle from 12 o'clock, clockwise. Touches land on the dial itself (its contents ignore
  // them), so their position is measured from its corner.
  const pick = (e: GestureResponderEvent) => {
    const { locationX: x, locationY: y } = e.nativeEvent
    const turn = ((Math.atan2(x - DIAL / 2, DIAL / 2 - y) * 180) / Math.PI + 360) % 360
    if (unit === "hour") set(((Math.round(turn / 30) % 12 || 12) % 12) + (pm ? 12 : 0), minute)
    else set(h24, Math.round(turn / 6) % 60)
  }

  // The hand takes the short way round (11 to 1 turns forward through 12, not back).
  const target = unit === "hour" ? (h12 % 12) * 30 : minute * 6
  const angle = useSharedValue(target)
  useEffect(() => {
    const delta = ((((target - angle.value) % 360) + 540) % 360) - 180
    angle.value = dragging ? angle.value + delta : withTiming(angle.value + delta, { duration: 200 })
  }, [target, angle, dragging])
  const hand = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }))

  const current = unit === "hour" ? h12 : minute
  const marks = unit === "hour" ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 12 }, (_, i) => i * 5)
  const box = (u: Unit) => `h-16 w-20 items-center justify-center rounded-[20px] ${unit === u ? "bg-primary/[0.12]" : "bg-muted"}`
  const digits = (u: Unit) => `text-[40px] leading-[46px] ${unit === u ? "text-primary" : "text-foreground"}`

  return (
    <View className="items-center gap-4 pb-1">
      <View className="flex-row items-center gap-2">
        <Pressable accessibilityRole="button" accessibilityLabel={`Hour, ${h12}`} onPress={() => setUnit("hour")} className={box("hour")}>
          <Text weight="light" className={digits("hour")}>
            {pad(h12)}
          </Text>
        </Pressable>
        <Text weight="light" className="text-3xl text-muted-foreground">
          :
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Minute, ${minute}`} onPress={() => setUnit("minute")} className={box("minute")}>
          <Text weight="light" className={digits("minute")}>
            {pad(minute)}
          </Text>
        </Pressable>
        <View accessibilityLabel="AM or PM" className="ml-1 overflow-hidden rounded-[14px] border border-border">
          {(["AM", "PM"] as const).map((p) => {
            const on = (p === "PM") === pm
            return (
              <Pressable key={p} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => on || set(h24 + (p === "PM" ? 12 : -12), minute)} className={`h-8 w-12 items-center justify-center ${on ? "bg-primary/[0.12]" : ""}`}>
                <Text weight="medium" className={`text-xs ${on ? "text-primary" : "text-muted-foreground"}`}>
                  {p}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => (setDragging(true), pick(e))}
        onResponderMove={pick}
        onResponderRelease={() => (setDragging(false), unit === "hour" && setUnit("minute"))}
        onResponderTerminate={() => setDragging(false)}
        accessibilityRole="adjustable"
        accessibilityLabel={unit === "hour" ? "Hour" : "Minute"}
        accessibilityValue={{ text: `${pad(h12)}:${pad(minute)} ${pm ? "PM" : "AM"}` }}
        className="rounded-full bg-muted"
        style={{ width: DIAL, height: DIAL }}
      >
        <View pointerEvents="none" style={{ position: "absolute", inset: 0 }}>
          {/* Hand: a full-size layer turning about the centre, with the line and the bubble on its top half. */}
          <Animated.View style={[{ position: "absolute", inset: 0 }, hand]}>
            <View className="absolute bg-primary" style={{ left: DIAL / 2 - 1, top: DIAL / 2 - RING, width: 2, height: RING }} />
            <View className="absolute rounded-full bg-primary" style={{ left: DIAL / 2 - BUBBLE / 2, top: DIAL / 2 - RING - BUBBLE / 2, width: BUBBLE, height: BUBBLE }} />
          </Animated.View>
          <View className="absolute rounded-full bg-primary" style={{ width: PIVOT, height: PIVOT, left: (DIAL - PIVOT) / 2, top: (DIAL - PIVOT) / 2 }} />
          {/* Numbers; the set fades in when the dial switches units. */}
          <Animated.View key={unit} entering={FadeIn.duration(200)} style={{ position: "absolute", inset: 0 }}>
            {marks.map((n, i) => {
              const rad = ((i + (unit === "hour" ? 1 : 0)) * 30 * Math.PI) / 180
              const on = n === current
              return (
                <View key={n} className="absolute items-center justify-center" style={{ width: MARK, height: MARK, left: DIAL / 2 + RING * Math.sin(rad) - MARK / 2, top: DIAL / 2 - RING * Math.cos(rad) - MARK / 2 }}>
                  <Text weight={on ? "medium" : "regular"} className={`text-sm ${on ? "text-primary-foreground" : "text-foreground"}`}>
                    {unit === "hour" ? n : pad(n)}
                  </Text>
                </View>
              )
            })}
          </Animated.View>
        </View>
      </View>

      <View className="flex-row items-center gap-6">
        {stepper(-1)}
        <Text weight="medium" className="w-14 text-center text-sm text-muted-foreground">
          {unit === "hour" ? "Hour" : "Minute"}
        </Text>
        {stepper(1)}
      </View>
    </View>
  )
}
