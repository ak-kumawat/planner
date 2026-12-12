import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createModule,
  createProject,
  createTask,
  deleteModule,
  deleteSession,
  deleteTask,
  getActiveTimer,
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const PORT = Number(process.env.PORT || 4040);
const HOST =
  process.env.HOST ||
  (process.env.PORT || process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request payload too large'));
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
        reject(new Error('Invalid JSON request body'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(res, pathname) {
  let relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  relPath = decodeURIComponent(relPath);
  const resolved = path.resolve(PUBLIC_DIR, relPath);

  if (!resolved.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  let targetFile = resolved;
  if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
    if (!path.extname(relPath)) {
      targetFile = path.join(PUBLIC_DIR, 'index.html');
    } else {
      sendJson(res, 404, { error: 'Asset not found' });
      return;
    }
  }

  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=300'
  });
  fs.createReadStream(targetFile).pipe(res);
}

async function handleApi(req, res, pathname) {
  const method = req.method || 'GET';

  if (method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, serverNowMs: Date.now() });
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
    return sendJson(res, 200, { ...getFullState(), authEnabled: isAuthEnabled() });
  }

  if (method === 'GET' && pathname === '/api/export') {
    return sendJson(res, 200, getFullState(), {
      'Content-Disposition': 'attachment; filename="apex40-backup.json"'
    });
  }

  if (method === 'PATCH' && pathname === '/api/settings') {
    const body = await readJsonBody(req);
    const settings = updateSettings(body);
    return sendJson(res, 200, { settings, fullState: getFullState() });
  }

  if (method === 'GET' && pathname === '/api/timer') {
    return sendJson(res, 200, { activeTimer: getActiveTimer(), serverNowMs: Date.now() });
  }

  if (method === 'PUT' && pathname === '/api/timer') {
    const body = await readJsonBody(req);
    const activeTimer = updateActiveTimer(body);
    return sendJson(res, 200, { activeTimer, serverNowMs: Date.now() });
  }

  if (method === 'POST' && pathname === '/api/sessions') {
    const body = await readJsonBody(req);
    const { trackId, moduleId, durationMs, startedAt, endedAt, focusScore, notes, source } = body;
    if (!trackId || !durationMs || Number(durationMs) < 1000) {
      return sendJson(res, 400, { error: 'trackId and durationMs (>= 1000ms) are required' });
    }
    const session = logSession({
      trackId,
      moduleId,
      durationMs,
      startedAt,
      endedAt,
      focusScore,
      notes,
      source
    });
    return sendJson(res, 201, { session, fullState: getFullState() });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/sessions/')) {
    const id = decodeURIComponent(pathname.slice('/api/sessions/'.length));
    deleteSession(id);
    return sendJson(res, 200, { ok: true, fullState: getFullState() });
  }

  if (method === 'POST' && pathname === '/api/modules') {
    const body = await readJsonBody(req);
    if (!body.trackId || !body.title) {
      return sendJson(res, 400, { error: 'trackId and title are required' });
    }
    const module = createModule(body);
    return sendJson(res, 201, { module, fullState: getFullState() });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/modules/')) {
    const id = decodeURIComponent(pathname.slice('/api/modules/'.length));
    const body = await readJsonBody(req);
    const updated = updateModule(id, body);
    if (!updated) return sendJson(res, 404, { error: 'Module not found' });
    return sendJson(res, 200, { module: updated, fullState: getFullState() });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/modules/')) {
    const id = decodeURIComponent(pathname.slice('/api/modules/'.length));
    deleteModule(id);
    return sendJson(res, 200, { ok: true, fullState: getFullState() });
  }

  if (method === 'POST' && pathname === '/api/tasks/batch') {
    const body = await readJsonBody(req);
    if (!Array.isArray(body.items)) {
      return sendJson(res, 400, { error: 'items array is required' });
    }
    const created = body.items
      .filter((it) => it && it.title)
      .map((it) =>
        createTask({
          title: it.title,
          trackId: it.trackId || 'genai-llm',
          moduleId: it.moduleId || null,
          plannedMinutes: it.plannedMinutes || 60,
          scheduledDate: it.scheduledDate,
          priority: it.priority || 'medium',
          source: 'ai-plan'
        })
      );
    return sendJson(res, 201, { created, fullState: getFullState() });
  }

  if (method === 'POST' && pathname === '/api/tasks') {
    const body = await readJsonBody(req);
    if (!body.title) return sendJson(res, 400, { error: 'Task title is required' });
    const task = createTask(body);
    return sendJson(res, 201, { task, fullState: getFullState() });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/tasks/')) {
    const id = decodeURIComponent(pathname.slice('/api/tasks/'.length));
    const body = await readJsonBody(req);
    const updated = updateTask(id, body);
    if (!updated) return sendJson(res, 404, { error: 'Task not found' });
    return sendJson(res, 200, { task: updated, fullState: getFullState() });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/tasks/')) {
    const id = decodeURIComponent(pathname.slice('/api/tasks/'.length));
    deleteTask(id);
    return sendJson(res, 200, { ok: true, fullState: getFullState() });
  }

  if (method === 'POST' && pathname === '/api/projects') {
    const body = await readJsonBody(req);
    if (!body.title) return sendJson(res, 400, { error: 'Project title is required' });
    const project = createProject(body);
    return sendJson(res, 201, { project, fullState: getFullState() });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/projects/')) {
    const id = decodeURIComponent(pathname.slice('/api/projects/'.length));
    const body = await readJsonBody(req);
    const updated = updateProject(id, body);
    if (!updated) return sendJson(res, 404, { error: 'Project not found' });
    return sendJson(res, 200, { project: updated, fullState: getFullState() });
  }

  if (method === 'POST' && pathname === '/api/ai/plan') {
    const body = await readJsonBody(req);
    const result = await generatePlacementPlan(body);
    return sendJson(res, 200, { ...result, fullState: getFullState() });
  }

  return sendJson(res, 404, { error: `Unknown API route: ${method} ${pathname}` });
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (reqUrl.pathname.startsWith('/api/')) {
        await handleApi(req, res, reqUrl.pathname);
      } else {
        serveStatic(res, reqUrl.pathname);
      }
    } catch (err) {
      console.error('Request error:', err);
      sendJson(res, 500, { error: err.message || 'Internal server error' });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const server = createAppServer();
  server.listen(PORT, HOST, () => {
    const url = `http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`;
    console.log(`APEX 40+ Placement Command Center running at ${url} (host=${HOST})`);
    if (process.argv.includes('--open') && process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    }
  });
}
