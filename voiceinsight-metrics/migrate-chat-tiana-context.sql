CREATE TABLE IF NOT EXISTS pillar_measurement_tools (
    id SERIAL PRIMARY KEY,
    pillar_code VARCHAR(30) UNIQUE NOT NULL,
    pillar_name VARCHAR(100) NOT NULL,
    metric_label VARCHAR(120) NOT NULL,
    widget_type VARCHAR(50) NOT NULL,
    target_threshold NUMERIC(5,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_tiana_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pillar_code VARCHAR(30) NOT NULL REFERENCES pillar_measurement_tools(pillar_code),
    advice_text TEXT NOT NULL,
    self_eval_score NUMERIC(4,2) CHECK (self_eval_score >= 0 AND self_eval_score <= 10),
    measured_value NUMERIC(6,2),
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Séparation Dogfooding / Production et contexte entreprise / utilisateur
ALTER TABLE chat_tiana_recommendations
  ADD COLUMN IF NOT EXISTS environment VARCHAR(20) NOT NULL DEFAULT 'dogfooding'
    CHECK (environment IN ('dogfooding', 'staging', 'production')),
  ADD COLUMN IF NOT EXISTS organization_id UUID,
  ADD COLUMN IF NOT EXISTS company_name VARCHAR(150),
  ADD COLUMN IF NOT EXISTS department VARCHAR(100),
  ADD COLUMN IF NOT EXISTS service_unit VARCHAR(100),
  ADD COLUMN IF NOT EXISTS user_role VARCHAR(100),
  ADD COLUMN IF NOT EXISTS session_id VARCHAR(120),
  ADD COLUMN IF NOT EXISTS user_id VARCHAR(120),
  ADD COLUMN IF NOT EXISTS user_email VARCHAR(255),
  ADD COLUMN IF NOT EXISTS user_email_hash VARCHAR(64);

-- Index utiles pour filtrer rapidement les tableaux de bord par entreprise / environnement
CREATE INDEX IF NOT EXISTS idx_ctr_env_org
  ON chat_tiana_recommendations (environment, organization_id);
CREATE INDEX IF NOT EXISTS idx_ctr_session
  ON chat_tiana_recommendations (session_id);
CREATE INDEX IF NOT EXISTS idx_ctr_pillar
  ON chat_tiana_recommendations (pillar_code);
