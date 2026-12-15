import { useState, type ComponentProps } from "react"
import { ActivityIndicator, Pressable, TextInput, View } from "react-native"
import Animated, { FadeIn } from "react-native-reanimated"

import { EyeIcon, EyeOffIcon } from "@/components/icons"
import { Text } from "@/components/text"
import { useLiftOnFocus } from "@/lib/keyboard"
import { FADE } from "@/lib/motion"
import { useTokens } from "@/lib/theme"

const FIELD = "rounded-full bg-input/50 px-[22px] font-sans text-base text-foreground"

export function Input({ invalid, multiline, ...props }: ComponentProps<typeof TextInput> & { invalid?: boolean }) {
  const lift = useLiftOnFocus()
  const t = useTokens()
  return (
    <TextInput
      placeholderTextColor={t["muted-foreground"]}
      accessibilityLabel={props.placeholder}
      multiline={multiline}
      {...props}
      onFocus={(e) => {
        lift()
        props.onFocus?.(e)
      }}
      style={[multiline ? { minHeight: 96, paddingTop: 16, paddingBottom: 16, textAlignVertical: "top" } : { height: 56 }, props.style]}
      className={`${FIELD} ${multiline ? "rounded-md" : ""} ${invalid ? "border-2 border-destructive" : ""} ${props.className ?? ""}`}
    />
  )
}

export function PasswordInput({ newPassword, ...props }: ComponentProps<typeof Input> & { newPassword?: boolean }) {
  const [visible, setVisible] = useState(false)
  const t = useTokens()
  return (
    <View>
      <Input secureTextEntry={!visible} autoCapitalize="none" autoComplete={newPassword ? "new-password" : "current-password"} className="pr-14" {...props} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visible ? "Hide password" : "Show password"}
        onPress={() => setVisible((v) => !v)}
        className="absolute right-2 top-2 items-center justify-center rounded-full"
        style={{ width: 40, height: 40 }}
      >
        {visible ? <EyeOffIcon color={t["muted-foreground"]} /> : <EyeIcon color={t["muted-foreground"]} />}
      </Pressable>
    </View>
  )
}

/** A field's label, above it. */
export const Label = ({ text }: { text: string }) => (
  <Text weight="medium" className="mb-1.5 ml-1 text-sm text-muted-foreground">
    {text}
  </Text>
)

// NativeWind doesn't style Reanimated views: they only animate, plain Views inside take the classes.
export function ErrorNote({ text }: { text: string }) {
  if (!text) return null
  return (
    <Animated.View entering={FadeIn.duration(FADE)}>
      <View className="rounded-tile bg-attention px-5 py-3">
        <Text accessibilityRole="alert" className="text-sm text-attention-foreground">
          {text}
        </Text>
      </View>
    </Animated.View>
  )
}

export function PrimaryButton({ label, busyLabel, busy, disabled, onPress }: { label: string; busyLabel?: string; busy?: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: busy || disabled, busy }}
      disabled={busy || disabled}
      onPress={onPress}
      style={{ height: 56 }}
      className="flex-row items-center justify-center gap-2 rounded-full bg-primary active:scale-[0.98] active:opacity-85 disabled:opacity-50"
    >
      {busy && <ActivityIndicator color="#fff" />}
      <Text weight="medium" className="text-base text-primary-foreground">
        {busy && busyLabel ? busyLabel : label}
      </Text>
    </Pressable>
  )
}
