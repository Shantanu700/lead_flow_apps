"use client"

import * as React from "react"
import { toast } from "sonner"

import { got } from "@/lib/api"
import { enablePush, pushSupported } from "@/lib/push"
import {
  getNotifications,
  putNotificationRead,
  putNotificationsReadAll,
} from "@/src/client/sdk.gen"
import type { Notification } from "@/src/client/types.gen"

type Push = "off" | "ask" | "on"

/** The bell's inbox: the 10 newest notifications and the unread count, kept
 *  fresh on focus and when a push arrives. Opening one marks it read and goes
 *  to its target (/lead/12, /follow-ups). A browser notification's click lands
 *  on /dashboard?open=<target>&n=<id>, handled once the dashboard is ready. */
export function useInbox({
  ready,
  openTarget,
}: {
  ready: boolean
  openTarget: (target: string) => void
}) {
  const [rows, setRows] = React.useState<Notification[]>([])
  const [unread, setUnread] = React.useState(0)
  // "ask" while the browser hasn't been asked yet; the bell then offers it.
  const [push, setPush] = React.useState<Push>(() =>
    pushSupported() && Notification.permission === "default" ? "ask" : "off"
  )

  const load = React.useCallback(
    () =>
      got(getNotifications(), (page) => {
        setRows(page.results)
        setUnread(page.unread)
      }).catch(() => {}),
    []
  )

  const arrived = React.useCallback(
    (title: string, body: string) => {
      toast(title, { description: body })
      void load()
    },
    [load]
  )

  // Optimistic, as follow-up ticks are; the reload confirms.
  const markRead = (id: number) => {
    setRows((all) =>
      all.map((n) =>
        n.id === id && !n.read_at
          ? { ...n, read_at: new Date().toISOString() }
          : n
      )
    )
    if (rows.some((n) => n.id === id && !n.read_at))
      setUnread((u) => Math.max(0, u - 1))
    void putNotificationRead({ path: { id } }).finally(load)
  }

  const markAllRead = () => {
    const now = new Date().toISOString()
    setRows((all) => all.map((n) => ({ ...n, read_at: n.read_at ?? now })))
    setUnread(0)
    void putNotificationsReadAll().finally(load)
  }

  const open = (n: Notification) => {
    markRead(n.id)
    openTarget(n.target)
  }

  // Asked only from a click: browsers block a prompt made on load.
  const enable = () =>
    enablePush(arrived).then(
      (on) => setPush(on ? "on" : "off"),
      () => toast.error("Couldn't turn on notifications in this browser.")
    )

  React.useEffect(() => {
    void load()
    // Already allowed: refresh this browser's token quietly.
    if (pushSupported() && Notification.permission === "granted")
      enablePush(arrived).then(
        (on) => setPush(on ? "on" : "off"),
        () => {}
      )
    const fromWorker = (e: MessageEvent) => {
      if (e.data?.type === "lf-notification") void load()
    }
    const onFocus = () => void load()
    navigator.serviceWorker?.addEventListener("message", fromWorker)
    window.addEventListener("focus", onFocus)
    return () => {
      navigator.serviceWorker?.removeEventListener("message", fromWorker)
      window.removeEventListener("focus", onFocus)
    }
  }, [load, arrived])

  // A clicked browser notification: open its target once, then tidy the URL.
  const handled = React.useRef(false)
  React.useEffect(() => {
    if (!ready || handled.current) return
    handled.current = true
    const url = new URL(window.location.href)
    const target = url.searchParams.get("open")
    const id = Number(url.searchParams.get("n"))
    if (!target) return
    url.searchParams.delete("open")
    url.searchParams.delete("n")
    window.history.replaceState(null, "", url)
    if (id) void putNotificationRead({ path: { id } }).finally(load)
    openTarget(target)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when ready
  }, [ready])

  return { rows, unread, push, open, markAllRead, enable }
}
