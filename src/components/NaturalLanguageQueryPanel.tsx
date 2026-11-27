"use client";

import React, { useState } from "react";
import { Calculator, Code2, MessageSquareText, Send, ShieldCheck } from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";
import { executeNaturalLanguageQuery } from "@/lib/nlq-engine";
import { NaturalLanguageQueryResult } from "@/lib/types";

const SAMPLE_QUESTIONS = [
  "Combien j'ai dépensé chez Point P ?",
  "Total TVA déductible en novembre ?",
  "Dépenses validées sur le chantier Martin ?",
  "Quelles pièces manquent sur le relevé bancaire ?",
];

export function NaturalLanguageQueryPanel() {
  const { documents, bankTransactions } = useDemoStore();
  const [question, setQuestion] = useState(SAMPLE_QUESTIONS[0]);
  const [result, setResult] = useState<NaturalLanguageQueryResult>(() =>
    executeNaturalLanguageQuery(SAMPLE_QUESTIONS[0], documents, bankTransactions)
  );

  const handleAsk = (qText: string) => {
    setQuestion(qText);
    setResult(executeNaturalLanguageQuery(qText, documents, bankTransactions));
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <MessageSquareText className="w-5 h-5 text-amber-600" />
            Questions en langage naturel (calcul exact en lecture seule)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            L&apos;IA traduit votre question en requête structurée ; l&apos;application l&apos;exécute
            en lecture seule sur les données validées et affiche le détail du calcul.{" "}
            <strong>L&apos;IA ne calcule jamais de mémoire.</strong>
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(question);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ex : Combien j'ai dépensé chez Point P en novembre ?"
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 text-sm font-semibold flex items-center gap-2"
          >
            <Send className="w-4 h-4 text-amber-400" />
            Exécuter
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => handleAsk(q)}
              className="rounded-full border border-slate-200 bg-slate-50 hover:bg-amber-50 px-3 py-1 text-xs font-medium text-slate-700 transition"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Result card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {result.intent} (Read-Only)
            </p>
            <p className="text-xl font-bold text-slate-900 mt-1">{result.answerSummary}</p>
          </div>
        </div>

        {/* Structured Query Preview */}
        <div className="rounded-xl bg-slate-900 text-slate-100 p-3.5 text-xs font-mono space-y-1.5">
          <div className="flex items-center gap-1.5 text-amber-400 font-sans font-semibold text-[11px]">
            <Code2 className="w-3.5 h-3.5" />
            Requête structurée générée (lecture seule)
          </div>
          <p className="text-slate-300 break-all">{result.sqlPreview}</p>
        </div>

        {/* Calculation Steps */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
            <Calculator className="w-4 h-4 text-amber-600" />
            Détail du calcul ligne par ligne
          </div>
          {result.calculationSteps.map((step, i) => (
            <p
              key={i}
              className={`text-xs font-mono ${
                i === result.calculationSteps.length - 1
                  ? "font-bold text-slate-900 pt-1.5 border-t border-slate-200"
                  : "text-slate-600"
              }`}
            >
              {step}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
