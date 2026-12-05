"use client";

import { Bot } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AgentBox() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  async function ask() {
    setLoading(true);
    const response = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question })
    });
    setAnswer(response.ok ? (await response.json()).answer : await response.text());
    setLoading(false);
  }

  return (
    <section id="agent" className="rounded-lg border bg-white p-5">
      <div className="flex items-center gap-2">
        <Bot className="h-5 w-5 text-emerald-700" />
        <h2 className="text-lg font-semibold">Agente IA</h2>
      </div>
      <textarea
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        className="mt-4 min-h-24 rounded-md border p-3 text-sm"
        placeholder="Quanto foi gasto em manutencao este mes?"
      />
      <Button onClick={ask} disabled={loading || !question} className="mt-3">
        {loading ? "Consultando..." : "Perguntar"}
      </Button>
      {answer && <div className="mt-4 rounded-md bg-slate-50 p-4 text-sm text-slate-700">{answer}</div>}
    </section>
  );
}
