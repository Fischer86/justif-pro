import { BankTransaction, JustifDocument, NaturalLanguageQueryResult } from "./types";
import { normalizeSupplier } from "./extraction-engine";

/**
 * Translates a French natural-language question into a read-only structured query
 * and computes the answer strictly from stored records (never from LLM memory).
 */
export function executeNaturalLanguageQuery(
  question: string,
  documents: JustifDocument[],
  bankTransactions: BankTransaction[]
): NaturalLanguageQueryResult {
  const q = question.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // 1. Missing receipts question
  if (q.includes("manqu") || q.includes("sans justificatif") || q.includes("justif")) {
    const missingTxs = bankTransactions.filter((t) => t.status === "missing_receipt");
    const totalMissing = missingTxs.reduce((s, t) => s + t.amount, 0);
    return {
      question,
      intent: "Liste des débits bancaires sans justificatif associé",
      structuredQuery: {
        table: "bank_transactions",
        filters: { status: "missing_receipt", direction: "debit" },
        aggregation: "SUM(amount), COUNT(*)",
        readOnly: true,
      },
      sqlPreview:
        "SELECT date, label, amount FROM bank_transactions WHERE status = 'missing_receipt' AND direction = 'debit' ORDER BY date DESC;",
      matchedRows: missingTxs.map((t) => ({
        id: t.id,
        date: t.date,
        supplier: t.supplierHint || t.label,
        chantier: "Non affecté",
        category: "Pièce manquante",
        ht: +(t.amount / 1.2).toFixed(2),
        tva: +(t.amount - t.amount / 1.2).toFixed(2),
        ttc: t.amount,
        status: "missing_receipt",
      })),
      calculationSteps: [
        ...missingTxs.map((t) => `${t.date} · ${t.label} : ${t.amount.toFixed(2)} €`),
        `Total sans justificatif : ${missingTxs.length} opérations = ${totalMissing.toFixed(2)} € TTC`,
      ],
      answerSummary: `${missingTxs.length} pièce(s) manquante(s) détectée(s) sur le relevé bancaire pour un total de ${totalMissing.toFixed(
        2
      )} € TTC.`,
    };
  }

  // Filter validated pro expenses (default for financial questions)
  let scopeDocs = documents.filter(
    (d) =>
      d.status === "valide" &&
      d.validated &&
      d.validated.scope === "pro" &&
      d.type !== "facture_vente"
  );

  const filters: Record<string, string> = {
    status: "valide",
    scope: "pro",
    exclude_type: "facture_vente",
  };

  // Supplier filter
  const knownSuppliers = ["point", "cedeo", "total", "wurth", "leroy", "rexel", "kiloutou"];
  const matchedSupplier = knownSuppliers.find((s) => q.includes(s));
  if (matchedSupplier) {
    filters.supplier_like = matchedSupplier;
    scopeDocs = scopeDocs.filter((d) =>
      normalizeSupplier(d.validated!.supplier).includes(matchedSupplier)
    );
  }

  // Chantier filter
  if (q.includes("martin")) {
    filters.chantier_like = "martin";
    scopeDocs = scopeDocs.filter((d) =>
      d.validated!.chantier.toLowerCase().includes("martin")
    );
  } else if (q.includes("bernard")) {
    filters.chantier_like = "bernard";
    scopeDocs = scopeDocs.filter((d) =>
      d.validated!.chantier.toLowerCase().includes("bernard")
    );
  }

  // Month filter
  const monthMap: Array<{ key: string; prefix: string; label: string }> = [
    { key: "novembre", prefix: "2026-11", label: "novembre 2026" },
    { key: "octobre", prefix: "2026-10", label: "octobre 2026" },
    { key: "septembre", prefix: "2026-09", label: "septembre 2026" },
  ];
  const matchedMonth = monthMap.find((m) => q.includes(m.key));
  if (matchedMonth) {
    filters.date_month = matchedMonth.prefix;
    scopeDocs = scopeDocs.filter((d) => d.validated!.date.startsWith(matchedMonth.prefix));
  }

  const totalHt = scopeDocs.reduce((s, d) => s + d.validated!.ht, 0);
  const totalTva = scopeDocs.reduce((s, d) => s + d.validated!.tva, 0);
  const totalTtc = scopeDocs.reduce((s, d) => s + d.validated!.ttc, 0);

  const isTvaQuestion = q.includes("tva");
  const isHtQuestion = q.includes("ht");

  const whereClauses = Object.entries(filters)
    .map(([k, v]) => `${k} = '${v}'`)
    .join(" AND ");

  const steps = scopeDocs.map(
    (d) =>
      `${d.validated!.date} · ${d.validated!.supplier} (${d.validated!.chantier}) : HT ${d.validated!.ht.toFixed(
        2
      )} € + TVA ${d.validated!.tva.toFixed(2)} € = ${d.validated!.ttc.toFixed(2)} € TTC`
  );
  steps.push(
    `Somme exacte (${scopeDocs.length} pièce(s) validée(s)) : HT ${totalHt.toFixed(2)} € | TVA ${totalTva.toFixed(
      2
    )} € | TTC ${totalTtc.toFixed(2)} €`
  );

  const primaryValue = isTvaQuestion
    ? `${totalTva.toFixed(2)} € de TVA déductible`
    : isHtQuestion
    ? `${totalHt.toFixed(2)} € HT`
    : `${totalTtc.toFixed(2)} € TTC (${totalHt.toFixed(2)} € HT)`;

  return {
    question,
    intent: isTvaQuestion
      ? "Calcul exact de la TVA déductible sur pièces validées"
      : "Agrégation des dépenses professionnelles validées",
    structuredQuery: {
      table: "documents_valides",
      filters,
      aggregation: "SUM(ht), SUM(tva), SUM(ttc), COUNT(*)",
      readOnly: true,
    },
    sqlPreview: `SELECT date, supplier, chantier, ht, tva, ttc FROM documents_valides WHERE ${whereClauses};`,
    matchedRows: scopeDocs.map((d) => ({
      id: d.id,
      date: d.validated!.date,
      supplier: d.validated!.supplier,
      chantier: d.validated!.chantier,
      category: d.validated!.category,
      ht: d.validated!.ht,
      tva: d.validated!.tva,
      ttc: d.validated!.ttc,
      status: d.status,
    })),
    calculationSteps: steps,
    answerSummary:
      scopeDocs.length === 0
        ? "Aucune pièce validée ne correspond à ces critères."
        : `${primaryValue} sur ${scopeDocs.length} pièce(s) validée(s).`,
  };
}
