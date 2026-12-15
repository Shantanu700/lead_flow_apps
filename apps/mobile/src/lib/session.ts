import * as SecureStore from "expo-secure-store"
import { create } from "zustand"

import type { User } from "@api"

/** A cookie as Django set it; `expires` in epoch ms, null for a browser-session cookie. */
export type Cookie = { value: string; expires: number | null }
export type Jar = Record<string, Cookie>
export type Session = { user: User; jar: Jar }

const KEY = "lf.session"

const live = (c?: Cookie) => !!c && (c.expires === null || c.expires > Date.now())

/** The signed-in user and Django's cookies (sessionid, csrftoken), kept in the secure store. */
export const useSession = create<{ session: Session | null; ready: boolean; set: (s: Session | null) => void; load: () => Promise<void> }>((set) => ({
  session: null,
  ready: false,
  set: (session) => {
    set({ session })
    ;(session ? SecureStore.setItemAsync(KEY, JSON.stringify(session)) : SecureStore.deleteItemAsync(KEY)).catch(() => {})
  },
  load: async () => {
    const raw = await SecureStore.getItemAsync(KEY).catch(() => null)
    const s = raw ? (JSON.parse(raw) as Session) : null
    // An expired session cookie means signed out, without asking the server.
    set({ session: s && live(s.jar.sessionid) ? s : null, ready: true })
  },
}))
