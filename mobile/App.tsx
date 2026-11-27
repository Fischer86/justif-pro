import React, { useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  DEMO_ORG,
  INITIAL_BANK_TRANSACTIONS,
  INITIAL_DEMO_DOCUMENTS,
} from "../src/lib/demo-data";
import { parseVoiceTranscript } from "../src/lib/extraction-engine";
import { reconcileBankTransactions } from "../src/lib/bank-reconciliation";
import { executeNaturalLanguageQuery } from "../src/lib/nlq-engine";
import { JustifDocument } from "../src/lib/types";

type Tab = "accueil" | "pieces" | "banque" | "chiffres";

export default function App() {
  const [tab, setTab] = useState<Tab>("accueil");
  const [documents, setDocuments] = useState<JustifDocument[]>(INITIAL_DEMO_DOCUMENTS);
  const [voiceInput, setVoiceInput] = useState("85 € de joints chez Point P ce matin");
  const [question, setQuestion] = useState("Combien j'ai dépensé chez Point P ?");

  const bankTransactions = useMemo(
    () => reconcileBankTransactions(INITIAL_BANK_TRANSACTIONS, documents),
    [documents]
  );

  const pendingDocs = documents.filter((d) => d.status === "a_traiter");
  const validatedPro = documents.filter(
    (d) =>
      d.status === "valide" &&
      d.validated &&
      d.validated.scope === "pro" &&
      d.type !== "facture_vente"
  );
  const totalValidatedTtc = validatedPro.reduce((s, d) => s + (d.validated?.ttc ?? 0), 0);
  const missingBank = bankTransactions.filter((t) => t.status === "missing_receipt");

  const nlqResult = useMemo(
    () => executeNaturalLanguageQuery(question, documents, bankTransactions),
    [question, documents, bankTransactions]
  );

  const handleValidateFirst = (docId: string) => {
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== docId || !d.extraction) return d;
        return {
          ...d,
          status: "valide",
          validated: {
            supplier: d.extraction.supplier.value,
            date: d.extraction.date.value,
            ht: d.extraction.ht.value,
            tva: d.extraction.tva.value,
            ttc: d.extraction.ttc.value,
            tvaRate: d.extraction.tvaRate.value,
            category: d.extraction.category.value,
            scope: d.extraction.scope.value,
            chantier: d.extraction.chantier.value,
            invoiceNumber: d.extraction.invoiceNumber.value,
            validatedAt: new Date().toISOString(),
            validatedBy: "Marc Dupont (Mobile)",
          },
        };
      })
    );
  };

  const handleCreateVoice = () => {
    const parsed = parseVoiceTranscript(voiceInput);
    const newDoc: JustifDocument = {
      id: `doc_rn_${Date.now()}`,
      orgId: DEMO_ORG.id,
      ownerId: "usr_marc_01",
      ownerName: "Marc Dupont",
      type: "depense_vocale",
      status: "sans_justificatif",
      original: {
        id: `orig_rn_${Date.now()}`,
        fileName: `dictee_${parsed.date}.txt`,
        mimeType: "text/plain",
        sizeBytes: voiceInput.length,
        capturedAt: new Date().toISOString(),
        captureChannel: "voice",
        voiceTranscript: voiceInput,
        previewDataUrl: "",
        sha256: `rn_${Date.now()}`,
      },
      extraction: null,
      validated: {
        supplier: parsed.supplier,
        date: parsed.date,
        ht: parsed.ht,
        tva: parsed.tva,
        ttc: parsed.ttc,
        tvaRate: 20,
        category: parsed.category,
        scope: parsed.scope,
        chantier: parsed.chantier,
        invoiceNumber: `VOCAL-${parsed.date}`,
        validatedAt: new Date().toISOString(),
        validatedBy: "Marc Dupont",
      },
      anomalies: [],
      auditTrail: [],
    };
    setDocuments((prev) => [newDoc, ...prev]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.brand}>JustifPro</Text>
        <Text style={styles.orgName}>{DEMO_ORG.name}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {tab === "accueil" && (
          <View style={styles.section}>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>Dépenses pro validées</Text>
              <Text style={styles.heroAmount}>{totalValidatedTtc.toFixed(2)} €</Text>
              <Text style={styles.heroSub}>
                {pendingDocs.length} à vérifier • {missingBank.length} pièce(s) manquante(s)
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Dictée vocale rapide</Text>
              <TextInput
                value={voiceInput}
                onChangeText={setVoiceInput}
                style={styles.input}
                placeholder="Ex: 85 € de joints chez Point P"
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateVoice}>
                <Text style={styles.primaryBtnText}>Créer sans justificatif</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {tab === "pieces" && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>À traiter ({pendingDocs.length})</Text>
            {pendingDocs.map((d) => (
              <View key={d.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>
                    {d.extraction?.supplier.value ?? d.original.fileName}
                  </Text>
                  <Text style={styles.amount}>
                    {(d.extraction?.ttc.value ?? 0).toFixed(2)} €
                  </Text>
                </View>
                <Text style={styles.meta}>
                  {d.extraction?.date.value} • {d.extraction?.chantier.value}
                </Text>
                {d.anomalies.map((a, i) => (
                  <Text key={i} style={styles.alertText}>
                    ⚠ {a.message}
                  </Text>
                ))}
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => handleValidateFirst(d.id)}
                >
                  <Text style={styles.primaryBtnText}>Valider maintenant</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {tab === "banque" && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pièces manquantes ({missingBank.length})</Text>
            {missingBank.map((tx) => (
              <View key={tx.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{tx.label}</Text>
                  <Text style={styles.alertAmount}>-{tx.amount.toFixed(2)} €</Text>
                </View>
                <Text style={styles.meta}>{tx.date} • Aucun justificatif trouvé</Text>
              </View>
            ))}
          </View>
        )}

        {tab === "chiffres" && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Question en langage naturel</Text>
            <TextInput
              value={question}
              onChangeText={setQuestion}
              style={styles.input}
              placeholder="Posez une question sur vos chiffres..."
            />
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{nlqResult.answerSummary}</Text>
              <Text style={styles.mono}>{nlqResult.sqlPreview}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.tabBar}>
        {(["accueil", "pieces", "banque", "chiffres"] as Tab[]).map((t) => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={styles.tabItem}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f5f8" },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: { fontSize: 18, fontWeight: "800", color: "#111214" },
  orgName: { fontSize: 12, color: "#525252" },
  scroll: { padding: 16, paddingBottom: 80 },
  section: { gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#111214" },
  heroCard: { backgroundColor: "#111214", borderRadius: 24, padding: 20, gap: 6 },
  heroLabel: { fontSize: 12, color: "#a3a3a3" },
  heroAmount: { fontSize: 32, fontWeight: "800", color: "#ffffff" },
  heroSub: { fontSize: 12, color: "#d4d4d4" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    gap: 8,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontSize: 14, fontWeight: "700", color: "#111214", flex: 1 },
  amount: { fontSize: 14, fontWeight: "700", color: "#111214" },
  alertAmount: { fontSize: 14, fontWeight: "700", color: "#be123c" },
  meta: { fontSize: 12, color: "#525252" },
  alertText: { fontSize: 12, color: "#be123c" },
  mono: { fontSize: 11, color: "#525252", fontFamily: "monospace" },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 14,
    padding: 12,
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: "#0052FF",
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: "center",
  },
  primaryBtnText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    paddingVertical: 10,
  },
  tabItem: { flex: 1, alignItems: "center" },
  tabText: { fontSize: 12, fontWeight: "600", color: "#737373" },
  tabTextActive: { color: "#0052FF", fontWeight: "700" },
});
