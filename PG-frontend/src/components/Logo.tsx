import { Snowflake } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "grid size-9 place-items-center rounded-xl",
          tone === "light" ? "bg-leaf text-forest-deep" : "bg-forest text-cream",
        )}
      >
        <Snowflake className="size-5" aria-hidden />
      </span>
      <span
        className={cn(
          "font-display text-lg font-semibold tracking-wide",
          tone === "light" ? "text-cream" : "text-forest-deep",
        )}
      >
        PAALA GUARD
      </span>
    </span>
  );
}
