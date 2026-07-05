const API = (() => {
  const BASE = '';

  function getToken() {
    return localStorage.getItem('aihub-token');
  }

  function setToken(token) {
    localStorage.setItem('aihub-token', token);
  }

  function clearToken() {
    localStorage.removeItem('aihub-token');
    localStorage.removeItem('aihub-user');
  }

  function setUser(user) {
    localStorage.setItem('aihub-user', JSON.stringify(user));
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem('aihub-user'));
    } catch {
      return null;
    }
  }

  async function request(method, path, body = null, isForm = false) {
    const headers = {};
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const options = { method, headers };

    if (body) {
      if (isForm) {
        options.body = body;
      } else {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
      }
    }

    const res = await fetch(`${BASE}${path}`, options);

    if (res.status === 401) {
      clearToken();
      window.location.href = '/login';
      return;
    }

    if (res.status === 204) return null;

    const data = await res.json();

    if (!res.ok) {
      const msg = data?.detail || 'Erro inesperado. Tente novamente.';
      throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }

    return data;
  }

  return {
    getToken,
    setToken,
    clearToken,
    setUser,
    getUser,

    auth: {
      register: (name, email, password) =>
        request('POST', '/api/auth/register', { name, email, password }),
      login: (email, password) => {
        const form = new URLSearchParams();
        form.append('username', email);
        form.append('password', password);
        return request('POST', '/api/auth/login', form, true);
      },
      me: () => request('GET', '/api/auth/me'),
      setApiKey: (api_key) => request('PATCH', '/api/auth/api-key', { api_key }),
    },

    chat: {
      send: (content, conversationId = null) =>
        request('POST', '/api/chat/message', { content, conversation_id: conversationId }),
      messages: (conversationId) =>
        request('GET', `/api/chat/${conversationId}/messages`),
    },

    history: {
      list: () => request('GET', '/api/history'),
      get: (id) => request('GET', `/api/history/${id}`),
      rename: (id, title) => request('PATCH', `/api/history/${id}/rename`, { title }),
      delete: (id) => request('DELETE', `/api/history/${id}`),
      deleteAll: () => request('DELETE', '/api/history'),
    },

    tools: {
      summarize: (text) => request('POST', '/api/tools/summarize', { text }),
      translate: (text, language) => request('POST', '/api/tools/translate', { text, language }),
      generate: (content_type, context) => request('POST', '/api/tools/generate', { content_type, context }),
      explainCode: (code) => request('POST', '/api/tools/explain-code', { code }),
      fixCode: (code) => request('POST', '/api/tools/fix-code', { code }),
      ideas: (topic, count) => request('POST', '/api/tools/ideas', { topic, count }),
      studyExplain: (topic) => request('POST', '/api/tools/study/explain', { topic }),
      studyQuestions: (content, count) => request('POST', '/api/tools/study/questions', { content, count }),
      studySummary: (content) => request('POST', '/api/tools/study/summary', { content }),
      chatWithFile: (file_content, question) => request('POST', '/api/tools/chat-with-file', { file_content, question }),
    },

    files: {
      upload: (formData) => request('POST', '/api/files/upload', formData, true),
      list: () => request('GET', '/api/files'),
      get: (id) => request('GET', `/api/files/${id}`),
      delete: (id) => request('DELETE', `/api/files/${id}`),
    },
  };
})();
