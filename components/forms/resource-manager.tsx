"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export type ResourceField = {
  name: string;
  label: string;
  type?: string;
  options?: { label: string; value: string }[];
  required?: boolean;
};

type RecordRow = { id: string; [key: string]: unknown };

async function responseError(response: Response) {
  const body = await response.text();
  try {
    const parsed = JSON.parse(body) as { error?: string; message?: string } | { message?: string }[];
    if (Array.isArray(parsed)) return parsed[0]?.message ?? "Confira os dados informados.";
    if (parsed && typeof parsed === "object") return parsed.error ?? parsed.message ?? body;
  } catch {
    // Algumas rotas retornam texto simples.
  }
  return body || "Não foi possível concluir a operação.";
}

export function ResourceManager({
  endpoint,
  fields,
  records,
  columns,
  emptyMessage,
  canEdit = true,
  canDelete = true
}: {
  endpoint: string;
  fields: ResourceField[];
  records: RecordRow[];
  columns: { label: string; key: string }[];
  emptyMessage: string;
  canEdit?: boolean;
  canDelete?: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    setSuccess("");
    const body = Object.fromEntries(new FormData(formElement));
    try {
      const response = await fetch(editing ? `${endpoint}/${editing.id}` : endpoint, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (!response.ok) throw new Error(await responseError(response));
      setEditing(null);
      setSuccess(editing ? "Alterações salvas." : "Cadastro realizado.");
      router.refresh();
      formElement.reset();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: RecordRow) {
    if (!window.confirm("Confirma a exclusão deste registro?")) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`${endpoint}/${row.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await responseError(response));
      if (editing?.id === row.id) setEditing(null);
      setSuccess("Registro excluído.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível excluir.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="rounded-lg border bg-white p-4 sm:p-5">
        <h2 className="mb-4 font-medium">{editing ? "Editar registro" : "Novo cadastro"}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {fields.map((field) => {
            const initial = editing?.[field.name];
            const value = initial instanceof Date ? initial.toISOString().slice(0, 10) : initial == null ? "" : String(initial);
            return <label key={field.name} className="block text-sm font-medium">
              {field.label}
              {field.options ? <Select key={`${field.name}-${editing?.id ?? "new"}`} name={field.name} required={field.required} defaultValue={value || undefined} className="mt-1">
                {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Select> : <Input key={`${field.name}-${editing?.id ?? "new"}`} name={field.name} type={field.type ?? "text"} required={field.required} defaultValue={value} className="mt-1" />}
            </label>;
          })}
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        {success && <p role="status" className="mt-3 text-sm text-emerald-700">{success}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={busy}>{busy ? "Salvando..." : editing ? "Salvar alterações" : "Salvar"}</Button>
          {editing && <Button type="button" variant="outline" disabled={busy} onClick={() => { setEditing(null); setError(""); }}>Cancelar</Button>}
        </div>
      </form>

      {records.length === 0 ? <p className="rounded-lg border border-dashed bg-white p-5 text-sm text-slate-500">{emptyMessage}</p> :
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50"><tr>{columns.map((column) => <th key={column.label} className="p-3">{column.label}</th>)}{(canEdit || canDelete) && <th className="p-3">Ações</th>}</tr></thead>
            <tbody>{records.map((row) => <tr key={row.id} className="border-t">
              {columns.map((column) => <td key={column.label} className="p-3">{String(row[column.key] ?? "-")}</td>)}
              {(canEdit || canDelete) && <td className="p-3"><div className="flex gap-2">
                {canEdit && <Button type="button" variant="outline" disabled={busy} onClick={() => { setEditing(row); setError(""); setSuccess(""); }}>Editar</Button>}
                {canDelete && <Button type="button" variant="outline" disabled={busy} onClick={() => void remove(row)}>Excluir</Button>}
              </div></td>}
            </tr>)}</tbody>
          </table>
        </div>}
    </div>
  );
}
