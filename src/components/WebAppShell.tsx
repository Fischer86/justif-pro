"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CloudOff,
  Home,
  Inbox,
  Landmark,
  Play,
  RotateCcw,
  User,
  Wifi,
  X,
} from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";
import { HomeHubPanel } from "./HomeHubPanel";
import { InboxQueuePanel } from "./InboxQueuePanel";
import { CapturePanel } from "./CapturePanel";
import { VoiceExpensePanel } from "./VoiceExpensePanel";
import { BankReconciliationPanel } from "./BankReconciliationPanel";
import { ExportPanel } from "./ExportPanel";
import { AnalysesPanel } from "./AnalysesPanel";
import { AccountantPortalPanel } from "./AccountantPortalPanel";
import { WalkthroughTarget, WalkthroughTour } from "./WalkthroughTour";

type TabId = "accueil" | "pieces" | "banque" | "analyses";
type QuickSheet = null | "capture" | "voice" | "export";

interface NavItem {
  id: TabId;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

function AppNavTabs({
  items,
  activeTab,
  onSelect,
  variant,
}: {
  items: NavItem[];
  activeTab: TabId;
  onSelect: (id: TabId) => void;
  variant: "mobile" | "desktop";
}) {
  if (variant === "mobile") {
    return (
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] flex items-center justify-around pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] px-2"
      >
        {items.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold active:scale-[0.96] transition-[color,transform] min-w-[60px] ${
                active ? "text-[#0052FF]" : "text-neutral-600 hover:text-[#111214]"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`absolute top-0 right-2 px-1.5 rounded-full text-[11px] font-bold tabular-nums ${
                    item.id === "banque" ? "bg-rose-600 text-white" : "bg-[#111214] text-white"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Navigation principale"
      className="hidden md:flex items-center gap-1 bg-neutral-200/70 p-1 rounded-full"
    >
      {items.map((item) => {
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5 active:scale-[0.96] transition-[background-color,color,transform] ${
              active ? "bg-white text-[#111214] shadow-sm" : "text-neutral-600 hover:text-[#111214]"
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold tabular-nums ${
                  item.id === "banque" ? "bg-rose-600 text-white" : "bg-[#111214] text-white"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export function WebAppShell() {
  const {
    roleView,
    setRoleView,
    documents,
    bankTransactions,
    isOffline,
    setIsOffline,
    toastMessage,
    resetDemo,
  } = useDemoStore();

  const [activeTab, setActiveTab] = useState<TabId>("accueil");
  const [quickSheet, setQuickSheet] = useState<QuickSheet>(null);
  const [tourOpen, setTourOpen] = useState(false);

  // Support deep links like /app?tab=pieces or /app?sheet=capture
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      const sheet = params.get("sheet");
      if (tab === "accueil" || tab === "pieces" || tab === "banque" || tab === "analyses") {
        setActiveTab(tab);
      }
      if (sheet === "capture" || sheet === "voice" || sheet === "export") {
        setQuickSheet(sheet);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQuickSheet(null);
        setTourOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pendingCount = documents.filter((d) => d.status === "a_traiter").length;
  const missingBankCount = bankTransactions.filter((t) => t.status === "missing_receipt").length;

  const navItems: NavItem[] = [
    { id: "accueil", label: "Accueil", icon: <Home className="w-4 h-4" /> },
    { id: "pieces", label: "Pièces", icon: <Inbox className="w-4 h-4" />, badge: pendingCount },
    { id: "banque", label: "Banque", icon: <Landmark className="w-4 h-4" />, badge: missingBankCount },
    { id: "analyses", label: "Analyses", icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const handleJumpFromTour = (target: WalkthroughTarget) => {
    setRoleView("artisan");
    if (target === "capture" || target === "voice" || target === "export") {
      setActiveTab("accueil");
      setQuickSheet(target);
      return;
    }
    setQuickSheet(null);
    setActiveTab(target);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#f3f5f8] pb-24 md:pb-8">
      {/* Adaptive App Header (Mobile PWA + Desktop Web) */}
      <header className="sticky top-0 z-30 bg-[#f3f5f8]/90 backdrop-blur-md border-b border-[#E5E7EB] pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              aria-label="Retour au site vitrine"
              className="rounded-full bg-white border border-[#E5E7EB] hover:bg-neutral-100 text-[#111214] p-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#111214] text-white font-black flex items-center justify-center text-xs">
                J
              </div>
              <span className="font-bold text-sm sm:text-base tracking-tight text-[#111214]">
                JustifPro
              </span>
            </div>
          </div>

          {roleView === "artisan" && (
            <AppNavTabs
              items={navItems}
              activeTab={activeTab}
              onSelect={setActiveTab}
              variant="desktop"
            />
          )}

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setTourOpen(true)}
              className="rounded-full bg-[#111214] hover:bg-neutral-800 active:scale-[0.96] text-white px-3 py-2 text-xs font-bold flex items-center gap-1.5 transition-[background-color,transform]"
            >
              <Play className="w-3 h-3 fill-white" />
              <span className="hidden sm:inline">Guide</span>
            </button>

            <button
              onClick={() => setIsOffline(!isOffline)}
              aria-label={isOffline ? "Passer en ligne" : "Simuler hors ligne"}
              title={isOffline ? "Mode hors ligne actif (IndexedDB)" : "Simuler coupure réseau"}
              className={`rounded-full px-2.5 py-2 text-xs font-semibold flex items-center gap-1 transition-colors ${
                isOffline
                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                  : "bg-white border border-[#E5E7EB] text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              {isOffline ? (
                <CloudOff className="w-3.5 h-3.5" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              )}
            </button>

            <button
              onClick={() => setRoleView(roleView === "artisan" ? "accountant" : "artisan")}
              className="rounded-full bg-white border border-[#E5E7EB] hover:bg-neutral-100 text-[#111214] px-3 py-2 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Basculer vue Artisan / Cabinet Comptable"
            >
              {roleView === "artisan" ? (
                <User className="w-3.5 h-3.5" />
              ) : (
                <Building2 className="w-3.5 h-3.5 text-[#0052FF]" />
              )}
              <span className="hidden sm:inline">
                {roleView === "artisan" ? "Artisan" : "Cabinet"}
              </span>
            </button>

            <button
              onClick={resetDemo}
              aria-label="Réinitialiser la démo"
              title="Réinitialiser la démo"
              className="rounded-full bg-white border border-[#E5E7EB] hover:bg-neutral-100 text-neutral-600 p-2 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main App Viewport */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-5">
        <div key={`${roleView}-${activeTab}`} className="space-y-5 animate-fade-slide-up">
          {roleView === "accountant" ? (
            <AccountantPortalPanel />
          ) : (
            <>
              {activeTab === "accueil" && (
                <HomeHubPanel
                  onOpenCapture={() => setQuickSheet("capture")}
                  onOpenVoice={() => setQuickSheet("voice")}
                  onOpenExport={() => setQuickSheet("export")}
                  onGoToTab={setActiveTab}
                />
              )}
              {activeTab === "pieces" && <InboxQueuePanel />}
              {activeTab === "banque" && <BankReconciliationPanel />}
              {activeTab === "analyses" && <AnalysesPanel />}
            </>
          )}
        </div>
      </main>

      {/* Real Mobile PWA Bottom Tab Bar */}
      {roleView === "artisan" && (
        <AppNavTabs
          items={navItems}
          activeTab={activeTab}
          onSelect={setActiveTab}
          variant="mobile"
        />
      )}

      {/* Quick Action Sheet */}
      {quickSheet && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-[#f3f5f8] rounded-t-3xl sm:rounded-3xl max-w-4xl w-full max-h-[90dvh] overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl animate-sheet-up">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                {quickSheet === "capture"
                  ? "Capture en 5 secondes"
                  : quickSheet === "voice"
                  ? "Dictée vocale"
                  : "Export comptable"}
              </span>
              <button
                onClick={() => setQuickSheet(null)}
                aria-label="Fermer"
                className="rounded-full bg-white border border-[#E5E7EB] p-2 text-neutral-600 hover:text-[#111214]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {quickSheet === "capture" && <CapturePanel />}
            {quickSheet === "voice" && <VoiceExpensePanel />}
            {quickSheet === "export" && <ExportPanel />}
          </div>
        </div>
      )}

      <WalkthroughTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onJumpToFeature={handleJumpFromTour}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-6 left-1/2 z-50 bg-[#111214] text-white px-5 py-3 rounded-full shadow-lg text-xs font-semibold max-w-md text-center animate-toast-pop"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
