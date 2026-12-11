import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Кнопки AYRA. Радиус 16 (маленькая — 12), высота 48 / 40, нажатие — лёгкое сжатие.
 * primary — белая (главное действие на экране, одна); secondary — поверхность; ghost — без фона.
 */
const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-btn text-body font-semibold outline-none transition-[transform,background-color,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-ink text-bg active:bg-ink-2",
        secondary: "bg-surface text-ink active:bg-surface-2",
        outline: "border border-line bg-transparent text-ink active:bg-surface",
        ghost: "text-ink active:bg-surface",
        destructive: "bg-surface text-ink active:bg-surface-2",
      },
      size: {
        default: "h-12 px-5",
        sm: "h-10 rounded-[12px] px-3.5 text-sub [&_svg]:size-4",
        lg: "h-14 px-6 text-headline",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button data-slot="button" type={type} className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
