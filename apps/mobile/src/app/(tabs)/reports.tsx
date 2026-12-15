import type { ReportsStats } from "@api";
import { useQuery } from "@tanstack/react-query";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CheckIcon, ShareIcon } from "@/components/icons";
import { Dot, Hero, Stat } from "@/components/lead";
import {
  Rise,
  RoundButton,
  Skeleton,
  usePull,
  StatusScrim,
} from "@/components/screen";
import { Segmented } from "@/components/segmented";
import { Text } from "@/components/text";
import { toast } from "@/components/toast";
import { get } from "@/lib/api";
import { dayKey, ink, inr, kfmt, pct, points } from "@/lib/format";
import {
  DOT,
  PERIOD_KEY,
  PERIOD_LABEL,
  PERIODS,
  STATUSES,
  type Period,
  type Status,
} from "@/lib/leads";
import { ENTER } from "@/lib/motion";
import { reportCsv } from "@/lib/report-csv";
import { useTokens } from "@/lib/theme";

/** Revenue by week, month or quarter, the win rate against the last period, the funnel and lead sources. The
 *  report goes out as CSV through the share sheet. */
/** Skeleton colour on the peach and brand cards, whose text is near-black. */
const INK = "rgba(27,27,27,0.12)";

export default function Reports() {
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const [period, setPeriod] = useState<Period>("Month");
  const [mode, setMode] = useState<"Count" | "Value">("Count");
  const [shared, setShared] = useState(false);
  const report = useQuery({
    queryKey: ["stats", "reports", period],
    queryFn: () =>
      get<ReportsStats>(`/api/stats/reports/?period=${PERIOD_KEY[period]}`),
  });
  const pull = usePull(() => report.refetch());
  const rep = report.data;
  const unit = period.toLowerCase();

  const winNote = !rep
    ? ""
    : rep.win_rate === null
      ? "No closed deals yet"
      : rep.prev_win_rate === null
        ? `No closed deals last ${unit}`
        : rep.win_rate === rep.prev_win_rate
          ? `Same as last ${unit}`
          : `${rep.win_rate > rep.prev_win_rate ? "Up" : "Down"} ${points(Math.abs(rep.win_rate - rep.prev_win_rate))} on last ${unit}`;
  const bmax = Math.max(1, ...(rep?.bars.map((b) => b.value) ?? []));
  const funnel = Object.fromEntries(
    (rep?.funnel ?? []).map((f) => [
      f.status,
      mode === "Count" ? f.count : f.value,
    ]),
  ) as Record<Status, number>;
  const fmax = Math.max(1, ...Object.values(funnel));

  const share = async () => {
    if (!rep) return;
    try {
      // BOM so spreadsheet apps read ₹ and other UTF-8 correctly.
      const file = new File(
        Paths.cache,
        `leadflow-report-${PERIOD_KEY[period]}-${dayKey(new Date())}.csv`,
      );
      if (file.exists) file.delete();
      file.create();
      file.write("﻿" + reportCsv(rep, period));
      await Sharing.shareAsync(file.uri, {
        mimeType: "text/csv",
        dialogTitle: "Share report",
      });
      setShared(true);
      setTimeout(() => setShared(false), 1500);
    } catch (e) {
      toast(
        e instanceof Error ? e.message : "Could not share the report.",
        "error",
      );
    }
  };

  return (
    <>
      <ScrollView
        className="flex-1 bg-card"
        contentContainerStyle={{
          paddingTop: insets.top + 10,
          paddingBottom: insets.bottom + 110,
          paddingHorizontal: 10,
          gap: 10,
        }}
        refreshControl={
          <RefreshControl {...pull} progressViewOffset={insets.top} />
        }
      >
        <Rise
          i={0}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 2,
          }}
        >
          <Segmented
            label="Report period"
            value={period}
            onChange={setPeriod}
            options={PERIODS.map((p) => ({ value: p, label: p }))}
          />
          <RoundButton
            size={48}
            bg={t.primary}
            label="Export report as CSV"
            onPress={share}
          >
            {shared ? (
              <CheckIcon size={20} color="#fff" />
            ) : (
              <ShareIcon size={20} color="#fff" />
            )}
          </RoundButton>
        </Rise>

        <Rise i={1}>
          <Hero>
            <Text
              weight="light"
              accessibilityRole="header"
              className="text-[30px] leading-[36px]"
            >
              Revenue won{"\n"}
              <Text weight="light" className="text-muted-foreground">
                {PERIOD_LABEL[period]}
              </Text>
            </Text>
            {rep ? (
              <Text
                weight="light"
                className="mt-3 text-[44px] leading-[50px]"
                adjustsFontSizeToFit
                numberOfLines={1}
              >
                {inr(rep.revenue)}
              </Text>
            ) : (
              <Skeleton
                width={180}
                height={44}
                style={{ marginTop: 15, marginBottom: 3 }}
              />
            )}
            <View className="mt-5 flex-row justify-between">
              <Stat label="Deals won" value={rep && String(rep.deals_won)} />
              <Stat label="Avg. deal size" value={rep && inr(rep.avg_deal)} />
              <Stat
                label="Avg. time to close"
                value={
                  rep &&
                  (rep.avg_days_to_close == null
                    ? "—"
                    : Math.round(rep.avg_days_to_close) + " days")
                }
              />
            </View>
            <View
              className="mt-8 flex-row items-end gap-1.5"
              style={{ height: 200 }}
            >
              {!rep &&
                [80, 110, 95, 140, 125, 170].map((h, i) => (
                  <Skeleton
                    key={i}
                    width={undefined}
                    height={h}
                    radius={14}
                    style={{ flex: 1 }}
                  />
                ))}
              {(rep?.bars ?? []).map(({ label, value }, i, all) => (
                <RevenueBar
                  key={`${period}-${label}`}
                  i={i}
                  label={label}
                  value={value}
                  share={(value / bmax) * 100}
                  last={i === all.length - 1}
                />
              ))}
            </View>
          </Hero>
        </Rise>

        <Rise i={2}>
          <View className="flex-row items-end justify-between gap-3 rounded-attention bg-attention px-[22px] py-5">
            <View className="flex-1 gap-1">
              <Text
                weight="medium"
                className="text-[13px] text-attention-foreground"
              >
                Win rate
              </Text>
              {rep ? (
                <Text className="text-sm text-attention-foreground/70">
                  {winNote}
                </Text>
              ) : (
                <Skeleton width="80%" height={12} color={INK} />
              )}
            </View>
            {rep ? (
              <Text
                weight="light"
                className="text-5xl leading-[52px] text-attention-foreground"
              >
                {pct(rep.win_rate)}
              </Text>
            ) : (
              <Skeleton
                width={72}
                height={42}
                radius={14}
                color={INK}
                style={{ marginBottom: 5 }}
              />
            )}
          </View>
        </Rise>

        <Rise i={3}>
          <View className="gap-[18px] rounded-xl bg-background p-5">
            <View className="flex-row items-start justify-between gap-3">
              <Text
                weight="light"
                accessibilityRole="header"
                className="text-2xl leading-[29px]"
              >
                Conversion{"\n"}
                <Text weight="light" className="text-muted-foreground">
                  By stage
                </Text>
              </Text>
              <Segmented
                label="Show the funnel by"
                value={mode}
                onChange={setMode}
                options={[
                  { value: "Count", label: "Count" },
                  { value: "Value", label: "Value" },
                ]}
              />
            </View>
            <View className="gap-1">
              {STATUSES.map((s) => (
                <View key={s} className="flex-row items-center gap-2.5 px-1">
                  <View
                    className="flex-row items-center gap-2"
                    style={{ width: 104 }}
                  >
                    <Dot color={DOT[s]} />
                    <Text
                      weight="medium"
                      numberOfLines={1}
                      className="text-[13px]"
                    >
                      {s}
                    </Text>
                  </View>
                  <View className="flex-1 items-end">
                    {!rep ? (
                      <Skeleton width="50%" height={36} />
                    ) : (
                      <View
                        className="h-9 rounded-full bg-foreground"
                        style={{
                          minWidth: 36,
                          width: `${((funnel[s] ?? 0) / fmax) * 100}%`,
                          opacity: Math.max(0.15, (funnel[s] ?? 0) / fmax),
                        }}
                      />
                    )}
                  </View>
                  {!rep ? (
                    <View style={{ width: 72 }} className="items-end">
                      <Skeleton width={32} height={12} />
                    </View>
                  ) : (
                    <Text
                      weight="light"
                      numberOfLines={1}
                      className="text-right text-[15px]"
                      style={{ width: 72 }}
                      adjustsFontSizeToFit
                    >
                      {mode === "Count"
                        ? (funnel[s] ?? 0)
                        : kfmt(funnel[s] ?? 0)}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        </Rise>

        <Rise i={4}>
          <View className="gap-[18px] rounded-xl bg-brand-surface p-5">
            <View className="flex-row items-start justify-between gap-3">
              <Text
                weight="light"
                accessibilityRole="header"
                className="text-2xl leading-[29px] text-brand-ink"
              >
                Lead sources{"\n"}
                <Text weight="light" className="text-brand-ink/70">
                  {PERIOD_LABEL[period]}
                </Text>
              </Text>
              {rep ? (
                <Text weight="medium" className="text-[13px] text-brand-ink">
                  {`${rep.leads} leads`}
                </Text>
              ) : (
                <Skeleton width={56} height={12} color={INK} />
              )}
            </View>
            <View className="h-14 flex-row gap-0.5 overflow-hidden rounded-row">
              {!rep ? (
                <Skeleton
                  width={undefined}
                  height={56}
                  radius={4}
                  color={INK}
                  style={{ flex: 1 }}
                />
              ) : (
                !rep.sources.length && (
                  <View className="flex-1 rounded bg-brand-ink/20" />
                )
              )}
              {rep?.sources.map(({ source, share: p }, i) => (
                <View
                  key={source}
                  className="rounded bg-brand-ink"
                  style={{ flexGrow: p, opacity: ink(i) }}
                />
              ))}
            </View>
            <View className="gap-2.5">
              {!rep &&
                [0, 1, 2].map((i) => (
                  <Skeleton key={i} width="60%" height={14} color={INK} />
                ))}
              {rep?.sources.length === 0 && (
                <Text className="text-sm text-brand-ink/70">{`No leads came in this ${unit}.`}</Text>
              )}
              {rep?.sources.map(({ source, share: p }, i) => (
                <View key={source} className="flex-row items-center gap-2.5">
                  <View
                    className="size-2.5 rounded-full bg-brand-ink"
                    style={{ opacity: ink(i) }}
                  />
                  <Text
                    weight="medium"
                    className="flex-1 text-sm text-brand-ink"
                  >
                    {source || "Not recorded"}
                  </Text>
                  <Text weight="medium" className="text-sm text-brand-ink">
                    {p}%
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </Rise>
      </ScrollView>
      <StatusScrim />
    </>
  );
}

/** One revenue bar, growing up on arrival and when the period changes (the web's 0.5s, 30ms apart); the latest
 *  period is the dark one. */
function RevenueBar({
  i,
  label,
  value,
  share,
  last,
}: {
  i: number;
  label: string;
  value: number;
  share: number;
  last: boolean;
}) {
  const reduced = useReducedMotion();
  const h = useSharedValue(reduced ? share : 0);
  useEffect(() => {
    h.value = reduced
      ? share
      : withDelay(
          i * 30,
          withTiming(share, { duration: 500, easing: ENTER.easing }),
        );
  }, [share, i, h, reduced]);
  const grow = useAnimatedStyle(() => ({ height: `${h.value}%` }));
  return (
    <View className="h-full flex-1 justify-end gap-2.5">
      <Animated.View
        style={[{ minHeight: 44, opacity: value === 0 ? 0.45 : 1 }, grow]}
      >
        <View
          className={`flex-1 items-center rounded-row px-0.5 py-3 ${last ? "bg-foreground" : "bg-card"}`}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className={`text-[11px] ${last ? "text-background" : "text-foreground"}`}
          >
            {kfmt(value)}
          </Text>
        </View>
      </Animated.View>
      <Text
        weight="medium"
        numberOfLines={1}
        className="text-center text-xs text-muted-foreground"
      >
        {label}
      </Text>
    </View>
  );
}
