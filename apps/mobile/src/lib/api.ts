import type { DiscussionSaved, Lead, User } from "@api"

import { queryClient } from "@/lib/query"
import { absorb } from "@/lib/cookies"
import { useSession, type Jar } from "@/lib/session"

// The web app's Worker, which proxies /api and /core to Django: its origin is in CSRF_TRUSTED_ORIGINS.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "https://leadflow.playernotk.me").replace(/\/$/, "")

const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"])

export class ApiError extends Error {
  constructor(
    readonly status: number | undefined,
    readonly body: unknown
  ) {
    super(describeApiError(body, status))
  }
}

export const OFFLINE = "Could not reach the server. Check your connection and try again."

function messages(value: unknown): string[] {
  if (typeof value === "string") return [value]
  if (Array.isArray(value)) return value.flatMap(messages)
  if (value && typeof value === "object") return Object.values(value).flatMap(messages)
  return []
}

/** Turns `{msg}`, `{detail}` or per-field error dicts into one sentence, as the web app does. */
export function describeApiError(body: unknown, status?: number): string {
  if (status === undefined) return OFFLINE
  if (body && typeof body === "object") {
    const found = messages("msg" in body ? body.msg : "detail" in body ? body.detail : body)
    if (found.length) return found.join(" ")
  }
  return "Something went wrong. Please try again."
}

/** One call with our own cookie jar. `credentials: "omit"` keeps Android's native jar (OkHttp) out of it: it
 *  neither stores Django's cookies nor sends any, so only the session we hold here is ever sent. */
async function call<T>(method: string, path: string, body: unknown, jar: Jar): Promise<{ data: T; jar: Jar; status: number }> {
  const headers: Record<string, string> = { accept: "application/json" }
  if (body !== undefined) headers["content-type"] = "application/json"
  const cookie = Object.entries(jar)
    .map(([k, c]) => `${k}=${c.value}`)
    .join("; ")
  if (cookie) headers.cookie = cookie
  if (UNSAFE.has(method)) {
    // Over HTTPS Django refuses a write without a trusted Origin (or Referer): send the API's own.
    headers.origin = API_URL
    headers.referer = API_URL + "/"
    if (jar.csrftoken) headers["x-csrftoken"] = jar.csrftoken.value
  }
  let res: Response
  try {
    res = await fetch(API_URL + path, { method, headers, credentials: "omit", body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(undefined, null)
  }
  const data = await res.json().catch(() => null)
  const next = absorb(jar, res.headers.get("set-cookie"))
  if (!res.ok) throw Object.assign(new ApiError(res.status, data), { jar: next })
  return { data: data as T, jar: next, status: res.status }
}

/** Signed out locally: forget the cookies and every cached screen, so nothing of this account stays on show. */
export function forget() {
  useSession.getState().set(null)
  queryClient.clear()
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const { session, set } = useSession.getState()
  if (!session) throw new ApiError(401, { msg: "Signed out." })
  try {
    const { data, jar } = await call<T>(method, path, body, session.jar)
    if (jar !== session.jar && useSession.getState().session === session) set({ ...session, jar })
    return data
  } catch (e) {
    // An expired or refused session goes back to sign-in, keeping nothing stale on screen.
    if (e instanceof ApiError && (e.status === 401 || e.status === 403) && useSession.getState().session === session) forget()
    throw e
  }
}

export const get = <T>(path: string) => request<T>("GET", path)
export const post = <T>(path: string, body: unknown) => request<T>("POST", path, body)
export const put = <T>(path: string, body: unknown) => request<T>("PUT", path, body)

/** Log in or register: an anonymous POST (DRF skips CSRF for it), and both cookies come back on its response. */
export async function signIn(path: "/core/login/" | "/core/register/", body: Record<string, string>) {
  const { data, jar } = await call<User>("POST", path, body, {})
  if (!jar.sessionid) throw new ApiError(500, { msg: "The server didn't start a session. Please try again." })
  useSession.getState().set({ user: data, jar })
}

/** This phone's FCM token once registered (lib/push.ts), so sign-out can stop its pushes. */
export const device = { token: "" }

/** Ends the session on the server (best effort), then forgets it here. The phone's push token goes first, while
 *  the session still works, so a signed-out phone gets no more of this account's notifications. */
export async function signOut() {
  const session = useSession.getState().session
  if (session && device.token) await call("DELETE", "/api/notifications/devices/", { token: device.token }, session.jar).catch(() => {})
  if (session) await call("DELETE", "/core/login/", undefined, session.jar).catch(() => {})
  device.token = ""
  forget()
}

/** Every screen that shows a lead reloads after it changes; the server's copy is the only one shown. */
export function refreshLeads(id?: number) {
  for (const key of [["leads"], ["follow-ups"], ["stats"], ...(id ? [["lead", id], ["discussions", id]] : [])]) queryClient.invalidateQueries({ queryKey: key })
}

export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] }
export type { DiscussionSaved, Lead }
