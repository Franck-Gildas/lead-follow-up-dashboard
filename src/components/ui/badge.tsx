import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary/10 text-primary data-[state=inactive]:opacity-60",
        secondary:
          "border-transparent bg-secondary/20 text-secondary-foreground data-[state=inactive]:opacity-60",
        outline:
          "border-border/80 bg-background text-foreground data-[state=inactive]:opacity-60",
        destructive:
          "border-destructive/30 bg-destructive/10 text-destructive data-[state=inactive]:opacity-70",
        success:
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-300 data-[state=inactive]:opacity-70",
        warning:
          "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:border-amber-400/50 dark:bg-amber-500/15 dark:text-amber-300 data-[state=inactive]:opacity-70",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }

