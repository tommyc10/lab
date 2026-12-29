/* The sidebar's pieces. It sits on the page like everything else, and the current page is raised. */
import * as React from "react"
import { SearchIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Kbd } from "./kbd"

export function BrandMark({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-2 pt-1 pb-4 font-semibold text-text">
      <span className="grid size-[22px] place-items-center rounded-sm bg-primary text-primary-fg">
        <svg viewBox="0 0 24 24" className="size-3.5">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
      </span>
      {children}
    </div>
  )
}

/** The "Search or jump to…" button at the top of the sidebar: it opens the palette. */
export function JumpButton({ children, className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-8 w-full items-center gap-2 rounded-lg bg-page pr-2 pl-3 text-left text-base text-muted inset-ring inset-ring-line transition-[background-color,scale] duration-150 ease-out hover:bg-tint active:scale-[0.98]",
        className
      )}
      {...props}
    >
      <SearchIcon className="size-3.5" />
      <span className="flex-1">{children}</span>
      <Kbd>⌘K</Kbd>
    </button>
  )
}

export function NavItem({ active, className, ...props }: React.ComponentProps<"a"> & { active?: boolean }) {
  return (
    <a
      data-active={active || undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-8 items-center gap-2 rounded-sm px-2 text-base text-muted transition-[scale,background-color,color] duration-150 active:scale-[0.98] [&>svg]:size-4 [&>svg]:text-muted",
        "hover:bg-tint hover:text-text data-active:bg-raised data-active:font-medium data-active:text-text data-active:[&>svg]:text-text",
        // inside a list, the focus outline sits just inside the edge
        "focus-visible:outline-offset-[-2px]!",
        className
      )}
      {...props}
    />
  )
}
