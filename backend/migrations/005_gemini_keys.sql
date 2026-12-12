CREATE TABLE IF NOT EXISTS gemini_api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), owner_id VARCHAR(255) NOT NULL,
    label VARCHAR(100) NOT NULL, encrypted_key TEXT NOT NULL, last_four VARCHAR(4) NOT NULL,
    selected BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_gemini_keys_owner ON gemini_api_keys(owner_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_gemini_keys_selected ON gemini_api_keys(owner_id) WHERE selected;
CREATE TABLE IF NOT EXISTS gemini_key_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), owner_id VARCHAR(255) NOT NULL,
    key_id UUID NOT NULL REFERENCES gemini_api_keys(id) ON DELETE CASCADE,
    operation VARCHAR(20) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_gemini_key_requests_usage ON gemini_key_requests(owner_id, key_id, created_at);
ALTER TABLE gemini_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE gemini_key_requests ENABLE ROW LEVEL SECURITY;
