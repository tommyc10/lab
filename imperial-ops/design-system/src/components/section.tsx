/* What sits on the page. There is no card: a section is a heading, its content and a hairline
 * above it, and space does the rest. */
import * as React from "react"

import { cn } from "@/lib/utils"

export function Section({ title, className, children }: { title: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("border-t pt-6 pb-10", className)}>
      <h3 className="type-section mb-4">{title}</h3>
      {children}
    </section>
  )
}

/** A warning beside the thing it is about: an icon, a sentence, and the button that deals with it. */
export function Note({ tone, icon, title, action, children, className }: {
  tone: "harm" | "needs-you"
  icon: React.ReactNode
  /** The first words. Only they take the colour. */
  title: React.ReactNode
  action?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  const colour = tone === "harm" ? "text-red" : "text-orange"
  return (
    <div role="note" className={cn("flex items-center gap-3 text-base text-muted", className)}>
      <span className={cn("shrink-0 [&>svg]:size-4", colour)}>{icon}</span>
      <p className="min-w-0 flex-1">
        <b className={cn("font-medium", colour)}>{title}</b> {children}
      </p>
      {action}
    </div>
  )
}

/** A directive's definition, or any code. */
export function CodeBlock({ className, ...props }: React.ComponentProps<"pre">) {
  return <pre className={cn("overflow-x-auto font-mono text-xs leading-5 text-muted [&_b]:font-normal [&_b]:text-text", className)} {...props} />
}

/** Says what would be here and how to get it. Centred, in the label tone, no illustration. */
export function Empty({ icon, title, children, action }: { icon?: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col items-center gap-3 px-4 py-10 text-center text-muted [&>svg]:size-5">
      {icon}
      <div className="max-w-sm">
        <div className="text-base font-medium text-text">{title}</div>
        {children && <div className="mt-1 text-base text-balance">{children}</div>}
      </div>
      {action}
    </div>
  )
}

/** Initials on a soft gradient. 28px. */
export function Avatar({ initials, className }: { initials: string; className?: string }) {
  return (
    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full bg-raised text-xs font-semibold text-muted inset-ring inset-ring-line-strong", className)}>
      {initials}
    </span>
  )
}
