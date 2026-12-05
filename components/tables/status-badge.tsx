import { cn } from "@/lib/utils";

export function StatusBadge({ value }: { value: string }) {
  const tone =
    value.includes("ATIVO") || value.includes("ACTIVE") || value.includes("TRIALING")
      ? "ok"
      : value.includes("MANUTENCAO") || value.includes("PAST_DUE")
        ? "warn"
        : "danger";
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-1 text-xs font-medium",
        tone === "ok" && "bg-emerald-50 text-emerald-700",
        tone === "warn" && "bg-orange-50 text-orange-700",
        tone === "danger" && "bg-red-50 text-red-700"
      )}
    >
      {value}
    </span>
  );
}
