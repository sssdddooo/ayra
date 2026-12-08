import * as React from "react";
import { cn } from "@/lib/utils";

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("mb-1 block text-caption font-medium text-muted-foreground", className)} {...props} />;
}

export { Label };
