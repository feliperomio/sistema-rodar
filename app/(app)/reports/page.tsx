import { Button } from "@/components/ui/button";

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Relatórios</h1>
      <form action="/api/reports" className="grid gap-4 rounded-lg border bg-white p-5 md:grid-cols-5">
        <label className="text-sm font-medium">Tipo
          <select name="type" className="mt-1 h-10 rounded-md border px-3">
            <option value="usage">Utilização</option>
            <option value="vehicles">Veículos</option>
            <option value="drivers">Motoristas</option>
            <option value="maintenance">Manutenções</option>
          </select>
        </label>
        <label className="text-sm font-medium">De<input name="from" type="date" className="mt-1 h-10 rounded-md border px-3" /></label>
        <label className="text-sm font-medium">Até<input name="to" type="date" className="mt-1 h-10 rounded-md border px-3" /></label>
        <label className="text-sm font-medium">Formato
          <select name="format" className="mt-1 h-10 rounded-md border px-3"><option value="csv">CSV</option><option value="xlsx">XLSX</option></select>
        </label>
        <Button className="mt-6">Exportar</Button>
      </form>
    </div>
  );
}
