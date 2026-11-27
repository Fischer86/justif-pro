"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  FileCheck2,
  PauseCircle,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";
import { ExpenseCategory, ExpenseScope, JustifDocument } from "@/lib/types";

const CATEGORIES: ExpenseCategory[] = [
  "Matériaux & Fournitures",
  "Outillage & Équipement",
  "Carburant & Déplacements",
  "Location Matériel",
  "Sous-traitance",
  "Repas & Frais",
  "Assurances & Frais Généraux",
  "Ventes & Encaissements",
  "Personnel (Non déductible)",
];

const STATUS_TABS: Array<{ id: JustifDocument["status"] | "all"; label: string }> = [
  { id: "a_traiter", label: "À traiter" },
  { id: "mis_de_cote", label: "De côté" },
  { id: "illisible", label: "Illisibles" },
  { id: "valide", label: "Validées" },
  { id: "sans_justificatif", label: "Sans justif" },
  { id: "all", label: "Toutes" },
];

export function InboxQueuePanel() {
  const {
    documents,
    validateDocument,
    parkDocument,
    rejectDocument,
    reextractWithSonnet,
    markSalesInvoicePaid,
  } = useDemoStore();

  const [filterStatus, setFilterStatus] = useState<JustifDocument["status"] | "all">("a_traiter");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    if (filterStatus === "all") return documents.filter((d) => d.status !== "rejete");
    return documents.filter((d) => d.status === filterStatus);
  }, [documents, filterStatus]);

  const activeDoc = useMemo(() => {
    return filteredDocs.find((d) => d.id === selectedId) ?? filteredDocs[0] ?? null;
  }, [filteredDocs, selectedId]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: 0 };
    for (const d of documents) {
      if (d.status !== "rejete") map.all++;
      map[d.status] = (map[d.status] ?? 0) + 1;
    }
    return map;
  }, [documents]);

  return (
    <div className="space-y-4">
      {/* Revolut-style Segmented Control */}
      <div
        role="tablist"
        aria-label="Filtrer les pièces par statut"
        className="flex flex-wrap items-center gap-1.5 bg-slate-200/70 p-1 rounded-2xl w-fit"
      >
        {STATUS_TABS.map((tab) => {
          const count = counts[tab.id] ?? 0;
          const active = filterStatus === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              onClick={() => {
                setFilterStatus(tab.id);
                setSelectedId(null);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition flex items-center gap-1.5 min-h-[36px] ${
                active
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <span>{tab.label}</span>
              {count > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] tabular-nums ${
                    active ? "bg-slate-950 text-white" : "bg-slate-300/70 text-slate-700"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {filteredDocs.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <FileCheck2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <p className="font-bold text-slate-950">Aucune pièce ici</p>
          <p className="text-xs text-slate-500 mt-1">
            Tout est propre dans cet onglet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left queue list */}
          <div className="lg:col-span-4 space-y-2">
            {filteredDocs.map((doc) => {
              const supplier =
                doc.validated?.supplier ?? doc.extraction?.supplier.value ?? doc.original.fileName;
              const ttc = doc.validated?.ttc ?? doc.extraction?.ttc.value ?? 0;
              const date = doc.validated?.date ?? doc.extraction?.date.value ?? "";
              const isSelected = activeDoc?.id === doc.id;

              return (
                <button
                  key={doc.id}
                  onClick={() => setSelectedId(doc.id)}
                  className={`w-full text-left rounded-2xl border p-4 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                    isSelected
                      ? "border-slate-950 bg-white shadow-sm ring-1 ring-slate-950"
                      : "border-slate-200/80 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-950 truncate">{supplier}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{date}</p>
                    </div>
                    <span className="font-bold text-sm text-slate-950 tabular-nums shrink-0">
                      {ttc.toFixed(2)} €
                    </span>
                  </div>

                  {(doc.anomalies.length > 0 || (doc.type === "facture_vente" && doc.validated)) && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {doc.anomalies.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold bg-rose-50 text-rose-700">
                          <AlertTriangle className="w-3 h-3" />
                          {doc.anomalies.length} alerte(s)
                        </span>
                      )}
                      {doc.type === "facture_vente" && doc.validated && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            doc.validated.paymentStatus === "payee"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {doc.validated.paymentStatus === "payee"
                            ? "Payée"
                            : `Échéance ${doc.validated.dueDate}`}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right detail & validation workspace */}
          {activeDoc && (
            <DocumentValidationCard
              key={activeDoc.id}
              doc={activeDoc}
              onValidate={(data) => validateDocument(activeDoc.id, data)}
              onPark={() => parkDocument(activeDoc.id)}
              onReject={() => rejectDocument(activeDoc.id)}
              onReextract={() => reextractWithSonnet(activeDoc.id)}
              onToggleSalesPaid={() => markSalesInvoicePaid(activeDoc.id)}
            />
          )}
        </div>
      )}
    </div>
  );
}

function DocumentValidationCard({
  doc,
  onValidate,
  onPark,
  onReject,
  onReextract,
  onToggleSalesPaid,
}: {
  doc: JustifDocument;
  onValidate: (data: {
    supplier: string;
    date: string;
    ht: number;
    tva: number;
    ttc: number;
    tvaRate: number;
    category: ExpenseCategory;
    scope: ExpenseScope;
    chantier: string;
    invoiceNumber: string;
    notes?: string;
  }) => void;
  onPark: () => void;
  onReject: () => void;
  onReextract: () => void;
  onToggleSalesPaid: () => void;
}) {
  const src = doc.validated ?? {
    supplier: doc.extraction?.supplier.value ?? "",
    date: doc.extraction?.date.value ?? new Date().toISOString().slice(0, 10),
    ht: doc.extraction?.ht.value ?? 0,
    tva: doc.extraction?.tva.value ?? 0,
    ttc: doc.extraction?.ttc.value ?? 0,
    tvaRate: doc.extraction?.tvaRate.value ?? 20,
    category: doc.extraction?.category.value ?? "Matériaux & Fournitures",
    scope: doc.extraction?.scope.value ?? "pro",
    chantier: doc.extraction?.chantier.value ?? "Général",
    invoiceNumber: doc.extraction?.invoiceNumber.value ?? "",
    notes: "",
  };

  const [supplier, setSupplier] = useState(src.supplier);
  const [date, setDate] = useState(src.date);
  const [ht, setHt] = useState(src.ht);
  const [tva, setTva] = useState(src.tva);
  const [ttc, setTtc] = useState(src.ttc);
  const [tvaRate, setTvaRate] = useState(src.tvaRate);
  const [category, setCategory] = useState<ExpenseCategory>(src.category);
  const [scope, setScope] = useState<ExpenseScope>(src.scope);
  const [chantier, setChantier] = useState(src.chantier);
  const [invoiceNumber, setInvoiceNumber] = useState(src.invoiceNumber);
  const [showTechDetails, setShowTechDetails] = useState(false);

  const liveTvaMismatch = Math.abs(ht + tva - ttc) > 0.05;

  return (
    <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-slate-950 truncate">{supplier || doc.original.fileName}</h3>
          <p className="text-xs text-slate-500">
            {doc.validated ? "Donnée validée" : "Proposition IA à confirmer"}
          </p>
        </div>
        <span className="text-xl font-bold text-slate-950 tabular-nums shrink-0">
          {ttc.toFixed(2)} €
        </span>
      </div>

      {/* Anomalies */}
      {(doc.anomalies.length > 0 || liveTvaMismatch) && (
        <div className="space-y-2">
          {doc.anomalies.map((a, i) => (
            <div
              key={i}
              className={`rounded-2xl p-3.5 text-xs flex items-start gap-2.5 ${
                a.severity === "error"
                  ? "bg-rose-50 text-rose-900"
                  : "bg-amber-50 text-amber-900"
              }`}
            >
              <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="font-medium leading-relaxed">{a.message}</p>
            </div>
          ))}
          {liveTvaMismatch && doc.anomalies.every((a) => a.code !== "tva_mismatch") && (
            <div className="rounded-2xl p-3.5 text-xs bg-rose-50 text-rose-900 flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 shrink-0" />
              <span>HT ({ht.toFixed(2)}) + TVA ({tva.toFixed(2)}) ≠ TTC ({ttc.toFixed(2)}).</span>
            </div>
          )}
        </div>
      )}

      {/* Clean Side-by-side */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-5">
          <div className="rounded-2xl bg-slate-100 p-2.5 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={doc.original.previewDataUrl}
              alt={doc.original.fileName}
              className="rounded-xl max-h-80 w-full object-contain"
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            Original conservé intact
          </p>
        </div>

        <div className="md:col-span-7 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Fournisseur</label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Chantier</label>
              <input
                type="text"
                value={chantier}
                onChange={(e) => setChantier(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">N° Pièce</label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">HT</label>
              <input
                type="number"
                step="0.01"
                value={ht}
                onChange={(e) => setHt(parseFloat(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">TVA</label>
              <input
                type="number"
                step="0.01"
                value={tva}
                onChange={(e) => setTva(parseFloat(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">TTC</label>
              <input
                type="number"
                step="0.01"
                value={ttc}
                onChange={(e) => setTtc(parseFloat(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Taux</label>
              <select
                value={tvaRate}
                onChange={(e) => setTvaRate(parseFloat(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2 py-2 text-sm"
              >
                <option value={20}>20%</option>
                <option value={10}>10%</option>
                <option value={5.5}>5.5%</option>
                <option value={0}>0%</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Catégorie</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Périmètre</label>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setScope("pro")}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    scope === "pro" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600"
                  }`}
                >
                  Pro
                </button>
                <button
                  type="button"
                  onClick={() => setScope("perso")}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    scope === "perso" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600"
                  }`}
                >
                  Perso
                </button>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <button
              onClick={() =>
                onValidate({
                  supplier,
                  date,
                  ht,
                  tva,
                  ttc,
                  tvaRate,
                  category,
                  scope,
                  chantier,
                  invoiceNumber,
                })
              }
              className="rounded-full bg-slate-950 hover:bg-slate-800 text-white px-5 py-2.5 text-xs font-bold flex items-center gap-1.5 transition min-h-[40px]"
            >
              <Check className="w-4 h-4" />
              Valider
            </button>

            {doc.status !== "mis_de_cote" && doc.status !== "valide" && (
              <button
                onClick={onPark}
                className="rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 transition min-h-[40px]"
              >
                <PauseCircle className="w-4 h-4" />
                De côté
              </button>
            )}

            {doc.status === "illisible" && (
              <button
                onClick={onReextract}
                className="rounded-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 transition min-h-[40px]"
              >
                <RefreshCw className="w-4 h-4" />
                Relancer (Sonnet)
              </button>
            )}

            {doc.type === "facture_vente" && doc.validated && (
              <button
                onClick={onToggleSalesPaid}
                className="rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 transition min-h-[40px]"
              >
                <Clock className="w-4 h-4" />
                Basculer Payée
              </button>
            )}

            <button
              onClick={onReject}
              aria-label="Écarter cette pièce"
              className="ml-auto rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-2.5 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Collapsible Technical Details (Anti-bloat!) */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowTechDetails(!showTechDetails)}
              className="text-[11px] font-medium text-slate-400 hover:text-slate-600 flex items-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Détails d&apos;extraction &amp; audit
              {showTechDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            {showTechDetails && (
              <div className="mt-2 text-[11px] text-slate-500 font-mono bg-slate-50 rounded-xl p-3 space-y-1">
                <p>Fichier : {doc.original.fileName}</p>
                <p>SHA-256 : {doc.original.sha256}</p>
                {doc.extraction && (
                  <p>
                    Modèle : {doc.extraction.modelUsed} • Confiance :{" "}
                    {Math.round(doc.extraction.supplier.confidence * 100)}% • Coût :{" "}
                    {doc.extraction.extractionCostEur.toFixed(4)} €
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
