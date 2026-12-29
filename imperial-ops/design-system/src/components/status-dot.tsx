/* Status in the smallest possible space: a dot, or a dot and a word. Never a pill.
 * Inactive is a hollow ring, so the states differ in shape as well as colour. */
import * as React from "react"

import { cn } from "@/lib/utils"

export type Status = "running" | "needs-you" | "harm" | "inactive"

const TONE: Record<Status, string> = {
  running: "bg-green",
  "needs-you": "bg-orange",
  harm: "bg-red",
  inactive: "inset-ring-[1.5px] inset-ring-muted",
}

export function StatusDot({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      data-slot="status-dot"
      data-status={status}
      className={cn("size-2 shrink-0 rounded-full", TONE[status], className)}
    />
  )
}

/** The dot with its word: "Waiting", "Active". */
export function StatusLabel({ status, children }: { status: Status; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted">
      <StatusDot status={status} />
      {children}
    </span>
  )
}
