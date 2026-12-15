import { expect, test } from "bun:test"

import { dayKey, fullDate, hhmm, inr, kfmt, overdueNote, stamp } from "./format"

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
  const yesterday = new Date(Date.now() - 26 * 3600_000).toISOString()
  const lead = { company: "Lagos Digital", next_follow_up_at: yesterday, created_at: yesterday } as Parameters<typeof overdueNote>[0]
  expect(overdueNote(lead)).toBe("Lagos Digital · was due yesterday")
})
