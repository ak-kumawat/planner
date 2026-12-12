async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  authStatus: () => request('/api/auth/status'),
  login: (passcode) => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ passcode }) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  getState: () => request('/api/state'),
  patchSettings: (body) => request('/api/settings', { method: 'PATCH', body: JSON.stringify(body) }),
  saveTimer: (body) => request('/api/timer', { method: 'PUT', body: JSON.stringify(body) }),
  logSession: (body) => request('/api/sessions', { method: 'POST', body: JSON.stringify(body) }),
  deleteSession: (id) => request(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createModule: (body) => request('/api/modules', { method: 'POST', body: JSON.stringify(body) }),
  updateModule: (id, body) =>
    request(`/api/modules/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteModule: (id) => request(`/api/modules/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createTask: (body) => request('/api/tasks', { method: 'POST', body: JSON.stringify(body) }),
  createTasksBatch: (items) =>
    request('/api/tasks/batch', { method: 'POST', body: JSON.stringify({ items }) }),
  updateTask: (id, body) =>
    request(`/api/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteTask: (id) => request(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createProject: (body) => request('/api/projects', { method: 'POST', body: JSON.stringify(body) }),
  updateProject: (id, body) =>
    request(`/api/projects/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  generateAiPlan: (body) => request('/api/ai/plan', { method: 'POST', body: JSON.stringify(body) })
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function pad3(n) {
  return String(Math.max(0, Math.floor(n))).padStart(3, '0');
}

export function formatStopwatchParts(totalMs) {
  const clamped = Math.max(0, Math.floor(totalMs));
  const millis = clamped % 1000;
  const totalSec = Math.floor(clamped / 1000);
  const seconds = totalSec % 60;
  const minutes = Math.floor(totalSec / 60) % 60;
  const hours = Math.floor(totalSec / 3600);
  return {
    hms: `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`,
    ms: pad3(millis),
    full: `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}.${pad3(millis)}`
  };
}

export function formatCountdownParts(remainingMs) {
  const clamped = Math.max(0, Math.floor(remainingMs));
  const millis = clamped % 1000;
  const totalSec = Math.floor(clamped / 1000);
  const seconds = totalSec % 60;
  const minutes = Math.floor(totalSec / 60) % 60;
  const hours = Math.floor(totalSec / 3600) % 24;
  const days = Math.floor(totalSec / 86400);

  return {
    days: String(days).padStart(3, '0'),
    hours: pad2(hours),
    minutes: pad2(minutes),
    seconds: pad2(seconds),
    millis: pad3(millis),
    totalSecondsStr: `${totalSec.toLocaleString()}.${pad3(millis)} s`,
    totalMillisStr: `${clamped.toLocaleString()} ms`
  };
}

export function formatDurationReadable(ms) {
  const clamped = Math.max(0, Math.floor(ms));
  const millis = clamped % 1000;
  const totalSec = Math.floor(clamped / 1000);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60) % 60;
  const hrs = Math.floor(totalSec / 3600);
  if (hrs > 0) return `${pad2(hrs)}h ${pad2(min)}m ${pad2(sec)}.${pad3(millis)}s`;
  if (min > 0) return `${pad2(min)}m ${pad2(sec)}.${pad3(millis)}s`;
  return `${pad2(sec)}.${pad3(millis)}s`;
}

export function formatHours(ms) {
  return `${(Number(ms || 0) / 3600000).toFixed(2)}h`;
}

export function renderSafeMarkdown(md) {
  const lines = String(md || '').split('\n');
  let html = '';
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html += '</ul>';
      inUl = false;
    }
    if (inOl) {
      html += '</ol>';
      inOl = false;
    }
  };

  const inlineFormat = (txt) =>
    escapeHtml(txt)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/_(.+?)_/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code class="mono">$1</code>');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }
    if (line.startsWith('#### ')) {
      closeLists();
      html += `<h4>${inlineFormat(line.slice(5))}</h4>`;
    } else if (line.startsWith('### ')) {
      closeLists();
      html += `<h3>${inlineFormat(line.slice(4))}</h3>`;
    } else if (line.startsWith('> ')) {
      closeLists();
      html += `<blockquote>${inlineFormat(line.slice(2))}</blockquote>`;
    } else if (/^[-*] /.test(line)) {
      if (inOl) { html += '</ol>'; inOl = false; }
      if (!inUl) { html += '<ul>'; inUl = true; }
      html += `<li>${inlineFormat(line.slice(2))}</li>`;
    } else if (/^\d+\. /.test(line)) {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (!inOl) { html += '<ol>'; inOl = true; }
      html += `<li>${inlineFormat(line.replace(/^\d+\. /, ''))}</li>`;
    } else {
      closeLists();
      html += `<p>${inlineFormat(line)}</p>`;
    }
  }
  closeLists();
  return html;
}
