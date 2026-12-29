/* A key cap, in the interface font so it reads as the label on a key. Only the shortcuts sheet,
 * the palette and the search button show them. */
import * as React from "react"

import { cn } from "@/lib/utils"

export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "pointer-events-none inline-flex h-[18px] min-w-[18px] items-center justify-center gap-px rounded-sm bg-tint px-1 font-sans text-xs font-medium text-muted inset-ring inset-ring-line select-none",
        className
      )}
      {...props}
    />
  )
}
