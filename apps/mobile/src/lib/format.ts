import type { Lead } from "@api"

// LeadFlow's "today" is Asia/Kolkata (the API's TIME_ZONE), whatever the phone is set to. IST has no daylight
// saving, so a fixed +5:30 shift read with the UTC getters gives Kolkata's wall clock.
const IST = 330 * 60_000
const kolkata = (d: Date | string) => new Date(new Date(d).getTime() + IST)
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const pad = (n: number) => String(n).padStart(2, "0")

/** "2026-12-15": the Kolkata calendar day. */
export const dayKey = (d: Date | string) => kolkata(d).toISOString().slice(0, 10)
export const isToday = (iso: string) => dayKey(iso) === dayKey(new Date())

/** "15:15" */
export const hhmm = (iso?: string | null) => {
  if (!iso) return ""
  const k = kolkata(iso)
  return `${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}`
}

/** "2:00 pm" */
export const clock = (d: Date | string) => {
  const k = kolkata(d)
  const h = k.getUTCHours()
  return `${h % 12 || 12}:${pad(k.getUTCMinutes())} ${h < 12 ? "am" : "pm"}`
}

/** "16 Oct" */
export const short = (d: Date | string) => {
  const k = kolkata(d)
  return `${k.getUTCDate()} ${MON[k.getUTCMonth()]}`
}

/** "15 Oct, 2:00 pm" */
export const stamp = (d: Date | string) => `${short(d)}, ${clock(d)}`

/** "Thu, 16 Oct" */
export const weekday = (d: Date | string) => `${WEEKDAY[kolkata(d).getUTCDay()]}, ${short(d)}`

/** "16 October 2026" */
export const fullDate = (d: Date | string) => {
  const k = kolkata(d)
  return `${k.getUTCDate()} ${MONTH[k.getUTCMonth()]} ${k.getUTCFullYear()}`
}

/** "Just now", "5 min ago", "2 hours ago", "Yesterday", "3 days ago", "12 Oct". */
export const ago = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins} min ago`
  if (mins < 24 * 60) {
    const h = Math.round(mins / 60)
    return `${h} hour${h === 1 ? "" : "s"} ago`
  }
  // A day or more back, count calendar days in Kolkata, so yesterday morning is "Yesterday" even late at night.
  const days = Math.round((Date.parse(dayKey(new Date())) - Date.parse(dayKey(iso))) / 86_400_000)
  if (days === 1) return "Yesterday"
  if (days < 7) return `${days} days ago`
  return short(iso)
}

/** When the lead was last touched: its newest note, else its creation. */
export const lastAt = (l: Lead) => l.last_note?.created_at ?? l.created_at

/** The open follow-up: "Today, 15:15" or "15 Oct, 2:00 pm". */
export const nextOf = (l: Lead) => {
  if (!l.next_follow_up_at || l.follow_up_done_at) return ""
  return isToday(l.next_follow_up_at) ? "Today, " + hhmm(l.next_follow_up_at) : stamp(l.next_follow_up_at)
}

/** "Kite Labs · was due 2 days ago" */
/** "Lagos Digital · was due yesterday": `ago`'s sentence-start capital is dropped mid-sentence. */
export const overdueNote = (l: Lead) => {
  const when = ago(l.next_follow_up_at ?? l.created_at)
  return [l.company, "was due " + when[0].toLowerCase() + when.slice(1)].filter(Boolean).join(" · ")
}

/** Upcoming follow-ups grouped by day: [["Thu, 16 Oct", leads], …]. */
export const byDay = (list: Lead[]) => {
  const groups = new Map<string, Lead[]>()
  for (const l of list) {
    const day = weekday(l.next_follow_up_at ?? l.created_at)
    groups.set(day, [...(groups.get(day) ?? []), l])
  }
  return [...groups]
}

/** ₹12,34,567: whole rupees in Indian grouping. */
export const inr = (amount: number) => {
  const sign = amount < 0 ? "-" : ""
  return `${sign}₹${String(Math.round(Math.abs(amount))).replace(/(\d)(?=(\d{2})*\d{3}$)/g, "$1,")}`
}

/** Short bar labels: ₹42.6k, ₹1.2L, ₹1.5Cr. */
export const kfmt = (v: number) =>
  v === 0 ? "—" : v >= 1e7 ? "₹" + (v / 1e7).toFixed(1).replace(".0", "") + "Cr" : v >= 1e5 ? "₹" + (v / 1e5).toFixed(1).replace(".0", "") + "L" : v >= 1000 ? "₹" + (v / 1000).toFixed(1).replace(".0", "") + "k" : "₹" + v

export const initials = (name: string) =>
  name
    .split(/[\s@]+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("")

export const pct = (v?: number | null) => (v == null ? "—" : v + "%")
export const points = (n: number) => `${n} point${n === 1 ? "" : "s"}`

/** One CSV cell: quoted when it holds a comma, quote or line break. */
export const csvCell = (v: string | number | null) => {
  const t = v == null ? "" : String(v)
  return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}

/** Segment opacity by source rank (the API sorts sources largest first). */
export const ink = (rank: number) => [1, 0.78, 0.58, 0.42, 0.28][rank] ?? 0.2
