import { escapeHtml, formatDurationReadable } from '../api.js';
import { renderStudyHeatmap } from '../heatmap.js';
import { icon } from '../icons.js';

export function renderAnalyticsView(state) {
  const { analytics, sessions, settings } = state;

  return `
    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('flame', 17)} Today &rarr; Target Study Hours Heatmap</h2>
            <div class="card-sub">Current Streak: <strong>${analytics.currentStreak} days</strong> &middot; Week Total: <strong class="mono">${(analytics.weekLoggedMs / 3600000).toFixed(2)} hrs</strong></div>
          </div>
        </div>

        ${renderStudyHeatmap(analytics.dailyMap || {}, settings)}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('chart', 17)} Standard Sheet Completion by Track</h2>
            <div class="card-sub">
              Overall: <strong class="mono">${analytics.doneTopics}/${analytics.totalTopics} topics (${analytics.overallTopicPct}%)</strong>
              &middot; Total Studied: <strong class="mono" data-chrono="total-live-hrs">${(analytics.totalLoggedMs / 3600000).toFixed(2)} hrs</strong>
            </div>
          </div>
          <a class="btn btn-sm" href="/api/export" download="apex40-backup.json">
            ${icon('download', 14)} Export JSON
          </a>
        </div>

        <div class="list-stack" style="gap:12px;">
          ${analytics.trackSummaries.map((t) => `
            <div>
              <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:4px;">
                <span><span class="track-dot" style="background:${escapeHtml(t.color)}; margin-right:6px;"></span><strong>${escapeHtml(t.shortName)}</strong></span>
                <span class="mono">${t.doneTopics}/${t.totalTopics} topics (${t.completionPct}%) &middot; ${t.masteredModules}/${t.totalModules} steps</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${t.completionPct}%; background:${escapeHtml(t.color)};"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${icon('clock', 17)} Saved Stopwatch Study Sessions (${sessions.length})</h2>
          <div class="card-sub">All committed stopwatch &amp; manual study blocks (today's active stopwatch hours are added live to today's heatmap square)</div>
        </div>
        <button class="btn btn-primary btn-sm" data-action="open-manual-log">
          ${icon('plus', 14)} Add Manual Hours
        </button>
      </div>

      ${sessions.length === 0
        ? `<div style="color:var(--text-muted); font-size:13px;">No saved study blocks yet. Start your stopwatch on the Command Center and hit "Save &amp; Reset" when you finish a sitting!</div>`
        : `<div style="overflow-x:auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Hours Studied</th>
                  <th>Exact Duration</th>
                  <th>Focus</th>
                  <th>Notes</th>
                  <th>Source</th>
                  <th>Ended</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${sessions.map((s) => `
                  <tr>
                    <td class="mono" style="color:var(--accent-cyan); font-weight:650;">${(s.durationMs / 3600000).toFixed(2)} hrs</td>
                    <td class="mono" style="color:var(--accent-emerald);">${formatDurationReadable(s.durationMs)}</td>
                    <td class="mono">${s.focusScore}/5</td>
                    <td style="max-width:280px; color:var(--text-secondary);">${escapeHtml(s.notes || '—')}</td>
                    <td><span class="pill">${escapeHtml(s.source)}</span></td>
                    <td class="mono" style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(new Date(s.endedAt).toLocaleString())}</td>
                    <td>
                      <button class="btn btn-ghost btn-sm" title="Delete session" data-action="delete-session" data-id="${escapeHtml(s.id)}">
                        ${icon('trash', 13)}
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>`}
    </section>
  `;
}
