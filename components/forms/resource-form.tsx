"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Field = {
  name: string;
  label: string;
  type?: string;
  options?: { label: string; value: string }[];
  required?: boolean;
};

export function ResourceForm({ endpoint, fields }: { endpoint: string; fields: Field[] }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const body = Object.fromEntries(form);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      setError(await response.text());
      return;
    }
    formElement.reset();
    setError("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg border bg-white p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {fields.map((field) => (
          <label key={field.name} className="block text-sm font-medium">
            {field.label}
            {field.options ? (
              <Select name={field.name} required={field.required} className="mt-1">
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </Select>
            ) : (
              <Input name={field.name} type={field.type ?? "text"} required={field.required} className="mt-1" />
            )}
          </label>
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <Button className="mt-4 w-full sm:w-auto">Salvar</Button>
    </form>
  );
}
