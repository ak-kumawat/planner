import { escapeHtml } from '../api.js';
import { icon } from '../icons.js';

function toLocalDatetimeInputValue(iso) {
  const d = new Date(iso || '2027-07-01T00:00:00+05:30');
  if (Number.isNaN(d.getTime())) return '2027-07-01T00:00';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

export function renderSettingsView(state) {
  const { settings } = state;

  return `
    <section class="grid-2">
      <form class="card" data-form="save-settings">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('target', 18)} Placement Target &amp; Countdown Settings</h2>
            <div class="card-sub">Customize your 2027 millisecond countdown target, LPA goal, and daily study quota</div>
          </div>
        </div>

        <div class="field-grid">
          <div class="field">
            <label>Your Name</label>
            <input class="input" name="userName" value="${escapeHtml(settings.userName || 'Candidate')}" required />
          </div>
          <div class="field">
            <label>Target Package (LPA)</label>
            <input class="input" type="number" name="targetPackageLpa" min="10" max="300"
              value="${escapeHtml(settings.targetPackageLpa || '45')}" required />
          </div>
        </div>

        <div class="field-grid">
          <div class="field">
            <label>Next-Year Placement Target Date &amp; Time</label>
            <input class="input" type="datetime-local" name="targetDateLocal"
              value="${escapeHtml(toLocalDatetimeInputValue(settings.targetDateIso))}" required />
          </div>
          <div class="field">
            <label>Daily Focus Goal (Hours/Day)</label>
            <input class="input" type="number" step="0.5" min="1" max="16" name="dailyTargetHours"
              value="${escapeHtml(settings.dailyTargetHours || '6')}" required />
          </div>
        </div>

        <div class="field-grid">
          <div class="field">
            <label>Weekly Focus Goal (Hours/Week)</label>
            <input class="input" type="number" step="1" min="5" max="100" name="weeklyTargetHours"
              value="${escapeHtml(settings.weeklyTargetHours || '42')}" required />
          </div>
          <div class="field">
            <label>AI Planner Engine</label>
            <select class="select" name="aiProvider">
              <option value="smart" ${settings.aiProvider === 'smart' ? 'selected' : ''}>Built-in Smart Engine (No API Key Needed)</option>
              <option value="gemini" ${settings.aiProvider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
              <option value="openai" ${settings.aiProvider === 'openai' ? 'selected' : ''}>OpenAI / Groq / OpenRouter / Local Ollama</option>
            </select>
          </div>
        </div>

        <hr style="border:none; border-top:1px solid var(--border-subtle); margin:14px 0;" />

        <div class="field-grid">
          <div class="field">
            <label>AI Model ID</label>
            <input class="input" name="aiModel"
              placeholder="e.g., gemini-2.5-flash or gpt-4o-mini"
              value="${escapeHtml(settings.aiModel || 'gemini-2.5-flash')}" />
          </div>
          <div class="field">
            <label>Custom Base URL (Optional for Groq / OpenRouter / Ollama)</label>
            <input class="input" name="aiBaseUrl"
              placeholder="e.g., https://api.groq.com/openai/v1 or http://localhost:11434/v1"
              value="${escapeHtml(settings.aiBaseUrl || '')}" />
          </div>
        </div>

        <div class="field" style="margin-bottom:14px;">
          <label>
            API Key (Stored locally in SQLite; never sent anywhere except your chosen AI provider)
            ${settings.hasApiKey ? `<span class="pill pill-emerald" style="margin-left:8px;">Saved: ${escapeHtml(settings.maskedApiKey)}</span>` : ''}
          </label>
          <input class="input" type="password" name="aiApiKey"
            placeholder="${settings.hasApiKey ? 'Leave blank to keep existing key, or paste new key...' : 'Paste Gemini or OpenAI-compatible API key...'}" />
        </div>

        <div class="controls-row">
          <button class="btn btn-primary" type="submit">${icon('save', 15)} Save Configuration</button>
          ${settings.hasApiKey ? `
            <button class="btn btn-danger btn-sm" type="button" data-action="clear-api-key">
              ${icon('trash', 14)} Clear Stored API Key
            </button>
          ` : ''}
        </div>
      </form>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('bolt', 18)} Cloud Security &amp; SQLite Backups</h2>
            <div class="card-sub">100% portable Node 24 + SQLite with optional passcode protection</div>
          </div>
          <span class="pill ${state.authEnabled ? 'pill-emerald' : 'pill-amber'}">
            ${state.authEnabled ? 'Passcode Lock Active' : 'Local Open Mode'}
          </span>
        </div>

        <div class="list-stack" style="font-size:13px; color:var(--text-secondary);">
          <p style="margin:0;">
            All stopwatch study sessions, 56 standard sheet modules (224 topics), portfolio projects, and AI plans are saved in SQLite (<code class="mono">DATA_DIR</code> or <code class="mono">data/apex40.db</code>).
          </p>
          <p style="margin:0;">
            When deploying online (Railway, Render, or Fly.io), set <code class="mono">ACCESS_PASSCODE</code> in environment variables to lock your workspace behind a private login screen, and mount a persistent volume at <code class="mono">/data</code> with <code class="mono">DATA_DIR=/data</code>.
          </p>
          <p style="margin:0;">
            Even without a Gemini or OpenAI API key, the <strong>Built-in Smart Placement Engine</strong> analyzes your exact ticked topic percentages and study hours to generate custom daily plans and 2027 roadmaps locally.
          </p>
          <div class="controls-row" style="margin-top:10px;">
            <a class="btn btn-cyan" href="/api/export" download="apex40-backup.json">
              ${icon('download', 15)} Download Full JSON Backup
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}
