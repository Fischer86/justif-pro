"use client";

import React, { useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  CloudOff,
  FileCode2,
  Mail,
  RefreshCw,
  Sparkles,
  Upload,
  AlertTriangle,
} from "lucide-react";
import { useDemoStore } from "./DemoStoreProvider";
import { enhanceDocumentScan } from "@/lib/scan-enhancer";
import { createReceiptSvgDataUrl } from "@/lib/demo-data";
import { DocumentType } from "@/lib/types";

export function CapturePanel() {
  const {
    org,
    isOffline,
    offlineQueue,
    captureDocument,
    simulateInboundEmail,
    simulateFacturXUpload,
    syncOfflineQueue,
  } = useDemoStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [docType, setDocType] = useState<DocumentType>("ticket_caisse");
  const [processing, setProcessing] = useState(false);
  const [scanPreview, setScanPreview] = useState<{
    fileName: string;
    originalUrl: string;
    enhancedUrl: string;
    pdfReady: boolean;
  } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessing(true);

    try {
      if (file.name.endsWith(".xml") || file.type === "text/xml" || file.type === "application/xml") {
        const xmlText = await file.text();
        const preview = createReceiptSvgDataUrl({
          supplier: "Factur-X XML Importé",
          date: new Date().toISOString().slice(0, 10),
          invoiceNumber: file.name,
          ht: 0,
          tva: 0,
          ttc: 0,
          items: ["Lecture directe XML Factur-X", file.name],
          style: "facture",
        });
        await captureDocument({
          fileName: file.name,
          mimeType: file.type || "application/xml",
          previewDataUrl: preview,
          type: "factur_x",
          captureChannel: "factur_x",
          rawXml: xmlText,
        });
      } else if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        const dataUrl = await new Promise<string>((resolve) => {
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(file);
        });
        const { enhancedDataUrl, pdfDataUrl } = await enhanceDocumentScan(dataUrl, {
          highContrast: true,
        });
        setScanPreview({
          fileName: file.name,
          originalUrl: dataUrl,
          enhancedUrl: enhancedDataUrl,
          pdfReady: Boolean(pdfDataUrl),
        });
        await captureDocument({
          fileName: file.name,
          mimeType: file.type,
          previewDataUrl: dataUrl, // Keep original untouched!
          type: docType,
          captureChannel: "camera_pwa",
          isEnhancedScan: true,
        });
      } else {
        const preview = createReceiptSvgDataUrl({
          supplier: file.name.replace(/\.[^.]+$/, ""),
          date: new Date().toISOString().slice(0, 10),
          invoiceNumber: "PDF-UPLOAD",
          ht: 110.0,
          tva: 22.0,
          ttc: 132.0,
          items: ["Document PDF importé", file.name],
          style: "facture",
        });
        await captureDocument({
          fileName: file.name,
          mimeType: file.type || "application/pdf",
          previewDataUrl: preview,
          type: docType,
          captureChannel: "upload",
        });
      }
    } finally {
      setProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const simulateQuickPhoto = async (blurry = false) => {
    setProcessing(true);
    try {
      const preview = createReceiptSvgDataUrl({
        supplier: blurry ? "Ticket Froissé" : "Point.P Matériaux",
        date: new Date().toISOString().slice(0, 10),
        invoiceNumber: blurry ? "ILLISIBLE" : `TK-${Math.floor(10000 + Math.random() * 89999)}`,
        ht: 119.0,
        tva: 23.8,
        ttc: 142.8,
        items: blurry
          ? ["Photo prise dans le camion", "Contraste insuffisant"]
          : ["Raccords cuivre 16mm", "Branchement chauffe-eau", "Redressement auto OK"],
        blurry,
        style: "ticket",
      });
      await captureDocument({
        fileName: blurry ? "photo_camion_floue.jpg" : "point_p_capture_5s.jpg",
        mimeType: "image/jpeg",
        previewDataUrl: preview,
        type: docType,
        captureChannel: "camera_pwa",
        isEnhancedScan: !blurry,
        forceBlurry: blurry,
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Camera className="w-5 h-5 text-amber-600" />
              Capture en 5 secondes (PWA + Hors ligne)
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Photographiez un ticket ou importez un PDF/Factur-X. L&apos;original n&apos;est jamais modifié ;
              l&apos;extraction tourne en arrière-plan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-500">Type :</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentType)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800"
            >
              <option value="ticket_caisse">Ticket de caisse</option>
              <option value="facture_fournisseur">Facture fournisseur</option>
              <option value="bon_livraison">Bon de livraison</option>
              <option value="bon_commande">Bon de commande (V1.1)</option>
              <option value="facture_vente">Facture de vente (V1.1)</option>
            </select>
          </div>
        </div>

        {/* Main capture dropzone */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded-xl border-2 border-dashed border-amber-400 bg-amber-50/60 hover:bg-amber-50 transition p-6 flex flex-col items-center justify-center text-center"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.xml"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
              {processing ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
            </div>
            <p className="font-semibold text-slate-900">
              Prendre une photo ou déposer un fichier
            </p>
            <p className="text-xs text-slate-500 mt-1">
              JPG, PNG, PDF ou XML Factur-X • Redressement & PDF auto côté navigateur
            </p>
          </div>

          {/* One-click Demo Simulations */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Actions rapides de démonstration
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => simulateQuickPhoto(false)}
                disabled={processing}
                className="flex items-center gap-2 rounded-lg bg-slate-900 text-white px-3 py-2.5 text-xs font-medium hover:bg-slate-800 transition text-left"
              >
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Simuler photo ticket Point.P</span>
              </button>
              <button
                onClick={() => simulateQuickPhoto(true)}
                disabled={processing}
                className="flex items-center gap-2 rounded-lg bg-white border border-rose-200 text-rose-700 px-3 py-2.5 text-xs font-medium hover:bg-rose-50 transition text-left"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Simuler photo floue (illisible)</span>
              </button>
              <button
                onClick={() => simulateInboundEmail()}
                disabled={processing}
                className="flex items-center gap-2 rounded-lg bg-white border border-slate-300 text-slate-800 px-3 py-2.5 text-xs font-medium hover:bg-slate-100 transition text-left"
              >
                <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Simuler mail Rexel (134 €)</span>
              </button>
              <button
                onClick={() => simulateFacturXUpload()}
                disabled={processing}
                className="flex items-center gap-2 rounded-lg bg-white border border-emerald-300 text-emerald-800 px-3 py-2.5 text-xs font-medium hover:bg-emerald-50 transition text-left"
              >
                <FileCode2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Importer Factur-X (0 € IA)</span>
              </button>
            </div>
            <div className="text-xs text-slate-600 bg-white rounded-lg px-3 py-2 border border-slate-200 flex items-center justify-between gap-2">
              <span className="truncate">
                Adresse e-mail dédiée :{" "}
                <strong className="font-mono text-slate-900">{org.dedicatedInboxEmail}</strong>
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium shrink-0">
                Actif
              </span>
            </div>
          </div>
        </div>

        {/* Client-side scan enhancement preview */}
        {scanPreview && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Redressement & contraste appliqués ({scanPreview.fileName}) — PDF assemblé prêt
              </span>
              <button
                onClick={() => setScanPreview(null)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Fermer
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 max-w-md">
              <div>
                <p className="text-[11px] font-medium text-slate-500 mb-1">Original conservé</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={scanPreview.originalUrl}
                  alt="Original"
                  className="rounded-lg border border-slate-200 max-h-40 object-contain bg-white"
                />
              </div>
              <div>
                <p className="text-[11px] font-medium text-emerald-700 mb-1">Scan redressé (lecture OCR/IA)</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={scanPreview.enhancedUrl}
                  alt="Scan redressé"
                  className="rounded-lg border border-emerald-300 max-h-40 object-contain bg-white"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Offline Queue (IndexedDB) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CloudOff className="w-4 h-4 text-slate-600" />
              File de capture hors ligne (IndexedDB)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Activez « Hors ligne » dans la barre du haut pour tester la capture en sous-sol / zone blanche.
            </p>
          </div>
          {offlineQueue.length > 0 && (
            <button
              onClick={syncOfflineQueue}
              disabled={isOffline}
              className="rounded-lg bg-emerald-600 disabled:bg-slate-300 text-white px-3.5 py-2 text-xs font-semibold hover:bg-emerald-700 transition flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Synchroniser ({offlineQueue.length})
            </button>
          )}
        </div>

        {offlineQueue.length === 0 ? (
          <p className="text-xs text-slate-400 mt-3 italic">
            Aucune pièce en attente dans IndexedDB.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {offlineQueue.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{item.fileName}</p>
                  <p className="text-[11px] text-amber-800">
                    En attente de réseau • {new Date(item.capturedAt).toLocaleTimeString("fr-FR")}
                  </p>
                </div>
                <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-amber-200 text-amber-900">
                  Offline
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
