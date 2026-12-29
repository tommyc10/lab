/* Fields. Page-coloured with a ring, because the ring says where to type. Focus adds a faint
 * 3px glow, never a coloured ring. Invalid is a red ring at 60%. */
import * as React from "react"
import { SearchIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const FOCUS = "transition-shadow duration-150 focus-visible:inset-ring-line-strong focus-visible:ring-[3px] focus-visible:ring-focus-glow"
const FIELD = "w-full bg-page text-base text-text outline-none inset-ring inset-ring-line-strong placeholder:text-muted disabled:opacity-40 aria-invalid:inset-ring-red/60"

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(FIELD, FOCUS, "h-8.5 rounded-lg px-3", className)} {...props} />
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(FIELD, FOCUS, "resize-none rounded-lg px-3 py-2", className)} {...props} />
}

/** The list's search. Press / to reach it. */
export function SearchBox({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <label
      className={cn(
        "flex h-8.5 items-center gap-2 rounded-lg bg-page px-3 text-muted inset-ring inset-ring-line-strong transition-shadow duration-150",
        // focus-within: the BOX lights up when the input inside it has focus
        "focus-within:inset-ring-line-strong focus-within:ring-[3px] focus-within:ring-focus-glow has-disabled:opacity-40 has-aria-invalid:inset-ring-red/60",
        // the page's pinned-state demos set data-preview on the input
        "has-data-[preview~=focus]:inset-ring-line-strong has-data-[preview~=focus]:ring-[3px] has-data-[preview~=focus]:ring-focus-glow",
        className
      )}
    >
      <SearchIcon className="size-3.5 shrink-0" />
      <input className="min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-muted" {...props} />
    </label>
  )
}

/** A label, the control, and one line under it that is either help or the error, never both. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  aside,
  className,
  children,
}: {
  label: string
  htmlFor: string
  hint?: React.ReactNode
  error?: React.ReactNode
  /** Sits at the right end of the line under the control, e.g. a character counter. */
  aside?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-base font-medium text-text">
        {label}
      </label>
      {children}
      {(hint || error || aside) && (
        <div className="flex justify-between gap-3 text-xs">
          <span className={error ? "text-red" : "text-muted"}>{error || hint}</span>
          {aside}
        </div>
      )}
    </div>
  )
}
