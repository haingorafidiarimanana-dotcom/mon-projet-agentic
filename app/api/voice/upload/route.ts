import { NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.DB_HOST || 'Zenbook.local',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'tiana',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'voiceinsight',
  connectionTimeoutMillis: 5000,
});

const corsHeaders = {
  'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || 'http://localhost:3001',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const audit_message = formData.get('audit_message') as string || 'Capture sans texte';
    const score_satisfaction = parseInt(formData.get('score_satisfaction') as string || '7', 10);
    const score_performance = parseInt(formData.get('score_performance') as string || '7', 10);
    const score_quality = parseInt(formData.get('score_quality') as string || '7', 10);
    const score_collaboration = parseInt(formData.get('score_collaboration') as string || '7', 10);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const feedbackRes = await client.query(
        `INSERT INTO feedbacks (audit_message, score_satisfaction, score_performance, score_quality, score_collaboration)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [audit_message, score_satisfaction, score_performance, score_quality, score_collaboration]
      );
      const feedbackId = feedbackRes.rows[0].id;

      await client.query(
        `INSERT INTO voice_captures (feedback_id, file_path, duration_seconds, mime_type)
         VALUES ($1, $2, $3, $4)`,
        [feedbackId, 'data/uploads/voice-web.webm', 3.0, 'audio/webm']
      );
      await client.query('COMMIT');

      return NextResponse.json(
        { success: true, id: feedbackId },
        { status: 200, headers: corsHeaders }
      );
    } catch (dbErr: any) {
      await client.query('ROLLBACK');
      throw dbErr;
    } finally {
      client.release();
    }
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message },
      { status: 500, headers: corsHeaders }
    );
  }
}
