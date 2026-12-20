import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_SETTINGS,
  SEED_MODULES,
  SEED_PROJECTS,
  SEED_TASKS,
  SEED_TRACKS
} from './seedData.js';
import { createSqliteClient } from './sqliteClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
function getDbPath() {
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.resolve(__dirname, '..', 'data');
  return path.join(dataDir, 'apex40.db');
}

let clientPromise = null;
let initializedModeKey = null;

function getModeKey() {
  return process.env.TURSO_DATABASE_URL ? `turso:${process.env.TURSO_DATABASE_URL}` : `local:${getDbPath()}`;
}

export function localDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function initSchema(db) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tracks (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      color TEXT NOT NULL,
      description TEXT NOT NULL,
      weight REAL NOT NULL,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS modules (
      id TEXT PRIMARY KEY,
      track_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      title TEXT NOT NULL,
      tier TEXT NOT NULL,
      target_hours REAL NOT NULL,
      description TEXT NOT NULL,
      subtopics_json TEXT NOT NULL,
      interview_prompt TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'not_started',
      logged_ms INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      notes TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      track_id TEXT NOT NULL,
      module_id TEXT,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      duration_ms INTEGER NOT NULL,
      focus_score INTEGER NOT NULL DEFAULT 5,
      notes TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'stopwatch'
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      track_id TEXT NOT NULL,
      module_id TEXT,
      planned_minutes INTEGER NOT NULL DEFAULT 45,
      scheduled_date TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'medium',
      status TEXT NOT NULL DEFAULT 'pending',
      source TEXT NOT NULL DEFAULT 'manual',
      created_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      tracks_json TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT '40lpa',
      status TEXT NOT NULL DEFAULT 'planned',
      progress INTEGER NOT NULL DEFAULT 0,
      repo_url TEXT NOT NULL DEFAULT '',
      demo_url TEXT NOT NULL DEFAULT '',
      architecture_notes TEXT NOT NULL DEFAULT '',
      checklist_json TEXT NOT NULL DEFAULT '[]',
      logged_ms INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ai_plans (
      id TEXT PRIMARY KEY,
      prompt TEXT NOT NULL,
      horizon TEXT NOT NULL,
      provider TEXT NOT NULL,
      summary TEXT NOT NULL,
      items_json TEXT NOT NULL,
      raw_markdown TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS active_timer (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      is_running INTEGER NOT NULL DEFAULT 0,
      track_id TEXT NOT NULL DEFAULT 'general',
      module_id TEXT,
      started_epoch_ms INTEGER,
      accumulated_ms INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      last_active_date TEXT
    );
  `);

  const timerCols = (await db.all('PRAGMA table_info(active_timer)')).map((c) => c.name);
  if (!timerCols.includes('last_active_date')) {
    await db.exec('ALTER TABLE active_timer ADD COLUMN last_active_date TEXT;');
  }
}

async function seedAndMigrate(db) {
  const existingMods = await db.get('SELECT COUNT(*) AS cnt FROM modules');
  const targetSetting = await db.get("SELECT value FROM settings WHERE key = 'targetDateIso'");

  if (
    Number(existingMods?.cnt || 0) >= SEED_MODULES.length &&
    targetSetting &&
    targetSetting.value !== '2027-08-01T09:00:00+05:30'
  ) {
    return;
  }

  const stmts = [];
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    stmts.push({
      sql: 'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
      params: [k, String(v)]
    });
  }

  stmts.push({
    sql: `
      UPDATE settings
      SET value = '2027-07-01T00:00:00+05:30'
      WHERE key = 'targetDateIso' AND value = '2027-08-01T09:00:00+05:30'
    `,
    params: []
  });

  for (const t of SEED_TRACKS) {
    stmts.push({
      sql: `
        INSERT INTO tracks (id, name, short_name, color, description, weight, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          short_name = excluded.short_name,
          color = excluded.color,
          description = excluded.description,
          weight = excluded.weight,
          sort_order = excluded.sort_order
      `,
      params: [t.id, t.name, t.shortName, t.color, t.description, t.weight, t.sortOrder]
    });
  }

  for (const m of SEED_MODULES) {
    stmts.push({
      sql: `
        INSERT OR IGNORE INTO modules (
          id, track_id, sort_order, title, tier, target_hours, description,
          subtopics_json, interview_prompt, status, logged_ms, notes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'not_started', 0, '')
      `,
      params: [
        m.id,
        m.trackId,
        m.sortOrder,
        m.title,
        m.tier,
        m.targetHours,
        m.description,
        JSON.stringify(m.subtopics),
        m.interviewPrompt || ''
      ]
    });
    if (m.trackId === 'dsa-sys') {
      stmts.push({
        sql: `
          UPDATE modules
          SET sort_order = ?, title = ?, tier = ?, target_hours = ?, description = ?, subtopics_json = ?, interview_prompt = ?
          WHERE id = ? AND status = 'not_started' AND logged_ms = 0
        `,
        params: [
          m.sortOrder,
          m.title,
          m.tier,
          m.targetHours,
          m.description,
          JSON.stringify(m.subtopics),
          m.interviewPrompt || '',
          m.id
        ]
      });
    }
  }

  const projectCount = Number((await db.get('SELECT COUNT(*) AS cnt FROM projects'))?.cnt || 0);
  if (projectCount === 0) {
    for (const p of SEED_PROJECTS) {
      stmts.push({
        sql: `
          INSERT INTO projects (
            id, title, tracks_json, tier, status, progress, repo_url, demo_url,
            architecture_notes, checklist_json, logged_ms
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        params: [
          p.id,
          p.title,
          JSON.stringify(p.tracks),
          p.tier,
          p.status,
          p.progress,
          p.repoUrl,
          p.demoUrl,
          p.architectureNotes,
          JSON.stringify(p.checklist),
          p.loggedMs
        ]
      });
    }
  }

  const taskCount = Number((await db.get('SELECT COUNT(*) AS cnt FROM tasks'))?.cnt || 0);
  if (taskCount === 0) {
    const today = localDateStr(new Date());
    const nowIso = new Date().toISOString();
    for (const t of SEED_TASKS) {
      stmts.push({
        sql: `
          INSERT INTO tasks (
            id, title, track_id, module_id, planned_minutes, scheduled_date,
            priority, status, source, created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        params: [
          t.id,
          t.title,
          t.trackId,
          t.moduleId,
          t.plannedMinutes,
          today,
          t.priority,
          t.status,
          t.source,
          nowIso
        ]
      });
    }
  }

  stmts.push({
    sql: `
      INSERT OR IGNORE INTO active_timer (id, is_running, track_id, module_id, started_epoch_ms, accumulated_ms, notes, last_active_date)
      VALUES (1, 0, 'general', NULL, NULL, 0, '', ?)
    `,
    params: [localDateStr(new Date())]
  });

  await db.batch(stmts);
}

export async function getDb() {
  const modeKey = getModeKey();
  if (!clientPromise || initializedModeKey !== modeKey) {
    initializedModeKey = modeKey;
    clientPromise = (async () => {
      const db = await createSqliteClient({ dbPath: getDbPath() });
      await initSchema(db);
      await seedAndMigrate(db);
      return db;
    })().catch((err) => {
      clientPromise = null;
      initializedModeKey = null;
      throw err;
    });
  }
  return clientPromise;
}

export async function getDbMode() {
  const db = await getDb();
  return db.mode;
}

export async function getRawSettings() {
  const db = await getDb();
  const rows = await db.all('SELECT key, value FROM settings');
  const map = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

export async function getPublicSettings() {
  const raw = await getRawSettings();
  const key = raw.aiApiKey || '';
  const hasApiKey = key.trim().length > 0;
  const maskedApiKey = hasApiKey
    ? `${key.slice(0, 4)}...${key.slice(-4)}`
    : '';
  return {
    ...raw,
    aiApiKey: '',
    hasApiKey,
    maskedApiKey
  };
}

export async function updateSettings(patch) {
  const db = await getDb();
  const stmts = [];
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === null || k === 'clearApiKey') continue;
    if (k === 'aiApiKey' && String(v).trim() === '') continue;
    stmts.push({
      sql: `
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `,
      params: [k, String(v)]
    });
  }
  if (patch.clearApiKey === true) {
    stmts.push({
      sql: `
        INSERT INTO settings (key, value) VALUES ('aiApiKey', '')
        ON CONFLICT(key) DO UPDATE SET value = ''
      `,
      params: []
    });
  }
  if (stmts.length > 0) {
    await db.batch(stmts);
  }
  return getPublicSettings();
}

async function rolloverStopwatchIfNewDay(db) {
  const row = await db.get('SELECT * FROM active_timer WHERE id = 1');
  if (!row) return;
  const today = localDateStr(new Date());
  const lastDate = row.last_active_date || today;
  if (lastDate === today) return;

  const base = Number(row.accumulated_ms || 0);
  const runningDelta =
    row.is_running && row.started_epoch_ms
      ? Math.max(0, Date.now() - Number(row.started_epoch_ms))
      : 0;
  const totalElapsed = Math.round(base + runningDelta);

  if (totalElapsed >= 1000) {
    const endDate = new Date(`${lastDate}T23:55:00`);
    const endedAt = Number.isNaN(endDate.getTime()) ? new Date().toISOString() : endDate.toISOString();
    await logSession({
      trackId: row.track_id || 'general',
      moduleId: row.module_id || null,
      durationMs: totalElapsed,
      endedAt,
      focusScore: 5,
      notes: row.notes || 'Auto-saved daily stopwatch total',
      source: 'stopwatch'
    });
  }

  await db.run(
    `
      UPDATE active_timer
      SET is_running = 0, started_epoch_ms = NULL, accumulated_ms = 0, notes = '', last_active_date = ?
      WHERE id = 1
    `,
    [today]
  );
}

export async function getActiveTimer() {
  const db = await getDb();
  await rolloverStopwatchIfNewDay(db);
  const row = await db.get('SELECT * FROM active_timer WHERE id = 1');
  return {
    isRunning: Boolean(row?.is_running),
    trackId: row?.track_id || 'general',
    moduleId: row?.module_id || '',
    startedEpochMs: row?.started_epoch_ms ?? null,
    accumulatedMs: Number(row?.accumulated_ms || 0),
    notes: row?.notes || '',
    lastActiveDate: row?.last_active_date || localDateStr(new Date())
  };
}

export async function updateActiveTimer(next) {
  const db = await getDb();
  const cur = await getActiveTimer();
  const merged = { ...cur, ...next };
  const today = localDateStr(new Date());
  await db.run(
    `
      UPDATE active_timer
      SET is_running = ?, track_id = ?, module_id = ?, started_epoch_ms = ?, accumulated_ms = ?, notes = ?, last_active_date = ?
      WHERE id = 1
    `,
    [
      merged.isRunning ? 1 : 0,
      merged.trackId || 'general',
      merged.moduleId || null,
      merged.startedEpochMs ?? null,
      Math.max(0, Math.round(Number(merged.accumulatedMs || 0))),
      merged.notes || '',
      today
    ]
  );
  return getActiveTimer();
}

export async function getTracks() {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM tracks ORDER BY sort_order ASC');
  return rows.map((t) => ({
    id: t.id,
    name: t.name,
    shortName: t.short_name,
    color: t.color,
    description: t.description,
    weight: t.weight,
    sortOrder: t.sort_order
  }));
}

export async function getModules() {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM modules ORDER BY track_id, sort_order ASC');
  return rows.map((m) => ({
    id: m.id,
    trackId: m.track_id,
    sortOrder: m.sort_order,
    title: m.title,
    tier: m.tier,
    targetHours: m.target_hours,
    description: m.description,
    subtopics: JSON.parse(m.subtopics_json || '[]'),
    interviewPrompt: m.interview_prompt || '',
    status: m.status,
    loggedMs: Number(m.logged_ms || 0),
    completedAt: m.completed_at,
    notes: m.notes || ''
  }));
}

export async function updateModule(id, patch) {
  const db = await getDb();
  const existing = await db.get('SELECT * FROM modules WHERE id = ?', [id]);
  if (!existing) return null;

  let subtopics = patch.subtopics ?? JSON.parse(existing.subtopics_json || '[]');
  let status = patch.status ?? existing.status;

  if (patch.subtopics && !patch.status && subtopics.length > 0) {
    const allDone = subtopics.every((s) => s.done);
    const anyDone = subtopics.some((s) => s.done);
    status = allDone ? 'mastered' : anyDone ? 'in_progress' : 'not_started';
  } else if (patch.status === 'mastered' && !patch.subtopics && subtopics.length > 0) {
    subtopics = subtopics.map((s) => ({ ...s, done: true }));
  } else if (patch.status === 'not_started' && !patch.subtopics && subtopics.length > 0) {
    subtopics = subtopics.map((s) => ({ ...s, done: false }));
  }

  const completedAt =
    status === 'mastered' && existing.status !== 'mastered'
      ? new Date().toISOString()
      : status !== 'mastered'
        ? null
        : existing.completed_at;
  const subtopicsJson = JSON.stringify(subtopics);
  const notes = patch.notes ?? existing.notes;
  const loggedMs =
    patch.loggedMs !== undefined ? Math.max(0, Math.round(patch.loggedMs)) : existing.logged_ms;
  const title = patch.title ?? existing.title;
  const tier = patch.tier ?? existing.tier;
  const targetHours = patch.targetHours ?? existing.target_hours;

  await db.run(
    `
      UPDATE modules
      SET status = ?, completed_at = ?, subtopics_json = ?, notes = ?, logged_ms = ?,
          title = ?, tier = ?, target_hours = ?
      WHERE id = ?
    `,
    [status, completedAt, subtopicsJson, notes, loggedMs, title, tier, targetHours, id]
  );

  const mods = await getModules();
  return mods.find((m) => m.id === id);
}

export async function createModule(payload) {
  const db = await getDb();
  const id = `mod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const row = await db.get(
    'SELECT COALESCE(MAX(sort_order), 0) AS mx FROM modules WHERE track_id = ?',
    [payload.trackId]
  );
  const maxOrder = Number(row?.mx || 0);
  const subtopics = (payload.subtopics || []).map((label, idx) =>
    typeof label === 'string'
      ? { id: `sub-${idx + 1}`, label, done: false }
      : label
  );

  await db.run(
    `
      INSERT INTO modules (
        id, track_id, sort_order, title, tier, target_hours, description,
        subtopics_json, interview_prompt, status, logged_ms, notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'not_started', 0, '')
    `,
    [
      id,
      payload.trackId,
      maxOrder + 1,
      payload.title,
      payload.tier || '40lpa',
      Number(payload.targetHours || 10),
      payload.description || '',
      JSON.stringify(subtopics),
      payload.interviewPrompt || ''
    ]
  );

  const mods = await getModules();
  return mods.find((m) => m.id === id);
}

export async function deleteModule(id) {
  const db = await getDb();
  await db.run('DELETE FROM modules WHERE id = ?', [id]);
}

export async function getSessions(limit = 100) {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM sessions ORDER BY ended_at DESC LIMIT ?', [limit]);
  return rows.map((s) => ({
    id: s.id,
    trackId: s.track_id,
    moduleId: s.module_id,
    startedAt: s.started_at,
    endedAt: s.ended_at,
    durationMs: Number(s.duration_ms || 0),
    focusScore: s.focus_score,
    notes: s.notes || '',
    source: s.source
  }));
}

export async function logSession({ trackId, moduleId, durationMs, startedAt, endedAt, focusScore, notes, source }) {
  const db = await getDb();
  const cleanDurationMs = Math.max(1000, Math.round(Number(durationMs || 0)));
  const endIso = endedAt || new Date().toISOString();
  const startIso = startedAt || new Date(new Date(endIso).getTime() - cleanDurationMs).toISOString();
  const id = `ses-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const stmts = [
    {
      sql: `
        INSERT INTO sessions (id, track_id, module_id, started_at, ended_at, duration_ms, focus_score, notes, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      params: [
        id,
        trackId || 'general',
        moduleId || null,
        startIso,
        endIso,
        cleanDurationMs,
        Number(focusScore || 5),
        notes || '',
        source || 'stopwatch'
      ]
    }
  ];

  if (moduleId) {
    stmts.push({
      sql: `
        UPDATE modules
        SET logged_ms = logged_ms + ?,
            status = CASE WHEN status = 'not_started' THEN 'in_progress' ELSE status END
        WHERE id = ?
      `,
      params: [cleanDurationMs, moduleId]
    });
  }

  await db.batch(stmts);
  const latest = await getSessions(1);
  return latest[0];
}

export async function deleteSession(id) {
  const db = await getDb();
  const row = await db.get('SELECT * FROM sessions WHERE id = ?', [id]);
  if (!row) return;
  const stmts = [];
  if (row.module_id) {
    stmts.push({
      sql: 'UPDATE modules SET logged_ms = MAX(0, logged_ms - ?) WHERE id = ?',
      params: [row.duration_ms, row.module_id]
    });
  }
  stmts.push({ sql: 'DELETE FROM sessions WHERE id = ?', params: [id] });
  await db.batch(stmts);
}

export async function getTasks() {
  const db = await getDb();
  const rows = await db.all(
    "SELECT * FROM tasks ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, scheduled_date DESC, created_at DESC"
  );
  return rows.map((t) => ({
    id: t.id,
    title: t.title,
    trackId: t.track_id,
    moduleId: t.module_id,
    plannedMinutes: t.planned_minutes,
    scheduledDate: t.scheduled_date,
    priority: t.priority,
    status: t.status,
    source: t.source,
    createdAt: t.created_at,
    completedAt: t.completed_at
  }));
}

export async function createTask(payload) {
  const db = await getDb();
  const id = `tsk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  const scheduledDate = payload.scheduledDate || localDateStr(new Date());
  await db.run(
    `
      INSERT INTO tasks (id, title, track_id, module_id, planned_minutes, scheduled_date, priority, status, source, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    `,
    [
      id,
      payload.title,
      payload.trackId || 'genai-llm',
      payload.moduleId || null,
      Number(payload.plannedMinutes || 45),
      scheduledDate,
      payload.priority || 'medium',
      payload.source || 'manual',
      nowIso
    ]
  );
  const all = await getTasks();
  return all.find((t) => t.id === id);
}

export async function createTasksBatch(items) {
  const db = await getDb();
  const nowIso = new Date().toISOString();
  const defaultDate = localDateStr(new Date());
  const stmts = [];
  const ids = [];

  for (const it of items) {
    if (!it || !it.title) continue;
    const id = `tsk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    ids.push(id);
    stmts.push({
      sql: `
        INSERT INTO tasks (id, title, track_id, module_id, planned_minutes, scheduled_date, priority, status, source, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 'ai-plan', ?)
      `,
      params: [
        id,
        it.title,
        it.trackId || 'genai-llm',
        it.moduleId || null,
        Number(it.plannedMinutes || 60),
        it.scheduledDate || defaultDate,
        it.priority || 'medium',
        nowIso
      ]
    });
  }

  if (stmts.length > 0) await db.batch(stmts);
  const idSet = new Set(ids);
  const all = await getTasks();
  return all.filter((t) => idSet.has(t.id));
}

export async function updateTask(id, patch) {
  const db = await getDb();
  const cur = await db.get('SELECT * FROM tasks WHERE id = ?', [id]);
  if (!cur) return null;
  const status = patch.status ?? cur.status;
  const completedAt =
    status === 'done' && cur.status !== 'done'
      ? new Date().toISOString()
      : status !== 'done'
        ? null
        : cur.completed_at;
  await db.run(
    `
      UPDATE tasks
      SET title = ?, track_id = ?, module_id = ?, planned_minutes = ?, scheduled_date = ?, priority = ?, status = ?, completed_at = ?
      WHERE id = ?
    `,
    [
      patch.title ?? cur.title,
      patch.trackId ?? cur.track_id,
      patch.moduleId !== undefined ? patch.moduleId : cur.module_id,
      patch.plannedMinutes ?? cur.planned_minutes,
      patch.scheduledDate ?? cur.scheduled_date,
      patch.priority ?? cur.priority,
      status,
      completedAt,
      id
    ]
  );
  const all = await getTasks();
  return all.find((t) => t.id === id);
}

export async function deleteTask(id) {
  const db = await getDb();
  await db.run('DELETE FROM tasks WHERE id = ?', [id]);
}

export async function getProjects() {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM projects');
  return rows.map((p) => ({
    id: p.id,
    title: p.title,
    tracks: JSON.parse(p.tracks_json || '[]'),
    tier: p.tier,
    status: p.status,
    progress: p.progress,
    repoUrl: p.repo_url || '',
    demoUrl: p.demo_url || '',
    architectureNotes: p.architecture_notes || '',
    checklist: JSON.parse(p.checklist_json || '[]'),
    loggedMs: Number(p.logged_ms || 0)
  }));
}

export async function createProject(payload) {
  const db = await getDb();
  const id = `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const checklist = (payload.checklist || []).map((item, idx) =>
    typeof item === 'string'
      ? { id: `chk-${idx + 1}`, label: item, done: false }
      : item
  );
  const doneCount = checklist.filter((c) => c.done).length;
  const progress = checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;

  await db.run(
    `
      INSERT INTO projects (
        id, title, tracks_json, tier, status, progress, repo_url, demo_url,
        architecture_notes, checklist_json, logged_ms
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `,
    [
      id,
      payload.title,
      JSON.stringify(payload.tracks || ['genai-llm', 'webd']),
      payload.tier || '40lpa',
      payload.status || 'planned',
      progress,
      payload.repoUrl || '',
      payload.demoUrl || '',
      payload.architectureNotes || '',
      JSON.stringify(checklist)
    ]
  );
  const all = await getProjects();
  return all.find((p) => p.id === id);
}

export async function updateProject(id, patch) {
  const db = await getDb();
  const cur = await db.get('SELECT * FROM projects WHERE id = ?', [id]);
  if (!cur) return null;
  const checklist = patch.checklist ?? JSON.parse(cur.checklist_json || '[]');
  const doneCount = checklist.filter((c) => c.done).length;
  const computedProgress =
    checklist.length > 0
      ? Math.round((doneCount / checklist.length) * 100)
      : patch.progress ?? cur.progress;
  const nextStatus =
    patch.status ??
    (computedProgress === 100 ? 'shipped' : computedProgress > 0 ? 'in_progress' : cur.status);

  await db.run(
    `
      UPDATE projects
      SET title = ?, tracks_json = ?, tier = ?, status = ?, progress = ?,
          repo_url = ?, demo_url = ?, architecture_notes = ?, checklist_json = ?, logged_ms = ?
      WHERE id = ?
    `,
    [
      patch.title ?? cur.title,
      patch.tracks ? JSON.stringify(patch.tracks) : cur.tracks_json,
      patch.tier ?? cur.tier,
      nextStatus,
      patch.progress !== undefined && !patch.checklist ? patch.progress : computedProgress,
      patch.repoUrl ?? cur.repo_url,
      patch.demoUrl ?? cur.demo_url,
      patch.architectureNotes ?? cur.architecture_notes,
      JSON.stringify(checklist),
      patch.loggedMs ?? cur.logged_ms,
      id
    ]
  );
  const all = await getProjects();
  return all.find((p) => p.id === id);
}

export async function saveAiPlan({ prompt, horizon, provider, summary, items, rawMarkdown }) {
  const db = await getDb();
  const id = `plan-${Date.now().toString(36)}`;
  const createdAt = new Date().toISOString();
  await db.run(
    `
      INSERT INTO ai_plans (id, prompt, horizon, provider, summary, items_json, raw_markdown, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [id, prompt, horizon, provider, summary, JSON.stringify(items || []), rawMarkdown, createdAt]
  );
  const plans = await getAiPlans(1);
  return plans[0];
}

export async function getAiPlans(limit = 15) {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM ai_plans ORDER BY created_at DESC LIMIT ?', [limit]);
  return rows.map((p) => ({
    id: p.id,
    prompt: p.prompt,
    horizon: p.horizon,
    provider: p.provider,
    summary: p.summary,
    items: JSON.parse(p.items_json || '[]'),
    rawMarkdown: p.raw_markdown,
    createdAt: p.created_at
  }));
}

export function computeAnalytics(tracks, modules, sessions, projects, settings, activeTimer = null) {
  const todayStr = localDateStr(new Date());
  const now = Date.now();
  const weekAgoMs = now - 7 * 24 * 3600 * 1000;

  let totalLoggedMs = 0;
  let todayLoggedMs = 0;
  let weekLoggedMs = 0;
  const dailyMap = {};

  for (const s of sessions) {
    const ms = Number(s.durationMs || 0);
    totalLoggedMs += ms;

    const endMs = new Date(s.endedAt).getTime();
    const dayKey = localDateStr(new Date(s.endedAt));
    dailyMap[dayKey] = (dailyMap[dayKey] || 0) + ms;

    if (dayKey === todayStr) todayLoggedMs += ms;
    if (endMs >= weekAgoMs) weekLoggedMs += ms;
  }

  const timerElapsedMs = activeTimer
    ? Math.max(
        0,
        Number(activeTimer.accumulatedMs || 0) +
          (activeTimer.isRunning && activeTimer.startedEpochMs
            ? now - Number(activeTimer.startedEpochMs)
            : 0)
      )
    : 0;

  if (timerElapsedMs > 0) {
    dailyMap[todayStr] = (dailyMap[todayStr] || 0) + timerElapsedMs;
    todayLoggedMs += timerElapsedMs;
    weekLoggedMs += timerElapsedMs;
    totalLoggedMs += timerElapsedMs;
  }

  let currentStreak = 0;
  const cursor = new Date();
  if ((dailyMap[localDateStr(cursor)] || 0) > 0) {
    while ((dailyMap[localDateStr(cursor)] || 0) > 0) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  } else {
    cursor.setDate(cursor.getDate() - 1);
    while ((dailyMap[localDateStr(cursor)] || 0) > 0) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  let totalTopicsAll = 0;
  let doneTopicsAll = 0;

  const trackSummaries = tracks.map((t) => {
    const tMods = modules.filter((m) => m.trackId === t.id);
    const mastered = tMods.filter((m) => m.status === 'mastered').length;
    const inProgress = tMods.filter((m) => m.status === 'in_progress' || m.status === 'needs_revision').length;
    const targetHours = tMods.reduce((acc, m) => acc + Number(m.targetHours || 0), 0);

    let totalTopics = 0;
    let doneTopics = 0;
    for (const m of tMods) {
      const subs = m.subtopics || [];
      totalTopics += subs.length;
      doneTopics += subs.filter((s) => s.done).length;
    }
    totalTopicsAll += totalTopics;
    doneTopicsAll += doneTopics;

    const completionPct =
      totalTopics > 0
        ? Number(((doneTopics / totalTopics) * 100).toFixed(1))
        : 0;

    return {
      ...t,
      totalModules: tMods.length,
      masteredModules: mastered,
      inProgressModules: inProgress,
      totalTopics,
      doneTopics,
      targetHours,
      completionPct
    };
  });

  const overallTopicPct =
    totalTopicsAll > 0 ? Number(((doneTopicsAll / totalTopicsAll) * 100).toFixed(1)) : 0;

  const weightedCurriculum = trackSummaries.reduce(
    (acc, t) => acc + t.completionPct * (t.weight || 0.2),
    0
  );
  const totalTargetHours = trackSummaries.reduce((acc, t) => acc + t.targetHours, 0) || 1;
  const totalLoggedHours = totalLoggedMs / 3600000;
  const hoursScore = Math.min(100, (totalLoggedHours / Math.max(120, totalTargetHours * 0.65)) * 100);
  const shippedOrActiveScore =
    projects.length > 0
      ? projects.reduce((acc, p) => acc + Number(p.progress || 0), 0) / projects.length
      : 0;
  const streakScore = Math.min(100, (currentStreak / 21) * 100);

  const readinessScore = Math.round(
    weightedCurriculum * 0.45 +
    hoursScore * 0.25 +
    shippedOrActiveScore * 0.20 +
    streakScore * 0.10
  );

  const targetEpoch = new Date(settings.targetDateIso).getTime();
  const remainingDays = Math.max(1, (targetEpoch - now) / (24 * 3600 * 1000));
  const remainingTargetHours = Math.max(0, totalTargetHours - totalLoggedHours);
  const requiredHoursPerDay = Number((remainingTargetHours / remainingDays).toFixed(2));

  return {
    totalLoggedMs,
    todayLoggedMs,
    weekLoggedMs,
    savedTodayMs: Math.max(0, todayLoggedMs - timerElapsedMs),
    savedTotalMs: Math.max(0, totalLoggedMs - timerElapsedMs),
    timerElapsedMs,
    currentStreak,
    totalModules: modules.length,
    masteredModules: modules.filter((m) => m.status === 'mastered').length,
    inProgressModules: modules.filter((m) => m.status === 'in_progress').length,
    totalTopics: totalTopicsAll,
    doneTopics: doneTopicsAll,
    overallTopicPct,
    totalTargetHours,
    readinessScore: Math.min(100, readinessScore),
    requiredHoursPerDay,
    dailyMap,
    trackSummaries
  };
}

export async function getFullState() {
  const [settings, tracks, modules, sessions, tasks, projects, aiPlans, activeTimer, dbMode] =
    await Promise.all([
      getPublicSettings(),
      getTracks(),
      getModules(),
      getSessions(500),
      getTasks(),
      getProjects(),
      getAiPlans(15),
      getActiveTimer(),
      getDbMode()
    ]);

  const analytics = computeAnalytics(tracks, modules, sessions, projects, settings, activeTimer);

  return {
    settings,
    tracks,
    modules,
    sessions: sessions.slice(0, 80),
    tasks,
    projects,
    aiPlans,
    activeTimer,
    analytics,
    dbMode,
    serverNowMs: Date.now()
  };
}
