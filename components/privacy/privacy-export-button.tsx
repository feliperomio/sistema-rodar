"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrivacyExportButton() {
  return (
    <Button type="button" variant="outline" onClick={() => { window.location.href = "/api/privacy"; }}>
      <Download className="mr-2 h-4 w-4" />
      Exportar dados da empresa
    </Button>
  );
}
