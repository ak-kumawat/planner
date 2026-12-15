import { escapeHtml, formatDurationReadable } from '../api.js';
import { renderStudyHeatmap } from '../heatmap.js';
import { icon } from '../icons.js';

function trackBadgeClass(trackId) {
  const map = {
    'basic-ml': 'pill-cyan',
    'good-ml': 'pill-violet',
    'genai-llm': 'pill-emerald',
    webd: 'pill-amber',
    'dsa-sys': 'pill-rose'
  };
  return map[trackId] || 'pill-cyan';
}

export function renderDashboardView(state, chrono) {
  const { settings, tracks, modules, tasks, sessions, analytics } = state;
  const activeTimer = chrono.timer;
  const pendingTasks = tasks.filter((t) => t.status === 'pending').slice(0, 6);
  const recentSessions = sessions.slice(0, 5);

  const score = analytics.readinessScore;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);

  const dailyTargetHrs = Number(settings.dailyTargetHours || 6);
  const todayHoursNum = analytics.todayLoggedMs / 3600000;
  const dailyGoalPct = Math.min(100, Math.round((todayHoursNum / Math.max(0.5, dailyTargetHrs)) * 100));

  return `
    <section class="hero-telemetry">
      <div class="card countdown-card">
        <div class="countdown-label-row">
          <div>
            <div class="card-title">
              ${icon('clock', 17)}
              <span>NEXT-YEAR PLACEMENT MILLISECOND COUNTDOWN</span>
            </div>
            <div class="card-sub">
              Target: <strong class="mono">${escapeHtml(new Date(settings.targetDateIso).toLocaleString())}</strong>
              &middot; Goal: <strong class="pill pill-emerald">${escapeHtml(settings.targetPackageLpa)}+ LPA</strong>
            </div>
          </div>
          <span class="pill pill-cyan mono" data-chrono="cd-total-seconds">0 s</span>
        </div>

        <div class="countdown-digits">
          <div class="time-segment">
            <span class="time-val mono" data-chrono="cd-days">000</span>
            <span class="time-unit">Days</span>
          </div>
          <span class="time-sep">:</span>
          <div class="time-segment">
            <span class="time-val mono" data-chrono="cd-hours">00</span>
            <span class="time-unit">Hours</span>
          </div>
          <span class="time-sep">:</span>
          <div class="time-segment">
            <span class="time-val mono" data-chrono="cd-minutes">00</span>
            <span class="time-unit">Min</span>
          </div>
          <span class="time-sep">:</span>
          <div class="time-segment">
            <span class="time-val mono" data-chrono="cd-seconds">00</span>
            <span class="time-unit">Sec</span>
          </div>
          <span class="time-sep">.</span>
          <div class="time-segment ms-seg">
            <span class="time-val mono" data-chrono="cd-millis">000</span>
            <span class="time-unit">Millisec</span>
          </div>
        </div>

        <div>
          <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--text-secondary); margin-bottom:6px;">
            <span>Placement Timeline Elapsed (Every Millisecond Tracked)</span>
            <span class="mono" data-chrono="cd-journey-pct">0.00000%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" data-chrono-bar="cd-journey" style="width:0%; background:linear-gradient(90deg, #38bdf8, #34d399);"></div>
          </div>
        </div>

        <div class="telemetry-substrip">
          <div>
            <div class="substat-label">Remaining Milliseconds</div>
            <div class="substat-val mono" data-chrono="cd-total-millis">0 ms</div>
          </div>
          <div>
            <div class="substat-label">Today's Study (Live)</div>
            <div class="substat-val mono" style="color:var(--accent-emerald);" data-chrono="today-live-hrs">${todayHoursNum.toFixed(2)} hrs</div>
          </div>
          <div>
            <div class="substat-label">Total Cumulative</div>
            <div class="substat-val mono" data-chrono="total-live-hrs">${(analytics.totalLoggedMs / 3600000).toFixed(2)} hrs</div>
          </div>
        </div>
      </div>

      <div class="card readiness-card">
        <div class="card-header" style="margin-bottom:8px;">
          <h2 class="card-title">${icon('target', 17)} ${escapeHtml(settings.targetPackageLpa)}+ LPA Readiness</h2>
          <span class="pill pill-emerald">${icon('flame', 13)} ${analytics.currentStreak}d Streak</span>
        </div>

        <div class="readiness-main">
          <div class="gauge-wrap">
            <svg width="110" height="110" viewBox="0 0 110 110">
              <circle cx="55" cy="55" r="${radius}" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="9" />
              <circle cx="55" cy="55" r="${radius}" fill="none" stroke="#34d399" stroke-width="9"
                stroke-linecap="round"
                stroke-dasharray="${circumference.toFixed(2)}"
                stroke-dashoffset="${dashOffset.toFixed(2)}"
                transform="rotate(-90 55 55)" />
            </svg>
            <div class="gauge-center">
              <span class="gauge-num mono">${score}</span>
              <span class="gauge-tag">/ 100</span>
            </div>
          </div>

          <div style="flex:1; display:flex; flex-direction:column; gap:8px;">
            <div>
              <div style="display:flex; justify-content:space-between; font-size:12px;">
                <span style="color:var(--text-secondary);">Standard Sheet Ticked</span>
                <strong class="mono">${analytics.doneTopics}/${analytics.totalTopics} (${analytics.overallTopicPct}%)</strong>
              </div>
              <div class="progress-track" style="margin-top:4px;">
                <div class="progress-fill" style="width:${analytics.overallTopicPct}%; background:#38bdf8;"></div>
              </div>
            </div>

            <div>
              <div style="display:flex; justify-content:space-between; font-size:12px;">
                <span style="color:var(--text-secondary);">Daily Goal (${dailyTargetHrs}h)</span>
                <strong class="mono" data-chrono="daily-goal-pct">${dailyGoalPct}%</strong>
              </div>
              <div class="progress-track" style="margin-top:4px;">
                <div class="progress-fill" data-chrono-bar="daily-goal" style="width:${dailyGoalPct}%; background:#34d399;"></div>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; font-size:12px;">
              <span style="color:var(--text-secondary);">Active Stopwatch</span>
              <strong class="mono" data-chrono="today-live">00:00:00</strong>
            </div>
          </div>
        </div>

        <div class="controls-row" style="margin-top:12px;">
          <button class="btn btn-cyan btn-sm" data-action="quick-ai-plan">
            ${icon('sparkles', 14)} AI Plan Today
          </button>
          <button class="btn btn-primary btn-sm" data-nav="curriculum">
            ${icon('book', 14)} Tick Sheet Topics
          </button>
          <button class="btn btn-ghost btn-sm" data-nav="settings">
            ${icon('settings', 14)} Settings
          </button>
        </div>
      </div>
    </section>

    <section class="grid-2">
      <div class="card stopwatch-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">
              <span class="status-dot ${activeTimer.isRunning ? 'live' : ''}"></span>
              Personal Study Stopwatch (Start / Pause Yourself)
            </h2>
            <div class="card-sub">Automatically calculates today's study hours &amp; updates your heatmap live</div>
          </div>
          <span class="pill ${activeTimer.isRunning ? 'pill-emerald' : ''}">
            ${activeTimer.isRunning ? 'RUNNING' : 'PAUSED / READY'}
          </span>
        </div>

        <div class="stopwatch-display">
          <div>
            <span class="stopwatch-clock mono" data-chrono="sw-hms">00:00:00</span><span class="stopwatch-ms mono" data-chrono="sw-ms">.000</span>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; color:var(--text-muted);">TODAY STUDIED TOTAL</div>
            <strong class="mono" style="font-size:16px; color:var(--accent-emerald);" data-chrono="today-live-hrs">
              ${todayHoursNum.toFixed(2)} hrs
            </strong>
          </div>
        </div>

        <div class="field" style="margin-bottom:12px;">
          <label for="sw-notes-input">Optional Study Note (what you are studying right now)</label>
          <input id="sw-notes-input" class="input" type="text"
            placeholder="e.g., Striver Graphs + Hybrid RAG + React Server Components..."
            value="${escapeHtml(activeTimer.notes || '')}"
            data-action="sw-notes-change" />
        </div>

        <div class="controls-row">
          ${activeTimer.isRunning
            ? `<button class="btn btn-amber" data-action="sw-pause">${icon('pause', 15)} Pause</button>`
            : `<button class="btn btn-primary" data-action="sw-start">${icon('play', 15)} ${chrono.computeElapsed() > 0 ? 'Resume' : 'Start Stopwatch'}</button>`
          }
          <button class="btn btn-cyan" data-action="sw-finish" ${chrono.computeElapsed() < 1000 ? 'disabled' : ''}>
            ${icon('save', 15)} Save &amp; Reset
          </button>
          <button class="btn btn-danger btn-sm" data-action="sw-reset" ${chrono.computeElapsed() === 0 && !activeTimer.isRunning ? 'disabled' : ''}>
            ${icon('rotate', 14)} Reset
          </button>
        </div>

        <div class="stopwatch-adjust-row">
          <span class="stopwatch-adjust-label">Edit / Adjust Time:</span>
          <button class="btn btn-danger btn-xs" data-action="sw-adjust" data-delta-ms="-1800000" ${chrono.computeElapsed() === 0 ? 'disabled' : ''} title="Subtract 30 minutes">-30m</button>
          <button class="btn btn-danger btn-xs" data-action="sw-adjust" data-delta-ms="-900000" ${chrono.computeElapsed() === 0 ? 'disabled' : ''} title="Subtract 15 minutes">-15m</button>
          <button class="btn btn-danger btn-xs" data-action="sw-adjust" data-delta-ms="-300000" ${chrono.computeElapsed() === 0 ? 'disabled' : ''} title="Subtract 5 minutes">-5m</button>
          <button class="btn btn-danger btn-xs" data-action="sw-adjust" data-delta-ms="-60000" ${chrono.computeElapsed() === 0 ? 'disabled' : ''} title="Subtract 1 minute">-1m</button>
          <button class="btn btn-xs" data-action="sw-adjust" data-delta-ms="60000" title="Add 1 minute">+1m</button>
          <button class="btn btn-xs" data-action="sw-adjust" data-delta-ms="300000" title="Add 5 minutes">+5m</button>
          <button class="btn btn-xs" data-action="sw-adjust" data-delta-ms="900000" title="Add 15 minutes">+15m</button>
          <button class="btn btn-xs" data-action="sw-adjust" data-delta-ms="1800000" title="Add 30 minutes">+30m</button>
          <button class="btn btn-xs" data-action="sw-adjust" data-delta-ms="3600000" title="Add 1 hour">+1h</button>
          <button class="btn btn-cyan btn-xs" data-action="sw-open-edit" title="Edit exact stopwatch time or add/subtract custom time">
            ${icon('edit', 12)} Edit Watch
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('flame', 17)} Today &rarr; Target Study Hours Heatmap</h2>
            <div class="card-sub">Calculated from your stopwatch &middot; Streak: <strong>${analytics.currentStreak} days</strong></div>
          </div>
          <button class="btn btn-sm" data-nav="analytics">Full Log &rarr;</button>
        </div>

        ${renderStudyHeatmap(analytics.dailyMap || {}, settings)}
      </div>
    </section>

    <section>
      <div class="card-header" style="margin-bottom:10px;">
        <div>
          <h2 class="card-title">${icon('layers', 17)} Standard Topic Sheets — Completion Progress (${analytics.doneTopics}/${analytics.totalTopics} Topics &middot; ${analytics.overallTopicPct}%)</h2>
          <div class="card-sub">Striver-standard DSA, Basic ML, Good ML/DL, GenAI &amp; LLMs, and WebD — click any part to tick topics</div>
        </div>
        <button class="btn btn-primary btn-sm" data-nav="curriculum">Open Full Checklist &rarr;</button>
      </div>

      <div class="grid-5">
        ${analytics.trackSummaries.map((t) => {
          const nextMod = modules.find((m) => m.trackId === t.id && m.status !== 'mastered');
          return `
            <div class="track-card" style="cursor:pointer;" data-action="open-track-curriculum" data-track="${escapeHtml(t.id)}">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <div style="display:flex; align-items:center; gap:7px; font-weight:650; font-size:13.5px;">
                  <span class="track-dot" style="background:${escapeHtml(t.color)};"></span>
                  <span>${escapeHtml(t.shortName)}</span>
                </div>
                <strong class="mono" style="font-size:13px; color:${escapeHtml(t.color)};">${t.completionPct}%</strong>
              </div>

              <div class="progress-track">
                <div class="progress-fill" style="width:${t.completionPct}%; background:${escapeHtml(t.color)};"></div>
              </div>

              <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--text-secondary);">
                <span class="mono">${t.doneTopics}/${t.totalTopics} topics</span>
                <span class="mono">${t.masteredModules}/${t.totalModules} steps</span>
              </div>

              <div style="font-size:11.5px; color:var(--text-muted); min-height:32px;">
                Next: <span style="color:var(--text-primary);">${escapeHtml(nextMod ? nextMod.title : '100% Completed!')}</span>
              </div>

              <button class="btn btn-sm" style="margin-top:auto;" data-action="open-track-curriculum" data-track="${escapeHtml(t.id)}">
                ${icon('check', 13)} Tick Topics
              </button>
            </div>
          `;
        }).join('')}
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('check', 16)} Today's Action Queue</h2>
            <div class="card-sub">Daily goals or tasks imported from AI Plan Studio</div>
          </div>
          <button class="btn btn-sm" data-nav="ai-planner">${icon('sparkles', 14)} AI Planner</button>
        </div>

        <form class="controls-row" style="margin-bottom:12px;" data-form="quick-task">
          <input class="input" name="title" placeholder="Add study goal for today..." style="flex:1; min-width:170px;" required />
          <select class="select" name="trackId" style="width:138px;">
            ${tracks.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.shortName)}</option>`).join('')}
          </select>
          <button class="btn btn-primary btn-sm" type="submit">${icon('plus', 14)} Add</button>
        </form>

        <div class="list-stack">
          ${pendingTasks.length === 0
            ? `<div style="color:var(--text-muted); font-size:13px; padding:10px 0;">All queued tasks done! Generate new blocks in AI Plan Studio.</div>`
            : pendingTasks.map((task) => {
                const track = tracks.find((t) => t.id === task.trackId);
                return `
                  <div class="task-row">
                    <button class="task-check" title="Mark done" data-action="toggle-task" data-id="${escapeHtml(task.id)}"></button>
                    <div class="task-main">
                      <div class="task-title">${escapeHtml(task.title)}</div>
                      <div class="task-meta">
                        <span class="pill ${trackBadgeClass(task.trackId)}" style="padding:1px 7px; font-size:10.5px;">
                          ${escapeHtml(track?.shortName || task.trackId)}
                        </span>
                        <span class="mono">${task.plannedMinutes}m</span>
                        <span>${escapeHtml(task.priority)}</span>
                      </div>
                    </div>
                    <button class="btn btn-ghost btn-sm" title="Delete task" data-action="delete-task" data-id="${escapeHtml(task.id)}">
                      ${icon('trash', 13)}
                    </button>
                  </div>
                `;
              }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('chart', 16)} Recent Saved Stopwatch Sessions</h2>
            <div class="card-sub">Committed study blocks feeding your daily heatmap</div>
          </div>
          <button class="btn btn-sm" data-action="open-manual-log">${icon('plus', 13)} Manual Entry</button>
        </div>

        ${recentSessions.length === 0
          ? `<div style="color:var(--text-muted); font-size:13px; padding:10px 0;">Start &amp; pause the stopwatch above — today's live hours already show on the heatmap! Click "Save &amp; Reset" anytime to commit a permanent entry here.</div>`
          : `<table class="data-table">
              <thead>
                <tr>
                  <th>Duration</th>
                  <th>Notes</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                ${recentSessions.map((s) => `
                  <tr>
                    <td class="mono" style="color:var(--accent-emerald);">${formatDurationReadable(s.durationMs)}</td>
                    <td style="color:var(--text-secondary);">${escapeHtml(s.notes || 'Study session')}</td>
                    <td class="mono" style="color:var(--text-muted); font-size:11.5px;">${escapeHtml(new Date(s.endedAt).toLocaleDateString())}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>`}
      </div>
    </section>
  `;
}
