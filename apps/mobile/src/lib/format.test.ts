import { afterEach, expect, setSystemTime, test } from "bun:test"

import { ago, dayKey, fullDate, hhmm, inr, kfmt, overdueNote, stamp } from "./format"

afterEach(() => setSystemTime())

test("Kolkata wall clock and Indian money", () => {
  // 20:00 UTC on 15 Dec is 01:30 on 16 Dec in Kolkata.
  expect(dayKey("2026-12-15T20:00:00Z")).toBe("2026-12-16")
  expect(hhmm("2026-12-15T20:00:00Z")).toBe("01:30")
  expect(stamp("2026-12-15T08:30:00Z")).toBe("15 Dec, 2:00 pm")
  expect(fullDate("2026-12-15T08:30:00Z")).toBe("15 December 2026")
  expect(inr(1234567)).toBe("₹12,34,567")
  expect(inr(999)).toBe("₹999")
  expect(kfmt(120000)).toBe("₹1.2L")
  expect(kfmt(25000000)).toBe("₹2.5Cr")
})

test("overdue note reads as one sentence", () => {
  setSystemTime(new Date("2026-12-15T12:00:00Z")) // 5:30 pm in Kolkata
  const yesterday = new Date(Date.now() - 26 * 3600_000).toISOString()
  const lead = { company: "Lagos Digital", next_follow_up_at: yesterday, created_at: yesterday } as Parameters<typeof overdueNote>[0]
  expect(overdueNote(lead)).toBe("Lagos Digital · was due yesterday")
})

test("ago counts calendar days in Kolkata, not 24-hour blocks", () => {
  setSystemTime(new Date("2026-12-15T17:13:00Z")) // 10:43 pm on 15 Dec in Kolkata
  expect(ago("2026-12-14T05:00:00Z")).toBe("Yesterday") // 10:30 am on 14 Dec: 36 hours back, but yesterday
  expect(ago("2026-12-13T18:45:00Z")).toBe("Yesterday") // 12:15 am on 14 Dec
  expect(ago("2026-12-13T17:30:00Z")).toBe("2 days ago") // 11:00 pm on 13 Dec
  expect(ago("2026-12-15T05:00:00Z")).toBe("12 hours ago")
  expect(ago("2026-12-01T05:00:00Z")).toBe("1 Dec")
})
