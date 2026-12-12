import {
  createModule,
  createProject,
  createTask,
  createTasksBatch,
  deleteModule,
  deleteSession,
  deleteTask,
  getActiveTimer,
  getDbMode,
  getFullState,
  logSession,
  updateActiveTimer,
  updateModule,
  updateProject,
  updateSettings,
  updateTask
} from './db.js';
import { generatePlacementPlan } from './aiPlanner.js';
import {
  buildSessionCookieHeader,
  createSessionToken,
  isAuthEnabled,
  isRequestAuthenticated,
  verifyPasscode
} from './auth.js';

export function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

export function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      const trimmed = req.body.trim();
      if (!trimmed) return Promise.resolve({});
      try {
        return Promise.resolve(JSON.parse(trimmed));
      } catch {
        const err = new Error('Invalid JSON request body');
        err.statusCode = 400;
        return Promise.reject(err);
      }
    }
    if (Buffer.isBuffer(req.body)) {
      const trimmed = req.body.toString('utf8').trim();
      if (!trimmed) return Promise.resolve({});
      try {
        return Promise.resolve(JSON.parse(trimmed));
      } catch {
        const err = new Error('Invalid JSON request body');
        err.statusCode = 400;
        return Promise.reject(err);
      }
    }
    if (typeof req.body === 'object' && req.body !== null) {
      return Promise.resolve(req.body);
    }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        const err = new Error('Request payload too large');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim();
        resolve(text ? JSON.parse(text) : {});
      } catch {
        const err = new Error('Invalid JSON request body');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export async function handleApi(req, res, pathname) {
  const method = req.method || 'GET';

  if (method === 'GET' && pathname === '/api/health') {
    let dbMode = 'local-sqlite';
    try {
      dbMode = await getDbMode();
    } catch {
      dbMode = 'error';
    }
    return sendJson(res, 200, { ok: true, dbMode, serverNowMs: Date.now() });
  }

  if (method === 'GET' && pathname === '/api/auth/status') {
    return sendJson(res, 200, {
      authRequired: isAuthEnabled(),
      authenticated: isRequestAuthenticated(req)
    });
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    if (!verifyPasscode(String(body.passcode || ''))) {
      return sendJson(res, 401, { error: 'Incorrect passcode' });
    }
    const token = createSessionToken();
    return sendJson(
      res,
      200,
      { ok: true, authenticated: true },
      { 'Set-Cookie': buildSessionCookieHeader(req, token) }
    );
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    return sendJson(
      res,
      200,
      { ok: true, authenticated: false },
      { 'Set-Cookie': buildSessionCookieHeader(req, '', 0) }
    );
  }

  if (!isRequestAuthenticated(req)) {
    return sendJson(res, 401, { error: 'Authentication required', authRequired: true });
  }

  if (method === 'GET' && pathname === '/api/state') {
    const fullState = await getFullState();
    return sendJson(res, 200, { ...fullState, authEnabled: isAuthEnabled() });
  }

  if (method === 'GET' && pathname === '/api/export') {
    const fullState = await getFullState();
    return sendJson(res, 200, fullState, {
      'Content-Disposition': 'attachment; filename="apex40-backup.json"'
    });
  }

  if (method === 'PATCH' && pathname === '/api/settings') {
    const body = await readJsonBody(req);
    const settings = await updateSettings(body);
    return sendJson(res, 200, { settings, fullState: await getFullState() });
  }

  if (method === 'GET' && pathname === '/api/timer') {
    return sendJson(res, 200, {
      activeTimer: await getActiveTimer(),
      serverNowMs: Date.now()
    });
  }

  if (method === 'PUT' && pathname === '/api/timer') {
    const body = await readJsonBody(req);
    const activeTimer = await updateActiveTimer(body);
    return sendJson(res, 200, { activeTimer, serverNowMs: Date.now() });
  }

  if (method === 'POST' && pathname === '/api/sessions') {
    const body = await readJsonBody(req);
    const { trackId, moduleId, durationMs, startedAt, endedAt, focusScore, notes, source } = body;
    if (!trackId || !durationMs || Number(durationMs) < 1000) {
      return sendJson(res, 400, { error: 'trackId and durationMs (>= 1000ms) are required' });
    }
    const session = await logSession({
      trackId,
      moduleId,
      durationMs,
      startedAt,
      endedAt,
      focusScore,
      notes,
      source
    });
    return sendJson(res, 201, { session, fullState: await getFullState() });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/sessions/')) {
    const id = decodeURIComponent(pathname.slice('/api/sessions/'.length));
    await deleteSession(id);
    return sendJson(res, 200, { ok: true, fullState: await getFullState() });
  }

  if (method === 'POST' && pathname === '/api/modules') {
    const body = await readJsonBody(req);
    if (!body.trackId || !body.title) {
      return sendJson(res, 400, { error: 'trackId and title are required' });
    }
    const module = await createModule(body);
    return sendJson(res, 201, { module, fullState: await getFullState() });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/modules/')) {
    const id = decodeURIComponent(pathname.slice('/api/modules/'.length));
    const body = await readJsonBody(req);
    const updated = await updateModule(id, body);
    if (!updated) return sendJson(res, 404, { error: 'Module not found' });
    return sendJson(res, 200, { module: updated, fullState: await getFullState() });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/modules/')) {
    const id = decodeURIComponent(pathname.slice('/api/modules/'.length));
    await deleteModule(id);
    return sendJson(res, 200, { ok: true, fullState: await getFullState() });
  }

  if (method === 'POST' && pathname === '/api/tasks/batch') {
    const body = await readJsonBody(req);
    if (!Array.isArray(body.items)) {
      return sendJson(res, 400, { error: 'items array is required' });
    }
    const created = await createTasksBatch(body.items);
    return sendJson(res, 201, { created, fullState: await getFullState() });
  }

  if (method === 'POST' && pathname === '/api/tasks') {
    const body = await readJsonBody(req);
    if (!body.title) return sendJson(res, 400, { error: 'Task title is required' });
    const task = await createTask(body);
    return sendJson(res, 201, { task, fullState: await getFullState() });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/tasks/')) {
    const id = decodeURIComponent(pathname.slice('/api/tasks/'.length));
    const body = await readJsonBody(req);
    const updated = await updateTask(id, body);
    if (!updated) return sendJson(res, 404, { error: 'Task not found' });
    return sendJson(res, 200, { task: updated, fullState: await getFullState() });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/tasks/')) {
    const id = decodeURIComponent(pathname.slice('/api/tasks/'.length));
    await deleteTask(id);
    return sendJson(res, 200, { ok: true, fullState: await getFullState() });
  }

  if (method === 'POST' && pathname === '/api/projects') {
    const body = await readJsonBody(req);
    if (!body.title) return sendJson(res, 400, { error: 'Project title is required' });
    const project = await createProject(body);
    return sendJson(res, 201, { project, fullState: await getFullState() });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/projects/')) {
    const id = decodeURIComponent(pathname.slice('/api/projects/'.length));
    const body = await readJsonBody(req);
    const updated = await updateProject(id, body);
    if (!updated) return sendJson(res, 404, { error: 'Project not found' });
    return sendJson(res, 200, { project: updated, fullState: await getFullState() });
  }

  if (method === 'POST' && pathname === '/api/ai/plan') {
    const body = await readJsonBody(req);
    const result = await generatePlacementPlan(body);
    return sendJson(res, 200, { ...result, fullState: await getFullState() });
  }

  return sendJson(res, 404, { error: `Unknown API route: ${method} ${pathname}` });
}
