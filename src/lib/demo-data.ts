import {
  AppUser,
  BankTransaction,
  DocumentExtraction,
  JustifDocument,
  Organization,
} from "./types";

export const DEMO_ORG: Organization = {
  id: "org_dupont_01",
  name: "Dupont Plomberie & Chauffage",
  trade: "Plombier-Chauffagiste (0-5 salariés)",
  siret: "842 910 354 00028",
  dedicatedInboxEmail: "factures.dupont@justifpro.demo",
  plan: "pro",
  accountantFirm: "Cabinet Moreau & Associés",
  accountantEmail: "compta@cabinet-moreau.fr",
};

export const DEMO_USERS: Record<"artisan" | "accountant", AppUser> = {
  artisan: {
    id: "usr_marc_01",
    orgId: "org_dupont_01",
    name: "Marc Dupont",
    email: "marc@dupont-plomberie.fr",
    role: "artisan_owner",
    avatarInitials: "MD",
  },
  accountant: {
    id: "usr_claire_02",
    orgId: "org_dupont_01",
    name: "Claire Moreau (Expert-Comptable)",
    email: "compta@cabinet-moreau.fr",
    role: "accountant",
    avatarInitials: "CM",
  },
};

export function createReceiptSvgDataUrl(opts: {
  supplier: string;
  date: string;
  invoiceNumber: string;
  ht: number;
  tva: number;
  ttc: number;
  items: string[];
  blurry?: boolean;
  style?: "ticket" | "facture" | "bon";
}): string {
  const isTicket = (opts.style ?? "ticket") === "ticket";
  const bg = isTicket ? "#faf8f2" : "#ffffff";
  const border = isTicket ? "#d6d3c9" : "#cbd5e1";
  const filterAttr = opts.blurry ? 'filter="url(#blurFilter)"' : "";
  const lines = opts.items
    .slice(0, 4)
    .map(
      (item, idx) =>
        `<text x="24" y="${175 + idx * 24}" font-family="monospace" font-size="11" fill="#334155">${escapeXml(
          item
        )}</text>`
    )
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="520" viewBox="0 0 420 520">
    <defs>
      <filter id="blurFilter"><feGaussianBlur stdDeviation="2.8" /></filter>
    </defs>
    <rect width="420" height="520" fill="#e2e8f0" />
    <g ${filterAttr}>
      <rect x="20" y="16" width="380" height="488" rx="${isTicket ? 4 : 8}" fill="${bg}" stroke="${border}" stroke-width="1.5"/>
      <text x="210" y="54" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="18" fill="#0f172a">${escapeXml(
        opts.supplier.toUpperCase()
      )}</text>
      <text x="210" y="76" text-anchor="middle" font-family="monospace" font-size="11" fill="#64748b">${
        isTicket ? "TICKET DE CAISSE CB" : opts.style === "bon" ? "BON DE LIVRAISON" : "FACTURE FOURNISSEUR"
      }</text>
      <line x1="24" y1="94" x2="396" y2="94" stroke="#cbd5e1" stroke-dasharray="4 3"/>
      <text x="24" y="118" font-family="monospace" font-size="11" fill="#334155">Date : ${escapeXml(
        opts.date
      )}</text>
      <text x="24" y="138" font-family="monospace" font-size="11" fill="#334155">N° Pièce : ${escapeXml(
        opts.invoiceNumber
      )}</text>
      <line x1="24" y1="152" x2="396" y2="152" stroke="#cbd5e1" stroke-dasharray="4 3"/>
      ${lines}
      <line x1="24" y1="295" x2="396" y2="295" stroke="#cbd5e1" stroke-dasharray="4 3"/>
      <text x="24" y="328" font-family="monospace" font-size="12" fill="#475569">Total HT</text>
      <text x="396" y="328" text-anchor="end" font-family="monospace" font-size="12" fill="#0f172a">${opts.ht.toFixed(
        2
      )} EUR</text>
      <text x="24" y="352" font-family="monospace" font-size="12" fill="#475569">TVA (20%)</text>
      <text x="396" y="352" text-anchor="end" font-family="monospace" font-size="12" fill="#0f172a">${opts.tva.toFixed(
        2
      )} EUR</text>
      <rect x="24" y="372" width="372" height="44" rx="6" fill="#f1f5f9" />
      <text x="36" y="400" font-family="sans-serif" font-weight="bold" font-size="15" fill="#0f172a">TOTAL TTC</text>
      <text x="384" y="400" text-anchor="end" font-family="sans-serif" font-weight="bold" font-size="16" fill="#0f172a">${opts.ttc.toFixed(
        2
      )} EUR</text>
      <text x="210" y="468" text-anchor="middle" font-family="monospace" font-size="10" fill="#94a3b8">ORIGINAL NON MODIFIÉ — JUSTIFPRO</text>
    </g>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function makeExtraction(
  partial: {
    supplier: string;
    date: string;
    ht: number;
    tva: number;
    ttc: number;
    tvaRate: number;
    category: DocumentExtraction["category"]["value"];
    scope: "pro" | "perso";
    chantier: string;
    invoiceNumber: string;
    modelUsed: DocumentExtraction["modelUsed"];
    escalatedToSonnet?: boolean;
    confidence?: number;
    cost?: number;
  }
): DocumentExtraction {
  const c = partial.confidence ?? 0.96;
  return {
    supplier: { value: partial.supplier, confidence: c, source: partial.modelUsed },
    date: { value: partial.date, confidence: c, source: partial.modelUsed },
    ht: { value: partial.ht, confidence: c, source: partial.modelUsed },
    tva: { value: partial.tva, confidence: c, source: partial.modelUsed },
    ttc: { value: partial.ttc, confidence: Math.min(0.99, c + 0.02), source: partial.modelUsed },
    tvaRate: { value: partial.tvaRate, confidence: c, source: partial.modelUsed },
    category: { value: partial.category, confidence: Math.max(0.78, c - 0.04), source: partial.modelUsed },
    scope: { value: partial.scope, confidence: c, source: partial.modelUsed },
    chantier: { value: partial.chantier, confidence: 0.85, source: partial.modelUsed },
    invoiceNumber: { value: partial.invoiceNumber, confidence: c, source: partial.modelUsed },
    modelUsed: partial.modelUsed,
    escalatedToSonnet: Boolean(partial.escalatedToSonnet),
    extractionCostEur: partial.cost ?? (partial.modelUsed === "factur_x_xml" ? 0.0 : partial.escalatedToSonnet ? 0.011 : 0.0024),
    extractedAt: "2026-11-26T18:10:00Z",
  };
}

export const SAMPLE_FACTUR_X_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100">
  <rsm:ExchangedDocument>
    <ram:ID>FX-2026-8841</ram:ID>
    <ram:IssueDateTime>2026-11-18</ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <ram:SellerTradeParty>
    <ram:Name>CÉDÉO PRO SANITAIRE</ram:Name>
  </ram:SellerTradeParty>
  <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    <ram:TaxBasisTotalAmount>420.00</ram:TaxBasisTotalAmount>
    <ram:TaxTotalAmount>84.00</ram:TaxTotalAmount>
    <ram:GrandTotalAmount>504.00</ram:GrandTotalAmount>
  </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
</rsm:CrossIndustryInvoice>`;

export const INITIAL_DEMO_DOCUMENTS: JustifDocument[] = [
  // 1. A TRAITER - Ticket Point.P
  {
    id: "doc_001",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "ticket_caisse",
    status: "a_traiter",
    original: {
      id: "orig_001",
      fileName: "point_p_20261125.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 412000,
      capturedAt: "2026-11-25T10:22:00Z",
      captureChannel: "camera_pwa",
      isEnhancedScan: true,
      sha256: "e3b0c44298fc1c149afbf4c8996fb924",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "Point.P Matériaux",
        date: "2026-11-25",
        invoiceNumber: "TK-90412",
        ht: 119.0,
        tva: 23.8,
        ttc: 142.8,
        items: ["Tube cuivre 14mm x4", "Raccords laiton PER", "Joints fibre 15/21"],
        style: "ticket",
      }),
    },
    extraction: makeExtraction({
      supplier: "Point.P Matériaux",
      date: "2026-11-25",
      ht: 119.0,
      tva: 23.8,
      ttc: 142.8,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "TK-90412",
      modelUsed: "claude_haiku",
      confidence: 0.97,
    }),
    validated: null,
    anomalies: [],
    auditTrail: [
      {
        id: "aud_1",
        timestamp: "2026-11-25T10:22:05Z",
        actor: "PWA Capture",
        action: "Capture photo + redressement",
        details: "Original stocké sans modification (SHA-256 vérifié).",
      },
      {
        id: "aud_2",
        timestamp: "2026-11-25T10:22:11Z",
        actor: "Worker Extraction (Haiku)",
        action: "Extraction structurée",
        details: "Confiance moyenne 97%, coût 0,0024 €.",
      },
    ],
  },

  // 2. A TRAITER - Suspected Duplicate!
  {
    id: "doc_002",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "ticket_caisse",
    status: "a_traiter",
    original: {
      id: "orig_002",
      fileName: "point_p_mail_transfer.pdf",
      mimeType: "application/pdf",
      sizeBytes: 185000,
      capturedAt: "2026-11-25T18:05:00Z",
      captureChannel: "email_inbound",
      sha256: "9b74c9897bac770ffc029102a200c5de",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "Point.P Matériaux",
        date: "2026-11-25",
        invoiceNumber: "TK-90412",
        ht: 119.0,
        tva: 23.8,
        ttc: 142.8,
        items: ["Duplicata reçu par e-mail", "Tube cuivre 14mm x4", "Raccords laiton PER"],
        style: "facture",
      }),
    },
    extraction: makeExtraction({
      supplier: "Point.P Matériaux",
      date: "2026-11-25",
      ht: 119.0,
      tva: 23.8,
      ttc: 142.8,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "TK-90412",
      modelUsed: "claude_haiku",
      confidence: 0.96,
    }),
    validated: null,
    anomalies: [
      {
        code: "duplicate_suspected",
        severity: "warning",
        message:
          "Doublon probable détecté : même fournisseur (Point.P Matériaux), même date (25/11/2026) et même montant TTC (142,80 €) que la pièce #doc_001.",
        relatedDocumentId: "doc_001",
      },
    ],
    auditTrail: [
      {
        id: "aud_21",
        timestamp: "2026-11-25T18:05:02Z",
        actor: "Inbound Email",
        action: "Reçu sur factures.dupont@justifpro.demo",
        details: "Alerte doublon levée automatiquement — non supprimée en silence.",
      },
    ],
  },

  // 3. A TRAITER - TVA Mismatch & Escalation to Sonnet
  {
    id: "doc_003",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "facture_fournisseur",
    status: "a_traiter",
    original: {
      id: "orig_003",
      fileName: "wurth_outillage_scan.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 512000,
      capturedAt: "2026-11-24T16:40:00Z",
      captureChannel: "camera_pwa",
      isEnhancedScan: true,
      sha256: "7f83b1657ff1fc53b92dc18148a1d65d",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "Würth France",
        date: "2026-11-24",
        invoiceNumber: "FA-2026-5521",
        ht: 185.0,
        tva: 32.0,
        ttc: 222.0,
        items: ["Coffret forets HSS", "Chevilles nylon x200", "Mastic silicone sanitaire"],
        style: "facture",
      }),
    },
    extraction: makeExtraction({
      supplier: "Würth France",
      date: "2026-11-24",
      ht: 185.0,
      tva: 32.0,
      ttc: 222.0,
      tvaRate: 20,
      category: "Outillage & Équipement",
      scope: "pro",
      chantier: "Atelier / Stock camion",
      invoiceNumber: "FA-2026-5521",
      modelUsed: "claude_sonnet",
      escalatedToSonnet: true,
      confidence: 0.81,
    }),
    validated: null,
    anomalies: [
      {
        code: "tva_mismatch",
        severity: "error",
        message:
          "Incohérence HT + TVA ≠ TTC : 185,00 € + 32,00 € = 217,00 € (TTC lu : 222,00 €). Vérifiez la TVA sur le document original.",
      },
      {
        code: "low_confidence",
        severity: "warning",
        message: "Confiance Haiku faible (< 85 %) : escaladé automatiquement vers Claude Sonnet.",
      },
    ],
    auditTrail: [
      {
        id: "aud_31",
        timestamp: "2026-11-24T16:40:09Z",
        actor: "Worker Extraction (Sonnet)",
        action: "Escalade modèle + alerte TVA",
        details: "Anomalie HT+TVA!=TTC signalée sans correction silencieuse.",
      },
    ],
  },

  // 4. A TRAITER - Perso suspected
  {
    id: "doc_004",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "ticket_caisse",
    status: "a_traiter",
    original: {
      id: "orig_004",
      fileName: "bistrot_dimanche.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 298000,
      capturedAt: "2026-11-22T14:15:00Z",
      captureChannel: "camera_pwa",
      sha256: "2c26b46b68ffc68ff99b453c1d304134",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "Le Bistrot du Port",
        date: "2026-11-22",
        invoiceNumber: "ADD-441",
        ht: 54.55,
        tva: 5.45,
        ttc: 60.0,
        items: ["2x Menu du Dimanche", "1x Pichet vin", "2x Café"],
        style: "ticket",
      }),
    },
    extraction: makeExtraction({
      supplier: "Le Bistrot du Port",
      date: "2026-11-22",
      ht: 54.55,
      tva: 5.45,
      ttc: 60.0,
      tvaRate: 10,
      category: "Personnel (Non déductible)",
      scope: "perso",
      chantier: "Hors chantier",
      invoiceNumber: "ADD-441",
      modelUsed: "claude_haiku",
      confidence: 0.92,
    }),
    validated: null,
    anomalies: [
      {
        code: "perso_suspected",
        severity: "warning",
        message: "Dépense effectuée un dimanche (repas pour 2 personnes) : classée en Perso par défaut.",
      },
    ],
    auditTrail: [],
  },

  // 5. MIS DE COTE - Bon de livraison
  {
    id: "doc_005",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "bon_livraison",
    status: "mis_de_cote",
    original: {
      id: "orig_005",
      fileName: "bl_leroy_merlin_2011.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 345000,
      capturedAt: "2026-11-20T09:10:00Z",
      captureChannel: "camera_pwa",
      sha256: "4b227777d4dd1fc61c6f884f48641d02",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "Leroy Merlin Pro",
        date: "2026-11-20",
        invoiceNumber: "BL-77109",
        ht: 96.0,
        tva: 19.2,
        ttc: 115.2,
        items: ["Receveur douche 90x90", "Bonde extra-plate"],
        style: "bon",
      }),
    },
    extraction: makeExtraction({
      supplier: "Leroy Merlin Pro",
      date: "2026-11-20",
      ht: 96.0,
      tva: 19.2,
      ttc: 115.2,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Bernard (Av. Gambetta)",
      invoiceNumber: "BL-77109",
      modelUsed: "claude_haiku",
      confidence: 0.93,
    }),
    validated: null,
    anomalies: [],
    auditTrail: [],
  },

  // 6. ILLISIBLE - Blurry photo
  {
    id: "doc_006",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "ticket_caisse",
    status: "illisible",
    original: {
      id: "orig_006",
      fileName: "ticket_flou_camion.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 120000,
      capturedAt: "2026-11-19T17:50:00Z",
      captureChannel: "camera_pwa",
      sha256: "ef2d127de37b942baad06145e54b0c61",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "Station Total",
        date: "2026-11-19",
        invoiceNumber: "???",
        ht: 0,
        tva: 0,
        ttc: 74.5,
        items: ["Image trop floue", "Montant partiellement lisible"],
        blurry: true,
        style: "ticket",
      }),
    },
    extraction: makeExtraction({
      supplier: "TotalEnergies (incertain)",
      date: "2026-11-19",
      ht: 62.08,
      tva: 12.42,
      ttc: 74.5,
      tvaRate: 20,
      category: "Carburant & Déplacements",
      scope: "pro",
      chantier: "Déplacements",
      invoiceNumber: "ILLISIBLE",
      modelUsed: "claude_sonnet",
      escalatedToSonnet: true,
      confidence: 0.42,
    }),
    validated: null,
    anomalies: [
      {
        code: "unreadable_blur",
        severity: "error",
        message: "Document marqué « Illisible » : photo trop floue malgré escalade Sonnet. Reprenez la photo ou saisissez manuellement.",
      },
    ],
    auditTrail: [],
  },

  // 7. VALIDE - Factur-X XML
  {
    id: "doc_007",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "factur_x",
    status: "valide",
    original: {
      id: "orig_007",
      fileName: "cedeo_FX-2026-8841.pdf",
      mimeType: "application/pdf",
      sizeBytes: 245000,
      capturedAt: "2026-11-18T11:30:00Z",
      captureChannel: "factur_x",
      rawXml: SAMPLE_FACTUR_X_XML,
      sha256: "e7f6c011776e8db7cd330b54174fd76f",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "CÉDÉO PRO SANITAIRE",
        date: "2026-11-18",
        invoiceNumber: "FX-2026-8841",
        ht: 420.0,
        tva: 84.0,
        ttc: 504.0,
        items: ["Ballon thermodynamique 200L", "Kit raccordement diélectrique", "Factur-X XML intégré (0€ IA)"],
        style: "facture",
      }),
    },
    extraction: makeExtraction({
      supplier: "CÉDÉO PRO SANITAIRE",
      date: "2026-11-18",
      ht: 420.0,
      tva: 84.0,
      ttc: 504.0,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "FX-2026-8841",
      modelUsed: "factur_x_xml",
      confidence: 1.0,
      cost: 0,
    }),
    validated: {
      supplier: "CÉDÉO PRO SANITAIRE",
      date: "2026-11-18",
      ht: 420.0,
      tva: 84.0,
      ttc: 504.0,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "FX-2026-8841",
      validatedAt: "2026-11-18T19:00:00Z",
      validatedBy: "Marc Dupont",
    },
    anomalies: [],
    bankTransactionId: "tx_01",
    auditTrail: [],
  },

  // 8. VALIDE - Point.P (earlier in Nov)
  {
    id: "doc_008",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "facture_fournisseur",
    status: "valide",
    original: {
      id: "orig_008",
      fileName: "point_p_12112026.pdf",
      mimeType: "application/pdf",
      sizeBytes: 198000,
      capturedAt: "2026-11-12T08:45:00Z",
      captureChannel: "email_inbound",
      sha256: "7902699be42c8a8e46fbbb4501726517",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "Point.P Matériaux",
        date: "2026-11-12",
        invoiceNumber: "FA-PP-1182",
        ht: 265.0,
        tva: 53.0,
        ttc: 318.0,
        items: ["Sac mortier colle x10", "Tube PVC 100mm x6", "Coudes 87° x12"],
        style: "facture",
      }),
    },
    extraction: makeExtraction({
      supplier: "Point.P Matériaux",
      date: "2026-11-12",
      ht: 265.0,
      tva: 53.0,
      ttc: 318.0,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Bernard (Av. Gambetta)",
      invoiceNumber: "FA-PP-1182",
      modelUsed: "claude_haiku",
      confidence: 0.98,
    }),
    validated: {
      supplier: "Point.P Matériaux",
      date: "2026-11-12",
      ht: 265.0,
      tva: 53.0,
      ttc: 318.0,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Bernard (Av. Gambetta)",
      invoiceNumber: "FA-PP-1182",
      validatedAt: "2026-11-12T20:10:00Z",
      validatedBy: "Marc Dupont",
    },
    anomalies: [],
    bankTransactionId: "tx_02",
    auditTrail: [],
  },

  // 9. VALIDE - Octobre Point.P
  {
    id: "doc_009",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "ticket_caisse",
    status: "valide",
    original: {
      id: "orig_009",
      fileName: "point_p_octobre.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 310000,
      capturedAt: "2026-10-19T15:10:00Z",
      captureChannel: "camera_pwa",
      sha256: "2c624232cdd221771294dfbb310aca00",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "Point.P Matériaux",
        date: "2026-10-19",
        invoiceNumber: "TK-81203",
        ht: 150.0,
        tva: 30.0,
        ttc: 180.0,
        items: ["Multicouche 16mm 50m", "Tés à sertir x10"],
        style: "ticket",
      }),
    },
    extraction: makeExtraction({
      supplier: "Point.P Matériaux",
      date: "2026-10-19",
      ht: 150.0,
      tva: 30.0,
      ttc: 180.0,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "TK-81203",
      modelUsed: "claude_haiku",
      confidence: 0.96,
    }),
    validated: {
      supplier: "Point.P Matériaux",
      date: "2026-10-19",
      ht: 150.0,
      tva: 30.0,
      ttc: 180.0,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "TK-81203",
      validatedAt: "2026-10-19T21:00:00Z",
      validatedBy: "Marc Dupont",
    },
    anomalies: [],
    bankTransactionId: "tx_03",
    auditTrail: [],
  },

  // 10. VALIDE - Carburant Octobre
  {
    id: "doc_010",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "ticket_caisse",
    status: "valide",
    original: {
      id: "orig_010",
      fileName: "total_gazole_oct.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 220000,
      capturedAt: "2026-10-28T07:55:00Z",
      captureChannel: "camera_pwa",
      sha256: "19581e27de7ced00ff1ce50b2047e7a5",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "TotalEnergies",
        date: "2026-10-28",
        invoiceNumber: "CB-55190",
        ht: 75.0,
        tva: 15.0,
        ttc: 90.0,
        items: ["Gazole Excellium 48.6 L", "Utilitaire Trafic EG-412-KL"],
        style: "ticket",
      }),
    },
    extraction: makeExtraction({
      supplier: "TotalEnergies",
      date: "2026-10-28",
      ht: 75.0,
      tva: 15.0,
      ttc: 90.0,
      tvaRate: 20,
      category: "Carburant & Déplacements",
      scope: "pro",
      chantier: "Déplacements",
      invoiceNumber: "CB-55190",
      modelUsed: "claude_haiku",
      confidence: 0.95,
    }),
    validated: {
      supplier: "TotalEnergies",
      date: "2026-10-28",
      ht: 75.0,
      tva: 15.0,
      ttc: 90.0,
      tvaRate: 20,
      category: "Carburant & Déplacements",
      scope: "pro",
      chantier: "Déplacements",
      invoiceNumber: "CB-55190",
      validatedAt: "2026-10-28T20:00:00Z",
      validatedBy: "Marc Dupont",
    },
    anomalies: [],
    bankTransactionId: "tx_04",
    auditTrail: [],
  },

  // 11. SANS JUSTIFICATIF - Dictée vocale
  {
    id: "doc_011",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "depense_vocale",
    status: "sans_justificatif",
    original: {
      id: "orig_011",
      fileName: "dictee_vocale_20261121.txt",
      mimeType: "text/plain",
      sizeBytes: 128,
      capturedAt: "2026-11-21T11:12:00Z",
      captureChannel: "voice",
      voiceTranscript: "85 euros TTC de joints et raccords chez Point P ce matin pour le chantier Martin",
      sha256: "4a44dc15364204a80fe80e9039455cc1",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "Point.P Matériaux (Dictée vocale)",
        date: "2026-11-21",
        invoiceNumber: "SANS JUSTIFICATIF",
        ht: 70.83,
        tva: 14.17,
        ttc: 85.0,
        items: ["Note vocale : 85€ de joints chez Point P", "Justificatif papier manquant"],
        style: "ticket",
      }),
    },
    extraction: makeExtraction({
      supplier: "Point.P Matériaux",
      date: "2026-11-21",
      ht: 70.83,
      tva: 14.17,
      ttc: 85.0,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "VOCAL-20261121",
      modelUsed: "voice_transcription",
      confidence: 0.91,
    }),
    validated: {
      supplier: "Point.P Matériaux",
      date: "2026-11-21",
      ht: 70.83,
      tva: 14.17,
      ttc: 85.0,
      tvaRate: 20,
      category: "Matériaux & Fournitures",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "VOCAL-20261121",
      notes: "Dépense déclarée à la voix — ticket à retrouver ou attestation.",
      validatedAt: "2026-11-21T11:13:00Z",
      validatedBy: "Marc Dupont",
    },
    anomalies: [],
    auditTrail: [],
  },

  // 12. V1.1 - Facture de vente importée (suivi échéance)
  {
    id: "doc_012",
    orgId: "org_dupont_01",
    ownerId: "usr_marc_01",
    ownerName: "Marc Dupont",
    type: "facture_vente",
    status: "valide",
    original: {
      id: "orig_012",
      fileName: "facture_vente_martin_2026_14.pdf",
      mimeType: "application/pdf",
      sizeBytes: 174000,
      capturedAt: "2026-11-15T16:00:00Z",
      captureChannel: "upload",
      sha256: "6b51d431df5d7f141cbececcf79edf3d",
      previewDataUrl: createReceiptSvgDataUrl({
        supplier: "CLIENT : M. & Mme Martin",
        date: "2026-11-15",
        invoiceNumber: "FV-2026-014",
        ht: 1850.0,
        tva: 185.0,
        ttc: 2035.0,
        items: ["Installation ballon thermodynamique", "TVA 10% rénovation", "Échéance : 2026-12-15 (Non payée)"],
        style: "facture",
      }),
    },
    extraction: makeExtraction({
      supplier: "Client : M. & Mme Martin",
      date: "2026-11-15",
      ht: 1850.0,
      tva: 185.0,
      ttc: 2035.0,
      tvaRate: 10,
      category: "Ventes & Encaissements",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "FV-2026-014",
      modelUsed: "claude_haiku",
      confidence: 0.98,
    }),
    validated: {
      supplier: "Client : M. & Mme Martin",
      date: "2026-11-15",
      ht: 1850.0,
      tva: 185.0,
      ttc: 2035.0,
      tvaRate: 10,
      category: "Ventes & Encaissements",
      scope: "pro",
      chantier: "Chantier Martin (Rue des Lilas)",
      invoiceNumber: "FV-2026-014",
      paymentStatus: "non_payee",
      dueDate: "2026-12-15",
      validatedAt: "2026-11-15T16:05:00Z",
      validatedBy: "Marc Dupont",
    },
    anomalies: [],
    auditTrail: [],
  },
];

export const INITIAL_BANK_TRANSACTIONS: BankTransaction[] = [
  {
    id: "tx_01",
    orgId: "org_dupont_01",
    date: "2026-11-18",
    label: "VIR SEPA CEDEO PRO SANITAIRE",
    supplierHint: "CÉDÉO PRO SANITAIRE",
    amount: 504.0,
    direction: "debit",
    matchedDocumentId: "doc_007",
    status: "matched",
  },
  {
    id: "tx_02",
    orgId: "org_dupont_01",
    date: "2026-11-12",
    label: "PRLV POINT P MATERIAUX",
    supplierHint: "Point.P Matériaux",
    amount: 318.0,
    direction: "debit",
    matchedDocumentId: "doc_008",
    status: "matched",
  },
  {
    id: "tx_03",
    orgId: "org_dupont_01",
    date: "2026-10-19",
    label: "CB POINT P 19/10",
    supplierHint: "Point.P Matériaux",
    amount: 180.0,
    direction: "debit",
    matchedDocumentId: "doc_009",
    status: "matched",
  },
  {
    id: "tx_04",
    orgId: "org_dupont_01",
    date: "2026-10-28",
    label: "CB TOTALENERGIES 28/10",
    supplierHint: "TotalEnergies",
    amount: 90.0,
    direction: "debit",
    matchedDocumentId: "doc_010",
    status: "matched",
  },
  // PIÈCES MANQUANTES !
  {
    id: "tx_05",
    orgId: "org_dupont_01",
    date: "2026-11-14",
    label: "CB REXEL FRANCE PRO 14/11",
    supplierHint: "Rexel France",
    amount: 134.0,
    direction: "debit",
    status: "missing_receipt",
  },
  {
    id: "tx_06",
    orgId: "org_dupont_01",
    date: "2026-11-08",
    label: "CB KILOUTOU LOCATION 08/11",
    supplierHint: "Kiloutou",
    amount: 219.0,
    direction: "debit",
    status: "missing_receipt",
  },
  {
    id: "tx_07",
    orgId: "org_dupont_01",
    date: "2026-11-03",
    label: "CB TOTALENERGIES AUTOROUTE",
    supplierHint: "TotalEnergies",
    amount: 68.5,
    direction: "debit",
    status: "missing_receipt",
  },
];
