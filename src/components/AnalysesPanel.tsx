"use client";

import React, { useState } from "react";
import { ReportingPanel } from "./ReportingPanel";
import { NaturalLanguageQueryPanel } from "./NaturalLanguageQueryPanel";

export function AnalysesPanel() {
  const [subTab, setSubTab] = useState<"reporting" | "ask">("ask");

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Analyses et questions"
        className="flex items-center gap-1.5 bg-slate-200/70 p-1 rounded-2xl w-fit"
      >
        <button
          role="tab"
          aria-selected={subTab === "ask"}
          onClick={() => setSubTab("ask")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            subTab === "ask" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600 hover:text-slate-950"
          }`}
        >
          Poser une question
        </button>
        <button
          role="tab"
          aria-selected={subTab === "reporting"}
          onClick={() => setSubTab("reporting")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            subTab === "reporting" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600 hover:text-slate-950"
          }`}
        >
          Tableaux de bord
        </button>
      </div>

      {subTab === "ask" ? <NaturalLanguageQueryPanel /> : <ReportingPanel />}
    </div>
  );
}
