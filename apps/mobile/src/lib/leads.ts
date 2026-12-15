import type { SourceEnum, StatusEnum } from "@api"

import tokens from "../../tokens"

// The web app's lib/leads.ts: statuses, sort, periods and sources, with the same labels.
export type Status = StatusEnum
export const STATUSES = Object.keys(tokens.status) as Status[]
export const DOT = tokens.status as Record<Status, string>

export const SORTS = [
  { value: "recent", label: "Recent" },
  { value: "value", label: "Value" },
  { value: "name", label: "Name" },
] as const
export type Sort = (typeof SORTS)[number]["value"]

export const PERIODS = ["Week", "Month", "Quarter"] as const
export type Period = (typeof PERIODS)[number]
export const PERIOD_KEY = { Week: "week", Month: "month", Quarter: "quarter" } as const
export const PERIOD_LABEL = { Week: "This week", Month: "This month", Quarter: "This quarter" } as const

export const SOURCE_OPTIONS: SourceEnum[] = ["Website form", "Referral", "LinkedIn", "Cold email", "Events", "Other"]
