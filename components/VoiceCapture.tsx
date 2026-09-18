'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type ScoreKey = 'score_satisfaction' | 'score_performance' | 'score_quality' | 'score_collaboration';

const scoreDefaults: Record<ScoreKey, number> = {
  score_satisfaction: 7,
  score_performance: 7,
  score_quality: 7,
  score_collaboration: 7,
};

export function VoiceCapture() {
  const [auditMessage, setAuditMessage] = useState('');
  const [scores, setScores] = useState(scoreDefaults);
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const supported =
      typeof window !== 'undefined' &&
      !!navigator?.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== 'undefined';

    setIsSupported(supported);
  }, []);

  const updateScore = (key: ScoreKey, value: number) => {
    setScores((prev) => ({ ...prev, [key]: value }));
  };

  const uploadAudio = useCallback(
    async (blob: Blob) => {
      const formData = new FormData();
      formData.append('audio', blob, 'voice-capture.webm');
      formData.append('audit_message', auditMessage.trim() || 'Capture David Maister - audit de confiance');
      formData.append('score_satisfaction', String(scores.score_satisfaction));
      formData.append('score_performance', String(scores.score_performance));
      formData.append('score_quality', String(scores.score_quality));
      formData.append('score_collaboration', String(scores.score_collaboration));

      const response = await fetch('/api/voice/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'Erreur de soumission de l’audio.');
      }

      return data;
    },
    [auditMessage, scores]
  );

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    setIsRecording(false);
  }, []);

  const startRecording = async () => {
    setErrorMessage(null);
    setLastResult(null);

    if (typeof window === 'undefined') {
      setErrorMessage('La capture audio n’est pas disponible hors navigateur.');
      return;
    }

    if (!navigator?.mediaDevices?.getUserMedia) {
      setErrorMessage('Votre navigateur ne supporte pas l’accès au microphone.');
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setErrorMessage('MediaRecorder n’est pas supporté par ce navigateur.');
      return;
    }

    setIsRequestingPermission(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        setIsUploading(true);

        try {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          const result = await uploadAudio(blob);
          setLastResult(`Enregistré : feedbackId=${result.feedbackId}, captureId=${result.captureId}`);
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Erreur inconnue pendant l’envoi.';
          setErrorMessage(message);
        } finally {
          setIsUploading(false);
        }
      };

      recorder.start(1000);
      setIsRecording(true);
    } catch (err) {
      const message =
        err instanceof DOMException
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Erreur inconnue lors de l’accès au microphone.';

      setErrorMessage(message);
    } finally {
      setIsRequestingPermission(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-slate-700 bg-slate-900 p-6 text-white shadow-2xl">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.3em] text-violet-400">VoiceInsight</p>
        <h2 className="mt-2 text-2xl font-bold">Niveau 1 : Éveil</h2>
      </div>

      <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <div>
            <label htmlFor="audit_message" className="mb-2 block text-sm font-medium text-slate-200">
              Audit message
            </label>
            <textarea
              id="audit_message"
              rows={5}
              value={auditMessage}
              onChange={(event) => setAuditMessage(event.target.value)}
              placeholder="Décrivez le moment, la perception et le besoin client..."
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-violet-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(scores) as ScoreKey[]).map((key) => (
              <label key={key} className="block rounded-2xl border border-slate-700 bg-slate-950 p-3">
                <div className="mb-2 flex items-center justify-between text-sm text-slate-200">
                  <span>{key.replace('score_', '').replace('_', ' ')}</span>
                  <strong>{scores[key]}</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={scores[key]}
                  onChange={(event) => updateScore(key, Number(event.target.value))}
                  className="w-full accent-violet-500"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isRequestingPermission || isUploading || (!isSupported && !isRecording)}
            className={[
              'flex h-28 w-28 items-center justify-center self-center rounded-full text-lg font-black transition-all',
              isRecording
                ? 'bg-red-500 ring-4 ring-red-500/30 hover:bg-red-600'
                : 'bg-violet-600 ring-4 ring-violet-500/30 hover:bg-violet-500',
              isRequestingPermission || isUploading ? 'cursor-wait opacity-70' : '',
              !isSupported && !isRecording ? 'cursor-not-allowed opacity-50' : '',
            ].join(' ')}
          >
            {isRequestingPermission ? 'WAIT' : isUploading ? 'UP...' : isRecording ? 'STOP' : 'REC'}
          </button>

          <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 text-xs text-slate-300">
            <p className="font-semibold uppercase tracking-[0.2em] text-slate-400">Payload</p>
            <ul className="mt-3 space-y-1">
              <li>audit_message</li>
              <li>score_satisfaction</li>
              <li>score_performance</li>
              <li>score_quality</li>
              <li>score_collaboration</li>
              <li>audio</li>
            </ul>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="mt-6 rounded-2xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
          {errorMessage}
        </div>
      )}

      {lastResult && (
        <div className="mt-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">
          {lastResult}
        </div>
      )}
    </div>
  );
}
