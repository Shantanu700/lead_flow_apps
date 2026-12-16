"use client"

import * as React from "react"

import { apiBusy } from "@/lib/api"
import { cn } from "@/lib/utils"

/** A thin orange bar sliding along the top edge while any API request is in
 *  flight. It fades in only after 150 ms, so quick requests don't flash it. */
export function TopLoader() {
  const busy = React.useSyncExternalStore(
    apiBusy.subscribe,
    apiBusy.get,
    () => false
  )
  return (
    <div
      role="progressbar"
      aria-label="Loading"
      aria-hidden={!busy}
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden transition-opacity",
        busy ? "opacity-100 delay-150 duration-200" : "opacity-0 duration-300"
      )}
    >
      <div className="top-loader-bar h-full w-1/3 rounded-full bg-highlight" />
    </div>
  )
}
