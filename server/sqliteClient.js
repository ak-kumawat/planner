import fs from 'node:fs';
import path from 'node:path';

function normalizeTursoEndpoint(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  const httpUrl = trimmed
    .replace(/^libsql:\/\//i, 'https://')
    .replace(/^turso:\/\//i, 'https://');
  return httpUrl.endsWith('/v2/pipeline') ? httpUrl : `${httpUrl}/v2/pipeline`;
}

function toTursoArg(val) {
  if (val === null || val === undefined) return { type: 'null' };
  if (typeof val === 'boolean') return { type: 'integer', value: val ? '1' : '0' };
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { type: 'null' };
    return Number.isInteger(val)
      ? { type: 'integer', value: String(val) }
      : { type: 'float', value: val };
  }
  return { type: 'text', value: String(val) };
}

function fromTursoCell(cell) {
  if (!cell || cell.type === 'null') return null;
  if (cell.type === 'integer' || cell.type === 'float') return Number(cell.value);
  if (cell.type === 'text') return String(cell.value ?? '');
  if (cell.type === 'blob') return cell.base64 ?? null;
  return cell.value ?? null;
}

function mapTursoRows(execResult) {
  const cols = execResult?.cols || [];
  const rows = execResult?.rows || [];
  return rows.map((row) => {
    const obj = {};
    for (let i = 0; i < cols.length; i += 1) {
      const colName = cols[i]?.name ?? `col_${i}`;
      obj[colName] = fromTursoCell(row[i]);
    }
    return obj;
  });
}

function splitSqlStatements(sqlText) {
  const statements = [];
  let current = '';
  let inSingleQuote = false;
  for (let i = 0; i < sqlText.length; i += 1) {
    const ch = sqlText[i];
    if (ch === "'") {
      if (inSingleQuote && sqlText[i + 1] === "'") {
        current += "''";
        i += 1;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      current += ch;
    } else if (ch === ';' && !inSingleQuote) {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

function createTursoClient(databaseUrl, authToken) {
  const endpoint = normalizeTursoEndpoint(databaseUrl);

  async function pipeline(statements) {
    if (!statements.length) return [];
    const requests = statements.map((st) => ({
      type: 'execute',
      stmt: {
        sql: st.sql,
        args: (st.params || []).map(toTursoArg)
      }
    }));
    requests.push({ type: 'close' });

    const headers = { 'Content-Type': 'application/json' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ requests })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Turso HTTP ${res.status}: ${errText.slice(0, 260)}`);
    }

    const data = await res.json();
    const out = [];
    for (const item of data.results || []) {
      if (item.type === 'error') {
        throw new Error(item.error?.message || 'Turso SQL execution error');
      }
      if (item.response?.type === 'execute') {
        out.push(item.response.result);
      }
    }
    return out;
  }

  return {
    mode: 'turso',
    async exec(sqlScript) {
      const stmts = splitSqlStatements(sqlScript).map((sql) => ({ sql, params: [] }));
      await pipeline(stmts);
    },
    async batch(statements) {
      // Chunk large batches cleanly (e.g. 50 statements per pipeline request)
      for (let i = 0; i < statements.length; i += 50) {
        await pipeline(statements.slice(i, i + 50));
      }
    },
    async all(sql, params = []) {
      const [result] = await pipeline([{ sql, params }]);
      return mapTursoRows(result);
    },
    async get(sql, params = []) {
      const rows = await this.all(sql, params);
      return rows[0] || undefined;
    },
    async run(sql, params = []) {
      const [result] = await pipeline([{ sql, params }]);
      return {
        changes: Number(result?.affected_row_count || 0),
        lastInsertRowid: result?.last_insert_rowid ?? null
      };
    }
  };
}

async function createLocalSqliteClient(dbPath) {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  return {
    mode: 'local-sqlite',
    async exec(sqlScript) {
      db.exec(sqlScript);
    },
    async batch(statements) {
      db.exec('BEGIN;');
      try {
        for (const st of statements) {
          db.prepare(st.sql).run(...(st.params || []));
        }
        db.exec('COMMIT;');
      } catch (err) {
        db.exec('ROLLBACK;');
        throw err;
      }
    },
    async all(sql, params = []) {
      return db.prepare(sql).all(...params);
    },
    async get(sql, params = []) {
      return db.prepare(sql).get(...params);
    },
    async run(sql, params = []) {
      return db.prepare(sql).run(...params);
    }
  };
}

export async function createSqliteClient({ dbPath } = {}) {
  const tursoUrl = (process.env.TURSO_DATABASE_URL || '').trim();
  const tursoToken = (process.env.TURSO_AUTH_TOKEN || '').trim();
  if (tursoUrl) {
    return createTursoClient(tursoUrl, tursoToken);
  }
  return createLocalSqliteClient(dbPath);
}
