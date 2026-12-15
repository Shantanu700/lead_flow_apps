import { View } from "react-native"

import { Text } from "@/components/text"

/** The LeadFlow mark (three rising bars on orange) and wordmark, as the web's components/logo.tsx. */
export function Logo({ small }: { small?: boolean }) {
  const s = small ? { disc: 44, w: 5, h: [8, 13, 18], gap: 2 } : { disc: 52, w: 6, h: [10, 16, 22], gap: 3 }
  return (
    <View className="flex-row items-center" style={{ gap: small ? 10 : 12 }}>
      <View className="items-center justify-center rounded-full bg-primary" style={{ width: s.disc, height: s.disc }}>
        <View className="flex-row items-end" style={{ gap: s.gap }}>
          {s.h.map((h, i) => (
            <View key={h} style={{ width: s.w, height: h, borderRadius: 3, backgroundColor: `rgba(255,255,255,${[0.6, 0.8, 1][i]})` }} />
          ))}
        </View>
      </View>
      <Text weight="medium" style={{ fontSize: small ? 17 : 22, letterSpacing: small ? 0 : -0.2 }}>
        LeadFlow
      </Text>
    </View>
  )
}
