import * as XLSX from "xlsx";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import { JustifDocument } from "./types";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function sanitizeFilenamePart(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
}

export function getExportableDocuments(docs: JustifDocument[], periodPrefix?: string): JustifDocument[] {
  return docs.filter((d) => {
    if (d.status !== "valide" && d.status !== "sans_justificatif") return false;
    if (!d.validated) return false;
    if (periodPrefix && !d.validated.date.startsWith(periodPrefix)) return false;
    return true;
  });
}

export function exportAccountingCsv(docs: JustifDocument[], periodLabel = "toutes-periodes"): void {
  const rows = docs.map((d) => {
    const v = d.validated!;
    return [
      v.date,
      d.type,
      d.status,
      v.invoiceNumber,
      v.supplier,
      v.category,
      v.scope.toUpperCase(),
      v.chantier,
      v.ht.toFixed(2).replace(".", ","),
      v.tva.toFixed(2).replace(".", ","),
      v.ttc.toFixed(2).replace(".", ","),
      `${v.tvaRate}%`,
      d.original.fileName,
    ];
  });

  const header = [
    "Date",
    "Type",
    "Statut",
    "N° Pièce",
    "Fournisseur / Client",
    "Catégorie",
    "Périmètre",
    "Chantier",
    "Montant HT",
    "TVA",
    "Montant TTC",
    "Taux TVA",
    "Fichier original",
  ];

  const csvContent =
    "\uFEFF" +
    [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
      .join("\n");

  triggerDownload(
    new Blob([csvContent], { type: "text/csv;charset=utf-8;" }),
    `export-comptable-${periodLabel}.csv`
  );
}

export function exportAccountingXlsx(docs: JustifDocument[], periodLabel = "toutes-periodes"): void {
  const rows = docs.map((d) => {
    const v = d.validated!;
    return {
      Date: v.date,
      Type: d.type,
      Statut: d.status,
      "N° Pièce": v.invoiceNumber,
      "Fournisseur / Client": v.supplier,
      Catégorie: v.category,
      Périmètre: v.scope.toUpperCase(),
      Chantier: v.chantier,
      "Montant HT (€)": v.ht,
      "TVA (€)": v.tva,
      "Montant TTC (€)": v.ttc,
      "Taux TVA (%)": v.tvaRate,
      "Fichier Original": d.original.fileName,
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "Écritures Validées");
  const arrayBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  triggerDownload(
    new Blob([arrayBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `export-comptable-${periodLabel}.xlsx`
  );
}

export async function exportRenamedPdfsZip(
  docs: JustifDocument[],
  periodLabel = "toutes-periodes"
): Promise<number> {
  const zip = new JSZip();

  for (const d of docs) {
    const v = d.validated!;
    const periodFolder = v.date.slice(0, 7); // YYYY-MM
    const cleanSupplier = sanitizeFilenamePart(v.supplier);
    const pdfName = `${v.date}_${cleanSupplier}_${v.ttc.toFixed(2)}EUR_${v.invoiceNumber}.pdf`;

    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    pdf.setFontSize(14);
    pdf.text(`JUSTIFPRO - PIÈCE COMPTABLE (${v.scope.toUpperCase()})`, 15, 18);
    pdf.setFontSize(10);
    pdf.text(`Fournisseur : ${v.supplier}`, 15, 28);
    pdf.text(`Date : ${v.date}   |   N° Pièce : ${v.invoiceNumber}`, 15, 34);
    pdf.text(`Catégorie : ${v.category}   |   Chantier : ${v.chantier}`, 15, 40);
    pdf.text(
      `HT : ${v.ht.toFixed(2)} EUR   |   TVA (${v.tvaRate}%) : ${v.tva.toFixed(
        2
      )} EUR   |   TTC : ${v.ttc.toFixed(2)} EUR`,
      15,
      46
    );
    pdf.text(`Original : ${d.original.fileName} (SHA-256: ${d.original.sha256.slice(0, 16)}...)`, 15, 52);

    if (d.original.previewDataUrl.startsWith("data:image/jpeg") || d.original.previewDataUrl.startsWith("data:image/png")) {
      try {
        pdf.addImage(d.original.previewDataUrl, "JPEG", 15, 62, 120, 150);
      } catch {
        // Fallback if image format differs
      }
    }

    const pdfBytes = pdf.output("arraybuffer");
    zip.folder(periodFolder)?.file(pdfName, pdfBytes);
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  triggerDownload(zipBlob, `pieces-justificatives-${periodLabel}.zip`);
  return docs.length;
}
