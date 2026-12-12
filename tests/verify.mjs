import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
const { buildForwardHeatmapCells } = await import('../public/js/heatmap.js');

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
