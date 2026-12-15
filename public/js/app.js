import { api, escapeHtml, formatDurationReadable } from './api.js';
import { ChronoEngine } from './chrono.js';
import { icon } from './icons.js';
import { renderAnalyticsView } from './views/analytics.js';
import { renderCurriculumView } from './views/curriculum.js';
import { renderDashboardView } from './views/dashboard.js';
import { renderPlannerView } from './views/planner.js';
import { renderProjectsView } from './views/projects.js';
import { renderSettingsView } from './views/settings.js';

const rootEl = document.getElementById('app');
const toastRoot = document.getElementById('toast-root');

let appState = null;

const ui = {
  locked: false,
  lockError: '',
  view: 'dashboard',
  mobileMenuOpen: false,
  curriculumTrack: 'all',
  curriculumTier: 'all',
  curriculumStatus: 'all',
  curriculumSearch: '',
  expandedModules: {},
  aiFocusTracks: [],
  aiPromptDraft: '',
  aiLoading: false,
  aiNotice: '',
  selectedPlanId: null,
  modal: null
};

const chrono = new ChronoEngine(() => appState);

function showToast(message, isError = false) {
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.textContent = message;
  toastRoot.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3600);
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Command Center', iconName: 'dashboard' },
  { id: 'curriculum', label: 'Standard Topic Sheets', iconName: 'book' },
  { id: 'ai-planner', label: 'AI Plan Studio', iconName: 'sparkles' },
  { id: 'projects', label: '40+ LPA Projects', iconName: 'layers' },
  { id: 'analytics', label: 'Heatmap & Logs', iconName: 'chart' },
  { id: 'settings', label: 'Target & AI Setup', iconName: 'settings' }
];

