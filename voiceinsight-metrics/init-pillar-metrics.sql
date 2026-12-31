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

INSERT INTO pillar_measurement_tools (pillar_code, pillar_name, metric_label, widget_type, target_threshold)
VALUES
  ('HIGH_STANDARDS', 'Standards élevés', 'Taux de conformité livrable (%)', 'checklist_score', 95.00),
  ('EMPLOYEE_SATISFACTION', 'Satisfaction des employés', 'Score Pulse anonyme (/100)', 'pulse_slider', 80.00),
  ('QUALITY_CLIENT_RELATIONS', 'Qualité & Relation Client', 'Say-Do Ratio (%)', 'ratio_tracker', 90.00),
  ('TRUST', 'Confiance & Respect', 'Ratio observations OSBD (%)', 'osbd_thermostat', 85.00),
  ('TEAMWORK_SHARING', 'Collaboration & Partage', 'Taux de blocages résolus (%)', 'handoff_matrix', 85.00),
  ('COMMUNICATION', 'Communication & Transparence', 'Délai moyen de feedback (h)', 'response_timer', 24.00),
  ('COACHING_GROWTH', 'Développement & Coaching', 'Ratio temps coaching (%)', 'growth_journal', 15.00),
  ('EMPOWERMENT', 'Autonomie & Responsabilisation', 'Décisions prises sans escalade (%)', 'autonomy_gauge', 75.00),
  ('FINANCIAL_RESULTS', 'Performance Financière', 'Indice de marge / rétention (%)', 'impact_dashboard', 80.00)
ON CONFLICT (pillar_code) DO UPDATE SET
  pillar_name = EXCLUDED.pillar_name,
  metric_label = EXCLUDED.metric_label,
  widget_type = EXCLUDED.widget_type,
  target_threshold = EXCLUDED.target_threshold;
