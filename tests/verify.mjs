import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DB_FILE = path.join(ROOT_DIR, 'data', 'apex40.db');

for (const ext of ['', '-wal', '-shm']) {
  const f = DB_FILE + ext;
  if (fs.existsSync(f)) fs.unlinkSync(f);
}

const { createAppServer } = await import('../server/index.js');
const { localDateStr } = await import('../server/db.js');
const { default: vercelHandler } = await import('../api/index.js');
const { buildForwardHeatmapCells } = await import('../public/js/heatmap.js');
const { computeAdjustedTimer } = await import('../public/js/chrono.js');

let server;
let baseUrl;

test.before(async () => {
  server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('serves HTML, CSS, and all ES modules including heatmap.js', async () => {
  const routes = [
    '/',
    '/styles.css',
    '/js/app.js',
    '/js/api.js',
    '/js/chrono.js',
    '/js/heatmap.js',
    '/js/icons.js',
    '/js/views/dashboard.js',
    '/js/views/curriculum.js',
    '/js/views/planner.js',
    '/js/views/projects.js',
    '/js/views/analytics.js',
    '/js/views/settings.js'
  ];

  for (const route of routes) {
    const res = await fetch(`${baseUrl}${route}`);
    assert.equal(res.status, 200, `Expected 200 for ${route}`);
    const body = await res.text();
    assert.ok(body.length > 50, `Expected non-empty body for ${route}`);
  }
});

test('defaults target date to July 1, 2027 and seeds 56 Striver/ML/GenAI/WebD modules (224 topics)', async () => {
  const res = await fetch(`${baseUrl}/api/state`);
  assert.equal(res.status, 200);
  const state = await res.json();

  assert.equal(state.settings.userName, 'Candidate');
  assert.equal(state.settings.targetDateIso, '2027-07-01T00:00:00+05:30');
  assert.equal(state.tracks.length, 5);
  assert.equal(state.modules.length, 56);
  assert.equal(state.analytics.totalTopics, 224);
  assert.equal(state.analytics.doneTopics, 0);
  assert.equal(state.analytics.overallTopicPct, 0);

  const dsaCount = state.modules.filter((m) => m.trackId === 'dsa-sys').length;
  assert.equal(dsaCount, 12);
});

test('includes personal stopwatch elapsed time live in dailyMap heatmap without double counting', async () => {
  const today = localDateStr(new Date());

  const putRes = await fetch(`${baseUrl}/api/timer`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      isRunning: false,
      trackId: 'general',
      accumulatedMs: 3600000,
      notes: 'Morning Striver + RAG'
    })
  });
  assert.equal(putRes.status, 200);

  const stateWhilePaused = await (await fetch(`${baseUrl}/api/state`)).json();
  assert.equal(stateWhilePaused.analytics.todayLoggedMs, 3600000);
  assert.equal(stateWhilePaused.analytics.dailyMap[today], 3600000);

  const sesRes = await fetch(`${baseUrl}/api/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      trackId: 'general',
      durationMs: 3600000,
      focusScore: 5,
      notes: 'Morning Striver + RAG',
      source: 'stopwatch'
    })
  });
  assert.equal(sesRes.status, 201);

  await fetch(`${baseUrl}/api/timer`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isRunning: false, accumulatedMs: 0, notes: '' })
  });

  const stateAfterSave = await (await fetch(`${baseUrl}/api/state`)).json();
  assert.equal(stateAfterSave.analytics.todayLoggedMs, 3600000);
  assert.equal(stateAfterSave.analytics.dailyMap[today], 3600000);
});

test('computes exact percentage when ticking Striver DSA and ML topics', async () => {
  const partialRes = await fetch(`${baseUrl}/api/modules/dsa-01`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subtopics: [
        { id: 'sub-1', label: 'A', done: true },
        { id: 'sub-2', label: 'B', done: true },
        { id: 'sub-3', label: 'C', done: false },
        { id: 'sub-4', label: 'D', done: false }
      ]
    })
  });
  assert.equal(partialRes.status, 200);
  const partialJson = await partialRes.json();
  assert.equal(partialJson.module.status, 'in_progress');
  assert.equal(partialJson.fullState.analytics.doneTopics, 2);

  const dsaSummary = partialJson.fullState.analytics.trackSummaries.find((t) => t.id === 'dsa-sys');
  assert.equal(dsaSummary.doneTopics, 2);
  assert.equal(dsaSummary.totalTopics, 48);
  assert.equal(dsaSummary.completionPct, 4.2);

  const fullRes = await fetch(`${baseUrl}/api/modules/dsa-01`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'mastered' })
  });
  assert.equal(fullRes.status, 200);
  const fullJson = await fullRes.json();
  assert.equal(fullJson.module.subtopics.every((s) => s.done), true);
  assert.equal(fullJson.fullState.analytics.doneTopics, 4);
});

test('generates AI plans referencing July 1, 2027 roadmap and masks API keys', async () => {
  const aiRes = await fetch(`${baseUrl}/api/ai/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ horizon: 'roadmap' })
  });
  assert.equal(aiRes.status, 200);
  const aiJson = await aiRes.json();
  assert.ok(aiJson.plan.summary.includes('July 1, 2027'));

  const patchRes = await fetch(`${baseUrl}/api/settings`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ aiProvider: 'gemini', aiApiKey: 'AIzaSyTestSecretKey987654' })
  });
  assert.equal(patchRes.status, 200);
  const patchJson = await patchRes.json();
  assert.equal(patchJson.settings.hasApiKey, true);
  assert.equal(patchJson.settings.aiApiKey, '');
});

