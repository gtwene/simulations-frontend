const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002/api';

export const getToken = () => (typeof window === 'undefined' ? null : localStorage.getItem('sgh_token'));
export const setToken = (t) => (t ? localStorage.setItem('sgh_token', t) : localStorage.removeItem('sgh_token'));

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
