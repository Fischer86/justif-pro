"use client";

import React from "react";
import { Check, X } from "lucide-react";

export function LandingPricingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  const plans = [
    {
      name: "Solo",
      price: "12 € HT",
      desc: "Artisan indépendant, limite mensuelle de pièces",
      features: ["Capture photo 5s + scan PDF", "Pile « à traiter » hors ligne", "Export Excel/CSV + ZIP"],
    },
    {
      name: "Pro",
      price: "24 € HT",
      highlight: true,
      desc: "Artisan actif : voix, banque, reporting",
      features: [
        "Illimité raisonnable",
        "Dictée vocale sans justificatif",
        "Rapprochement bancaire (pièce manquante)",
        "Questions en langage naturel & Reporting",
      ],
    },
    {
      name: "Équipe",
      price: "49 € HT",
      desc: "Chef + salariés (0 à 5 salariés)",
      features: ["Multi-utilisateurs & droits (V2)", "Affectation par chantier", "Accès cabinet gratuit"],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
              Essai gratuit 14 jours sans carte bancaire
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Photographiez. On classe, on vérifie, votre comptable reçoit tout.
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Conçu pour les artisans du bâtiment et services de terrain (0 à 5 salariés). Aucun
              logiciel comptable à remplacer.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`rounded-2xl border p-5 flex flex-col justify-between ${
                p.highlight
                  ? "border-amber-500 bg-amber-50/40 ring-2 ring-amber-200"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base text-slate-900">{p.name}</h3>
                  {p.highlight && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500 text-slate-950">
                      Recommandé
                    </span>
                  )}
                </div>
                <p className="text-2xl font-bold text-slate-900 mt-2">
                  {p.price} <span className="text-xs font-normal text-slate-500">/ mois</span>
                </p>
                <p className="text-xs text-slate-600 mt-1">{p.desc}</p>
                <ul className="mt-4 space-y-2">
                  {p.features.map((f) => (
                    <li key={f} className="text-xs text-slate-700 flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={onClose}
                className={`mt-5 w-full rounded-xl py-2 text-xs font-bold transition ${
                  p.highlight
                    ? "bg-slate-900 text-white hover:bg-slate-800"
                    : "bg-slate-100 text-slate-900 hover:bg-slate-200"
                }`}
              >
                Tester en mode démo
              </button>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-[11px] text-slate-600 space-y-1">
          <p>
            <strong>Cabinet comptable :</strong> accès gratuit en réception (export Excel/CSV + ZIP
            de PDF renommés).
          </p>
          <p>
            <strong>Conformité &amp; RGPD :</strong> hébergement UE, aucune utilisation de vos
            documents pour l&apos;entraînement d&apos;IA, export intégral à tout moment.
          </p>
        </div>
      </div>
    </div>
  );
}
