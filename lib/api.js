const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002/api';

export const getToken = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('sgh_token') || sessionStorage.getItem('sgh_token');
};

export const setToken = (t, { remember = true } = {}) => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('sgh_token');
  sessionStorage.removeItem('sgh_token');
  if (!t) return;
  if (remember) localStorage.setItem('sgh_token', t);
  else sessionStorage.setItem('sgh_token', t);
};

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API}${path}`, {
    method, headers, body: form || (body ? JSON.stringify(body) : undefined)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function downloadDoc(doc) {
  const res = await fetch(`${API}/simulations/documents/${doc.id}/download`, {
    headers: { Authorization: `Bearer ${getToken()}` }
  });
  if (!res.ok) return alert('Could not download this file.');
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url; a.download = doc.filename; a.click();
  URL.revokeObjectURL(url);
}

export async function fetchTtsAudio({ text, voice = 'nova', speed = 1 }) {
  const token = getToken();
  if (!token) {
    const err = new Error('Not authenticated');
    err.fallback = true;
    throw err;
  }
  const res = await fetch(`${API}/simulations/tts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ text, voice, speed }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || 'TTS request failed');
    err.fallback = Boolean(data.fallback || res.status >= 500 || res.status === 401);
    throw err;
  }
  return res.blob();
}
