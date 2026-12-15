import { router } from "expo-router"
import { useRef, useState, type ComponentRef } from "react"
import { View, type TextInput } from "react-native"

import { ErrorNote, Input, Label, PrimaryButton } from "@/components/form"
import { Step } from "@/components/step"
import { useRegister } from "@/lib/register"

const EMAIL = /^\S+@\S+\.\S+$/

/** Register, step 1 of 2: who you are. */
export default function AboutYou() {
  const { name, email, emailError, set } = useRegister()
  const [error, setError] = useState("")
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null)
  const shown = error || emailError
  const next = () => {
    if (!name.trim()) return setError("Enter your name, not just spaces.")
    if (!EMAIL.test(email.trim())) return setError("Enter a valid email address.")
    router.push("/register/password")
  }
  const edit = (k: "name" | "email") => (v: string) => (set({ [k]: v, emailError: "" }), setError(""))
  return (
    <Step step={1} title="Create your account" sub="Start tracking leads" action={<PrimaryButton label="Next" onPress={next} />}>
      <View>
        <Label text="Full name" />
        <Input autoFocus value={name} onChangeText={edit("name")} autoCapitalize="words" autoComplete="name" textContentType="name" returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} />
      </View>
      <View>
        <Label text="Email" />
        <Input ref={emailRef} value={email} onChangeText={edit("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} returnKeyType="next" onSubmitEditing={next} invalid={!!emailError} />
      </View>
      <ErrorNote text={shown} />
    </Step>
  )
}
