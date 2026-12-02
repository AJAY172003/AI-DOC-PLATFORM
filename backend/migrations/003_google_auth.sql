-- Existing rows remain unowned and inaccessible until deliberately assigned.
ALTER TABLE documents ADD COLUMN IF NOT EXISTS owner_id VARCHAR(255);
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS owner_id VARCHAR(255);
ALTER TABLE llm_metrics ADD COLUMN IF NOT EXISTS owner_id VARCHAR(255);
CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
CREATE INDEX IF NOT EXISTS idx_chat_owner ON chat_messages(owner_id);
CREATE INDEX IF NOT EXISTS idx_metrics_owner ON llm_metrics(owner_id);

-- Deny direct access through Supabase's Data API. The backend connection must
-- use a role that bypasses RLS; the backend enforces ownership itself.
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_metrics ENABLE ROW LEVEL SECURITY;
