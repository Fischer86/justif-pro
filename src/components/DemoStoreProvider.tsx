"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  AppUser,
  BankTransaction,
  DocumentType,
  JustifDocument,
  OfflineQueueItem,
  Organization,
  ValidatedData,
} from "@/lib/types";
import {
  createReceiptSvgDataUrl,
  DEMO_ORG,
  DEMO_USERS,
  INITIAL_BANK_TRANSACTIONS,
  INITIAL_DEMO_DOCUMENTS,
  SAMPLE_FACTUR_X_XML,
} from "@/lib/demo-data";
import { detectAnomalies, parseVoiceTranscript, simulateDocumentExtraction } from "@/lib/extraction-engine";
import { reconcileBankTransactions } from "@/lib/bank-reconciliation";
import {
  clearOfflineQueue,
  enqueueOfflineCapture,
  listOfflineQueue,
  removeOfflineQueueItem,
} from "@/lib/offline-queue";

const STORAGE_DOCS_KEY = "justifpro_demo_docs_v1";
const STORAGE_BANK_KEY = "justifpro_demo_bank_v1";

interface DemoStoreContextValue {
  org: Organization;
  currentUser: AppUser;
  roleView: "artisan" | "accountant";
  setRoleView: (role: "artisan" | "accountant") => void;
  documents: JustifDocument[];
  bankTransactions: BankTransaction[];
  offlineQueue: OfflineQueueItem[];
  isOffline: boolean;
  setIsOffline: (offline: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  captureDocument: (opts: {
    fileName: string;
    mimeType: string;
    previewDataUrl: string;
    type: DocumentType;
    captureChannel: JustifDocument["original"]["captureChannel"];
    rawXml?: string;
    isEnhancedScan?: boolean;
    forceLowConfidence?: boolean;
    forceBlurry?: boolean;
    chantierHint?: string;
  }) => Promise<void>;
  simulateInboundEmail: () => Promise<void>;
  simulateFacturXUpload: () => Promise<void>;
  syncOfflineQueue: () => Promise<void>;
  validateDocument: (docId: string, validated: Omit<ValidatedData, "validatedAt" | "validatedBy">) => void;
  parkDocument: (docId: string) => void;
  rejectDocument: (docId: string) => void;
  reextractWithSonnet: (docId: string) => void;
  createVoiceExpense: (transcript: string, confirmed: {
    supplier: string;
    ttc: number;
    ht: number;
    tva: number;
    date: string;
    chantier: string;
    category: ValidatedData["category"];
    scope: ValidatedData["scope"];
  }) => void;
  importBankTransactions: (txs: BankTransaction[]) => void;
  ignoreBankTransaction: (txId: string) => void;
  markSalesInvoicePaid: (docId: string) => void;
  resetDemo: () => Promise<void>;
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [roleView, setRoleView] = useState<"artisan" | "accountant">("artisan");
  const [documents, setDocuments] = useState<JustifDocument[]>(INITIAL_DEMO_DOCUMENTS);
  const [bankTransactions, setBankTransactions] = useState<BankTransaction[]>(INITIAL_BANK_TRANSACTIONS);
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>([]);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const hydratedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4200);
  }, []);

  // Load persisted state + IndexedDB offline queue on mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const savedDocs = localStorage.getItem(STORAGE_DOCS_KEY);
        const savedBank = localStorage.getItem(STORAGE_BANK_KEY);
        if (savedDocs) setDocuments(JSON.parse(savedDocs));
        if (savedBank) setBankTransactions(JSON.parse(savedBank));
      } catch {
        // Ignore corrupt storage
      }
      hydratedRef.current = true;
    });
    listOfflineQueue()
      .then((items) => {
        if (active) setOfflineQueue(items);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(documents));
      localStorage.setItem(STORAGE_BANK_KEY, JSON.stringify(bankTransactions));
    } catch {
      // Ignore quota errors
    }
  }, [documents, bankTransactions]);

  // Re-run bank reconciliation whenever documents change
  const runReconciliation = useCallback((nextDocs: JustifDocument[], currentBank: BankTransaction[]) => {
    setBankTransactions(reconcileBankTransactions(currentBank, nextDocs));
  }, []);

  const captureDocument = useCallback(
    async (opts: {
      fileName: string;
      mimeType: string;
      previewDataUrl: string;
      type: DocumentType;
      captureChannel: JustifDocument["original"]["captureChannel"];
      rawXml?: string;
      isEnhancedScan?: boolean;
      forceLowConfidence?: boolean;
      forceBlurry?: boolean;
      chantierHint?: string;
    }) => {
      if (isOffline) {
        const qItem: OfflineQueueItem = {
          id: `off_${Date.now()}`,
          fileName: opts.fileName,
          mimeType: opts.mimeType,
          dataUrl: opts.previewDataUrl,
          type: opts.type,
          capturedAt: new Date().toISOString(),
          chantierHint: opts.chantierHint,
          syncStatus: "pending_sync",
        };
        await enqueueOfflineCapture(qItem);
        const updated = await listOfflineQueue();
        setOfflineQueue(updated);
        showToast("Mode hors ligne : pièce enregistrée dans la file IndexedDB.");
        return;
      }

      const { extraction, anomalies, status } = simulateDocumentExtraction({
        fileName: opts.fileName,
        type: opts.type,
        existingDocs: documents,
        rawXml: opts.rawXml,
        forceLowConfidence: opts.forceLowConfidence,
        forceBlurry: opts.forceBlurry,
      });

      const newDoc: JustifDocument = {
        id: `doc_${Date.now()}`,
        orgId: DEMO_ORG.id,
        ownerId: DEMO_USERS.artisan.id,
        ownerName: DEMO_USERS.artisan.name,
        type: opts.type,
        status,
        original: {
          id: `orig_${Date.now()}`,
          fileName: opts.fileName,
          mimeType: opts.mimeType,
          sizeBytes: Math.round(opts.previewDataUrl.length * 0.75),
          capturedAt: new Date().toISOString(),
          captureChannel: opts.captureChannel,
          previewDataUrl: opts.previewDataUrl,
          rawXml: opts.rawXml,
          isEnhancedScan: opts.isEnhancedScan,
          sha256: Math.random().toString(16).slice(2) + Date.now().toString(16),
        },
        extraction,
        validated: null,
        anomalies,
        auditTrail: [
          {
            id: `aud_${Date.now()}`,
            timestamp: new Date().toISOString(),
            actor: DEMO_USERS.artisan.name,
            action: "Capture & Extraction",
            details: `Modèle : ${extraction.modelUsed} (${extraction.extractionCostEur.toFixed(4)} €).`,
          },
        ],
      };

      const nextDocs = [newDoc, ...documents];
      setDocuments(nextDocs);
      runReconciliation(nextDocs, bankTransactions);
      showToast(
        anomalies.length > 0
          ? `Pièce ajoutée à la pile avec ${anomalies.length} alerte(s) à vérifier.`
          : "Pièce extraite en arrière-plan et ajoutée à la pile « à traiter »."
      );
    },
    [isOffline, documents, bankTransactions, runReconciliation, showToast]
  );

  const syncOfflineQueue = useCallback(async () => {
    if (offlineQueue.length === 0) return;
    let nextDocs = [...documents];
    for (const item of offlineQueue) {
      const { extraction, anomalies, status } = simulateDocumentExtraction({
        fileName: item.fileName,
        type: item.type,
        existingDocs: nextDocs,
      });
      const newDoc: JustifDocument = {
        id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        orgId: DEMO_ORG.id,
        ownerId: DEMO_USERS.artisan.id,
        ownerName: DEMO_USERS.artisan.name,
        type: item.type,
        status,
        original: {
          id: `orig_${Date.now()}`,
          fileName: item.fileName,
          mimeType: item.mimeType,
          sizeBytes: Math.round(item.dataUrl.length * 0.75),
          capturedAt: item.capturedAt,
          captureChannel: "camera_pwa",
          previewDataUrl: item.dataUrl,
          isEnhancedScan: true,
          sha256: Math.random().toString(16).slice(2) + Date.now().toString(16),
        },
        extraction,
        validated: null,
        anomalies,
        auditTrail: [
          {
            id: `aud_${Date.now()}`,
            timestamp: new Date().toISOString(),
            actor: "Sync Hors-Ligne",
            action: "Synchronisation IndexedDB",
            details: "Capturée hors ligne puis extraite au retour du réseau.",
          },
        ],
      };
      nextDocs = [newDoc, ...nextDocs];
      await removeOfflineQueueItem(item.id);
    }
    setOfflineQueue([]);
    setDocuments(nextDocs);
    runReconciliation(nextDocs, bankTransactions);
    showToast(`${offlineQueue.length} pièce(s) hors-ligne synchronisée(s) et extraite(s) !`);
  }, [offlineQueue, documents, bankTransactions, runReconciliation, showToast]);

  const simulateInboundEmail = useCallback(async () => {
    const preview = createReceiptSvgDataUrl({
      supplier: "Rexel France",
      date: "2026-11-14",
      invoiceNumber: "FA-RX-9921",
      ht: 111.67,
      tva: 22.33,
      ttc: 134.0,
      items: ["Disjoncteur 16A Schneider x4", "Gaine ICTA 20mm 100m", "Reçu via mail dédié"],
      style: "facture",
    });
    await captureDocument({
      fileName: "rexel_134eur_email.pdf",
      mimeType: "application/pdf",
      previewDataUrl: preview,
      type: "facture_fournisseur",
      captureChannel: "email_inbound",
    });
  }, [captureDocument]);

  const simulateFacturXUpload = useCallback(async () => {
    const preview = createReceiptSvgDataUrl({
      supplier: "CÉDÉO PRO SANITAIRE",
      date: "2026-11-18",
      invoiceNumber: "FX-2026-8841",
      ht: 420.0,
      tva: 84.0,
      ttc: 504.0,
      items: ["Factur-X XML natif", "Lecture directe sans coût IA (0,00 €)"],
      style: "facture",
    });
    await captureDocument({
      fileName: "cedeo_facturx_demo.xml.pdf",
      mimeType: "application/pdf",
      previewDataUrl: preview,
      type: "factur_x",
      captureChannel: "factur_x",
      rawXml: SAMPLE_FACTUR_X_XML,
    });
  }, [captureDocument]);

  const validateDocument = useCallback(
    (docId: string, validatedInput: Omit<ValidatedData, "validatedAt" | "validatedBy">) => {
      const nextDocs = documents.map((d) => {
        if (d.id !== docId) return d;
        const validated: ValidatedData = {
          ...validatedInput,
          validatedAt: new Date().toISOString(),
          validatedBy: DEMO_USERS.artisan.name,
        };
        const anomalies = detectAnomalies(
          {
            id: d.id,
            supplier: validated.supplier,
            date: validated.date,
            ht: validated.ht,
            tva: validated.tva,
            ttc: validated.ttc,
            minConfidence: 1,
            scope: validated.scope,
          },
          documents
        );
        return {
          ...d,
          status: "valide" as const,
          validated,
          anomalies,
          auditTrail: [
            ...d.auditTrail,
            {
              id: `aud_${Date.now()}`,
              timestamp: new Date().toISOString(),
              actor: DEMO_USERS.artisan.name,
              action: "Validation humaine",
              details: `Validé à ${validated.ttc.toFixed(2)} € TTC (${validated.scope.toUpperCase()}).`,
            },
          ],
        };
      });
      setDocuments(nextDocs);
      runReconciliation(nextDocs, bankTransactions);
      showToast("Pièce validée ! L'original et l'extraction restent archivés séparément.");
    },
    [documents, bankTransactions, runReconciliation, showToast]
  );

  const parkDocument = useCallback(
    (docId: string) => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId
            ? {
                ...d,
                status: "mis_de_cote",
                auditTrail: [
                  ...d.auditTrail,
                  {
                    id: `aud_${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    actor: DEMO_USERS.artisan.name,
                    action: "Mis de côté",
                    details: "Placé en attente pour vérification ultérieure.",
                  },
                ],
              }
            : d
        )
      );
      showToast("Pièce mise de côté.");
    },
    [showToast]
  );

  const rejectDocument = useCallback(
    (docId: string) => {
      const nextDocs = documents.map((d) =>
        d.id === docId
          ? {
              ...d,
              status: "rejete" as const,
              auditTrail: [
                ...d.auditTrail,
                {
                  id: `aud_${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  actor: DEMO_USERS.artisan.name,
                  action: "Rejeté (doublon / hors périmètre)",
                  details: "Original conservé dans l'historique d'audit.",
                },
              ],
            }
          : d
      );
      setDocuments(nextDocs);
      runReconciliation(nextDocs, bankTransactions);
      showToast("Pièce écartée (conservée en audit).");
    },
    [documents, bankTransactions, runReconciliation, showToast]
  );

  const reextractWithSonnet = useCallback(
    (docId: string) => {
      setDocuments((prev) =>
        prev.map((d) => {
          if (d.id !== docId) return d;
          const { extraction, anomalies } = simulateDocumentExtraction({
            fileName: d.original.fileName,
            type: d.type,
            existingDocs: prev.filter((x) => x.id !== docId),
            forceLowConfidence: false,
          });
          extraction.modelUsed = "claude_sonnet";
          extraction.escalatedToSonnet = true;
          extraction.extractionCostEur = 0.011;
          return {
            ...d,
            status: "a_traiter",
            extraction,
            anomalies,
            auditTrail: [
              ...d.auditTrail,
              {
                id: `aud_${Date.now()}`,
                timestamp: new Date().toISOString(),
                actor: "Worker Extraction (Sonnet)",
                action: "Relance manuelle",
                details: "Ré-extraction effectuée avec Claude Sonnet.",
              },
            ],
          };
        })
      );
      showToast("Pièce relancée avec Claude Sonnet et remise dans « à traiter ».");
    },
    [showToast]
  );

  const createVoiceExpense = useCallback(
    (
      transcript: string,
      confirmed: {
        supplier: string;
        ttc: number;
        ht: number;
        tva: number;
        date: string;
        chantier: string;
        category: ValidatedData["category"];
        scope: ValidatedData["scope"];
      }
    ) => {
      const parsed = parseVoiceTranscript(transcript);
      const preview = createReceiptSvgDataUrl({
        supplier: `${confirmed.supplier} (Dictée vocale)`,
        date: confirmed.date,
        invoiceNumber: "SANS JUSTIFICATIF",
        ht: confirmed.ht,
        tva: confirmed.tva,
        ttc: confirmed.ttc,
        items: [`Dictée : "${transcript.slice(0, 42)}"`, "Dépense sans justificatif papier"],
        style: "ticket",
      });

      const newDoc: JustifDocument = {
        id: `doc_voice_${Date.now()}`,
        orgId: DEMO_ORG.id,
        ownerId: DEMO_USERS.artisan.id,
        ownerName: DEMO_USERS.artisan.name,
        type: "depense_vocale",
        status: "sans_justificatif",
        original: {
          id: `orig_voice_${Date.now()}`,
          fileName: `dictee_${confirmed.date}.txt`,
          mimeType: "text/plain",
          sizeBytes: transcript.length,
          capturedAt: new Date().toISOString(),
          captureChannel: "voice",
          voiceTranscript: transcript,
          previewDataUrl: preview,
          sha256: Math.random().toString(16).slice(2) + Date.now().toString(16),
        },
        extraction: {
          supplier: { value: parsed.supplier, confidence: 0.9, source: "voice_transcription" },
          date: { value: parsed.date, confidence: 0.92, source: "voice_transcription" },
          ht: { value: parsed.ht, confidence: 0.88, source: "voice_transcription" },
          tva: { value: parsed.tva, confidence: 0.88, source: "voice_transcription" },
          ttc: { value: parsed.ttc, confidence: 0.96, source: "voice_transcription" },
          tvaRate: { value: 20, confidence: 0.85, source: "voice_transcription" },
          category: { value: parsed.category, confidence: 0.88, source: "voice_transcription" },
          scope: { value: parsed.scope, confidence: 0.95, source: "voice_transcription" },
          chantier: { value: parsed.chantier, confidence: 0.85, source: "voice_transcription" },
          invoiceNumber: { value: `VOCAL-${confirmed.date}`, confidence: 1, source: "voice_transcription" },
          modelUsed: "voice_transcription",
          escalatedToSonnet: false,
          extractionCostEur: 0.0018,
          extractedAt: new Date().toISOString(),
        },
        validated: {
          supplier: confirmed.supplier,
          date: confirmed.date,
          ht: confirmed.ht,
          tva: confirmed.tva,
          ttc: confirmed.ttc,
          tvaRate: 20,
          category: confirmed.category,
          scope: confirmed.scope,
          chantier: confirmed.chantier,
          invoiceNumber: `VOCAL-${confirmed.date}`,
          notes: `Dictée vocale confirmée : "${transcript}"`,
          validatedAt: new Date().toISOString(),
          validatedBy: DEMO_USERS.artisan.name,
        },
        anomalies: [],
        auditTrail: [
          {
            id: `aud_${Date.now()}`,
            timestamp: new Date().toISOString(),
            actor: DEMO_USERS.artisan.name,
            action: "Dictée vocale confirmée",
            details: `Créée en statut « sans_justificatif » (${confirmed.ttc.toFixed(2)} €).`,
          },
        ],
      };

      const nextDocs = [newDoc, ...documents];
      setDocuments(nextDocs);
      runReconciliation(nextDocs, bankTransactions);
      showToast("Dépense vocale enregistrée en statut « sans justificatif ».");
    },
    [documents, bankTransactions, runReconciliation, showToast]
  );

  const importBankTransactions = useCallback(
    (txs: BankTransaction[]) => {
      const merged = [...txs, ...bankTransactions];
      setBankTransactions(reconcileBankTransactions(merged, documents));
      showToast(`${txs.length} ligne(s) bancaire(s) importée(s) et rapprochée(s).`);
    },
    [bankTransactions, documents, showToast]
  );

  const ignoreBankTransaction = useCallback((txId: string) => {
    setBankTransactions((prev) =>
      prev.map((t) => (t.id === txId ? { ...t, status: "ignored" } : t))
    );
  }, []);

  const markSalesInvoicePaid = useCallback(
    (docId: string) => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId && d.validated
            ? {
                ...d,
                validated: {
                  ...d.validated,
                  paymentStatus: d.validated.paymentStatus === "payee" ? "non_payee" : "payee",
                },
              }
            : d
        )
      );
      showToast("Statut de paiement de la facture de vente mis à jour.");
    },
    [showToast]
  );

  const resetDemo = useCallback(async () => {
    localStorage.removeItem(STORAGE_DOCS_KEY);
    localStorage.removeItem(STORAGE_BANK_KEY);
    await clearOfflineQueue();
    setOfflineQueue([]);
    setIsOffline(false);
    setDocuments(INITIAL_DEMO_DOCUMENTS);
    setBankTransactions(INITIAL_BANK_TRANSACTIONS);
    showToast("Démo réinitialisée avec les données initiales.");
  }, [showToast]);

  return (
    <DemoStoreContext.Provider
      value={{
        org: DEMO_ORG,
        currentUser: DEMO_USERS[roleView],
        roleView,
        setRoleView,
        documents,
        bankTransactions,
        offlineQueue,
        isOffline,
        setIsOffline,
        toastMessage,
        showToast,
        captureDocument,
        simulateInboundEmail,
        simulateFacturXUpload,
        syncOfflineQueue,
        validateDocument,
        parkDocument,
        rejectDocument,
        reextractWithSonnet,
        createVoiceExpense,
        importBankTransactions,
        ignoreBankTransaction,
        markSalesInvoicePaid,
        resetDemo,
      }}
    >
      {children}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore(): DemoStoreContextValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used inside DemoStoreProvider");
  }
  return ctx;
}
