const API_BASE = '/api';

async function request(url, options = {}, retries = 2) {
  const token = localStorage.getItem('boulevard_token');
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${url}`, config);
  } catch (e) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, 3000));
      return request(url, options, retries - 1);
    }
    throw new Error('لا يمكن الاتصال بالخادم، تحقق من الإنترنت');
  }

  let data;
  try {
    data = await res.json();
  } catch (e) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, 3000));
      return request(url, options, retries - 1);
    }
    throw new Error('خطأ في الخادم');
  }

  if (res.status === 503 && retries > 0) {
    await new Promise(r => setTimeout(r, 3000));
    return request(url, options, retries - 1);
  }

  if (!res.ok) {
    const err = new Error(data.error || data.message || 'حدث خطأ');
    if (data.registry) err.registry = data.registry;
    if (data.error) err.code = data.error;
    throw err;
  }

  return data;
}

export const api = {
  get: (url) => request(url),
  post: (url, body) => request(url, { method: 'POST', body: JSON.stringify(body) }),
  put: (url, body) => request(url, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (url, body) => request(url, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (url) => request(url, { method: 'DELETE' }),
};
