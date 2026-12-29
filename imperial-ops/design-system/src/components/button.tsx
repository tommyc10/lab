/* Buttons. One shape (34px tall, 10px corners, 14px medium text), one behaviour (shrink to
 * 97% when pressed), four levels of loudness. A button says what it does; its key goes in
 * `title`, the palette and the shortcuts sheet, never on the button.
 *
 * How it is put together: BASE is what every button gets. VARIANT and SIZE are plain
 * lookup tables, one string of classes per option. The component just joins three strings. */
import * as React from "react"

import { cn } from "@/lib/utils"

const BASE =
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg text-base font-medium whitespace-nowrap outline-none select-none " +
  // the transition names only what changes; pressing scales, hovering recolours
  "transition-[scale,background-color,color,opacity] duration-150 ease-out active:scale-[0.97] " +
  "disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-3.5"

const VARIANT = {
  // The everyday button: raised, with an inset ring.
  default: "bg-raised text-text inset-ring inset-ring-line-strong hover:bg-raised-hover aria-expanded:bg-raised-hover",
  // The one white thing on screen. At most one per view.
  primary: "bg-primary text-primary-fg hover:bg-primary-hover",
  // Danger is a red wash with a red ring, never a solid red block.
  danger: "bg-red-wash text-red inset-ring inset-ring-red/35 hover:bg-red/14",
  // Nothing until hovered: cancel, toolbar icons.
  ghost: "text-muted hover:bg-tint hover:text-text aria-expanded:bg-raised aria-expanded:text-text",
  // Quiet text that brightens: "View all 11".
  link: "h-auto! px-0! text-xs text-muted hover:text-text active:scale-100",
} as const

const SIZE = {
  default: "h-8.5 gap-2 px-3", // 34px
  sm: "h-7 gap-1.5 rounded-sm px-2", // 28px
  xs: "h-6 gap-1 rounded-sm px-2 text-xs [&_svg]:size-3", // 24px
  lg: "h-9.5 gap-2 px-4", // 38px
  // The 28px square icon button. Give it an aria-label.
  icon: "size-7 rounded-sm active:scale-95 [&_svg]:size-[15px]",
} as const

export type ButtonProps = React.ComponentProps<"button"> & {
  variant?: keyof typeof VARIANT
  size?: keyof typeof SIZE
}

export function Button({ variant = "default", size = "default", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      data-variant={variant}
      className={cn(BASE, VARIANT[variant], SIZE[size], className)}
      {...props}
    />
  )
}
