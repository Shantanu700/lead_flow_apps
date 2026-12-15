import { router } from "expo-router"
import { useState } from "react"
import { Pressable, ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ErrorNote, Input, Label, PasswordInput, PrimaryButton } from "@/components/form"
import { Logo } from "@/components/logo"
import { Rise } from "@/components/screen"
import { Segmented } from "@/components/segmented"
import { Text } from "@/components/text"
import { toast } from "@/components/toast"
import { ApiError, signIn } from "@/lib/api"
import { KeyboardRoom, useKeyboardLift } from "@/lib/keyboard"

const DEMO = "demo@example.com"

/** Log in, as the web's /auth. Its Log in | Register toggle (and "Create an account") opens the two register steps. */
export default function Auth() {
  const insets = useSafeAreaInsets()
  const keyboard = useKeyboardLift()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const register = () => router.push("/register")

  const submit = async () => {
    if (busy) return
    if (!email.trim() || !password) return setError("Fill in every field.")
    setBusy(true)
    try {
      await signIn("/core/login/", { email: email.trim(), password })
      toast("Signed in.")
    } catch (e) {
      // What was typed stays; only the reason shows.
      setError(e instanceof ApiError ? e.message : String(e))
      setBusy(false)
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 10, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 }}>
      <KeyboardRoom {...keyboard}>
        <View className="gap-7 rounded-frame bg-card px-6 py-8">
          <Rise i={0}>
            <Logo small />
          </Rise>
          <Rise i={1}>
            <Segmented
              fill
              label="Choose log in or register"
              value="login"
              onChange={register}
              options={[
                { value: "login", label: "Log in" },
                { value: "register", label: "Register" },
              ]}
            />
          </Rise>
          <Rise i={2}>
            <Text weight="light" accessibilityRole="header" className="text-[30px] leading-[36px]">
              Welcome back{"\n"}
              <Text weight="light" className="text-muted-foreground">
                Log in to LeadFlow
              </Text>
            </Text>
          </Rise>
          <Rise i={3} style={{ gap: 18 }}>
            <View>
              <Label text="Email" />
              <Input value={email} onChangeText={(v) => (setEmail(v), setError(""))} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
            </View>
            <View>
              <Label text="Password" />
              <PasswordInput value={password} onChangeText={(v) => (setPassword(v), setError(""))} onSubmitEditing={submit} />
            </View>
            <ErrorNote text={error} />
            <PrimaryButton label="Log in" busyLabel="Signing you in…" busy={busy} onPress={submit} />
          </Rise>
          <Rise i={4} style={{ gap: 14, alignItems: "center" }}>
            <View className="flex-row flex-wrap justify-center gap-x-2.5">
              <Text className="text-muted-foreground">New to LeadFlow?</Text>
              <Pressable accessibilityRole="button" onPress={register}>
                <Text weight="medium">Create an account</Text>
              </Pressable>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Use the demo account, ${DEMO}`} onPress={() => (setEmail(DEMO), setError(""))} className="rounded-full bg-background px-4 py-2.5 active:opacity-80">
              <Text className="text-center text-[13px] text-muted-foreground">
                Demo login: <Text weight="medium" className="text-[13px]">{DEMO}</Text>
              </Text>
            </Pressable>
          </Rise>
        </View>
      </KeyboardRoom>
    </ScrollView>
  )
}
