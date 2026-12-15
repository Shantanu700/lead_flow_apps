import { router } from "expo-router"
import { useRef, useState, type ComponentRef } from "react"
import { View, type TextInput } from "react-native"

import { ErrorNote, Label, PasswordInput, PrimaryButton } from "@/components/form"
import { Step } from "@/components/step"
import { toast } from "@/components/toast"
import { ApiError, describeApiError, signIn } from "@/lib/api"
import { useRegister } from "@/lib/register"

/** Register, step 2 of 2: the password. Success signs you in, and the root guard swaps these screens for the tabs. */
export default function ChoosePassword() {
  const { name, email, set, reset } = useRegister()
  // The password stays in this screen only.
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [mismatch, setMismatch] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null)

  const submit = async () => {
    if (busy) return
    if (password.length < 8) return setError("Use at least 8 characters for the password.")
    if (password !== confirm) {
      setMismatch(true)
      setError("Those two passwords do not match. Retype them and try again.")
      return confirmRef.current?.focus()
    }
    setBusy(true)
    try {
      await signIn("/core/register/", { name: name.trim(), email: email.trim(), password })
      reset()
      toast("Your account is ready.")
    } catch (e) {
      setBusy(false)
      const fields = e instanceof ApiError && e.status === 400 && e.body && typeof e.body === "object" ? (e.body as Record<string, unknown>) : {}
      // A problem with step 1's answers (most often an email that's already registered) is shown back on step 1.
      if (fields.email || fields.name) {
        set({ emailError: describeApiError(fields.email ?? fields.name, 400) })
        return router.back()
      }
      setError(e instanceof ApiError ? e.message : String(e))
    }
  }

  const edit = (fn: (v: string) => void) => (v: string) => (fn(v), setError(""), setMismatch(false))

  return (
    <Step step={2} title="Choose a password" sub="At least 8 characters" action={<PrimaryButton label="Create account" busyLabel="Creating your account…" busy={busy} onPress={submit} />}>
      <View>
        <Label text="Password" />
        <PasswordInput autoFocus newPassword value={password} onChangeText={edit(setPassword)} invalid={mismatch} returnKeyType="next" onSubmitEditing={() => confirmRef.current?.focus()} />
      </View>
      <View>
        <Label text="Confirm password" />
        <PasswordInput ref={confirmRef} newPassword value={confirm} onChangeText={edit(setConfirm)} invalid={mismatch} returnKeyType="done" onSubmitEditing={submit} />
      </View>
      <ErrorNote text={error} />
    </Step>
  )
}
