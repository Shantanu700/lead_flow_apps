"use client"

import { initializeApp } from "firebase/app"
import { getMessaging, getToken, onMessage } from "firebase/messaging"

import { client } from "@/lib/api"
import { putNotificationDevice } from "@/src/client/sdk.gen"

// Firebase's web config and VAPID key are public by design (they only identify
// the project). Unset: no pushes, and the inbox still works.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}
const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY

export const pushSupported = () =>
  !!config.apiKey &&
  !!VAPID_KEY &&
  typeof window !== "undefined" &&
  "Notification" in window &&
  "serviceWorker" in navigator &&
  "PushManager" in window

let messaging: ReturnType<typeof getMessaging> | null = null
let token = ""

/** Ask for permission (only from a click: browsers block prompts made on
 *  load), then register this browser's token with the API. With permission
 *  already given it just refreshes the token. Resolves to whether pushes are
 *  on. `onForeground` gets pushes that arrive while a tab is in front (the
 *  browser shows no notification then). */
export async function enablePush(
  onForeground: (title: string, body: string) => void
): Promise<boolean> {
  if (!pushSupported()) return false
  if ((await Notification.requestPermission()) !== "granted") return false
  const worker = await navigator.serviceWorker.register(
    `/firebase-messaging-sw.js?config=${encodeURIComponent(JSON.stringify(config))}`
  )
  if (!messaging) {
    messaging = getMessaging(initializeApp(config))
    onMessage(messaging, (m) =>
      onForeground(m.notification?.title ?? "", m.notification?.body ?? "")
    )
  }
  token = await getToken(messaging, {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration: worker,
  })
  await putNotificationDevice({ body: { token, platform: "WEB" } })
  return true
}

/** At sign-out, while the session still works: this browser stops getting the
 *  account's pushes. */
export async function disablePush() {
  // The schema leaves out DELETE bodies, so the generated SDK can't send one.
  if (token)
    await client
      .delete({
        url: "/api/notifications/devices/",
        body: { token },
        headers: { "Content-Type": "application/json" },
      })
      .catch(() => {})
  token = ""
}
