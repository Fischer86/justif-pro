import { BankTransaction, JustifDocument } from "./types";
import { normalizeSupplier } from "./extraction-engine";

export function reconcileBankTransactions(
  transactions: BankTransaction[],
  documents: JustifDocument[]
): BankTransaction[] {
  const usedDocIds = new Set<string>();

  return transactions.map((tx) => {
    if (tx.status === "ignored") return tx;

    const txDateMs = new Date(tx.date).getTime();
    const normTxLabel = normalizeSupplier(tx.supplierHint || tx.label);

    // Prefer validated documents, then pending documents
    const candidates = documents
      .filter((d) => d.status !== "rejete" && d.status !== "illisible" && !usedDocIds.has(d.id))
      .sort((a, b) => (a.status === "valide" ? -1 : 1) - (b.status === "valide" ? -1 : 1));

    const match = candidates.find((doc) => {
      const ttc = doc.validated?.ttc ?? doc.extraction?.ttc.value ?? 0;
      const docDate = doc.validated?.date ?? doc.extraction?.date.value ?? "";
      const supplier = doc.validated?.supplier ?? doc.extraction?.supplier.value ?? "";
      const amountMatch = Math.abs(ttc - tx.amount) <= 0.05;
      if (!amountMatch) return false;

      const docDateMs = new Date(docDate).getTime();
      const daysDiff = Math.abs(txDateMs - docDateMs) / (1000 * 60 * 60 * 24);
      const normSupplier = normalizeSupplier(supplier);
      const supplierMatch =
        normSupplier.length > 2 &&
        (normTxLabel.includes(normSupplier.slice(0, 4)) || normSupplier.includes(normTxLabel.slice(0, 4)));

      return daysDiff <= 10 || supplierMatch;
    });

    if (match) {
      usedDocIds.add(match.id);
      return {
        ...tx,
        matchedDocumentId: match.id,
        status: "matched",
      };
    }

    return {
      ...tx,
      matchedDocumentId: undefined,
      status: "missing_receipt",
    };
  });
}

export function parseBankCsv(csvText: string, orgId: string): BankTransaction[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: BankTransaction[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && /date/i.test(line)) continue;
    const sep = line.includes(";") ? ";" : ",";
    const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
    if (cols.length < 3) continue;

    const rawDate = cols[0];
    const date = /^\d{2}\/\d{2}\/\d{4}$/.test(rawDate)
      ? `${rawDate.slice(6, 10)}-${rawDate.slice(3, 5)}-${rawDate.slice(0, 2)}`
      : rawDate.slice(0, 10);
    const label = cols[1];
    const rawAmount = parseFloat(cols[2].replace(",", ".").replace(/[^\d.-]/g, ""));
    if (!Number.isFinite(rawAmount) || rawAmount === 0) continue;

    results.push({
      id: `tx_csv_${Date.now()}_${i}`,
      orgId,
      date,
      label,
      supplierHint: label.replace(/^CB\s+|^VIR\s+|^PRLV\s+/i, "").split(/\s+\d/)[0].trim(),
      amount: Math.abs(rawAmount),
      direction: rawAmount < 0 || !cols[2].startsWith("+") ? "debit" : "credit",
      status: "missing_receipt",
    });
  }
  return results;
}
