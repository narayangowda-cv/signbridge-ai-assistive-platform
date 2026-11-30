const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface PredictResponse {
  prediction: string;
  confidence: number;
  phrase: string;
  translation: string;
  grammar_corrected: string;
}

export interface PhraseItem {
  id?: number;
  sign_key: string;
  english_text: string;
  category: string;
  difficulty?: string;
  animation_url?: string;
}

export async function predictGesture(landmarks: number[][]): Promise<PredictResponse> {
  const response = await fetch(`${API_BASE_URL}/predict`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ landmarks }),
  });
  if (!response.ok) {
    throw new Error(`Prediction API failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchPhrases(category?: string): Promise<PhraseItem[]> {
  const url = category ? `${API_BASE_URL}/phrases?category=${encodeURIComponent(category)}` : `${API_BASE_URL}/phrases`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch phrases`);
  }
  return response.json();
}

export async function fetchEmergencyPhrases(): Promise<PhraseItem[]> {
  const response = await fetch(`${API_BASE_URL}/emergency`);
  if (!response.ok) {
    throw new Error(`Failed to fetch emergency phrases`);
  }
  return response.json();
}

export async function saveHistory(item: { text: string; translation_type: string; confidence?: number }) {
  const response = await fetch(`${API_BASE_URL}/history`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  });
  if (!response.ok) {
    throw new Error('Failed to save history');
  }
  return response.json();
}

export async function fetchHistory() {
  const response = await fetch(`${API_BASE_URL}/history`);
  if (!response.ok) {
    throw new Error('Failed to fetch history');
  }
  return response.json();
}

export async function adminLogin(username: string, role: string = 'admin') {
  const response = await fetch(`${API_BASE_URL}/admin/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, role }),
  });
  if (!response.ok) {
    throw new Error('Admin authentication failed');
  }
  return response.json();
}

export async function adminUpsertPhrase(phrase: PhraseItem, token: string) {
  const response = await fetch(`${API_BASE_URL}/admin/phrases`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(phrase),
  });
  if (!response.ok) {
    throw new Error('Unauthorized or failed to upsert phrase');
  }
  return response.json();
}
