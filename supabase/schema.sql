-- Schéma Postgres / Supabase (Jour 1) avec isolation multi-tenant par RLS

CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  trade TEXT,
  siret TEXT,
  dedicated_inbox_email TEXT UNIQUE NOT NULL,
  plan TEXT NOT NULL DEFAULT 'pro' CHECK (plan IN ('solo', 'pro', 'equipe')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('artisan_owner', 'employee', 'accountant')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES users(id),
  doc_type TEXT NOT NULL CHECK (doc_type IN (
    'ticket_caisse', 'facture_fournisseur', 'factur_x',
    'bon_livraison', 'depense_vocale', 'facture_vente', 'bon_commande'
  )),
  status TEXT NOT NULL DEFAULT 'a_traiter' CHECK (status IN (
    'a_traiter', 'mis_de_cote', 'valide', 'sans_justificatif', 'illisible', 'rejete'
  )),
  original_storage_path TEXT NOT NULL,
  original_sha256 TEXT NOT NULL,
  capture_channel TEXT NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE extractions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  model_used TEXT NOT NULL,
  escalated_to_sonnet BOOLEAN NOT NULL DEFAULT false,
  extraction_cost_eur NUMERIC(10, 5) NOT NULL DEFAULT 0,
  fields_json JSONB NOT NULL,
  anomalies_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  extracted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE validations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID UNIQUE NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  validated_by UUID NOT NULL REFERENCES users(id),
  supplier TEXT NOT NULL,
  doc_date DATE NOT NULL,
  ht NUMERIC(12, 2) NOT NULL,
  tva NUMERIC(12, 2) NOT NULL,
  ttc NUMERIC(12, 2) NOT NULL,
  tva_rate NUMERIC(5, 2) NOT NULL,
  category TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('pro', 'perso')),
  chantier TEXT,
  invoice_number TEXT,
  validated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE bank_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  tx_date DATE NOT NULL,
  label TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL,
  matched_document_id UUID REFERENCES documents(id),
  status TEXT NOT NULL DEFAULT 'missing_receipt' CHECK (status IN ('matched', 'missing_receipt', 'ignored'))
);

CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  job_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'done', 'failed')),
  attempts INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_isolation_documents ON documents
  USING (org_id IN (SELECT org_id FROM users WHERE id = auth.uid()));

CREATE POLICY org_isolation_bank ON bank_transactions
  USING (org_id IN (SELECT org_id FROM users WHERE id = auth.uid()));
