import { router } from "expo-router"
import { View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ArrowLeftIcon } from "@/components/icons"
import { LeadForm } from "@/components/lead-form"
import { RoundButton } from "@/components/screen"
import { KeyboardRoom, useKeyboardLift } from "@/lib/keyboard"
import { useTokens } from "@/lib/theme"

const back = () => (router.canGoBack() ? router.back() : router.replace("/home"))

/** Add a lead on its own screen: the form gets the whole height and scrolls above the keyboard. */
export default function NewLead() {
  const insets = useSafeAreaInsets()
  const t = useTokens()
  const keyboard = useKeyboardLift()
  return (
    <View className="flex-1 bg-card" style={{ paddingTop: insets.top + 10 }}>
      <View style={{ paddingHorizontal: 11, paddingBottom: 8 }}>
        <RoundButton size={48} bg={t.background} label="Back" onPress={back}>
          <ArrowLeftIcon />
        </RoundButton>
      </View>
      <KeyboardRoom {...keyboard}>
        <LeadForm fill onDone={back} />
      </KeyboardRoom>
    </View>
  )
}
