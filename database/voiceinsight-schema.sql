CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS feedbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  team_id UUID,
  audit_message TEXT NOT NULL,
  score_satisfaction INT CHECK (score_satisfaction BETWEEN 1 AND 10),
  score_performance INT CHECK (score_performance BETWEEN 1 AND 10),
  score_quality INT CHECK (score_quality BETWEEN 1 AND 10),
  score_collaboration INT CHECK (score_collaboration BETWEEN 1 AND 10),
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS voice_captures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id UUID REFERENCES feedbacks(id) ON DELETE CASCADE,
  file_path TEXT,
  duration_seconds NUMERIC(5,2),
  mime_type VARCHAR(50) DEFAULT 'audio/webm',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
