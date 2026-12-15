import { useEffect, useState } from "react"
import { Pressable, View } from "react-native"
import Animated, { useSharedValue, withTiming } from "react-native-reanimated"

import { Text } from "@/components/text"
import { SLIDE } from "@/lib/motion"
import { useTokens } from "@/lib/theme"

/** Pill toggle whose orange highlight slides to the chosen option. `fill`: the options share the full width
 *  equally, for a toggle that spans its card rather than sitting beside something. */
export function Segmented<T extends string>({ options, value, onChange, label, fill }: { options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string; fill?: boolean }) {
  const t = useTokens()
  const [boxes, setBoxes] = useState<Record<string, { x: number; width: number }>>({})
  const left = useSharedValue(0)
  const width = useSharedValue(0)
  const at = boxes[value]

  useEffect(() => {
    if (!at) return
    // The first placement jumps; after that the pill slides.
    const first = width.value === 0
    left.value = first ? at.x : withTiming(at.x, SLIDE)
    width.value = first ? at.width : withTiming(at.width, SLIDE)
  }, [at, left, width])

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="flex-row gap-1 rounded-full bg-background p-[5px]">
      <Animated.View style={{ position: "absolute", top: 5, bottom: 5, left, width, borderRadius: 999, backgroundColor: t.primary }} />
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => on || onChange(o.value)}
            onLayout={(e) => {
              const { x, width } = e.nativeEvent.layout
              setBoxes((b) => ({ ...b, [o.value]: { x, width } }))
            }}
            className={`rounded-full px-[18px] py-2.5 ${fill ? "flex-1 items-center" : ""}`}
          >
            <Text weight="medium" className={`text-[15px] ${on ? "text-primary-foreground" : "text-muted-foreground"}`}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}
