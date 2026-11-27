"use client";

import React, { useMemo } from "react";
import { AlertTriangle, BarChart3, Cpu, PieChart, Receipt } from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";

export function ReportingPanel() {
  const { documents } = useDemoStore();

  const stats = useMemo(() => {
    const activeDocs = documents.filter((d) => d.status !== "rejete");
    const untreated = activeDocs.filter(
      (d) => d.status === "a_traiter" || d.status === "mis_de_cote" || d.status === "illisible"
    );
    const validatedProExpenses = activeDocs.filter(
      (d) => d.status === "valide" && d.validated && d.validated.scope === "pro" && d.type !== "facture_vente"
    );
    const salesInvoices = activeDocs.filter((d) => d.type === "facture_vente" && d.validated);

    const totalTtc = validatedProExpenses.reduce((s, d) => s + d.validated!.ttc, 0);
    const totalHt = validatedProExpenses.reduce((s, d) => s + d.validated!.ht, 0);
    const totalTva = validatedProExpenses.reduce((s, d) => s + d.validated!.tva, 0);

    const byMonth = new Map<string, number>();
    const byCategory = new Map<string, number>();
    const bySupplier = new Map<string, number>();
    const byChantier = new Map<string, number>();

    for (const d of validatedProExpenses) {
      const v = d.validated!;
      const m = v.date.slice(0, 7);
      byMonth.set(m, (byMonth.get(m) ?? 0) + v.ttc);
      byCategory.set(v.category, (byCategory.get(v.category) ?? 0) + v.ttc);
      bySupplier.set(v.supplier, (bySupplier.get(v.supplier) ?? 0) + v.ttc);
      byChantier.set(v.chantier, (byChantier.get(v.chantier) ?? 0) + v.ttc);
    }

    const aiDocs = activeDocs.filter((d) => d.extraction);
    const totalAiCost = aiDocs.reduce((s, d) => s + (d.extraction?.extractionCostEur ?? 0), 0);
    const avgAiCost = aiDocs.length > 0 ? totalAiCost / aiDocs.length : 0;

    return {
      totalDocs: activeDocs.length,
      untreatedCount: untreated.length,
      untreatedPct: activeDocs.length > 0 ? Math.round((untreated.length / activeDocs.length) * 100) : 0,
      validatedCount: validatedProExpenses.length,
      totalTtc,
      totalHt,
      totalTva,
      byMonth: Array.from(byMonth.entries()).sort((a, b) => b[0].localeCompare(a[0])),
      byCategory: Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]),
      bySupplier: Array.from(bySupplier.entries()).sort((a, b) => b[1] - a[1]),
      byChantier: Array.from(byChantier.entries()).sort((a, b) => b[1] - a[1]),
      salesInvoices,
      totalAiCost,
      avgAiCost,
    };
  }, [documents]);

  return (
    <div className="space-y-6">
      {/* Untreated Warning Banner */}
      <div
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          stats.untreatedCount > 0
            ? "bg-amber-50 border-amber-200 text-amber-950"
            : "bg-emerald-50 border-emerald-200 text-emerald-950"
        }`}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
          <div className="text-xs">
            <p className="font-bold text-sm">
              Reporting calculé sur les données validées uniquement ({stats.validatedCount} dépenses pro)
            </p>
            <p className="mt-0.5">
              Part de pièces non traitées :{" "}
              <strong>
                {stats.untreatedCount} / {stats.totalDocs} ({stats.untreatedPct}%)
              </strong>{" "}
              — ces pièces en attente sont exclues des totaux pour garantir la fiabilité comptable.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Dépenses Pro Validées (TTC)" value={`${stats.totalTtc.toFixed(2)} €`} />
        <KpiCard label="Total HT" value={`${stats.totalHt.toFixed(2)} €`} />
        <KpiCard label="TVA Déductible" value={`${stats.totalTva.toFixed(2)} €`} accent="emerald" />
        <KpiCard
          label="Coût IA moyen / pièce"
          value={`${stats.avgAiCost.toFixed(4)} €`}
          sub={`Total : ${stats.totalAiCost.toFixed(4)} € (marge SaaS saine)`}
          icon={<Cpu className="w-4 h-4 text-purple-600" />}
        />
      </div>

      {/* Breakdown Grids */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <BreakdownCard title="Par mois" icon={<BarChart3 className="w-4 h-4 text-amber-600" />} items={stats.byMonth} total={stats.totalTtc} />
        <BreakdownCard title="Par catégorie" icon={<PieChart className="w-4 h-4 text-amber-600" />} items={stats.byCategory} total={stats.totalTtc} />
        <BreakdownCard title="Par fournisseur" icon={<Receipt className="w-4 h-4 text-amber-600" />} items={stats.bySupplier} total={stats.totalTtc} />
        <BreakdownCard title="Par chantier" icon={<BarChart3 className="w-4 h-4 text-amber-600" />} items={stats.byChantier} total={stats.totalTtc} />
      </div>

      {/* Sales Invoices V1.1 */}
      {stats.salesInvoices.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Factures de vente importées (V1.1 — suivi échéances)
          </h3>
          <div className="divide-y divide-slate-100">
            {stats.salesInvoices.map((inv) => (
              <div key={inv.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{inv.validated!.supplier}</span>
                  <span className="text-slate-500 ml-2">
                    ({inv.validated!.invoiceNumber}) • Échéance : {inv.validated!.dueDate ?? "—"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      inv.validated!.paymentStatus === "payee"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {inv.validated!.paymentStatus === "payee" ? "Payée" : "Non payée"}
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {inv.validated!.ttc.toFixed(2)} €
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  accent,
  icon,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: "emerald";
  icon?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>{label}</span>
        {icon}
      </div>
      <p
        className={`text-2xl font-bold font-mono mt-1.5 ${
          accent === "emerald" ? "text-emerald-700" : "text-slate-900"
        }`}
      >
        {value}
      </p>
      {sub && <p className="text-[11px] text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

function BreakdownCard({
  title,
  icon,
  items,
  total,
}: {
  title: string;
  icon: React.ReactNode;
  items: Array<[string, number]>;
  total: number;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
        {icon}
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400">Aucune donnée validée.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map(([label, amount]) => {
            const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
            return (
              <div key={label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-800 truncate">{label}</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {amount.toFixed(2)} € ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
