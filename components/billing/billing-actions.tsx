"use client";

import { CreditCard } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

type PlanCode = "STARTER" | "PRO" | "BUSINESS";

async function goTo(url: string, body?: unknown) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const text = await response.text();
  const data = text ? (JSON.parse(text) as { url?: string; error?: string }) : {};
  if (!response.ok) {
    throw new Error(data.error ?? text ?? "Nao foi possivel abrir o checkout.");
  }
  if (data.url) window.location.href = data.url;
}

export function BillingActions() {
  const [error, setError] = useState("");
  const [loadingPlan, setLoadingPlan] = useState<PlanCode | null>(null);
  const [loadingPortal, setLoadingPortal] = useState(false);

  async function handleGoTo(url: string, body?: unknown, planCode?: PlanCode) {
    try {
      setError("");
      if (planCode) setLoadingPlan(planCode);
      else setLoadingPortal(true);
      await goTo(url, body);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erro ao iniciar cobranca.");
      setLoadingPlan(null);
      setLoadingPortal(false);
    }
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(["STARTER", "PRO", "BUSINESS"] as PlanCode[]).map((planCode) => (
          <Button
            key={planCode}
            onClick={() => handleGoTo("/api/billing/checkout", { planCode, paymentMethod: "card" }, planCode)}
            disabled={Boolean(loadingPlan) || loadingPortal}
          >
            <CreditCard className="mr-2 h-4 w-4" />
            {loadingPlan === planCode ? "Abrindo..." : `Assinar ${planCode}`}
          </Button>
        ))}
        <Button variant="outline" onClick={() => handleGoTo("/api/billing/portal")} disabled={Boolean(loadingPlan) || loadingPortal}>
          {loadingPortal ? "Abrindo..." : "Portal de pagamento"}
        </Button>
      </div>
      {error && <p className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </>
  );
}
