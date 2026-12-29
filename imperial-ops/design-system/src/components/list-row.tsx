/* One row of the list pane: a name over one line of detail, a dot when it has a status, and one
 * number at the right end. The picked row is raised. */
import * as React from "react"

import { cn } from "@/lib/utils"
import { StatusDot, type Status } from "./status-dot"

export function ListRow({ status, name, detail, value, warn, selected, className, ...props }: Omit<React.ComponentProps<"button">, "name" | "value"> & {
  status?: Status
  name: string
  detail: string
  value?: string
  /** The value is a problem: it turns orange. */
  warn?: boolean
  selected?: boolean
}) {
  return (
    <button
      type="button"
      data-selected={selected || undefined}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left outline-none transition-colors duration-[120ms]",
        "hover:not-data-selected:bg-tint data-selected:bg-raised focus-visible:outline-offset-[-2px]!",
        className
      )}
      {...props}
    >
      {status && <StatusDot status={status} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-medium">{name}</span>
        <span className="mt-1 block truncate type-detail">{detail}</span>
      </span>
      {value && <span className={cn("shrink-0 text-base tabular-nums", warn ? "text-orange" : "text-muted")}>{value}</span>}
    </button>
  )
}
