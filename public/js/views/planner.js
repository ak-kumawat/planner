import { escapeHtml, renderSafeMarkdown } from '../api.js';
import { icon } from '../icons.js';

export function renderPlannerView(state, ui) {
  const { settings, tracks, aiPlans } = state;
  const activePlan = aiPlans.find((p) => p.id === ui.selectedPlanId) || aiPlans[0] || null;
  const selectedTracks = ui.aiFocusTracks || [];
  const providerLabel =
    settings.aiProvider === 'gemini'
      ? `Gemini API (${settings.aiModel || 'gemini-2.5-flash'})${settings.hasApiKey ? '' : ' — No key yet, fallback active'}`
      : settings.aiProvider === 'openai'
        ? `OpenAI-Compatible (${settings.aiModel || 'gpt-4o-mini'})`
        : 'Built-in Smart Placement Engine (Offline Ready)';

  return `
    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('sparkles', 18)} AI Placement Strategy &amp; Plan Builder</h2>
            <div class="card-sub">Reads your live progress, weak tracks &amp; target date to build actionable blocks</div>
          </div>
          <button class="btn btn-sm" data-nav="settings">${icon('settings', 13)} AI Key</button>
        </div>

        <div style="margin-bottom:12px;">
          <span class="pill pill-cyan">Engine: ${escapeHtml(providerLabel)}</span>
        </div>

        <div class="controls-row" style="margin-bottom:14px;">
          <button class="btn btn-primary btn-sm" data-action="run-ai-preset" data-horizon="today" ${ui.aiLoading ? 'disabled' : ''}>
            ${icon('bolt', 14)} Today's Hour-by-Hour Plan
          </button>
          <button class="btn btn-cyan btn-sm" data-action="run-ai-preset" data-horizon="week" ${ui.aiLoading ? 'disabled' : ''}>
            ${icon('sparkles', 14)} 7-Day Multi-Track Sprint
          </button>
          <button class="btn btn-sm" data-action="run-ai-preset" data-horizon="roadmap" ${ui.aiLoading ? 'disabled' : ''}>
            2027 Full Roadmap
          </button>
          <button class="btn btn-amber btn-sm" data-action="run-ai-preset" data-horizon="audit" ${ui.aiLoading ? 'disabled' : ''}>
            40+ LPA Gap Audit
          </button>
        </div>

        <form data-form="ai-custom-plan">
          <div class="field" style="margin-bottom:10px;">
            <label>Custom AI Prompt / Coaching Goal</label>
            <textarea class="textarea" name="prompt" rows="3"
              placeholder="e.g., Make a 4-hour evening sprint focusing on Hybrid RAG evals, PyTorch Transformers, and Next.js SSE streaming...">${escapeHtml(ui.aiPromptDraft || '')}</textarea>
          </div>

          <div style="margin-bottom:10px;">
            <div style="font-size:11.5px; font-weight:600; color:var(--text-secondary); margin-bottom:6px;">
              Focus Tracks Filter (leave empty for automatic balance across all 5 tracks)
            </div>
            <div class="tab-strip">
              ${tracks.map((t) => {
                const isOn = selectedTracks.includes(t.id);
                return `
                  <button type="button" class="tab-chip ${isOn ? 'active' : ''}"
                    data-action="toggle-ai-track" data-track="${escapeHtml(t.id)}">
                    <span class="track-dot" style="background:${escapeHtml(t.color)};"></span>
                    ${escapeHtml(t.shortName)}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label>Horizon</label>
              <select class="select" name="horizon">
                <option value="today">Today</option>
                <option value="week">7-Day Week</option>
                <option value="roadmap">Full 2027 Roadmap</option>
                <option value="audit">Readiness Gap Audit</option>
              </select>
            </div>
            <div class="field">
              <label>Daily Hours Budget</label>
              <input class="input" type="number" step="0.5" min="1" max="16" name="dailyHours"
                value="${escapeHtml(settings.dailyTargetHours || '6')}" />
            </div>
          </div>

          <button class="btn btn-primary" type="submit" ${ui.aiLoading ? 'disabled' : ''}>
            ${icon('sparkles', 15)} ${ui.aiLoading ? 'Generating Plan...' : 'Generate Custom AI Plan'}
          </button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('layers', 16)} Saved AI Plans (${aiPlans.length})</h2>
            <div class="card-sub">Switch between generated schedules or import tasks into your live queue</div>
          </div>
        </div>

        <div class="list-stack" style="max-height:360px; overflow-y:auto;">
          ${aiPlans.length === 0
            ? `<div style="color:var(--text-muted); font-size:13px;">No AI plans generated yet. Click one of the presets on the left!</div>`
            : aiPlans.map((p) => `
                <button class="task-row" style="text-align:left; cursor:pointer; width:100%; border-color:${activePlan?.id === p.id ? 'rgba(56,189,248,0.55)' : 'var(--border-subtle)'};"
                  data-action="select-plan" data-id="${escapeHtml(p.id)}">
                  <div class="task-main">
                    <div class="task-title">${escapeHtml(p.prompt)}</div>
                    <div class="task-meta">
                      <span class="pill pill-cyan" style="padding:1px 7px; font-size:10px;">${escapeHtml(p.horizon)}</span>
                      <span>${escapeHtml(p.provider)}</span>
                      <span class="mono">${escapeHtml(new Date(p.createdAt).toLocaleString())}</span>
                    </div>
                  </div>
                </button>
              `).join('')}
        </div>
      </div>
    </section>

    ${activePlan ? `
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${icon('bolt', 17)} Active Plan Output</h2>
            <div class="card-sub">${escapeHtml(activePlan.summary)}</div>
          </div>
          ${activePlan.items?.length ? `
            <button class="btn btn-primary btn-sm" data-action="import-plan-tasks" data-id="${escapeHtml(activePlan.id)}">
              ${icon('plus', 14)} Import All (${activePlan.items.length}) to Today's Queue
            </button>
          ` : ''}
        </div>

        ${ui.aiNotice ? `
          <div class="interview-box" style="margin-bottom:12px; border-color:rgba(251,191,36,0.4); background:rgba(251,191,36,0.08);">
            ${escapeHtml(ui.aiNotice)}
          </div>
        ` : ''}

        <div class="grid-2">
          <div class="markdown-box">
            ${renderSafeMarkdown(activePlan.rawMarkdown)}
          </div>

          <div class="list-stack">
            <div style="font-size:12px; font-weight:650; color:var(--text-secondary);">
              EXECUTABLE PLAN BLOCKS (${activePlan.items?.length || 0})
            </div>
            ${(activePlan.items || []).map((item, idx) => {
              const track = tracks.find((t) => t.id === item.trackId);
              return `
                <div class="task-row" style="align-items:flex-start;">
                  <div class="task-main">
                    <div class="task-title">${idx + 1}. ${escapeHtml(item.title)}</div>
                    <div style="font-size:11.5px; color:var(--text-secondary); margin-top:3px;">
                      ${escapeHtml(item.rationale)}
                    </div>
                    <div class="task-meta">
                      <span class="pill" style="padding:1px 7px; font-size:10.5px; color:${escapeHtml(track?.color || '#38bdf8')};">
                        ${escapeHtml(track?.shortName || item.trackId)}
                      </span>
                      <span class="mono">${item.plannedMinutes}m</span>
                      <span>${escapeHtml(item.scheduledDate || '')}</span>
                    </div>
                  </div>
                  <button class="btn btn-sm btn-primary" title="Add block to Today's Action Queue"
                    data-action="add-single-plan-task"
                    data-track="${escapeHtml(item.trackId)}"
                    data-module="${escapeHtml(item.moduleId || '')}"
                    data-minutes="${escapeHtml(item.plannedMinutes || 60)}"
                    data-priority="${escapeHtml(item.priority || 'medium')}"
                    data-title="${escapeHtml(item.title)}">
                    ${icon('plus', 13)} Queue
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    ` : ''}
  `;
}
