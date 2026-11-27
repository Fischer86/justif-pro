"use client";

import React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  Download,
  Landmark,
  Mic,
  Play,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

interface WebsiteLandingProps {
  onLaunchMobileApp: () => void;
  onLaunchDesktopApp: () => void;
  onStartTour: () => void;
}

export function WebsiteLanding({
  onLaunchMobileApp,
  onLaunchDesktopApp,
  onStartTour,
}: WebsiteLandingProps) {
  return (
    <div className="space-y-20 pb-16 animate-fade-slide-up">
      {/* Asymmetric Editorial Hero */}
      <section className="pt-6 sm:pt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-7">
          <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-neutral-700">
            <span className="px-2.5 py-1 rounded-full bg-[#111214] text-white">
              BTP &amp; Terrain
            </span>
            <span>0 à 5 salariés • Essai 14 jours sans carte</span>
          </div>

          <h1 className="text-4xl sm:text-[3.4rem] font-extrabold text-[#111214] leading-[1.03]">
            Photographiez. On classe, on vérifie, votre comptable reçoit tout.
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-xl">
            Fini les tickets froissés dans la boîte à gants et la reconstitution du dimanche soir.
            Aucun logiciel comptable à changer : vous validez en 30 secondes, votre cabinet reçoit
            un export propre.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={onLaunchMobileApp}
              className="rounded-full bg-[#0052FF] hover:bg-[#0045D8] active:scale-[0.96] text-white px-6 py-3.5 text-sm font-bold flex items-center gap-2 transition-[background-color,transform] min-h-[44px]"
            >
              <Smartphone className="w-4 h-4" />
              Ouvrir l&apos;app mobile
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onStartTour}
              className="rounded-full bg-white hover:bg-neutral-100 active:scale-[0.96] text-[#111214] border border-[#e5e7eb] px-6 py-3.5 text-sm font-bold flex items-center gap-2 transition-[background-color,transform] min-h-[44px]"
            >
              <Play className="w-4 h-4 fill-[#111214]" />
              Visite guidée (5 étapes)
            </button>

            <button
              onClick={onLaunchDesktopApp}
              className="text-sm font-semibold text-neutral-600 hover:text-[#111214] px-3 py-2 transition-colors min-h-[44px] inline-flex items-center gap-1"
            >
              Version bureau
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Concrete "Ticket -> Écriture" Interactive Preview (non-generic!) */}
        <div className="lg:col-span-5 animate-fade-slide-up" style={{ animationDelay: "90ms" }}>
          <div className="rounded-[2rem] bg-[#111214] text-white p-6 sm:p-7 space-y-6 shadow-xl transition-transform duration-300 hover:-translate-y-1">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span className="font-mono">DUPONT PLOMBERIE</span>
              <span className="text-emerald-400 font-semibold">Synchronisé</span>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-neutral-400">Dépenses validées ce mois</p>
              <p className="text-4xl font-extrabold tabular-nums">1 092,00 €</p>
            </div>

            {/* Clean Divider List */}
            <div className="divide-y divide-white/10 border-t border-white/10">
              <div className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center font-bold text-[11px]">
                    PP
                  </span>
                  <div>
                    <p className="font-semibold text-white">Point.P Matériaux</p>
                    <p className="text-neutral-400">Chantier Martin • TVA 23,80 €</p>
                  </div>
                </div>
                <span className="font-bold tabular-nums">142,80 €</span>
              </div>

              <div className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center font-bold text-[11px]">
                    RX
                  </span>
                  <div>
                    <p className="font-semibold text-rose-300">Rexel France — Pièce manquante</p>
                    <p className="text-neutral-400">Débit CB du 14/11 sans justificatif</p>
                  </div>
                </div>
                <span className="font-bold text-rose-300 tabular-nums">-134,00 €</span>
              </div>
            </div>

            <button
              onClick={onLaunchMobileApp}
              className="w-full rounded-full bg-white text-[#111214] hover:bg-neutral-200 active:scale-[0.96] py-3 text-xs font-bold transition-[background-color,transform] min-h-[44px]"
            >
              Manipuler la démo en direct →
            </button>
          </div>
        </div>
      </section>

      {/* Asymmetric Bento Grid (replaces generic 4-equal-cards AI template) */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111214]">
              Pensé pour le camion, pas pour le bureau
            </h2>
            <p className="text-sm text-neutral-600 mt-1">
              Moins de 2 minutes jusqu&apos;à votre première pièce validée.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Large Left Bento */}
          <div className="md:col-span-7 bg-white rounded-3xl border border-[#e5e7eb] p-7 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0052FF]">
                <Landmark className="w-4 h-4" />
                La fonction clé
              </div>
              <h3 className="text-xl font-bold text-[#111214]">
                « 134 € payés le 14/11 chez Rexel, aucun justificatif »
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed max-w-lg">
                L&apos;app croise vos relevés bancaires avec vos pièces validées et vous alerte dès
                qu&apos;un paiement n&apos;a pas de facture, avant que le comptable ne vous relance.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-neutral-700">
              <span className="px-3 py-1.5 rounded-full bg-[#f3f5f8]">Import CSV bancaire</span>
              <span className="px-3 py-1.5 rounded-full bg-[#f3f5f8]">Rapprochement auto</span>
              <span className="px-3 py-1.5 rounded-full bg-[#f3f5f8]">Alerte immédiate</span>
            </div>
          </div>

          {/* Right Stacked Bento */}
          <div className="md:col-span-5 grid grid-rows-2 gap-4">
            <div className="bg-white rounded-3xl border border-[#e5e7eb] p-6 flex items-start gap-4">
              <Camera className="w-5 h-5 text-[#111214] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-sm text-[#111214]">Capture 5s &amp; file hors ligne</h3>
                <p className="text-sm text-neutral-600 mt-1">
                  Redressement + PDF automatique côté navigateur, stocké en IndexedDB même en sous-sol.
                </p>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#e5e7eb] p-6 flex items-start gap-4">
              <Mic className="w-5 h-5 text-[#111214] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-sm text-[#111214]">Dictée vocale au comptoir</h3>
                <p className="text-sm text-neutral-600 mt-1">
                  « 85 € de joints chez Point P » crée une dépense sans justificatif après confirmation.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Wide Strip */}
        <div className="bg-white rounded-3xl border border-[#e5e7eb] p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <Download className="w-5 h-5 text-[#0052FF] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-base text-[#111214]">
                Export comptable en un clic (Excel / CSV + ZIP de PDF renommés)
              </h3>
              <p className="text-sm text-neutral-600 mt-0.5">
                Votre expert-comptable reçoit un accès gratuit en réception. Aucune saisie manuelle.
              </p>
            </div>
          </div>
          <button
            onClick={onStartTour}
            className="rounded-full bg-[#111214] hover:bg-neutral-800 active:scale-[0.96] text-white px-5 py-3 text-xs font-bold shrink-0 transition-[background-color,transform] min-h-[44px]"
          >
            Voir les 5 étapes
          </button>
        </div>
      </section>

      {/* Pricing */}
      <section className="space-y-6">
        <div className="max-w-xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#111214]">
            Tarifs clairs, en HT, sans engagement
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            14 jours gratuits sans carte bancaire. Portail cabinet comptable 100 % gratuit.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <PricingCard
            name="Solo"
            price="12 €"
            desc="Artisan indépendant"
            features={["Capture 5s + PDF auto", "Pile « à traiter » hors ligne", "Export Excel/CSV + ZIP"]}
            onSelect={onLaunchMobileApp}
          />
          <PricingCard
            name="Pro"
            price="24 €"
            highlight
            desc="Artisan actif (le plus choisi)"
            features={[
              "Illimité raisonnable",
              "Dictée vocale sans justificatif",
              "Rapprochement bancaire (pièce manquante)",
              "Questions chiffrées en lecture seule",
            ]}
            onSelect={onLaunchMobileApp}
          />
          <PricingCard
            name="Équipe"
            price="49 €"
            desc="0 à 5 salariés"
            features={["Multi-utilisateurs & droits", "Suivi par chantier", "Portail cabinet gratuit"]}
            onSelect={onLaunchMobileApp}
          />
        </div>
      </section>

      {/* Footer Trust */}
      <section className="border-t border-[#e5e7eb] pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-600">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            Original jamais modifié • Anomalies signalées, jamais masquées • Hébergement UE (RGPD)
          </span>
        </div>
        <span>Démo interactive — Dupont Plomberie &amp; Chauffage</span>
      </section>
    </div>
  );
}

