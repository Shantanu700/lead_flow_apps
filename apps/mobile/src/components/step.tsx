import { router } from "expo-router"
import type { ReactNode } from "react"
import { Pressable, ScrollView, View } from "react-native"
import Animated, { FadeInDown } from "react-native-reanimated"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ArrowLeftIcon } from "@/components/icons"
import { Text } from "@/components/text"
import { KeyboardRoom, useKeyboardLift } from "@/lib/keyboard"
import { ENTER } from "@/lib/motion"

export const STEPS = 2

/** One register step, as KhataFlow's: back button and progress on top, the question and its fields centred, the
 *  action at the bottom, lifted above the keyboard. */
export function Step({ step, title, sub, children, action }: { step: number; title: string; sub: string; children: ReactNode; action: ReactNode }) {
  const insets = useSafeAreaInsets()
  const keyboard = useKeyboardLift()
  return (
    <View className="flex-1 bg-background">
      <KeyboardRoom {...keyboard}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20, paddingHorizontal: 20 }} keyboardShouldPersistTaps="handled">
          <View className="flex-row items-center gap-4">
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} className="size-[52px] items-center justify-center rounded-full bg-card active:opacity-80">
              <ArrowLeftIcon size={20} />
            </Pressable>
            <View accessibilityLabel={`Step ${step} of ${STEPS}`} className="flex-1 flex-row gap-1.5">
              {Array.from({ length: STEPS }, (_, i) => (
                <View key={i} className={`h-1.5 flex-1 rounded-full ${i < step ? "bg-primary" : "bg-card"}`} />
              ))}
            </View>
            <Text className="text-[15px] text-muted-foreground">
              {step}/{STEPS}
            </Text>
          </View>

          <View className="grow justify-center gap-8 py-8">
            <Animated.View entering={FadeInDown.duration(ENTER.duration).easing(ENTER.easing)}>
              <Text weight="light" accessibilityRole="header" className="text-[32px] leading-[38px] tracking-[-0.32px]">
                {title}
              </Text>
              <Text className="mt-2 text-base text-muted-foreground">{sub}</Text>
            </Animated.View>
            <View className="gap-5">{children}</View>
          </View>

          {action}
        </ScrollView>
      </KeyboardRoom>
    </View>
  )
}
