"use client";

import React, { useRef } from "react";
import { AlertCircle, CheckCircle2, FileSpreadsheet, Landmark, Mail, Mic, Upload } from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";
import { parseBankCsv } from "@/lib/bank-reconciliation";

export function BankReconciliationPanel() {
  const {
    org,
    bankTransactions,
    documents,
    importBankTransactions,
    ignoreBankTransaction,
    simulateInboundEmail,
    createVoiceExpense,
  } = useDemoStore();
  const csvRef = useRef<HTMLInputElement>(null);

  const missing = bankTransactions.filter((t) => t.status === "missing_receipt");
  const matched = bankTransactions.filter((t) => t.status === "matched");
  const missingTotal = missing.reduce((s, t) => s + t.amount, 0);

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseBankCsv(text, org.id);
    if (parsed.length > 0) {
      importBankTransactions(parsed);
    }
    if (csvRef.current) csvRef.current.value = "";
  };

  const loadSampleCsv = () => {
    const sample = [
      "Date;Libelle;Montant",
      "2026-11-23;CB RICHARDSON PLOMBERIE;-189.40",
      "2026-11-25;CB POINT P MATERIAUX;-142.80",
    ].join("\n");
    const parsed = parseBankCsv(sample, org.id);
    importBankTransactions(parsed);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Landmark className="w-5 h-5 text-amber-600" />
            Pièces manquantes — Rapprochement bancaire (V1.2)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            L&apos;app croise vos relevés bancaires avec vos justificatifs pour signaler les
            dépenses sans pièce avant que votre comptable ne les réclame.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={csvRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvUpload}
            className="hidden"
          />
          <button
            onClick={() => csvRef.current?.click()}
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            Importer relevé CSV
          </button>
          <button
            onClick={loadSampleCsv}
            className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-amber-400" />
            Simuler import relevé CSV
          </button>
        </div>
      </div>

      {/* Missing Receipts Alert List */}
      <div className="bg-white rounded-2xl border border-rose-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-rose-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            {missing.length} pièce(s) manquante(s) détectée(s) — {missingTotal.toFixed(2)} € à justifier
          </h3>
        </div>

        {missing.length === 0 ? (
          <p className="text-xs text-emerald-700 font-medium">
            Tous les débits bancaires sont rapprochés avec un justificatif !
          </p>
        ) : (
          <div className="space-y-3">
            {missing.map((tx) => (
              <div
                key={tx.id}
                className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded">
                      {tx.date}
                    </span>
                    <span className="font-bold text-sm text-slate-900">{tx.label}</span>
                  </div>
                  <p className="text-xs text-rose-800 mt-1">
                    <strong>{tx.amount.toFixed(2)} € payés</strong> le {tx.date} ({tx.supplierHint}),{" "}
                    <strong>aucun justificatif</strong> trouvé.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {Math.abs(tx.amount - 134) < 0.01 && (
                    <button
                      onClick={() => simulateInboundEmail()}
                      className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Récupérer mail Rexel (134 €)
                    </button>
                  )}
                  <button
                    onClick={() =>
                      createVoiceExpense(`${tx.amount} € chez ${tx.supplierHint}`, {
                        supplier: tx.supplierHint || tx.label,
                        ttc: tx.amount,
                        ht: +(tx.amount / 1.2).toFixed(2),
                        tva: +(tx.amount - tx.amount / 1.2).toFixed(2),
                        date: tx.date,
                        chantier: "À affecter",
                        category: "Matériaux & Fournitures",
                        scope: "pro",
                      })
                    }
                    className="rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    Déclarer sans justificatif
                  </button>
                  <button
                    onClick={() => ignoreBankTransaction(tx.id)}
                    className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 px-2.5 py-1.5 text-xs"
                  >
                    Ignorer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Matched Transactions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Opérations rapprochées ({matched.length})
        </h3>
        <div className="divide-y divide-slate-100">
          {matched.map((tx) => {
            const doc = documents.find((d) => d.id === tx.matchedDocumentId);
            return (
              <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono text-slate-500 mr-2">{tx.date}</span>
                  <span className="font-semibold text-slate-900">{tx.label}</span>
                  {doc && (
                    <span className="ml-2 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      Lié à #{doc.id} ({doc.original.fileName})
                    </span>
                  )}
                </div>
                <span className="font-mono font-bold text-slate-900">{tx.amount.toFixed(2)} €</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
