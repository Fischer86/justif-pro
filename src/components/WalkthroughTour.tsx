"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Download,
  Inbox,
  Landmark,
  Mic,
  Sparkles,
  X,
} from "lucide-react";

export type WalkthroughTarget =
  | "capture"
  | "pieces"
  | "voice"
  | "banque"
  | "export";

interface WalkthroughTourProps {
  open: boolean;
  onClose: () => void;
  onJumpToFeature: (target: WalkthroughTarget) => void;
}

const STEPS: Array<{
  id: WalkthroughTarget;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
}> = [
  {
    id: "capture",
    badge: "1 / 5 • Capture 5s",
    title: "Photographiez, même sans réseau",
    subtitle:
      "Prenez un ticket en 5 secondes ou transférez un mail. L'app redresse l'image, génère le PDF et garde vos captures hors ligne dans IndexedDB.",
    ctaLabel: "Tester la capture",
  },
  {
    id: "pieces",
    badge: "2 / 5 • Pile à traiter",
    title: "L'IA propose, vous confirmez",
    subtitle:
      "Chaque pièce est déjà extraite en arrière-plan. Doublons et écarts de TVA sont signalés, jamais corrigés en silence. L'original reste intact.",
    ctaLabel: "Ouvrir la pile",
  },
  {
    id: "voice",
    badge: "3 / 5 • Dictée vocale",
    title: "« 85 € de joints chez Point P »",
    subtitle:
      "Pas de ticket ? Dictez à la voix en sortant du comptoir. L'app structure la dépense et la crée en statut « sans justificatif » après confirmation.",
    ctaLabel: "Essayer la dictée",
  },
  {
    id: "banque",
    badge: "4 / 5 • Pièce manquante",
    title: "Zéro oubli avant le comptable",
    subtitle:
      "Importez votre relevé bancaire : l'app repère immédiatement « 134 € payés chez Rexel, aucun justificatif » avant que votre cabinet ne le réclame.",
    ctaLabel: "Voir la banque",
  },
  {
    id: "export",
    badge: "5 / 5 • Export & Questions IA",
    title: "Un clic pour votre comptable",
    subtitle:
      "Exportez Excel/CSV + ZIP de PDF renommés par période, ou posez une question en français : le calcul est exécuté en lecture seule sur vos pièces validées.",
    ctaLabel: "Tester l'export",
  },
];

export function WalkthroughTour({ open, onClose, onJumpToFeature }: WalkthroughTourProps) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
      if (e.key === "ArrowLeft") setStepIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const step = STEPS[stepIdx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Visite guidée de JustifPro"
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-[2rem] max-w-md w-full overflow-hidden shadow-2xl border border-slate-200/80 animate-fade-slide-up">
        {/* Progress bar */}
        <div className="px-6 pt-5 flex items-center justify-between gap-3">
          <div className="flex-1 flex gap-1.5">
            {STEPS.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setStepIdx(idx)}
                aria-label={`Aller à l'étape ${idx + 1}`}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  idx <= stepIdx ? "bg-slate-950" : "bg-slate-200"
                }`}
              />
            ))}
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer la visite guidée"
            className="rounded-full p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Animated Visual Stage */}
        <div className="px-6 pt-5">
          <div
            key={step.id}
            className="h-44 rounded-3xl bg-slate-950 text-white p-5 flex flex-col items-center justify-center relative overflow-hidden animate-fade-slide-up"
          >
            {step.id === "capture" && (
              <div className="relative w-32 h-32 rounded-2xl border-2 border-dashed border-amber-400/70 bg-white/5 flex flex-col items-center justify-center">
                <div className="absolute inset-x-2 top-0 h-0.5 bg-amber-400 shadow-[0_0_12px_#fbbf24] animate-scan-laser" />
                <Camera className="w-8 h-8 text-amber-400 mb-1.5" />
                <span className="text-[11px] font-mono text-slate-300">ticket_pointp.jpg</span>
                <span className="text-[11px] text-emerald-400 mt-1">PDF + Hors-ligne OK</span>
              </div>
            )}

            {step.id === "pieces" && (
              <div className="w-full max-w-xs space-y-2">
                <div className="rounded-2xl bg-white text-slate-950 p-3 flex items-center justify-between shadow-lg">
                  <div className="flex items-center gap-2.5">
                    <Inbox className="w-4 h-4 text-slate-700" />
                    <div>
                      <p className="text-xs font-bold">Point.P Matériaux</p>
                      <p className="text-[11px] text-slate-600">Confiance 97% • Pro</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold tabular-nums">142,80 €</span>
                </div>
                <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 px-3 py-1.5 text-[11px] text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>Doublon probable signalé (jamais masqué)</span>
                </div>
              </div>
            )}

            {step.id === "voice" && (
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-1.5 h-10">
                  {[0, 1, 2, 3, 4, 5, 6].map((b) => (
                    <div
                      key={b}
                      style={{ animationDelay: `${b * 0.11}s` }}
                      className="w-1.5 h-9 rounded-full bg-amber-400 animate-wave-bar"
                    />
                  ))}
                </div>
                <div className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-slate-100 flex items-center gap-2">
                  <Mic className="w-3.5 h-3.5 text-amber-400" />
                  « 85 € de joints chez Point P »
                </div>
              </div>
            )}

            {step.id === "banque" && (
              <div className="w-full max-w-xs space-y-2">
                <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Landmark className="w-4 h-4 text-rose-400" />
                    <div>
                      <p className="text-xs font-bold text-white">CB REXEL FRANCE</p>
                      <p className="text-[11px] text-rose-300">Aucun justificatif trouvé</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-rose-300 tabular-nums">-134,00 €</span>
                </div>
                <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-2.5 flex items-center justify-between">
                  <span className="text-[11px] text-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    CÉDÉO PRO SANITAIRE
                  </span>
                  <span className="text-[11px] font-bold text-emerald-300 tabular-nums">504,00 €</span>
                </div>
              </div>
            )}

            {step.id === "export" && (
              <div className="flex flex-col items-center gap-2.5 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Download className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold font-mono text-emerald-300">
                    export-comptable-2026-11.xlsx
                  </p>
                  <p className="text-[11px] font-mono text-slate-400">
                    + pieces-justificatives.zip (PDF renommés)
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Text Content */}
        <div className="p-6 space-y-4">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-blue-600">
              <Sparkles className="w-3 h-3" />
              {step.badge}
            </span>
            <h3 className="text-xl font-bold text-slate-950 mt-1">{step.title}</h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{step.subtitle}</p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={stepIdx === 0}
              className="rounded-full px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-30 flex items-center gap-1 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Précédent
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onJumpToFeature(step.id);
                  onClose();
                }}
                className="rounded-full bg-slate-100 hover:bg-slate-200 text-slate-900 px-4 py-2 text-xs font-semibold transition"
              >
                {step.ctaLabel}
              </button>

              {stepIdx < STEPS.length - 1 ? (
                <button
                  onClick={() => setStepIdx((i) => i + 1)}
                  className="rounded-full bg-slate-950 hover:bg-slate-800 text-white px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  Suivant
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  onClick={onClose}
                  className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-bold transition"
                >
                  Terminer
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
