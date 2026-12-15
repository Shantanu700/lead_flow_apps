import type { Lead } from "@api";
import { useQuery } from "@tanstack/react-query";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CheckIcon } from "@/components/icons";
import { Avatar, Hero, openLead, toggleFollowUp } from "@/components/lead";
import {
  Capped,
  Rise,
  Skeleton,
  usePull,
  StatusScrim,
} from "@/components/screen";
import { Text } from "@/components/text";
import { get } from "@/lib/api";
import { byDay, hhmm, overdueNote, weekday } from "@/lib/format";
import { useTokens } from "@/lib/theme";

const TITLE = "text-2xl leading-[29px]";

/** Today's follow-ups to tick off, the next 7 days by day, and what's overdue. "Today" is Asia/Kolkata's, as the
 *  server decides it. */
/** Skeleton colour on the peach Overdue card, whose text is near-black. */
const INK = "rgba(27,27,27,0.12)";

export default function FollowUps() {
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const width = useWindowDimensions().width;
  const today = useQuery({
    queryKey: ["follow-ups", "today"],
    queryFn: () => get<Lead[]>("/api/follow-ups/today/"),
  });
  const upcoming = useQuery({
    queryKey: ["follow-ups", "upcoming"],
    queryFn: () => get<Lead[]>("/api/follow-ups/upcoming/"),
  });
  const overdue = useQuery({
    queryKey: ["follow-ups", "overdue"],
    queryFn: () => get<Lead[]>("/api/follow-ups/overdue/"),
  });
  const pull = usePull(() =>
    Promise.all([today.refetch(), upcoming.refetch(), overdue.refetch()]),
  );
  const list = today.data ?? [];
  const left = list.filter((l) => !l.follow_up_done_at).length;
  // Two tiles across, as the web's strip on narrow screens; more scroll sideways and snap.
  const tile = (width - 20 - 48 - 8) / 2;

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
        <Rise i={0}>
          <Hero>
            <Text
              weight="light"
              accessibilityRole="header"
              className="text-[30px] leading-[36px]"
            >
              Today{"\n"}
              <Text weight="light" className="text-muted-foreground">
                {weekday(new Date())}
              </Text>
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={tile + 8}
              decelerationRate="fast"
              contentContainerStyle={{ gap: 8 }}
              style={{ marginTop: 24, marginHorizontal: -24 }}
              contentContainerClassName="px-6"
            >
              {!today.data &&
                [0, 1].map((i) => (
                  <Skeleton key={i} width={tile} height={150} radius={20} />
                ))}
              {today.data?.length === 0 && (
                <View
                  className="h-[150px] justify-center rounded-tile bg-card px-5"
                  style={{ width: width - 68 }}
                >
                  <Text className="text-sm text-muted-foreground">
                    No follow-ups today.
                  </Text>
                </View>
              )}
              {list.map((l) => {
                const done = !!l.follow_up_done_at;
                return (
                  <Pressable
                    key={l.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done }}
                    accessibilityLabel={`${l.name} at ${hhmm(l.next_follow_up_at)}. ${done ? "Mark as not done" : "Mark as done"}. Long-press to open.`}
                    onPress={() => toggleFollowUp(l)}
                    onLongPress={() => openLead(l)}
                    style={{ width: tile, height: 150 }}
                    className={`justify-between rounded-tile p-4 ${done ? "bg-foreground" : "bg-card"}`}
                  >
                    <View className="flex-row items-center justify-between">
                      <Text
                        weight="light"
                        className={`text-[28px] ${done ? "text-background" : "text-foreground"}`}
                      >
                        {hhmm(l.next_follow_up_at)}
                      </Text>
                      <View
                        className={`items-center justify-center rounded-full ${done ? "bg-background" : "bg-secondary"}`}
                        style={{ width: 30, height: 30 }}
                      >
                        <CheckIcon
                          size={16}
                          color={done ? t.foreground : t["muted-foreground"]}
                        />
                      </View>
                    </View>
                    <View className="gap-0.5">
                      <Text
                        weight="medium"
                        numberOfLines={1}
                        className={`text-sm ${done ? "text-background" : "text-foreground"}`}
                      >
                        {l.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className={`text-xs opacity-70 ${done ? "text-background" : "text-foreground"}`}
                      >
                        {l.last_note?.note ?? "Follow up"}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Hero>
        </Rise>

        <Rise i={1}>
          <View className="flex-row items-center justify-between rounded-attention bg-attention px-[22px] py-4">
            <View className="gap-0.5">
              <Text
                weight="medium"
                className="text-[13px] text-attention-foreground"
              >
                Done today
              </Text>
              {today.data ? (
                <Text className="text-[13px] text-attention-foreground/70">
                  {left} still to go
                </Text>
              ) : (
                <Skeleton
                  width={80}
                  height={12}
                  color={INK}
                  style={{ marginVertical: 3 }}
                />
              )}
            </View>
            {today.data ? (
              <Text
                weight="light"
                className="text-[40px] text-attention-foreground"
              >
                {list.length - left}/{list.length}
              </Text>
            ) : (
              <Skeleton
                width={64}
                height={36}
                radius={12}
                color={INK}
                style={{ marginVertical: 12 }}
              />
            )}
          </View>
        </Rise>

        <Rise i={2}>
          <View className="gap-[18px] rounded-xl bg-background p-5">
            <Text weight="light" accessibilityRole="header" className={TITLE}>
              Upcoming{"\n"}
              <Text weight="light" className="text-muted-foreground">
                Next 7 days
              </Text>
            </Text>
            {!upcoming.data &&
              [0, 1].map((i) => (
                <Skeleton
                  key={i}
                  width="100%"
                  height={64}
                  radius={18}
                  color={t.card}
                />
              ))}
            {upcoming.data?.length === 0 && (
              <Text className="px-1 text-sm text-muted-foreground">
                Nothing scheduled for the next 7 days.
              </Text>
            )}
            {!!upcoming.data?.length && (
              <Capped>
                <View className="gap-[18px]">
                  {byDay(upcoming.data ?? []).map(([day, items]) => (
                    <View key={day} className="gap-1.5">
                      <Text
                        weight="medium"
                        className="px-1 text-xs text-muted-foreground"
                      >
                        {day}
                      </Text>
                      {items.map((u) => (
                        <Pressable
                          key={u.id}
                          accessibilityRole="button"
                          onPress={() => openLead(u)}
                          className="flex-row items-center gap-3 rounded-row bg-card py-3 pl-3.5 pr-4 active:bg-secondary"
                        >
                          <Avatar name={u.name} />
                          <View className="flex-1 gap-0.5">
                            <Text
                              weight="medium"
                              numberOfLines={1}
                              className="text-sm"
                            >
                              {u.name}
                            </Text>
                            <Text
                              numberOfLines={1}
                              className="text-xs text-muted-foreground"
                            >
                              {u.last_note?.note ?? u.company}
                            </Text>
                          </View>
                          <Text weight="light" className="text-[15px]">
                            {hhmm(u.next_follow_up_at)}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ))}
                </View>
              </Capped>
            )}
          </View>
        </Rise>

        <Rise i={3}>
          <View className="gap-[18px] rounded-xl bg-attention p-5">
            <View className="flex-row items-start justify-between">
              <Text
                weight="light"
                accessibilityRole="header"
                className={`${TITLE} text-attention-foreground`}
              >
                Overdue{"\n"}
                <Text weight="light" className="text-attention-foreground/70">
                  Needs a reply
                </Text>
              </Text>
              {overdue.data ? (
                <Text
                  weight="light"
                  className="text-[44px] leading-[48px] text-attention-foreground"
                >
                  {overdue.data.length}
                </Text>
              ) : (
                <Skeleton
                  width={36}
                  height={38}
                  radius={12}
                  color={INK}
                  style={{ marginTop: 5 }}
                />
              )}
            </View>
            {!overdue.data &&
              [0, 1, 2].map((i) => (
                <Skeleton key={i} width="70%" height={18} color={INK} />
              ))}
            {overdue.data?.length === 0 && (
              <Text className="text-sm text-attention-foreground/70">
                Nothing overdue.
              </Text>
            )}
            {!!overdue.data?.length && (
              <Capped>
                <View className="gap-[18px]">
                  {overdue.data?.map((o) => (
                    <Pressable
                      key={o.id}
                      accessibilityRole="button"
                      onPress={() => openLead(o)}
                      className="gap-0.5 border-t border-attention-foreground/20 pt-3.5"
                    >
                      <Text
                        weight="light"
                        className="text-lg text-attention-foreground"
                      >
                        {o.name}
                      </Text>
                      <Text className="text-sm text-attention-foreground/70">
                        {overdueNote(o)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </Capped>
            )}
          </View>
        </Rise>
      </ScrollView>
      <StatusScrim />
    </>
  );
}
