import { NextResponse } from "next/server";
import crypto from "crypto";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

function hashEmail(email?: string | null): string | null {
  if (!email) return null;
  const secret = process.env.HMAC_SECRET || "voiceinsight-local-secret";
  return crypto.createHmac("sha256", secret).update(email.trim().toLowerCase()).digest("hex");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      pillar_code,
      advice_text,
      self_eval_score,
      environment = "dogfooding",
      context = {},
    } = body;

    if (!pillar_code || !advice_text) {
      return NextResponse.json(
        { error: "pillar_code et advice_text sont requis." },
        { status: 400 }
      );
    }

    const userEmailHash = hashEmail(context.user_email);

    const query = `
      INSERT INTO chat_tiana_recommendations (
        pillar_code, advice_text, self_eval_score, environment,
        organization_id, company_name, department, service_unit,
        user_role, session_id, user_id, user_email, user_email_hash
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      RETURNING id, pillar_code, environment, status, created_at;
    `;

    const values = [
      pillar_code,
      advice_text,
      self_eval_score ?? null,
      environment,
      context.organization_id ?? null,
      context.company_name ?? null,
      context.department ?? null,
      context.service_unit ?? null,
      context.user_role ?? null,
      context.session_id ?? null,
      context.user_id ?? null,
      environment === "production" ? null : (context.user_email ?? null),
      userEmailHash,
    ];

    const { rows } = await pool.query(query, values);
    return NextResponse.json({ ok: true, data: rows[0] }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Erreur d'insertion PostgreSQL", details: err?.message },
      { status: 500 }
    );
  }
}