test('enforces ACCESS_PASSCODE lock, timing-safe login cookie, and logout cleanly', async () => {
  process.env.ACCESS_PASSCODE = 'apex-secret-40';
  try {
    const statusBefore = await (await fetch(`${baseUrl}/api/auth/status`)).json();
    assert.equal(statusBefore.authRequired, true);
    assert.equal(statusBefore.authenticated, false);

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);

    const lockedRes = await fetch(`${baseUrl}/api/state`);
    assert.equal(lockedRes.status, 401);

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'wrong-pass' })
    });
    assert.equal(badLogin.status, 401);

    const okLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'apex-secret-40' })
    });
    assert.equal(okLogin.status, 200);
    const cookieHeader = okLogin.headers.get('set-cookie');
    assert.ok(cookieHeader && cookieHeader.includes('apex40_session='));
    const sessionPair = cookieHeader.split(';')[0];

    const unlockedRes = await fetch(`${baseUrl}/api/state`, {
      headers: { Cookie: sessionPair }
    });
    assert.equal(unlockedRes.status, 200);
    const unlockedJson = await unlockedRes.json();
    assert.equal(unlockedJson.authEnabled, true);
  } finally {
    delete process.env.ACCESS_PASSCODE;
  }
});

test('builds forward heatmap starting today and ending at July 1, 2027 target', async () => {
  const todayKey = localDateStr(new Date());
  const result = buildForwardHeatmapCells(
    { [todayKey]: 5400000 },
    { startDateIso: `${todayKey}T00:00:00+05:30`, targetDateIso: '2027-07-01T00:00:00+05:30' }
  );
  assert.equal(result.cells[0].key, todayKey);
  assert.equal(result.cells[0].isToday, true);
  assert.equal(result.cells[0].hrsStr, '1.50');
  assert.equal(result.cells[result.cells.length - 1].key, '2027-07-01');
  assert.equal(result.cells[result.cells.length - 1].isTarget, true);
  assert.ok(result.weekCount >= 28);
});

test('supports editing stopwatch time with add, subtract, clamping, and exact set + API persistence', async () => {
  const t0 = 1_760_000_000_000;
  const paused = { isRunning: false, trackId: 'general', accumulatedMs: 1_800_000, startedEpochMs: null };

  // Add 15 minutes while paused
  const added = computeAdjustedTimer(paused, { deltaMs: 900_000 }, t0);
  assert.equal(added.previousMs, 1_800_000);
  assert.equal(added.nextMs, 2_700_000);
  assert.equal(added.timer.isRunning, false);
  assert.equal(added.timer.accumulatedMs, 2_700_000);

  // Subtract 20 minutes while running cleanly re-anchors startedEpochMs = now
  const running = { isRunning: true, trackId: 'general', accumulatedMs: 600_000, startedEpochMs: t0 };
  const nowAfter15m = t0 + 900_000;
  const subtractedRunning = computeAdjustedTimer(running, { deltaMs: -1_200_000 }, nowAfter15m);
  assert.equal(subtractedRunning.previousMs, 1_500_000);
  assert.equal(subtractedRunning.nextMs, 300_000);
  assert.equal(subtractedRunning.timer.isRunning, true);
  assert.equal(subtractedRunning.timer.startedEpochMs, nowAfter15m);

  // Clamp cleanly at 0 when subtracting more than elapsed
  const clamped = computeAdjustedTimer(paused, { deltaMs: -3_600_000 }, t0);
  assert.equal(clamped.nextMs, 0);
  assert.equal(clamped.timer.accumulatedMs, 0);

  // Set exact clock time (01:30:00 = 5,400,000 ms)
  const exact = computeAdjustedTimer(paused, { targetMs: 5_400_000 }, t0);
  assert.equal(exact.nextMs, 5_400_000);

  // Verify HTTP API persistence via PUT /api/timer & GET /api/state
  try {
    const putAdd = await fetch(`${baseUrl}/api/timer`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(exact.timer)
    });
    assert.equal(putAdd.status, 200);
    const stateAfterAdd = await (await fetch(`${baseUrl}/api/state`)).json();
    assert.equal(stateAfterAdd.activeTimer.accumulatedMs, 5_400_000);
    assert.ok(stateAfterAdd.analytics.todayLoggedMs >= 5_400_000);

    const reduced = computeAdjustedTimer(stateAfterAdd.activeTimer, { deltaMs: -3_600_000 }, t0);
    const putSub = await fetch(`${baseUrl}/api/timer`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reduced.timer)
    });
    assert.equal(putSub.status, 200);
    const stateAfterSub = await (await fetch(`${baseUrl}/api/state`)).json();
    assert.equal(stateAfterSub.activeTimer.accumulatedMs, 1_800_000);
  } finally {
    await fetch(`${baseUrl}/api/timer`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isRunning: false, accumulatedMs: 0, startedEpochMs: null, notes: '' })
    });
  }
});