function PricingCard({
  name,
  price,
  desc,
  features,
  highlight,
  onSelect,
}: {
  name: string;
  price: string;
  desc: string;
  features: string[];
  highlight?: boolean;
  onSelect: () => void;
}) {
  return (
    <div
      className={`rounded-3xl p-6 flex flex-col justify-between bg-white border ${
        highlight ? "border-[#0052FF] ring-1 ring-[#0052FF]" : "border-[#e5e7eb]"
      }`}
    >
      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-[#111214]">{name}</h3>
          {highlight && (
            <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#0052FF] text-white">
              Recommandé
            </span>
          )}
        </div>
        <p className="text-3xl font-extrabold text-[#111214] mt-2 tabular-nums">
          {price} <span className="text-xs font-medium text-neutral-600">HT / mois</span>
        </p>
        <p className="text-xs text-neutral-600 mt-1">{desc}</p>
        <ul className="mt-5 space-y-2.5">
          {features.map((f) => (
            <li key={f} className="text-sm text-neutral-700 flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>
      <button
        onClick={onSelect}
        className={`mt-6 w-full rounded-full py-3 text-xs font-bold active:scale-[0.96] transition-[background-color,transform] min-h-[44px] ${
          highlight
            ? "bg-[#0052FF] hover:bg-[#0045D8] text-white"
            : "bg-[#f3f5f8] hover:bg-[#e5e7eb] text-[#111214]"
        }`}
      >
        Tester en démo
      </button>
    </div>
  );
}
