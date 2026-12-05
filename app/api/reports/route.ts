import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { auditLog } from "@/lib/audit";
import { getReportRows, toCsv } from "@/lib/reports";
import { requireApiTenant } from "@/lib/tenant";

export async function GET(request: Request) {
  const ctx = await requireApiTenant();
  const url = new URL(request.url);
  const type = url.searchParams.get("type") ?? "usage";
  const format = url.searchParams.get("format") ?? "csv";
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const rows = await getReportRows(ctx.companyId, type, from ? new Date(from) : undefined, to ? new Date(to) : undefined);
  await auditLog({ companyId: ctx.companyId, userId: ctx.userId, action: "report.export", entity: type });
  if (format === "xlsx") {
    const sheet = XLSX.utils.json_to_sheet(JSON.parse(JSON.stringify(rows)));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Relatorio");
    const buffer = XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${type}.xlsx"`
      }
    });
  }
  return new Response(toCsv(rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${type}.csv"` }
  });
}
