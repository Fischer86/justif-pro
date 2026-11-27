export type UserRole = "artisan_owner" | "employee" | "accountant";

export type DocumentType =
  | "ticket_caisse"
  | "facture_fournisseur"
  | "factur_x"
  | "bon_livraison"
  | "depense_vocale"
  | "facture_vente"
  | "bon_commande";

export type DocumentStatus =
  | "a_traiter"
  | "mis_de_cote"
  | "valide"
  | "sans_justificatif"
  | "illisible"
  | "rejete";

export type ExtractionSource =
  | "claude_haiku"
  | "claude_sonnet"
  | "factur_x_xml"
  | "voice_transcription"
  | "manual_demo";

export type ExpenseScope = "pro" | "perso";

export type ExpenseCategory =
  | "Matériaux & Fournitures"
  | "Outillage & Équipement"
  | "Carburant & Déplacements"
  | "Location Matériel"
  | "Sous-traitance"
  | "Repas & Frais"
  | "Assurances & Frais Généraux"
  | "Ventes & Encaissements"
  | "Personnel (Non déductible)";

export interface Organization {
  id: string;
  name: string;
  trade: string;
  siret: string;
  dedicatedInboxEmail: string;
  plan: "solo" | "pro" | "equipe";
  accountantFirm: string;
  accountantEmail: string;
}

export interface AppUser {
  id: string;
  orgId: string;
  name: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
}

export interface ExtractedField<T> {
  value: T;
  confidence: number; // 0 to 1
  source: ExtractionSource;
}

export interface AnomalyFlag {
  code:
    | "duplicate_suspected"
    | "tva_mismatch"
    | "low_confidence"
    | "unreadable_blur"
    | "perso_suspected"
    | "amount_outlier";
  severity: "warning" | "error";
  message: string;
  relatedDocumentId?: string;
}

export interface DocumentExtraction {
  supplier: ExtractedField<string>;
  date: ExtractedField<string>; // YYYY-MM-DD
  ht: ExtractedField<number>;
  tva: ExtractedField<number>;
  ttc: ExtractedField<number>;
  tvaRate: ExtractedField<number>; // 20, 10, 5.5, 0
  category: ExtractedField<ExpenseCategory>;
  scope: ExtractedField<ExpenseScope>;
  chantier: ExtractedField<string>;
  invoiceNumber: ExtractedField<string>;
  modelUsed: ExtractionSource;
  escalatedToSonnet: boolean;
  extractionCostEur: number;
  extractedAt: string;
  rawSummary?: string;
}

export interface ValidatedData {
  supplier: string;
  date: string; // YYYY-MM-DD
  ht: number;
  tva: number;
  ttc: number;
  tvaRate: number;
  category: ExpenseCategory;
  scope: ExpenseScope;
  chantier: string;
  invoiceNumber: string;
  paymentStatus?: "payee" | "non_payee";
  dueDate?: string;
  notes?: string;
  validatedAt: string;
  validatedBy: string;
}

export interface OriginalDocument {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  capturedAt: string;
  captureChannel: "camera_pwa" | "upload" | "email_inbound" | "voice" | "factur_x";
  previewDataUrl: string; // Immutable original preview image / SVG data URL
  sha256: string;
  rawXml?: string; // If Factur-X
  voiceTranscript?: string; // If voice dictation
  isEnhancedScan?: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface JustifDocument {
  id: string;
  orgId: string;
  ownerId: string;
  ownerName: string;
  type: DocumentType;
  status: DocumentStatus;
  original: OriginalDocument;
  extraction: DocumentExtraction | null;
  validated: ValidatedData | null;
  anomalies: AnomalyFlag[];
  bankTransactionId?: string;
  auditTrail: AuditEntry[];
}

export interface BankTransaction {
  id: string;
  orgId: string;
  date: string; // YYYY-MM-DD
  label: string;
  supplierHint: string;
  amount: number; // positive for debit expense
  direction: "debit" | "credit";
  matchedDocumentId?: string;
  status: "matched" | "missing_receipt" | "ignored";
}

export interface OfflineQueueItem {
  id: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  type: DocumentType;
  capturedAt: string;
  chantierHint?: string;
  syncStatus: "pending_sync" | "extracting" | "synced";
}

export interface NaturalLanguageQueryResult {
  question: string;
  intent: string;
  structuredQuery: {
    table: "documents_valides" | "bank_transactions" | "all_documents";
    filters: Record<string, string>;
    aggregation: string;
    readOnly: true;
  };
  sqlPreview: string;
  matchedRows: Array<{
    id: string;
    date: string;
    supplier: string;
    chantier: string;
    category: string;
    ht: number;
    tva: number;
    ttc: number;
    status: string;
  }>;
  calculationSteps: string[];
  answerSummary: string;
}