function renderModal() {
  if (!ui.modal || !appState) return '';
  const { tracks } = appState;

  if (ui.modal.type === 'edit-stopwatch') {
    const elapsedMs = chrono.computeElapsed();
    const totalSec = Math.floor(elapsedMs / 1000);
    const curHours = Math.floor(totalSec / 3600);
    const curMinutes = Math.floor((totalSec % 3600) / 60);
    const curSeconds = totalSec % 60;

    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal-panel">
          <div class="card-header">
            <h3 class="card-title">${icon('edit', 17)} Edit Personal Study Stopwatch</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-action="close-modal">✕</button>
          </div>

          <div class="stopwatch-display" style="margin-bottom:14px;">
            <div>
              <div style="font-size:11px; color:var(--text-muted);">CURRENT STOPWATCH</div>
              <span class="stopwatch-clock mono" style="font-size:28px;" data-chrono="sw-hms">00:00:00</span><span class="stopwatch-ms mono" style="font-size:18px;" data-chrono="sw-ms">.000</span>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px; color:var(--text-muted);">TODAY STUDIED TOTAL</div>
              <strong class="mono" style="font-size:15px; color:var(--accent-emerald);" data-chrono="today-live-hrs">
                ${(appState.analytics.todayLoggedMs / 3600000).toFixed(2)} hrs
              </strong>
            </div>
          </div>

          <form data-form="sw-adjust-form" class="stopwatch-edit-section">
            <div style="font-size:12px; font-weight:700; color:var(--text-primary); margin-bottom:8px;">
              1. Add or Subtract Custom Time
            </div>
            <div class="field-grid-3">
              <div class="field">
                <label>Hours</label>
                <input class="input mono" type="number" name="hours" min="0" max="24" value="0" />
              </div>
              <div class="field">
                <label>Minutes</label>
                <input class="input mono" type="number" name="minutes" min="0" max="600" value="15" />
              </div>
              <div class="field">
                <label>Seconds</label>
                <input class="input mono" type="number" name="seconds" min="0" max="59" value="0" />
              </div>
            </div>
            <div class="controls-row">
              <button type="submit" class="btn btn-primary btn-sm" data-op="add" style="flex:1;">
                ${icon('plus', 14)} Add Time
              </button>
              <button type="submit" class="btn btn-danger btn-sm" data-op="sub" style="flex:1;">
                ${icon('minus', 14)} Subtract Time
              </button>
            </div>
          </form>

          <form data-form="sw-set-exact-form" class="stopwatch-edit-section" style="margin-bottom:14px;">
            <div style="font-size:12px; font-weight:700; color:var(--text-primary); margin-bottom:8px;">
              2. Set Exact Watch Time (HH : MM : SS)
            </div>
            <div class="field-grid-3">
              <div class="field">
                <label>Hours</label>
                <input class="input mono" type="number" name="hours" min="0" max="24" value="${curHours}" required />
              </div>
              <div class="field">
                <label>Minutes</label>
                <input class="input mono" type="number" name="minutes" min="0" max="59" value="${curMinutes}" required />
              </div>
              <div class="field">
                <label>Seconds</label>
                <input class="input mono" type="number" name="seconds" min="0" max="59" value="${curSeconds}" required />
              </div>
            </div>
            <div class="controls-row" style="justify-content:space-between;">
              <button type="button" class="btn btn-sm" data-action="close-modal">Close</button>
              <button type="submit" class="btn btn-cyan btn-sm">
                ${icon('check', 14)} Set Exact Watch Time
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  if (ui.modal.type === 'finish-session') {
    const elapsedMs = ui.modal.elapsedMs || chrono.computeElapsed();
    const hrs = (elapsedMs / 3600000).toFixed(2);
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <form class="modal-panel" data-form="confirm-finish-session">
          <div class="card-header">
            <h3 class="card-title">${icon('save', 17)} Save Stopwatch Study Time</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-action="close-modal">✕</button>
          </div>
          <div style="margin-bottom:12px; padding:12px; border-radius:10px; background:rgba(6,10,20,0.65); border:1px solid var(--border-subtle);">
            <div style="font-size:12px; color:var(--text-muted);">EXACT STOPWATCH TIME</div>
            <div class="mono" style="font-size:24px; font-weight:750; color:var(--accent-emerald);">
              ${hrs} hrs <span style="font-size:14px; color:var(--text-secondary);">(${formatDurationReadable(elapsedMs)})</span>
            </div>
          </div>

          <div class="field" style="margin-bottom:10px;">
            <label>Focus Quality (1 - 5)</label>
            <select class="select" name="focusScore">
              <option value="5" selected>5 — Deep Flow / Zero Distraction</option>
              <option value="4">4 — Solid Focus</option>
              <option value="3">3 — Moderate Focus</option>
              <option value="2">2 — Fragmented</option>
              <option value="1">1 — Low Focus</option>
            </select>
          </div>

          <div class="field" style="margin-bottom:14px;">
            <label>Study Notes (Optional)</label>
            <textarea class="textarea" name="notes" rows="3" placeholder="e.g., Finished Striver Binary Search + Hybrid RAG notes...">${escapeHtml(chrono.timer.notes || '')}</textarea>
          </div>

          <div class="controls-row" style="justify-content:flex-end;">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${icon('check', 15)} Save &amp; Reset Stopwatch</button>
          </div>
        </form>
      </div>
    `;
  }

  if (ui.modal.type === 'manual-log') {
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <form class="modal-panel" data-form="submit-manual-log">
          <div class="card-header">
            <h3 class="card-title">${icon('clock', 17)} Add Manual Study Hours</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-action="close-modal">✕</button>
          </div>

          <div class="field-grid">
            <div class="field">
              <label>Duration (Minutes)</label>
              <input class="input" type="number" name="minutes" min="1" max="960" value="60" required />
            </div>
            <div class="field">
              <label>Focus Quality</label>
              <select class="select" name="focusScore">
                <option value="5">5 — Deep Flow</option>
                <option value="4" selected>4 — Solid</option>
                <option value="3">3 — Moderate</option>
                <option value="2">2 — Light</option>
              </select>
            </div>
          </div>

          <div class="field" style="margin-bottom:14px;">
            <label>Notes</label>
            <input class="input" name="notes" placeholder="e.g., Offline revision & problem solving" />
          </div>

          <div class="controls-row" style="justify-content:flex-end;">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${icon('save', 15)} Log Hours</button>
          </div>
        </form>
      </div>
    `;
  }

  if (ui.modal.type === 'add-module') {
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <form class="modal-panel" data-form="submit-add-module">
          <div class="card-header">
            <h3 class="card-title">${icon('plus', 17)} Add Custom Topic Group</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-action="close-modal">✕</button>
          </div>
          <div class="field-grid">
            <div class="field">
              <label>Sheet / Track</label>
              <select class="select" name="trackId">
                ${tracks.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.shortName)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Tier</label>
              <select class="select" name="tier">
                <option value="foundation">Foundation</option>
                <option value="intermediate">Intermediate</option>
                <option value="40lpa" selected>40+ LPA Edge</option>
              </select>
            </div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label>Step / Topic Group Title</label>
              <input class="input" name="title" placeholder="e.g., Speculative Decoding & FlashAttention-3" required />
            </div>
            <div class="field">
              <label>Estimated Hours</label>
              <input class="input" type="number" name="targetHours" min="1" max="100" value="10" required />
            </div>
          </div>

          <div class="field" style="margin-bottom:10px;">
            <label>Description</label>
            <textarea class="textarea" name="description" rows="2" placeholder="Core concepts & implementation scope..."></textarea>
          </div>

          <div class="field" style="margin-bottom:10px;">
            <label>Tickable Subtopics (comma-separated)</label>
            <input class="input" name="subtopics" placeholder="Concept 1, Concept 2, Problem set, Project drill" required />
          </div>

          <div class="field" style="margin-bottom:14px;">
            <label>Interview Check Prompt (Optional)</label>
            <input class="input" name="interviewPrompt" placeholder="Explain key trade-offs clearly." />
          </div>

          <div class="controls-row" style="justify-content:flex-end;">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${icon('plus', 15)} Create Topic Group</button>
          </div>
        </form>
      </div>
    `;
  }

  if (ui.modal.type === 'add-project') {
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <form class="modal-panel" data-form="submit-add-project">
          <div class="card-header">
            <h3 class="card-title">${icon('plus', 17)} Add 40+ LPA Portfolio Project</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-action="close-modal">✕</button>
          </div>
          <div class="field" style="margin-bottom:10px;">
            <label>Project Title</label>
            <input class="input" name="title" placeholder="e.g., Multi-Agent Code Reviewer with MCP & Evals" required />
          </div>
          <div class="field" style="margin-bottom:10px;">
            <label>Primary Track</label>
            <select class="select" name="trackId">
              ${tracks.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.shortName)}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="margin-bottom:10px;">
            <label>Architecture Notes</label>
            <textarea class="textarea" name="architectureNotes" rows="2" placeholder="Tech stack, latency SLAs, evaluation strategy..."></textarea>
          </div>
          <div class="field" style="margin-bottom:14px;">
            <label>Milestones (comma-separated)</label>
            <input class="input" name="checklist" placeholder="Core backend, Streaming React UI, Eval suite, Live deployment" required />
          </div>
          <div class="controls-row" style="justify-content:flex-end;">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${icon('plus', 15)} Create Project</button>
          </div>
        </form>
      </div>
    `;
  }

  return '';
}

function renderLockScreen() {
  rootEl.innerHTML = `
    <div class="boot-loader" style="padding:20px;">
      <form class="modal-panel" style="width:min(420px, 100%);" data-form="unlock-app">
        <div class="brand-box" style="padding:0; margin-bottom:14px;">
          <div class="brand-logo">${icon('bolt', 19)}</div>
          <div>
            <div class="brand-title">APEX 40+ Private Workspace</div>
            <div class="brand-sub">Enter your deployment passcode to unlock</div>
          </div>
        </div>
        ${ui.lockError ? `
          <div class="interview-box" style="margin-bottom:12px; border-color:rgba(251,113,133,0.45); background:rgba(251,113,133,0.12); color:#fda4af;">
            ${escapeHtml(ui.lockError)}
          </div>
        ` : ''}
        <div class="field" style="margin-bottom:14px;">
          <label for="unlock-passcode">Access Passcode</label>
          <input id="unlock-passcode" class="input" type="password" name="passcode"
            placeholder="Enter ACCESS_PASSCODE..." autocomplete="current-password" autofocus required />
        </div>
        <button class="btn btn-primary" style="width:100%;" type="submit">
          ${icon('check', 15)} Unlock Command Center
        </button>
      </form>
    </div>
  `;
}

function renderApp() {
  if (ui.locked) {
    renderLockScreen();
    return;
  }
  if (!appState) return;
  const { settings, analytics } = appState;
  const activeTimer = chrono.timer;

  let viewHtml = '';
  if (ui.view === 'dashboard') viewHtml = renderDashboardView(appState, chrono);
  else if (ui.view === 'curriculum') viewHtml = renderCurriculumView(appState, ui);
  else if (ui.view === 'ai-planner') viewHtml = renderPlannerView(appState, ui);
  else if (ui.view === 'projects') viewHtml = renderProjectsView(appState);
  else if (ui.view === 'analytics') viewHtml = renderAnalyticsView(appState);
  else if (ui.view === 'settings') viewHtml = renderSettingsView(appState);

  const pageTitle = NAV_ITEMS.find((n) => n.id === ui.view)?.label || 'Command Center';

  rootEl.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar ${ui.mobileMenuOpen ? 'open' : ''}">
        <div class="brand-box">
          <div class="brand-logo">${icon('bolt', 19)}</div>
          <div>
            <div class="brand-title">APEX ${escapeHtml(settings.targetPackageLpa)}+</div>
            <div class="brand-sub">Millisecond Placement OS</div>
          </div>
        </div>

        <nav class="nav-list">
          ${NAV_ITEMS.map((item) => {
            let badge = '';
            if (item.id === 'curriculum') badge = `${analytics.overallTopicPct}%`;
            if (item.id === 'ai-planner') badge = `${appState.aiPlans.length}`;
            return `
              <button class="nav-btn ${ui.view === item.id ? 'active' : ''}" data-nav="${item.id}">
                ${icon(item.iconName, 16)}
                <span>${item.label}</span>
                ${badge ? `<span class="nav-badge mono">${badge}</span>` : ''}
              </button>
            `;
          }).join('')}
        </nav>

        <div class="sidebar-mini-timer">
          <div class="sidebar-mini-label">
            <span class="status-dot ${activeTimer.isRunning ? 'live' : ''}"></span>
            <span>${activeTimer.isRunning ? 'STOPWATCH RUNNING' : 'MY STOPWATCH'}</span>
          </div>
          <div class="sidebar-mini-clock mono">
            <span data-chrono="sw-hms">00:00:00</span><span style="font-size:13px; color:var(--accent-emerald);" data-chrono="sw-ms">.000</span>
          </div>
          <div class="sidebar-mini-sub">
            Today: <strong class="mono" data-chrono="today-live-hrs">${(analytics.todayLoggedMs / 3600000).toFixed(2)} hrs</strong>
          </div>
          <div class="controls-row" style="margin-top:9px;">
            ${activeTimer.isRunning
              ? `<button class="btn btn-amber btn-sm" style="flex:1;" data-action="sw-pause">${icon('pause', 12)} Pause</button>`
              : `<button class="btn btn-primary btn-sm" style="flex:1;" data-action="sw-start">${icon('play', 12)} ${chrono.computeElapsed() > 0 ? 'Resume' : 'Start'}</button>`
            }
            <button class="btn btn-sm" data-action="sw-open-edit" title="Edit / add / subtract stopwatch time">
              ${icon('edit', 12)}
            </button>
          </div>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn btn-sm mobile-menu-btn" data-action="toggle-mobile-menu">
              ${icon('menu', 16)}
            </button>
            <h1 class="page-heading">${pageTitle}</h1>
          </div>

          <div class="topbar-meta">
            <span class="pill pill-cyan">
              ${icon('clock', 13)} Today: <strong class="mono" data-chrono="today-live-hrs">${(analytics.todayLoggedMs / 3600000).toFixed(2)} hrs</strong>
            </span>
            <span class="pill pill-emerald">
              ${icon('check', 13)} Sheet: <strong class="mono">${analytics.overallTopicPct}%</strong>
            </span>
            <span class="pill">
              ${icon('flame', 13)} <strong class="mono">${analytics.currentStreak}d</strong> Streak
            </span>
            ${appState.authEnabled ? `
              <button class="btn btn-sm" data-action="logout-app" title="Lock workspace">
                Lock
              </button>
            ` : ''}
          </div>
        </header>

        <main class="content-wrap">
          ${viewHtml}
        </main>
      </div>
    </div>
    ${renderModal()}
  `;

  chrono.updateDom();
}

async function refreshState() {
  const auth = await api.authStatus();
  if (auth.authRequired && !auth.authenticated) {
    ui.locked = true;
    chrono.stopLoop();
    renderApp();
    return;
  }
  ui.locked = false;
  ui.lockError = '';
  appState = await api.getState();
  chrono.hydrate(appState.activeTimer);
  chrono.startLoop();
  renderApp();
}

rootEl.addEventListener('mouseover', (e) => {
  const cell = e.target.closest('.heat-cell[data-heat-label]');
  if (!cell) return;
  const wrap = cell.closest('.heatmap-wrap');
  const readout = wrap?.querySelector('[data-heatmap-readout]');
  if (readout && cell.dataset.heatLabel) {
    readout.textContent = cell.dataset.heatLabel;
  }
});

rootEl.addEventListener('click', async (e) => {
  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) {
    ui.view = navBtn.dataset.nav;
    ui.mobileMenuOpen = false;
    renderApp();
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const action = actionEl.dataset.action;

  try {
    if (action === 'toggle-mobile-menu') {
      ui.mobileMenuOpen = !ui.mobileMenuOpen;
      renderApp();
    } else if (action === 'sw-start') {
      await chrono.start();
      renderApp();
    } else if (action === 'sw-pause') {
      await chrono.pause();
      await refreshState();
    } else if (action === 'sw-reset') {
      await chrono.reset();
      showToast('Stopwatch reset.');
      await refreshState();
    } else if (action === 'sw-adjust') {
      const deltaMs = Number(actionEl.dataset.deltaMs || 0);
      if (!Number.isFinite(deltaMs) || deltaMs === 0) return;
      const adj = await chrono.adjustMs(deltaMs);
      const changedMs = adj.nextMs - adj.previousMs;
      if (changedMs === 0 && deltaMs < 0) {
        showToast('Stopwatch is already at 00:00:00.');
      } else {
        const absLabel = formatDurationReadable(Math.abs(changedMs));
        showToast(changedMs >= 0 ? `Added ${absLabel} to watch.` : `Subtracted ${absLabel} from watch.`);
      }
      await refreshState();
    } else if (action === 'sw-open-edit') {
      ui.modal = { type: 'edit-stopwatch' };
      renderApp();
    } else if (action === 'sw-finish') {
      const elapsedMs = chrono.computeElapsed();
      if (elapsedMs < 1000) return showToast('Run stopwatch at least 1 second to save.', true);
      await chrono.pause();
      ui.modal = { type: 'finish-session', elapsedMs };
      renderApp();
    } else if (action === 'open-track-curriculum') {
      ui.curriculumTrack = actionEl.dataset.track || 'all';
      ui.view = 'curriculum';
      renderApp();
    } else if (action === 'expand-all-modules') {
      for (const m of appState.modules) ui.expandedModules[m.id] = true;
      renderApp();
    } else if (action === 'collapse-all-modules') {
      for (const m of appState.modules) ui.expandedModules[m.id] = false;
      renderApp();
    } else if (action === 'toggle-task') {
      const id = actionEl.dataset.id;
      const task = appState.tasks.find((t) => t.id === id);
      if (!task) return;
      const nextStatus = task.status === 'done' ? 'pending' : 'done';
      const res = await api.updateTask(id, { status: nextStatus });
      appState = res.fullState;
      renderApp();
    } else if (action === 'delete-task') {
      const res = await api.deleteTask(actionEl.dataset.id);
      appState = res.fullState;
      renderApp();
    } else if (action === 'filter-track') {
      ui.curriculumTrack = actionEl.dataset.track;
      renderApp();
    } else if (action === 'toggle-module-expand') {
      const id = actionEl.dataset.id;
      const trackFilter = ui.curriculumTrack || 'all';
      const currentlyExpanded =
        ui.expandedModules[id] !== undefined
          ? Boolean(ui.expandedModules[id])
          : trackFilter !== 'all';
      ui.expandedModules[id] = !currentlyExpanded;
      renderApp();
    } else if (action === 'open-manual-log') {
      ui.modal = { type: 'manual-log' };
      renderApp();
    } else if (action === 'open-add-module') {
      ui.modal = { type: 'add-module' };
      renderApp();
    } else if (action === 'open-add-project') {
      ui.modal = { type: 'add-project' };
      renderApp();
    } else if (action === 'close-modal') {
      ui.modal = null;
      renderApp();
    } else if (action === 'close-modal-backdrop' && e.target === actionEl) {
      ui.modal = null;
      renderApp();
    } else if (action === 'quick-ai-plan' || action === 'run-ai-preset') {
      const horizon = actionEl.dataset.horizon || 'today';
      ui.aiLoading = true;
      ui.view = 'ai-planner';
      renderApp();
      const res = await api.generateAiPlan({
        horizon,
        focusTracks: ui.aiFocusTracks,
        userPrompt: ui.aiPromptDraft
      });
      appState = res.fullState;
      ui.selectedPlanId = res.plan.id;
      ui.aiNotice = res.notice || '';
      ui.aiLoading = false;
      showToast(`AI Plan ready (${res.providerUsed})`);
      renderApp();
    } else if (action === 'toggle-ai-track') {
      const tid = actionEl.dataset.track;
      if (ui.aiFocusTracks.includes(tid)) {
        ui.aiFocusTracks = ui.aiFocusTracks.filter((x) => x !== tid);
      } else {
        ui.aiFocusTracks = [...ui.aiFocusTracks, tid];
      }
      renderApp();
    } else if (action === 'select-plan') {
      ui.selectedPlanId = actionEl.dataset.id;
      ui.aiNotice = '';
      renderApp();
    } else if (action === 'import-plan-tasks') {
      const plan = appState.aiPlans.find((p) => p.id === actionEl.dataset.id);
      if (!plan?.items?.length) return;
      const res = await api.createTasksBatch(plan.items);
      appState = res.fullState;
      showToast(`Imported ${res.created.length} AI tasks into Today's Queue!`);
      ui.view = 'dashboard';
      renderApp();
    } else if (action === 'add-single-plan-task') {
      const res = await api.createTask({
        title: actionEl.dataset.title,
        trackId: actionEl.dataset.track || 'genai-llm',
        moduleId: actionEl.dataset.module || null,
        plannedMinutes: Number(actionEl.dataset.minutes || 60),
        priority: actionEl.dataset.priority || 'medium',
        source: 'ai-plan'
      });
      appState = res.fullState;
      showToast('Added block to Today’s Queue!');
      renderApp();
    } else if (action === 'delete-session') {
      const res = await api.deleteSession(actionEl.dataset.id);
      appState = res.fullState;
      showToast('Session removed.');
      renderApp();
    } else if (action === 'clear-api-key') {
      const res = await api.patchSettings({ clearApiKey: true });
      appState = res.fullState;
      showToast('Stored API key cleared.');
      renderApp();
    } else if (action === 'logout-app') {
      await api.logout();
      ui.locked = true;
      appState = null;
      chrono.stopLoop();
      renderApp();
    }
  } catch (err) {
    if (err.status === 401) {
      ui.locked = true;
      chrono.stopLoop();
      renderApp();
      return;
    }
    ui.aiLoading = false;
    showToast(err.message || 'Action failed', true);
    renderApp();
  }
});

