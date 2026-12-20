import { cn } from "@/lib/utils";

export function Spinner({
  label = "Loading...",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn("flex items-center justify-center gap-2.5 py-8 text-sm text-[#5a6d66]", className)}
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-[#1f6f62] border-t-transparent"
      />
      <span>{label}</span>
    </div>
  );
}
