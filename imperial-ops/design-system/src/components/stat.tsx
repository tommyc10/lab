/* Numbers: a row, 40px apart, no boxes and no meters. Four at most, and leave out the zeros. */
import * as React from "react"

import { cn } from "@/lib/utils"

export type NumberItem = { value: React.ReactNode; label: string; tone?: "needs-you" | "harm" }

export function Numbers({ items, className }: { items: NumberItem[]; className?: string }) {
  return (
    <dl className={cn("flex flex-wrap gap-x-10 gap-y-6", className)}>
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse gap-1">
          <dt className="type-detail">{item.label}</dt>
          {/* When a number is a problem, only the number changes colour. */}
          <dd className={cn("type-heading", item.tone === "needs-you" && "text-orange", item.tone === "harm" && "text-red")}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