rootEl.addEventListener('change', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  try {
    if (action === 'filter-tier') {
      ui.curriculumTier = el.value;
      renderApp();
    } else if (action === 'filter-status') {
      ui.curriculumStatus = el.value;
      renderApp();
    } else if (action === 'toggle-module-all') {
      const modId = el.dataset.id;
      const mod = appState.modules.find((m) => m.id === modId);
      if (!mod) return;
      const nextDone = el.checked;
      const nextSubs = mod.subtopics.map((s) => ({ ...s, done: nextDone }));
      const res = await api.updateModule(modId, {
        subtopics: nextSubs,
        status: nextDone ? 'mastered' : 'not_started'
      });
      appState = res.fullState;
      renderApp();
    } else if (action === 'toggle-subtopic') {
      const modId = el.dataset.module;
      const subId = el.dataset.sub;
      const mod = appState.modules.find((m) => m.id === modId);
      if (!mod) return;
      const nextSubs = mod.subtopics.map((s) => (s.id === subId ? { ...s, done: el.checked } : s));
      const res = await api.updateModule(modId, { subtopics: nextSubs });
      appState = res.fullState;
      renderApp();
    } else if (action === 'toggle-project-check') {
      const projId = el.dataset.project;
      const chkId = el.dataset.check;
      const proj = appState.projects.find((p) => p.id === projId);
      if (!proj) return;
      const nextChecklist = proj.checklist.map((c) => (c.id === chkId ? { ...c, done: el.checked } : c));
      const res = await api.updateProject(projId, { checklist: nextChecklist });
      appState = res.fullState;
      renderApp();
    }
  } catch (err) {
    showToast(err.message || 'Update failed', true);
  }
});

