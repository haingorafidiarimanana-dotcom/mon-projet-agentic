import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY absente du fichier .env.local' },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const { prompt } = await req.json();

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt || 'Bonjour',
    });

    return NextResponse.json({ text: response.text });
  } catch (error: any) {
    console.error('Erreur API Gemini :', error);
    return NextResponse.json(
      { error: error.message || 'Erreur serveur Gemini' },
      { status: 500 }
    );
  }
}
