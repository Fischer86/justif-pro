"use client";

import React, { useState } from "react";
import { Check, Mic, MicOff, Sparkles, Volume2 } from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";
import { parseVoiceTranscript } from "@/lib/extraction-engine";
import { ExpenseCategory, ExpenseScope } from "@/lib/types";

const PRESET_PHRASES = [
  "85 € de joints chez Point P ce matin pour le chantier Martin",
  "62 € de gazole chez Total hier pour le chantier Bernard",
  "48 € de visserie chez Leroy Merlin ce matin",
];

export function VoiceExpensePanel() {
  const { createVoiceExpense } = useDemoStore();
  const [transcript, setTranscript] = useState(PRESET_PHRASES[0]);
  const [listening, setListening] = useState(false);

  const initialParsed = parseVoiceTranscript(transcript);
  const [supplier, setSupplier] = useState(initialParsed.supplier);
  const [ttc, setTtc] = useState(initialParsed.ttc);
  const [ht, setHt] = useState(initialParsed.ht);
  const [tva, setTva] = useState(initialParsed.tva);
  const [date, setDate] = useState(initialParsed.date);
  const [chantier, setChantier] = useState(initialParsed.chantier);
  const [category, setCategory] = useState<ExpenseCategory>(initialParsed.category);
  const [scope, setScope] = useState<ExpenseScope>(initialParsed.scope);

  const applyTranscript = (text: string) => {
    setTranscript(text);
    const p = parseVoiceTranscript(text);
    setSupplier(p.supplier);
    setTtc(p.ttc);
    setHt(p.ht);
    setTva(p.tva);
    setDate(p.date);
    setChantier(p.chantier);
    setCategory(p.category);
    setScope(p.scope);
  };

  const startWebSpeech = () => {
    type SpeechWindow = Window & {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
    };
    const w = window as SpeechWindow;
    const SpeechRec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SpeechRec) {
      applyTranscript(PRESET_PHRASES[0]);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "fr-FR";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (event) => {
      const text = event.results[0][0].transcript;
      applyTranscript(text);
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    createVoiceExpense(transcript, {
      supplier,
      ttc,
      ht,
      tva,
      date,
      chantier,
      category,
      scope,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Mic className="w-5 h-5 text-amber-600" />
            Dictée vocale (V1.1)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Dictez une dépense en sortant du comptoir. L&apos;IA structure le texte et crée une
            dépense « sans justificatif » après votre confirmation.
          </p>
        </div>

        <button
          type="button"
          onClick={startWebSpeech}
          className={`w-full rounded-xl py-4 px-4 font-semibold text-sm flex items-center justify-center gap-2 transition ${
            listening
              ? "bg-rose-600 text-white animate-pulse"
              : "bg-slate-900 hover:bg-slate-800 text-white"
          }`}
        >
          {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-amber-400" />}
          {listening ? "Écoute en cours..." : "Parler au micro (Web Speech FR)"}
        </button>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Transcription / Texte dicté
          </label>
          <textarea
            rows={3}
            value={transcript}
            onChange={(e) => applyTranscript(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Exemples rapides à tester
          </p>
          {PRESET_PHRASES.map((phrase, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => applyTranscript(phrase)}
              className="w-full text-left rounded-lg border border-slate-200 bg-slate-50 hover:bg-amber-50 px-3 py-2 text-xs text-slate-700 flex items-center gap-2 transition"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>« {phrase} »</span>
            </button>
          ))}
        </div>
      </div>

      {/* Confirmation Screen */}
      <form
        onSubmit={handleConfirm}
        className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Écran de confirmation obligatoire
            </h3>
            <p className="text-xs text-slate-500">
              Statut créé : <strong className="text-amber-700">sans_justificatif</strong>
            </p>
          </div>
          <span className="text-xs font-mono bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full font-semibold">
            {ttc.toFixed(2)} € TTC
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Fournisseur</label>
            <input
              type="text"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Chantier</label>
            <input
              type="text"
              value={chantier}
              onChange={(e) => setChantier(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Catégorie</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">HT (€)</label>
            <input
              type="number"
              step="0.01"
              value={ht}
              onChange={(e) => setHt(parseFloat(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">TVA (€)</label>
            <input
              type="number"
              step="0.01"
              value={tva}
              onChange={(e) => setTva(parseFloat(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">TTC (€)</label>
            <input
              type="number"
              step="0.01"
              value={ttc}
              onChange={(e) => {
                const next = parseFloat(e.target.value) || 0;
                setTtc(next);
                const nextHt = +(next / 1.2).toFixed(2);
                setHt(nextHt);
                setTva(+(next - nextHt).toFixed(2));
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono font-bold"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScope("pro")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                scope === "pro" ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-700 border-slate-300"
              }`}
            >
              Pro
            </button>
            <button
              type="button"
              onClick={() => setScope("perso")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                scope === "perso" ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-700 border-slate-300"
              }`}
            >
              Perso
            </button>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 text-sm font-bold flex items-center gap-2 transition"
          >
            <Check className="w-4 h-4" />
            Confirmer la dépense vocale
          </button>
        </div>
      </form>
    </div>
  );
}
