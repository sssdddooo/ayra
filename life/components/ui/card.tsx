import * as React from "react";
import { cn } from "@/lib/utils";

/** Карточка AYRA: сплошная поверхность #151515, радиус 22, тонкий контур, без стекла. */
function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn("rounded-card border border-line-soft bg-card p-5 text-ink", className)}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mb-4 flex items-start justify-between gap-3", className)} {...props} />;
}

function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 className={cn("text-headline font-semibold", className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("mt-0.5 text-sub text-ink-3", className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription };
