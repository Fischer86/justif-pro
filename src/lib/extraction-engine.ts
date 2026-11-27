import {
  AnomalyFlag,
  DocumentExtraction,
  DocumentType,
  ExpenseCategory,
  ExpenseScope,
  JustifDocument,
} from "./types";

const SUPPLIER_CATEGORY_MAP: Array<{ pattern: RegExp; category: ExpenseCategory; scope: ExpenseScope }> = [
  { pattern: /point[\s.]?p|c[eé]d[eé]o|leroy|castorama|brico|rexel|richardson/i, category: "Matériaux & Fournitures", scope: "pro" },
  { pattern: /w[uü]rth|hilti|makita|bosch/i, category: "Outillage & Équipement", scope: "pro" },
  { pattern: /total|shell|esso|bp|autoroute|vinci|peage/i, category: "Carburant & Déplacements", scope: "pro" },
  { pattern: /kiloutou|loxam|ramery/i, category: "Location Matériel", scope: "pro" },
  { pattern: /bistrot|restaurant|brasserie|supermarch[eé]|auchan|carrefour/i, category: "Personnel (Non déductible)", scope: "perso" },
];

export function normalizeSupplier(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function inferCategoryAndScope(supplier: string, dateStr: string): {
  category: ExpenseCategory;
  scope: ExpenseScope;
  persoReason?: string;
} {
  for (const rule of SUPPLIER_CATEGORY_MAP) {
    if (rule.pattern.test(supplier)) {
      const isPerso = rule.scope === "perso";
      return {
        category: rule.category,
        scope: rule.scope,
        persoReason: isPerso ? `Fournisseur « ${supplier} » classé en personnel par défaut.` : undefined,
      };
    }
  }
  const day = new Date(dateStr).getDay();
  if (day === 0) {
    return {
      category: "Repas & Frais",
      scope: "perso",
      persoReason: "Dépense effectuée un dimanche : vérifiez s'il s'agit d'un frais professionnel.",
    };
  }
  return { category: "Matériaux & Fournitures", scope: "pro" };
}

export function parseFacturXXml(xml: string): {
  supplier: string;
  date: string;
  invoiceNumber: string;
  ht: number;
  tva: number;
  ttc: number;
} | null {
  const getTag = (tag: string): string | null => {
    const regex = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tag}[^>]*>([^<]+)</(?:[a-zA-Z0-9_-]+:)?${tag}>`, "i");
    const match = xml.match(regex);
    return match ? match[1].trim() : null;
  };

  const sellerBlockMatch = xml.match(/<(?:[a-zA-Z0-9_-]+:)?SellerTradeParty>[\s\S]*?<\/(?:[a-zA-Z0-9_-]+:)?SellerTradeParty>/i);
  const sellerName = sellerBlockMatch
    ? sellerBlockMatch[0].match(/<(?:[a-zA-Z0-9_-]+:)?Name[^>]*>([^<]+)<\/(?:[a-zA-Z0-9_-]+:)?Name>/i)?.[1]?.trim()
    : getTag("Name");

  const invoiceNumber = getTag("ID") ?? "FX-INCONNU";
  const dateRaw = getTag("IssueDateTime") ?? getTag("DateTimeString") ?? new Date().toISOString().slice(0, 10);
  const date = /^\d{8}$/.test(dateRaw)
    ? `${dateRaw.slice(0, 4)}-${dateRaw.slice(4, 6)}-${dateRaw.slice(6, 8)}`
    : dateRaw.slice(0, 10);

  const ht = parseFloat(getTag("TaxBasisTotalAmount") ?? "0");
  const tva = parseFloat(getTag("TaxTotalAmount") ?? "0");
  const ttc = parseFloat(getTag("GrandTotalAmount") ?? "0");

  if (!sellerName && ht === 0 && ttc === 0) {
    return null;
  }

  return {
    supplier: sellerName || "Fournisseur Factur-X",
    date,
    invoiceNumber,
    ht: Number.isFinite(ht) ? ht : 0,
    tva: Number.isFinite(tva) ? tva : 0,
    ttc: Number.isFinite(ttc) ? ttc : +(ht + tva).toFixed(2),
  };
}

export function detectAnomalies(
  candidate: {
    id?: string;
    supplier: string;
    date: string;
    ht: number;
    tva: number;
    ttc: number;
    minConfidence: number;
    scope: ExpenseScope;
    persoReason?: string;
    isBlurry?: boolean;
  },
  existingDocs: JustifDocument[]
): AnomalyFlag[] {
  const flags: AnomalyFlag[] = [];

  if (candidate.isBlurry) {
    flags.push({
      code: "unreadable_blur",
      severity: "error",
      message: "Photo jugée illisible : netteté insuffisante. Reprenez la photo ou saisissez manuellement.",
    });
  }

  // TVA mismatch check (never auto-fixed silently!)
  if (Math.abs(candidate.ht + candidate.tva - candidate.ttc) > 0.05 && candidate.ttc > 0) {
    flags.push({
      code: "tva_mismatch",
      severity: "error",
      message: `Incohérence HT + TVA ≠ TTC (${candidate.ht.toFixed(2)} + ${candidate.tva.toFixed(
        2
      )} = ${(candidate.ht + candidate.tva).toFixed(2)} € vs TTC ${candidate.ttc.toFixed(2)} €).`,
    });
  }

  if (candidate.minConfidence < 0.85 && !candidate.isBlurry) {
    flags.push({
      code: "low_confidence",
      severity: "warning",
      message: `Confiance faible (${Math.round(candidate.minConfidence * 100)} %) : vérifiez les champs sur l'original.`,
    });
  }

  if (candidate.scope === "perso") {
    flags.push({
      code: "perso_suspected",
      severity: "warning",
      message: candidate.persoReason ?? "Dépense suspectée personnelle (non déductible).",
    });
  }

  // Duplicate check against existing non-rejected docs
  const normCandidateSupplier = normalizeSupplier(candidate.supplier);
  for (const doc of existingDocs) {
    if (doc.id === candidate.id || doc.status === "rejete") continue;
    const otherSupplier = doc.validated?.supplier ?? doc.extraction?.supplier.value ?? "";
    const otherDate = doc.validated?.date ?? doc.extraction?.date.value ?? "";
    const otherTtc = doc.validated?.ttc ?? doc.extraction?.ttc.value ?? 0;

    if (
      normCandidateSupplier &&
      normalizeSupplier(otherSupplier) === normCandidateSupplier &&
      Math.abs(otherTtc - candidate.ttc) <= 0.05 &&
      otherDate === candidate.date
    ) {
      flags.push({
        code: "duplicate_suspected",
        severity: "warning",
        message: `Doublon probable détecté : même fournisseur (${otherSupplier}), même date (${otherDate}) et même TTC (${otherTtc.toFixed(
          2
        )} €) que la pièce #${doc.id}.`,
        relatedDocumentId: doc.id,
      });
      break;
    }
  }

  return flags;
}

export function parseVoiceTranscript(transcript: string): {
  supplier: string;
  ttc: number;
  ht: number;
  tva: number;
  date: string;
  chantier: string;
  category: ExpenseCategory;
  scope: ExpenseScope;
} {
  const today = new Date().toISOString().slice(0, 10);
  const amountMatch = transcript.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?|eur)/i);
  const ttc = amountMatch ? parseFloat(amountMatch[1].replace(",", ".")) : 45.0;
  const ht = +(ttc / 1.2).toFixed(2);
  const tva = +(ttc - ht).toFixed(2);

  let supplier = "Fournisseur divers";
  const chezMatch = transcript.match(/chez\s+([A-Za-zÀ-ÿ0-9.\s-]+?)(?:\s+(?:ce|hier|pour|sur|à)|$)/i);
  if (chezMatch) {
    supplier = chezMatch[1].trim();
    if (/point\s*p/i.test(supplier)) supplier = "Point.P Matériaux";
    if (/total/i.test(supplier)) supplier = "TotalEnergies";
    if (/leroy/i.test(supplier)) supplier = "Leroy Merlin Pro";
    if (/rexel/i.test(supplier)) supplier = "Rexel France";
  }

  let chantier = "Général / Atelier";
  const chantierMatch = transcript.match(/chantier\s+([A-Za-zÀ-ÿ0-9\s-]+?)(?:\s+(?:ce|hier)|$)/i);
  if (chantierMatch) {
    chantier = `Chantier ${chantierMatch[1].trim()}`;
  }

  let date = today;
  if (/hier/i.test(transcript)) {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    date = d.toISOString().slice(0, 10);
  }

  const inferred = inferCategoryAndScope(supplier, date);
  let category = inferred.category;
  if (/gazole|essence|carburant|péage/i.test(transcript)) {
    category = "Carburant & Déplacements";
  } else if (/foret|outil|visseuse|perceuse/i.test(transcript)) {
    category = "Outillage & Équipement";
  }

  return {
    supplier,
    ttc,
    ht,
    tva,
    date,
    chantier,
    category,
    scope: inferred.scope,
  };
}

export function simulateDocumentExtraction(opts: {
  fileName: string;
  type: DocumentType;
  existingDocs: JustifDocument[];
  rawXml?: string;
  forceLowConfidence?: boolean;
  forceBlurry?: boolean;
}): { extraction: DocumentExtraction; anomalies: AnomalyFlag[]; status: JustifDocument["status"] } {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  if (opts.rawXml) {
    const parsed = parseFacturXXml(opts.rawXml);
    if (parsed) {
      const inferred = inferCategoryAndScope(parsed.supplier, parsed.date);
      const extraction: DocumentExtraction = {
        supplier: { value: parsed.supplier, confidence: 1, source: "factur_x_xml" },
        date: { value: parsed.date, confidence: 1, source: "factur_x_xml" },
        ht: { value: parsed.ht, confidence: 1, source: "factur_x_xml" },
        tva: { value: parsed.tva, confidence: 1, source: "factur_x_xml" },
        ttc: { value: parsed.ttc, confidence: 1, source: "factur_x_xml" },
        tvaRate: { value: 20, confidence: 1, source: "factur_x_xml" },
        category: { value: inferred.category, confidence: 0.95, source: "factur_x_xml" },
        scope: { value: inferred.scope, confidence: 0.98, source: "factur_x_xml" },
        chantier: { value: "Chantier Martin (Rue des Lilas)", confidence: 0.85, source: "factur_x_xml" },
        invoiceNumber: { value: parsed.invoiceNumber, confidence: 1, source: "factur_x_xml" },
        modelUsed: "factur_x_xml",
        escalatedToSonnet: false,
        extractionCostEur: 0,
        extractedAt: now,
      };
      const anomalies = detectAnomalies(
        {
          supplier: parsed.supplier,
          date: parsed.date,
          ht: parsed.ht,
          tva: parsed.tva,
          ttc: parsed.ttc,
          minConfidence: 1,
          scope: inferred.scope,
        },
        opts.existingDocs
      );
      return { extraction, anomalies, status: "a_traiter" };
    }
  }

  // Infer realistic fields from filename
  const lower = opts.fileName.toLowerCase();
  let supplier = "Rexel France";
  let ttc = 134.0;
  let chantier = "Chantier Bernard (Av. Gambetta)";
  if (lower.includes("point")) {
    supplier = "Point.P Matériaux";
    ttc = 142.8;
    chantier = "Chantier Martin (Rue des Lilas)";
  } else if (lower.includes("total") || lower.includes("carburant")) {
    supplier = "TotalEnergies";
    ttc = 68.5;
    chantier = "Déplacements";
  } else if (lower.includes("kiloutou")) {
    supplier = "Kiloutou";
    ttc = 219.0;
    chantier = "Chantier Martin (Rue des Lilas)";
  } else if (lower.includes("cedeo")) {
    supplier = "CÉDÉO PRO SANITAIRE";
    ttc = 312.0;
  } else if (lower.includes("leroy")) {
    supplier = "Leroy Merlin Pro";
    ttc = 94.5;
  }

  const ht = +(ttc / 1.2).toFixed(2);
  const tva = +(ttc - ht).toFixed(2);
  const escalated = Boolean(opts.forceLowConfidence || opts.forceBlurry);
  const model = escalated ? "claude_sonnet" : "claude_haiku";
  const conf = opts.forceBlurry ? 0.41 : opts.forceLowConfidence ? 0.79 : 0.95;
  const inferred = inferCategoryAndScope(supplier, today);

  const extraction: DocumentExtraction = {
    supplier: { value: supplier, confidence: conf, source: model },
    date: { value: today, confidence: conf, source: model },
    ht: { value: ht, confidence: conf, source: model },
    tva: { value: tva, confidence: conf, source: model },
    ttc: { value: ttc, confidence: Math.min(0.99, conf + 0.03), source: model },
    tvaRate: { value: 20, confidence: conf, source: model },
    category: { value: inferred.category, confidence: 0.9, source: model },
    scope: { value: inferred.scope, confidence: 0.93, source: model },
    chantier: { value: chantier, confidence: 0.84, source: model },
    invoiceNumber: { value: `DOC-${Math.floor(1000 + Math.random() * 8999)}`, confidence: conf, source: model },
    modelUsed: model,
    escalatedToSonnet: escalated,
    extractionCostEur: escalated ? 0.011 : 0.0024,
    extractedAt: now,
  };

  const anomalies = detectAnomalies(
    {
      supplier,
      date: today,
      ht,
      tva,
      ttc,
      minConfidence: conf,
      scope: inferred.scope,
      persoReason: inferred.persoReason,
      isBlurry: opts.forceBlurry,
    },
    opts.existingDocs
  );

  return {
    extraction,
    anomalies,
    status: opts.forceBlurry ? "illisible" : "a_traiter",
  };
}
