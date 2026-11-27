"use client";

import React, { useMemo } from "react";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Download,
  Landmark,
  Mic,
  Search,
} from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";

interface HomeHubPanelProps {
  onOpenCapture: () => void;
  onOpenVoice: () => void;
  onOpenExport: () => void;
  onGoToTab: (tab: "accueil" | "pieces" | "banque" | "analyses") => void;
}

function getSupplierMonogram(name: string): string {
  const words = name.replace(/[^a-zA-ZÀ-ÿ0-9\s]/g, " ").trim().split(/\s+/);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function HomeHubPanel({
  onOpenCapture,
  onOpenVoice,
  onOpenExport,
  onGoToTab,
}: HomeHubPanelProps) {
  const { org, documents, bankTransactions, offlineQueue } = useDemoStore();

  const stats = useMemo(() => {
    const active = documents.filter((d) => d.status !== "rejete");
    const pending = active.filter((d) => d.status === "a_traiter");
    const validatedPro = active.filter(
      (d) =>
        d.status === "valide" &&
        d.validated &&
        d.validated.scope === "pro" &&
        d.type !== "facture_vente"
    );
    const totalMonthTtc = validatedPro.reduce((s, d) => s + d.validated!.ttc, 0);
    const totalTva = validatedPro.reduce((s, d) => s + d.validated!.tva, 0);
    const missingBank = bankTransactions.filter((t) => t.status === "missing_receipt");
    const missingTotal = missingBank.reduce((s, t) => s + t.amount, 0);

    return {
      pendingCount: pending.length,
      totalMonthTtc,
      totalTva,
      missingCount: missingBank.length,
      missingTotal,
      recentDocs: active.slice(0, 5),
    };
  }, [documents, bankTransactions]);

  return (
    <div className="space-y-5">
      {/* Revolut-style Dark Hero Balance Card */}
      <section className="bg-[#111214] text-white rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-neutral-400">
              Dépenses pro validées • {org.name}
            </p>
            <div className="flex items-baseline gap-3 mt-1.5">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums">
                {stats.totalMonthTtc.toLocaleString("fr-FR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                €
              </span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 tabular-nums">
                TVA {stats.totalTva.toFixed(2)} €
              </span>
            </div>
          </div>

          <div className="text-xs text-neutral-400">
            Mail dédié :{" "}
            <span className="font-mono text-neutral-200">{org.dedicatedInboxEmail}</span>
          </div>
        </div>

        {/* 4 Action Buttons */}
        <div className="grid grid-cols-4 gap-3 sm:gap-5 mt-7 max-w-md">
          <QuickActionButton
            icon={<Camera className="w-5 h-5" />}
            label="Photo 5s"
            primary
            onClick={onOpenCapture}
          />
          <QuickActionButton
            icon={<Mic className="w-5 h-5" />}
            label="Dictée"
            onClick={onOpenVoice}
          />
          <QuickActionButton
            icon={<Download className="w-5 h-5" />}
            label="Exporter"
            onClick={onOpenExport}
          />
          <QuickActionButton
            icon={<Search className="w-5 h-5" />}
            label="Chiffres"
            onClick={() => onGoToTab("analyses")}
          />
        </div>
      </section>

      {/* Actionable Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          onClick={() => onGoToTab("pieces")}
          className="text-left bg-white hover:bg-neutral-50 active:scale-[0.99] transition-[background-color,transform] rounded-2xl border border-[#e5e7eb] p-4 flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111214]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#111214] text-white flex items-center justify-center font-bold text-base tabular-nums shrink-0">
              {stats.pendingCount}
            </div>
            <div>
              <p className="font-bold text-sm text-[#111214]">À vérifier</p>
              <p className="text-xs text-neutral-600 mt-0.5">
                {stats.pendingCount > 0
                  ? `${stats.pendingCount} pièce(s) prête(s) à confirmer`
                  : "Tout est à jour"}
                {offlineQueue.length > 0 ? ` • ${offlineQueue.length} hors ligne` : ""}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-neutral-500 shrink-0" />
        </button>

        <button
          onClick={() => onGoToTab("banque")}
          className="text-left bg-white hover:bg-neutral-50 active:scale-[0.99] transition-[background-color,transform] rounded-2xl border border-[#e5e7eb] p-4 flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111214]"
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                stats.missingCount > 0
                  ? "bg-rose-100 text-rose-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {stats.missingCount > 0 ? (
                <AlertCircle className="w-5 h-5" />
              ) : (
                <Landmark className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="font-bold text-sm text-[#111214]">
                {stats.missingCount > 0
                  ? `${stats.missingCount} pièce(s) manquante(s)`
                  : "Banque rapprochée"}
              </p>
              <p className="text-xs text-neutral-600 mt-0.5 tabular-nums">
                {stats.missingCount > 0
                  ? `${stats.missingTotal.toFixed(2)} € payés sans justificatif`
                  : "Toutes les opérations ont leur pièce"}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-neutral-500 shrink-0" />
        </button>
      </div>

      {/* Recent Activity Feed with Supplier Monograms */}
      <section className="bg-white rounded-3xl border border-[#e5e7eb] p-5 sm:p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#111214]">Activité récente</h2>
          <button
            onClick={() => onGoToTab("pieces")}
            className="text-xs font-semibold text-[#0052FF] hover:underline"
          >
            Tout voir
          </button>
        </div>

        <div className="divide-y divide-[#eef0f4]">
          {stats.recentDocs.map((doc) => {
            const supplier =
              doc.validated?.supplier ?? doc.extraction?.supplier.value ?? doc.original.fileName;
            const date = doc.validated?.date ?? doc.extraction?.date.value ?? "";
            const ttc = doc.validated?.ttc ?? doc.extraction?.ttc.value ?? 0;
            const isValidated = doc.status === "valide";

            return (
              <div
                key={doc.id}
                onClick={() => onGoToTab("pieces")}
                className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#f3f5f8]/60 -mx-2 px-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isValidated
                        ? "bg-emerald-100 text-emerald-800"
                        : doc.anomalies.length > 0
                        ? "bg-rose-100 text-rose-800"
                        : "bg-[#f3f5f8] text-[#111214]"
                    }`}
                  >
                    {getSupplierMonogram(supplier)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111214] truncate">{supplier}</p>
                    <p className="text-xs text-neutral-600">
                      {date} •{" "}
                      {doc.status === "a_traiter"
                        ? "À vérifier"
                        : doc.status === "valide"
                        ? "Validée"
                        : doc.status === "sans_justificatif"
                        ? "Sans justificatif"
                        : doc.status === "illisible"
                        ? "Illisible"
                        : "En attente"}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-[#111214] tabular-nums shrink-0">
                  {ttc.toFixed(2)} €
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function QuickActionButton({
  icon,
  label,
  primary,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  primary?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 group focus-visible:outline-none"
    >
      <div
        className={`w-12 h-12 sm:w-13 sm:h-13 rounded-full flex items-center justify-center transition-[background-color,transform] group-active:scale-[0.96] group-focus-visible:ring-2 group-focus-visible:ring-white ${
          primary
            ? "bg-[#0052FF] text-white hover:bg-[#0045D8]"
            : "bg-white/12 text-white hover:bg-white/20"
        }`}
      >
        {icon}
      </div>
      <span className="text-xs font-semibold text-neutral-300 group-hover:text-white">
        {label}
      </span>
    </button>
  );
}
