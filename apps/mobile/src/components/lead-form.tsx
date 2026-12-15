import type { Lead, SourceEnum } from "@api"
import { useState } from "react"
import { Pressable, ScrollView, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ErrorNote, Input, Label, PrimaryButton } from "@/components/form"
import { Text } from "@/components/text"
import { toast } from "@/components/toast"
import { ApiError, post, put, refreshLeads } from "@/lib/api"
import { SOURCE_OPTIONS } from "@/lib/leads"

const blank = (l?: Lead | null) => ({ name: l?.name ?? "", company: l?.company ?? "", phone: l?.phone ?? "", value: l ? String(l.value ?? 0) : "", source: (l?.source ?? "") as SourceEnum | "" })

/** Add a lead, or edit one: only the name is required; status is never set here (a new lead starts as New). Adding
 *  fills its own screen (`fill`); editing sits in a Sheet. A failed save keeps what was typed and says why. */
export function LeadForm({ lead, onDone, fill }: { lead?: Lead | null; onDone: () => void; fill?: boolean }) {
  const insets = useSafeAreaInsets()
  const [form, setForm] = useState(() => blank(lead))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const spaces = !!form.name && !form.name.trim()

  const save = async () => {
    if (!form.name.trim() || busy) return
    const fields = { name: form.name.trim(), company: form.company.trim(), phone: form.phone.trim(), value: Math.max(0, Math.round(Number(form.value) || 0)), source: form.source }
    // Editing sends only the fields that changed.
    const changed = lead ? Object.fromEntries(Object.entries(fields).filter(([k, v]) => v !== (lead[k as keyof typeof fields] ?? (k === "value" ? 0 : "")))) : fields
    if (lead && !Object.keys(changed).length) return onDone()
    setBusy(true)
    setError("")
    try {
      if (lead) await put<Lead>(`/api/leads/${lead.id}/`, changed)
      else await post<Lead>("/api/leads/", fields)
      refreshLeads(lead?.id)
      toast(lead ? "Lead updated." : "Lead saved.")
      onDone()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const field = (key: "name" | "company" | "phone" | "value", label: string, extra: object = {}) => (
    <View>
      <Label text={label} />
      <Input value={form[key]} onChangeText={(v) => setForm({ ...form, [key]: v })} invalid={key === "name" && spaces} {...extra} />
    </View>
  )

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={fill ? { flex: 1 } : { maxHeight: 640, flexShrink: 1 }}
      contentContainerStyle={fill ? { gap: 14, paddingHorizontal: 20, paddingTop: 8, paddingBottom: insets.bottom + 24 } : { gap: 14 }}
    >
      <View className="gap-1">
        <Text weight="light" accessibilityRole="header" className={fill ? "text-[30px] leading-[36px]" : "text-2xl"}>
          {lead ? "Edit lead" : "Add new lead"}
        </Text>
        <Text className="text-sm text-muted-foreground">{lead ? "Only the fields you change are saved." : "Only the name is required."}</Text>
      </View>
      {field("name", "Full name", { autoCapitalize: "words", autoComplete: "name" })}
      {spaces && (
        <Text accessibilityRole="alert" className="-mt-2 ml-1 text-xs text-destructive">
          Enter a name, not just spaces.
        </Text>
      )}
      {field("company", "Company")}
      {field("phone", "Phone", { keyboardType: "phone-pad", autoComplete: "tel" })}
      {field("value", "Estimated value (₹)", { keyboardType: "number-pad", placeholder: "0" })}
      <View>
        <Label text="Source" />
        <View className="flex-row flex-wrap gap-2">
          {(["", ...SOURCE_OPTIONS] as const).map((s) => {
            const on = form.source === s
            return (
              <Pressable key={s || "none"} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setForm({ ...form, source: s })} className={`rounded-full px-3.5 py-2 ${on ? "bg-foreground" : "bg-secondary"}`}>
                <Text weight="medium" className={`text-[13px] ${on ? "text-background" : "text-foreground"}`}>
                  {s || "Not recorded"}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>
      <ErrorNote text={error} />
      <PrimaryButton label={lead ? "Save changes" : "Save lead"} busyLabel="Saving…" busy={busy} disabled={!form.name.trim()} onPress={save} />
    </ScrollView>
  )
}
