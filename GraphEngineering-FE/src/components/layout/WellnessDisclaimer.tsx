import { ShieldCheck } from "lucide-react";

export function WellnessDisclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-lg border border-[#d6e4df] bg-[#eef5f2] px-3.5 py-2.5 text-xs text-[#2d4840]">
      <div className="flex items-start gap-2">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-[#1f6f62]"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          <span className="font-semibold">Personal Wellness Support:</span>{" "}
          {compact
            ? "Private reflection & wellness tracking only — not medical diagnosis or clinical care."
            : "This platform supports personal wellness reflection, routines, and trusted Care Circle sharing. It is not a medical diagnosis, clinical treatment, or emergency monitoring system."}
        </p>
      </div>
    </div>
  );
}
