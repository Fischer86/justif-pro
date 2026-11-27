"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Play } from "lucide-react";
import { WebsiteLanding } from "./WebsiteLanding";
import { WalkthroughTarget, WalkthroughTour } from "./WalkthroughTour";

export function SitePageShell() {
  const router = useRouter();
  const [tourOpen, setTourOpen] = useState(false);

  const handleJumpFromTour = (target: WalkthroughTarget) => {
    if (target === "capture" || target === "voice" || target === "export") {
      router.push(`/app?sheet=${target}`);
      return;
    }
    router.push(`/app?tab=${target}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f3f5f8]">
      <header className="sticky top-0 z-30 bg-[#f3f5f8]/90 backdrop-blur-md border-b border-[#E5E7EB] pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111214] rounded-xl"
          >
            <div className="w-8 h-8 rounded-xl bg-[#111214] text-white font-black flex items-center justify-center text-sm">
              J
            </div>
            <span className="font-bold text-base tracking-tight text-[#111214]">JustifPro</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTourOpen(true)}
              className="rounded-full bg-white hover:bg-neutral-100 active:scale-[0.96] border border-[#E5E7EB] text-[#111214] px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 transition-[background-color,transform] min-h-[40px]"
            >
              <Play className="w-3 h-3 fill-[#111214]" />
              <span>Visite guidée</span>
            </button>

            <Link
              href="/app"
              className="rounded-full bg-[#0052FF] hover:bg-[#0045D8] active:scale-[0.96] text-white px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-[background-color,transform] min-h-[40px]"
            >
              <span>Ouvrir l&apos;app</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <WebsiteLanding
          onLaunchMobileApp={() => router.push("/app")}
          onLaunchDesktopApp={() => router.push("/app")}
          onStartTour={() => setTourOpen(true)}
        />
      </main>

      <WalkthroughTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onJumpToFeature={handleJumpFromTour}
      />
    </div>
  );
}