rootEl.addEventListener('input', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'sw-notes-change') {
    chrono.timer.notes = el.value;
    chrono.saveLocal();
  } else if (action === 'curriculum-search') {
    const pos = el.selectionStart;
    ui.curriculumSearch = el.value;
    renderApp();
    const searchInput = rootEl.querySelector('[data-action="curriculum-search"]');
    if (searchInput) {
      searchInput.focus();
      if (pos !== null) searchInput.setSelectionRange(pos, pos);
    }
  }
});

rootEl.addEventListener('focusout', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  try {
    if (action === 'sw-notes-change') {
      await chrono.setNotes(el.value);
    } else if (action === 'module-notes-blur') {
      const res = await api.updateModule(el.dataset.id, { notes: el.value });
      appState = res.fullState;
    } else if (action === 'project-url-blur') {
      const field = el.dataset.field;
      const res = await api.updateProject(el.dataset.id, { [field]: el.value });
      appState = res.fullState;
    }
  } catch {
    // ignore quiet save error
  }
});

rootEl.addEventListener('submit', async (e) => {
  const form = e.target.closest('[data-form]');
  if (!form) return;
  e.preventDefault();
  const formName = form.dataset.form;
  const fd = new FormData(form);

  try {
    if (formName === 'unlock-app') {
      const passcode = String(fd.get('passcode') || '');
      await api.login(passcode);
      ui.lockError = '';
      await refreshState();
      showToast('Workspace unlocked!');
      return;
    } else if (formName === 'quick-task') {
      const title = String(fd.get('title') || '').trim();
      if (!title) return;
      const res = await api.createTask({
        title,
        trackId: String(fd.get('trackId') || 'dsa-sys'),
        plannedMinutes: 60,
        priority: 'high'
      });
      appState = res.fullState;
      showToast('Added to today’s action queue!');
      renderApp();
    } else if (formName === 'sw-adjust-form') {
      const op = e.submitter?.dataset?.op === 'sub' ? 'sub' : 'add';
      const hrs = Math.max(0, Number(fd.get('hours') || 0));
      const mins = Math.max(0, Number(fd.get('minutes') || 0));
      const secs = Math.max(0, Number(fd.get('seconds') || 0));
      const magMs = Math.round((hrs * 3600 + mins * 60 + secs) * 1000);
      if (magMs < 1000) return showToast('Enter at least 1 second to adjust.', true);
      const signedDelta = op === 'sub' ? -magMs : magMs;
      const adj = await chrono.adjustMs(signedDelta);
      ui.modal = null;
      const diffMs = adj.nextMs - adj.previousMs;
      showToast(
        diffMs >= 0
          ? `Added ${formatDurationReadable(diffMs)} to personal study watch.`
          : `Subtracted ${formatDurationReadable(Math.abs(diffMs))} from personal study watch.`
      );
      await refreshState();
    } else if (formName === 'sw-set-exact-form') {
      const hrs = Math.max(0, Number(fd.get('hours') || 0));
      const mins = Math.max(0, Math.min(59, Number(fd.get('minutes') || 0)));
      const secs = Math.max(0, Math.min(59, Number(fd.get('seconds') || 0)));
      const targetMs = Math.round((hrs * 3600 + mins * 60 + secs) * 1000);
      await chrono.setElapsedMs(targetMs);
      ui.modal = null;
      showToast(`Stopwatch set to ${formatDurationReadable(targetMs)}.`);
      await refreshState();
    } else if (formName === 'confirm-finish-session') {
      const elapsedMs = ui.modal?.elapsedMs || chrono.computeElapsed();
      const res = await api.logSession({
        trackId: 'general',
        moduleId: null,
        durationMs: elapsedMs,
        focusScore: Number(fd.get('focusScore') || 5),
        notes: String(fd.get('notes') || ''),
        source: 'stopwatch'
      });
      await chrono.reset();
      appState = res.fullState;
      ui.modal = null;
      showToast(`Saved ${(elapsedMs / 3600000).toFixed(2)} hrs to today's heatmap!`);
      renderApp();
    } else if (formName === 'submit-manual-log') {
      const minutes = Math.max(1, Number(fd.get('minutes') || 45));
      const res = await api.logSession({
        trackId: 'general',
        moduleId: null,
        durationMs: minutes * 60000,
        focusScore: Number(fd.get('focusScore') || 4),
        notes: String(fd.get('notes') || ''),
        source: 'manual'
      });
      appState = res.fullState;
      ui.modal = null;
      showToast(`Logged ${(minutes / 60).toFixed(2)} hrs!`);
      renderApp();
    } else if (formName === 'submit-add-module') {
      const subtopicsRaw = String(fd.get('subtopics') || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.createModule({
        trackId: String(fd.get('trackId')),
        tier: String(fd.get('tier')),
        title: String(fd.get('title')),
        targetHours: Number(fd.get('targetHours') || 10),
        description: String(fd.get('description') || ''),
        subtopics: subtopicsRaw,
        interviewPrompt: String(fd.get('interviewPrompt') || '')
      });
      appState = res.fullState;
      ui.modal = null;
      showToast('Topic group added!');
      renderApp();
    } else if (formName === 'submit-add-project') {
      const checklist = String(fd.get('checklist') || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.createProject({
        title: String(fd.get('title')),
        tracks: [String(fd.get('trackId'))],
        architectureNotes: String(fd.get('architectureNotes') || ''),
        checklist
      });
      appState = res.fullState;
      ui.modal = null;
      showToast('Portfolio project added!');
      renderApp();
    } else if (formName === 'ai-custom-plan') {
      const prompt = String(fd.get('prompt') || '').trim();
      const horizon = String(fd.get('horizon') || 'today');
      const dailyHours = Number(fd.get('dailyHours') || 6);
      ui.aiPromptDraft = prompt;
      ui.aiLoading = true;
      renderApp();
      const res = await api.generateAiPlan({
        userPrompt: prompt,
        horizon,
        focusTracks: ui.aiFocusTracks,
        dailyHoursOverride: dailyHours
      });
      appState = res.fullState;
      ui.selectedPlanId = res.plan.id;
      ui.aiNotice = res.notice || '';
      ui.aiLoading = false;
      showToast(`Generated AI plan (${res.providerUsed})`);
      renderApp();
    } else if (formName === 'save-settings') {
      const localDateVal = String(fd.get('targetDateLocal') || '2027-07-01T00:00');
      const parsedDate = new Date(localDateVal);
      const targetDateIso = Number.isNaN(parsedDate.getTime())
        ? appState.settings.targetDateIso
        : parsedDate.toISOString();

      const res = await api.patchSettings({
        userName: String(fd.get('userName') || 'Candidate'),
        targetPackageLpa: String(fd.get('targetPackageLpa') || '45'),
        targetDateIso,
        dailyTargetHours: String(fd.get('dailyTargetHours') || '6'),
        weeklyTargetHours: String(fd.get('weeklyTargetHours') || '42'),
        aiProvider: String(fd.get('aiProvider') || 'smart'),
        aiModel: String(fd.get('aiModel') || 'gemini-2.5-flash'),
        aiBaseUrl: String(fd.get('aiBaseUrl') || ''),
        aiApiKey: String(fd.get('aiApiKey') || '')
      });
      appState = res.fullState;
      showToast('Placement target & AI configuration saved!');
      renderApp();
    }
  } catch (err) {
    if (formName === 'unlock-app') {
      ui.lockError = err.message || 'Incorrect passcode';
      renderApp();
      return;
    }
    if (err.status === 401) {
      ui.locked = true;
      chrono.stopLoop();
      renderApp();
      return;
    }
    ui.aiLoading = false;
    showToast(err.message || 'Save failed', true);
    renderApp();
  }
});

refreshState().catch((err) => {
  rootEl.innerHTML = `<div class="boot-loader"><div>Failed to connect to APEX 40+ backend: ${escapeHtml(err.message)}</div></div>`;
});
