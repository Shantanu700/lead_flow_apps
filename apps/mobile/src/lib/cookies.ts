import type { Jar } from "./session"

/** Folds a response's Set-Cookie into the jar. Several cookies arrive comma-joined, and `expires=` dates hold
 *  commas too, so split only where a new `name=` starts. */
export function absorb(jar: Jar, header: string | null): Jar {
  if (!header) return jar
  const next = { ...jar }
  for (const part of header.split(/,(?=\s*[\w-]+=)/)) {
    const [pair, ...attrs] = part.split(";")
    const at = pair.indexOf("=")
    const name = pair.slice(0, at).trim()
    const value = pair.slice(at + 1).trim()
    let expires: number | null = null
    for (const a of attrs) {
      const [k, v = ""] = a.split("=")
      const key = k.trim().toLowerCase()
      if (key === "max-age") expires = Date.now() + Number(v) * 1000
      else if (key === "expires" && expires === null) expires = Date.parse(v.trim())
    }
    if (!value || (expires !== null && expires <= Date.now())) delete next[name]
    else next[name] = { value, expires }
  }
  return next
}
