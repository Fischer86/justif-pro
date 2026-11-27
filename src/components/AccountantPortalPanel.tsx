"use client";

import React from "react";
import { AlertCircle, Building2, Download, FileArchive, FileSpreadsheet } from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";
import {
  exportAccountingCsv,
  exportAccountingXlsx,
  exportRenamedPdfsZip,
  getExportableDocuments,
} from "@/lib/export-engine";

export function AccountantPortalPanel() {
  const { org, documents, bankTransactions, showToast } = useDemoStore();
  const exportable = getExportableDocuments(documents);
  const missingReceipts = bankTransactions.filter((t) => t.status === "missing_receipt");

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Portail Cabinet Comptable — Accès Réception Gratuit
          </span>
          <h2 className="text-xl font-bold mt-1 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-400" />
            Dossier client : {org.name}
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            SIRET {org.siret} • Cabinet : {org.accountantFirm}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              exportAccountingXlsx(exportable, "cabinet");
              showToast("Excel téléchargé par le cabinet.");
            }}
            className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel (.xlsx)
          </button>
          <button
            onClick={() => {
              exportAccountingCsv(exportable, "cabinet");
              showToast("CSV téléchargé par le cabinet.");
            }}
            className="rounded-xl bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={async () => {
              const count = await exportRenamedPdfsZip(exportable, "cabinet");
              showToast(`ZIP cabinet (${count} PDF) téléchargé.`);
            }}
            className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
          >
            <FileArchive className="w-4 h-4" />
            ZIP PDF classés
          </button>
        </div>
      </div>

      {missingReceipts.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-900">
            <p className="font-bold">
              {missingReceipts.length} pièce(s) manquante(s) déjà signalée(s) à l&apos;artisan
            </p>
            <p className="mt-0.5">
              Total non justifié sur relevé :{" "}
              {missingReceipts.reduce((s, t) => s + t.amount, 0).toFixed(2)} € (ex.{" "}
              {missingReceipts[0].label}).
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <h3 className="text-sm font-bold text-slate-900 mb-3">
          Pièces validées prêtes à intégrer ({exportable.length})
        </h3>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3">Date</th>
              <th className="py-2 pr-3">Fournisseur</th>
              <th className="py-2 pr-3">Catégorie</th>
              <th className="py-2 pr-3">Périmètre</th>
              <th className="py-2 pr-3 text-right">HT</th>
              <th className="py-2 pr-3 text-right">TVA</th>
              <th className="py-2 text-right">TTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {exportable.map((d) => {
              const v = d.validated!;
              return (
                <tr key={d.id}>
                  <td className="py-2.5 pr-3 font-mono text-slate-600">{v.date}</td>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">{v.supplier}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{v.category}</td>
                  <td className="py-2.5 pr-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold uppercase text-[11px]">
                      {v.scope}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono">{v.ht.toFixed(2)} €</td>
                  <td className="py-2.5 pr-3 text-right font-mono">{v.tva.toFixed(2)} €</td>
                  <td className="py-2.5 text-right font-mono font-bold">{v.ttc.toFixed(2)} €</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
