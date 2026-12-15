import { router } from "expo-router"
import { useState } from "react"
import { Pressable, ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { PrimaryButton } from "@/components/form"
import { ArrowLeftIcon, LogOutIcon } from "@/components/icons"
import { Card } from "@/components/lead"
import { Rise, RoundButton } from "@/components/screen"
import { Segmented } from "@/components/segmented"
import { Sheet } from "@/components/sheet"
import { Text } from "@/components/text"
import { signOut } from "@/lib/api"
import { initials } from "@/lib/format"
import { useSession } from "@/lib/session"
import { useTheme, useTokens, type Choice } from "@/lib/theme"

/** Who's signed in, the theme, and sign out (behind a confirm). */
export default function Profile() {
  const insets = useSafeAreaInsets()
  const t = useTokens()
  const user = useSession((s) => s.session?.user)
  const { choice, set } = useTheme()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const name = user?.name || user?.email || ""

  return (
    <View className="flex-1 bg-card">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, paddingHorizontal: 10, gap: 10 }}>
        <View className="flex-row items-center px-1 pb-2">
          <RoundButton size={48} bg={t.background} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/home"))}>
            <ArrowLeftIcon />
          </RoundButton>
        </View>
        <Rise i={0}>
          <View className="items-center gap-3 rounded-xl bg-background px-5 py-8">
            <View className="items-center justify-center rounded-full bg-attention" style={{ width: 72, height: 72 }}>
              <Text weight="medium" className="text-2xl text-attention-foreground">
                {initials(name)}
              </Text>
            </View>
            <View className="items-center gap-0.5">
              <Text weight="light" accessibilityRole="header" className="text-2xl">
                {user?.name || "Your account"}
              </Text>
              <Text className="text-sm text-muted-foreground">{user?.email}</Text>
            </View>
          </View>
        </Rise>
        <Rise i={1}>
          <Card className="gap-3">
            <Text weight="medium" className="text-[13px] text-muted-foreground">
              Theme
            </Text>
            <View className="self-start">
              <Segmented<Choice>
                fill
                label="Theme"
                value={choice}
                onChange={set}
                options={[
                  { value: "system", label: "System" },
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ]}
              />
            </View>
          </Card>
        </Rise>
        <Rise i={2}>
          <View className="rounded-xl bg-background p-2">
            <RowButton label="Log out" onPress={() => setConfirm(true)} />
          </View>
        </Rise>
      </ScrollView>
      <Sheet open={confirm} onClose={() => setConfirm(false)}>
        <View className="gap-4">
          <Text weight="light" accessibilityRole="header" className="text-2xl">
            Log out of LeadFlow?
          </Text>
          <Text className="text-sm text-muted-foreground">You'll need your email and password to sign back in.</Text>
          <PrimaryButton
            label="Log out"
            busyLabel="Logging out…"
            busy={busy}
            onPress={async () => {
              setBusy(true)
              await signOut()
            }}
          />
        </View>
      </Sheet>
    </View>
  )
}

function RowButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="flex-row items-center gap-3 rounded-row px-4 py-4 active:bg-card">
      <LogOutIcon size={18} />
      <Text weight="medium" className="text-[15px]">
        {label}
      </Text>
    </Pressable>
  )
}
