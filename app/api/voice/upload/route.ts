import { promises as fs } from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { Client } from 'pg';

const isValidInt = (value: FormDataEntryValue | null, min = 1, max = 10) => {
  if (value === null) return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return num >= min && num <= max ? num : null;
};

export async function POST(req: Request) {
  const formData = await req.formData();
  const audioFile = formData.get('audio');
  const auditMessage = String(formData.get('audit_message') ?? '').trim();
  const durationSecondsRaw = formData.get('duration_seconds');
  const userId = formData.get('user_id');
  const teamId = formData.get('team_id');

  if (!(audioFile instanceof File)) {
    return NextResponse.json({ error: 'Fichier audio manquant dans le champ "audio".' }, { status: 400 });
  }

  if (!auditMessage) {
    return NextResponse.json({ error: 'Le champ "audit_message" est requis.' }, { status: 400 });
  }

  const uploadDir = path.join(process.cwd(), 'data', 'uploads');
  await fs.mkdir(uploadDir, { recursive: true });

  const timestamp = Date.now();
  const extension = audioFile.name.includes('.') ? path.extname(audioFile.name) : '.webm';
  const storageName = `voice-${timestamp}${extension}`;
  const filePath = path.join(uploadDir, storageName);

  const arrayBuffer = await audioFile.arrayBuffer();
  await fs.writeFile(filePath, Buffer.from(arrayBuffer));

  const relativePath = path.posix.join('data', 'uploads', storageName);

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    return NextResponse.json({ error: 'DATABASE_URL manquante.' }, { status: 500 });
  }

  const client = new Client({ connectionString: dbUrl });

  try {
    await client.connect();

    const feedbackValues = [
      userId && typeof userId === 'string' ? userId : null,
      teamId && typeof teamId === 'string' ? teamId : null,
      auditMessage,
      isValidInt(formData.get('score_satisfaction')),
      isValidInt(formData.get('score_performance')),
      isValidInt(formData.get('score_quality')),
      isValidInt(formData.get('score_collaboration')),
    ];

    const feedbackQuery = `
      INSERT INTO feedbacks (
        user_id,
        team_id,
        audit_message,
        score_satisfaction,
        score_performance,
        score_quality,
        score_collaboration
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `;

    const feedbackResult = await client.query(feedbackQuery, feedbackValues);
    const feedbackId = feedbackResult.rows[0]?.id;

    if (!feedbackId) {
      throw new Error('Insertion feedback impossible; aucune ligne retournée.');
    }

    const durationSeconds = durationSecondsRaw === null ? null : Number(durationSecondsRaw);
    const mimeType = audioFile.type || 'audio/webm';

    const captureQuery = `
      INSERT INTO voice_captures (
        feedback_id,
        file_path,
        duration_seconds,
        mime_type
      ) VALUES ($1, $2, $3, $4)
      RETURNING id
    `;

    const captureResult = await client.query(captureQuery, [
      feedbackId,
      relativePath,
      Number.isFinite(durationSeconds) ? durationSeconds : null,
      mimeType,
    ]);

    return NextResponse.json({
      success: true,
      feedbackId,
      captureId: captureResult.rows[0]?.id,
      filePath: relativePath,
      mimeType,
    });
  } catch (error: any) {
    console.error('Erreur upload voice:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l’enregistrement de la capture audio.' },
      { status: 500 }
    );
  } finally {
    await client.end().catch(() => undefined);
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    contract: {
      method: 'POST',
      fields: {
        audio: 'Fichier audio requis',
        audit_message: 'Texte requis',
        user_id: 'UUID optionnel',
        team_id: 'UUID optionnel',
        score_satisfaction: '1..10 optionnel',
        score_performance: '1..10 optionnel',
        score_quality: '1..10 optionnel',
        score_collaboration: '1..10 optionnel',
        duration_seconds: 'Nombre optionnel',
      },
    },
  });
}
