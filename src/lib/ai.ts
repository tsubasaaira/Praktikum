import { getIdToken } from 'firebase/auth';
import { auth } from './firebase';

export type AiTask = 'generate-rph' | 'suggest-activities' | 'generate-koko' | 'generate-journal' | 'analyze-template';

export async function askAI(task: AiTask, input: unknown) {
  const token = auth?.currentUser ? await getIdToken(auth.currentUser) : null;
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ task, input }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Permintaan AI tidak berjaya.');
  return payload.result;
}

export async function getAiStatus() {
  try {
    const response = await fetch('/api/ai');
    if (!response.ok) return { gemini: false, groq: false, cloudflare: false };
    return await response.json();
  } catch {
    return { gemini: false, groq: false, cloudflare: false };
  }
}
