"use client";

import React, { useMemo, useState } from "react";
import { Download, FileArchive, FileSpreadsheet, Send, Shield } from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";
import {
  exportAccountingCsv,
  exportAccountingXlsx,
  exportRenamedPdfsZip,
  getExportableDocuments,
} from "@/lib/export-engine";

export function ExportPanel() {
  const { documents, org, showToast } = useDemoStore();
  const [period, setPeriod] = useState<string>("all");
  const [zipping, setZipping] = useState(false);

  const periodPrefix = period === "all" ? undefined : period;
  const exportDocs = useMemo(
    () => getExportableDocuments(documents, periodPrefix),
    [documents, periodPrefix]
  );

  const handleZip = async () => {
    setZipping(true);
    try {
      const count = await exportRenamedPdfsZip(exportDocs, period === "all" ? "complet" : period);
      showToast(`ZIP généré avec ${count} PDF renommé(s) et classé(s) par période.`);
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Download className="w-5 h-5 text-amber-600" />
              Export comptable en un clic
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Exclusivement sur les pièces validées (et sans justificatif confirmées). Les PDF sont
              automatiquement renommés et rangés par dossier mensuel.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-600">Période :</label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
            >
              <option value="all">Toutes les périodes ({getExportableDocuments(documents).length})</option>
              <option value="2026-11">Novembre 2026</option>
              <option value="2026-10">Octobre 2026</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <button
            onClick={() => {
              exportAccountingXlsx(exportDocs, period);
              showToast("Fichier Excel (.xlsx) téléchargé.");
            }}
            disabled={exportDocs.length === 0}
            className="rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 p-4 text-left transition"
          >
            <FileSpreadsheet className="w-6 h-6 text-emerald-700 mb-2" />
            <p className="font-bold text-sm text-slate-900">Export Excel (.xlsx)</p>
            <p className="text-xs text-slate-600 mt-1">
              {exportDocs.length} écriture(s) avec HT, TVA, TTC, chantier et catégorie.
            </p>
          </button>

          <button
            onClick={() => {
              exportAccountingCsv(exportDocs, period);
              showToast("Fichier CSV (UTF-8 ;) téléchargé.");
            }}
            disabled={exportDocs.length === 0}
            className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 p-4 text-left transition"
          >
            <Download className="w-6 h-6 text-slate-700 mb-2" />
            <p className="font-bold text-sm text-slate-900">Export CSV (Comptabilité)</p>
            <p className="text-xs text-slate-600 mt-1">
              Format compatible Sage, Cegid, Pennylane, ACD.
            </p>
          </button>

          <button
            onClick={handleZip}
            disabled={exportDocs.length === 0 || zipping}
            className="rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white p-4 text-left transition"
          >
            <FileArchive className="w-6 h-6 text-amber-400 mb-2" />
            <p className="font-bold text-sm">{zipping ? "Génération..." : "ZIP de PDF renommés"}</p>
            <p className="text-xs text-slate-300 mt-1">
              Dossiers <code className="font-mono">YYYY-MM/YYYY-MM-DD_Fournisseur_TTC.pdf</code>
            </p>
          </button>
        </div>

        <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-blue-900">
            <p className="font-bold">Prescripteur : {org.accountantFirm}</p>
            <p className="mt-0.5">
              Accès cabinet gratuit en réception ({org.accountantEmail}) — aucun abonnement requis
              pour votre comptable.
            </p>
          </div>
          <button
            onClick={() =>
              showToast(`Notification envoyée à ${org.accountantFirm} (${exportDocs.length} pièces prêtes).`)
            }
            className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Notifier le cabinet
          </button>
        </div>
      </div>

      {/* Sortie sans friction / RGPD */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-600">
            <p className="font-bold text-slate-900">Sortie sans friction &amp; RGPD (Hébergement UE)</p>
            <p className="mt-0.5">
              Vos documents ne sont jamais utilisés pour entraîner des modèles d&apos;IA. Export
              intégral (originaux + métadonnées) disponible à tout moment.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
