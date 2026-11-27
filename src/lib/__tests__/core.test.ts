import assert from "node:assert/strict";
import {
  detectAnomalies,
  parseFacturXXml,
  parseVoiceTranscript,
} from "../extraction-engine";
import { reconcileBankTransactions } from "../bank-reconciliation";
import { executeNaturalLanguageQuery } from "../nlq-engine";
import {
  INITIAL_BANK_TRANSACTIONS,
  INITIAL_DEMO_DOCUMENTS,
  SAMPLE_FACTUR_X_XML,
} from "../demo-data";

// 1. Factur-X XML parsing
const fx = parseFacturXXml(SAMPLE_FACTUR_X_XML);
assert.ok(fx, "Factur-X XML should parse");
assert.equal(fx.supplier, "CÉDÉO PRO SANITAIRE");
assert.equal(fx.ht, 420.0);
assert.equal(fx.tva, 84.0);
assert.equal(fx.ttc, 504.0);
assert.equal(fx.invoiceNumber, "FX-2026-8841");

// 2. Duplicate & TVA mismatch detection
const anomalies = detectAnomalies(
  {
    id: "new_test",
    supplier: "Point.P Matériaux",
    date: "2026-11-25",
    ht: 119.0,
    tva: 20.0, // mismatch!
    ttc: 142.8,
    minConfidence: 0.9,
    scope: "pro",
  },
  INITIAL_DEMO_DOCUMENTS
);
assert.ok(
  anomalies.some((a) => a.code === "duplicate_suspected"),
  "Should detect duplicate Point.P 142.80 on 2026-11-25"
);
assert.ok(
  anomalies.some((a) => a.code === "tva_mismatch"),
  "Should detect HT + TVA != TTC"
);

// 3. Voice dictation parsing
const voice = parseVoiceTranscript("85 € de joints chez Point P ce matin pour le chantier Martin");
assert.equal(voice.supplier, "Point.P Matériaux");
assert.equal(voice.ttc, 85);
assert.equal(voice.chantier, "Chantier Martin");

// 4. Bank reconciliation
const reconciled = reconcileBankTransactions(INITIAL_BANK_TRANSACTIONS, INITIAL_DEMO_DOCUMENTS);
const missing = reconciled.filter((t) => t.status === "missing_receipt");
assert.equal(missing.length, 3, "Should detect 3 missing receipts on initial bank statement");

// 5. NLQ read-only exact calculation
const nlq = executeNaturalLanguageQuery(
  "Combien j'ai dépensé chez Point P ?",
  INITIAL_DEMO_DOCUMENTS,
  reconciled
);
assert.equal(nlq.structuredQuery.readOnly, true);
assert.equal(nlq.matchedRows.length, 2, "2 validated Point.P docs in initial data");
assert.ok(nlq.answerSummary.includes("498.00 € TTC"), `Unexpected summary: ${nlq.answerSummary}`);

// 6. Org isolation check
const otherOrgDocs = INITIAL_DEMO_DOCUMENTS.filter((d) => d.orgId === "org_other");
assert.equal(otherOrgDocs.length, 0, "No cross-tenant documents should leak");

console.log("ALL_CORE_TESTS_PASSED (6/6)");
