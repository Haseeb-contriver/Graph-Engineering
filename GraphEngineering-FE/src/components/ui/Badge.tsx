import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "neutral" | "teal" | "emerald" | "amber" | "rose" | "slate";

const badgeClasses: Record<BadgeVariant, string> = {
  neutral: "bg-[#edf2ef] text-[#354b44] border-[#d7e2dd]",
  teal: "bg-[#e6f3f0] text-[#17584d] border-[#bfe0d8]",
  emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  rose: "bg-rose-50 text-rose-800 border-rose-200",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
};

export function Badge({
  variant = "neutral",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        badgeClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
