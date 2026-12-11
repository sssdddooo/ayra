import * as React from "react";
import { cn } from "@/lib/utils";

// Размер шрифта 16px — иначе Safari на iPhone приближает страницу при вводе.
const field =
  "h-12 w-full min-w-0 rounded-field border border-transparent bg-surface px-4 text-[16px] text-ink outline-none transition-colors placeholder:text-ink-4 focus-visible:border-line focus-visible:bg-surface-2";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input data-slot="input" className={cn(field, className)} {...props} />;
}

function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        field,
        "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23929292%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:12px] bg-[right_14px_center] bg-no-repeat pr-9",
        className,
      )}
      {...props}
    />
  );
}

/** Подпись над полем. */
function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="block px-1 text-caption font-medium text-ink-3">{label}</span>
      {children}
    </label>
  );
}

export { Input, Select, Field };
