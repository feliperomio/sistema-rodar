import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-lg border bg-white p-4 shadow-sm sm:p-5", className)} {...props} />;
}

export function StatCard({ label, value, tone = "default" }: { label: string; value: string | number; tone?: "default" | "ok" | "warn" | "danger" }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p
        className={cn(
          "mt-2 break-words text-xl font-semibold sm:text-2xl",
          tone === "ok" && "text-emerald-700",
          tone === "warn" && "text-orange-600",
          tone === "danger" && "text-red-600"
        )}
      >
        {value}
      </p>
    </Card>
  );
}
