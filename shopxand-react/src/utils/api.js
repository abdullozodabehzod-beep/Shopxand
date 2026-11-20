// Общие функции для запросов к серверу
export const API = '/api';

export const getToken = () => localStorage.getItem('shopxand_token');

export function authHeaders(extra = {}) {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...extra
  };
}

// Возвращает { ok, status, data } и никогда не бросает ошибку
export async function apiFetch(path, options = {}) {
  try {
    const res = await fetch(API + path, { ...options, headers: authHeaders(options.headers) });
    let data = null;
    try { data = await res.json(); } catch (e) { /* пустой ответ */ }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, data: null };
  }
}