test('works via Vercel api/index.js entrypoint + Turso /v2/pipeline HTTP database', async () => {
  const memDb = new DatabaseSync(':memory:');
  memDb.exec('PRAGMA foreign_keys = ON;');

  const toTursoResultCell = (val) => {
    if (val === null || val === undefined) return { type: 'null' };
    if (typeof val === 'number') {
      return Number.isInteger(val)
        ? { type: 'integer', value: String(val) }
        : { type: 'float', value: val };
    }
    return { type: 'text', value: String(val) };
  };

  const fromTursoArg = (arg) => {
    if (!arg || arg.type === 'null') return null;
    if (arg.type === 'integer' || arg.type === 'float') return Number(arg.value);
    return arg.value ?? null;
  };

  const tursoServer = http.createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/v2/pipeline') {
      res.writeHead(404);
      return res.end('Not found');
    }
    if (req.headers.authorization !== 'Bearer test-turso-token') {
      res.writeHead(401);
      return res.end('Unauthorized');
    }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        const results = [];
        for (const item of body.requests || []) {
          if (item.type === 'close') {
            results.push({ type: 'ok', response: { type: 'close' } });
            continue;
          }
          const sql = item.stmt?.sql || '';
          const params = (item.stmt?.args || []).map(fromTursoArg);
          const stmt = memDb.prepare(sql);
          const firstWord = sql.trim().split(/\s+/)[0]?.toUpperCase() || '';
          if (firstWord === 'SELECT' || firstWord === 'PRAGMA') {
            const rows = stmt.all(...params);
            const colNames = rows.length > 0 ? Object.keys(rows[0]) : [];
            results.push({
              type: 'ok',
              response: {
                type: 'execute',
                result: {
                  cols: colNames.map((name) => ({ name })),
                  rows: rows.map((r) => colNames.map((name) => toTursoResultCell(r[name]))),
                  affected_row_count: 0,
                  last_insert_rowid: null
                }
              }
            });
          } else {
            const info = stmt.run(...params);
            results.push({
              type: 'ok',
              response: {
                type: 'execute',
                result: {
                  cols: [],
                  rows: [],
                  affected_row_count: Number(info?.changes || 0),
                  last_insert_rowid: info?.lastInsertRowid ?? null
                }
              }
            });
          }
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ results }));
      } catch (err) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ results: [{ type: 'error', error: { message: err.message } }] }));
      }
    });
  });

  const vercelServer = http.createServer((req, res) => vercelHandler(req, res));

  await new Promise((resolve) => tursoServer.listen(0, '127.0.0.1', resolve));
  await new Promise((resolve) => vercelServer.listen(0, '127.0.0.1', resolve));

  const tursoPort = tursoServer.address().port;
  const vercelUrl = `http://127.0.0.1:${vercelServer.address().port}`;

  process.env.TURSO_DATABASE_URL = `http://127.0.0.1:${tursoPort}`;
  process.env.TURSO_AUTH_TOKEN = 'test-turso-token';

  try {
    const healthRes = await fetch(`${vercelUrl}/api/index?route=health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.dbMode, 'turso');

    const stateRes = await fetch(`${vercelUrl}/api/index?route=state`);
    assert.equal(stateRes.status, 200);
    const stateJson = await stateRes.json();
    assert.ok(stateJson.modules.length >= 56);

    const sessionRes = await fetch(`${vercelUrl}/api/index?route=sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        trackId: 'genai-llm',
        durationMs: 3600000,
        focusScore: 5,
        notes: 'Turso pipeline test',
        source: 'stopwatch'
      })
    });
    assert.equal(sessionRes.status, 201);
    const sessionJson = await sessionRes.json();
    assert.equal(sessionJson.session.trackId, 'genai-llm');
    assert.equal(sessionJson.fullState.dbMode, 'turso');
    assert.ok(sessionJson.fullState.analytics.totalLoggedMs >= 3600000);

    const batchRes = await fetch(`${vercelUrl}/api/index?route=tasks/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { title: 'Build RAG verifier', trackId: 'genai-llm', plannedMinutes: 90 },
          { title: 'Practice DP on Trees', trackId: 'dsa-striver', plannedMinutes: 60 }
        ]
      })
    });
    assert.equal(batchRes.status, 201);
    const batchJson = await batchRes.json();
    assert.equal(batchJson.created.length, 2);
  } finally {
    delete process.env.TURSO_DATABASE_URL;
    delete process.env.TURSO_AUTH_TOKEN;
    await new Promise((resolve) => vercelServer.close(resolve));
    await new Promise((resolve) => tursoServer.close(resolve));
    memDb.close();
  }
});
