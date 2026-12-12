import { escapeHtml } from '../api.js';
import { icon } from '../icons.js';

const TIER_LABELS = {
  foundation: 'Foundation',
  intermediate: 'Intermediate',
  '40lpa': '40+ LPA Edge'
};

export function renderCurriculumView(state, ui) {
  const { tracks, modules, analytics } = state;
  const trackFilter = ui.curriculumTrack || 'all';
  const tierFilter = ui.curriculumTier || 'all';
  const statusFilter = ui.curriculumStatus || 'all';
  const query = (ui.curriculumSearch || '').trim().toLowerCase();

  const filtered = modules.filter((m) => {
    if (trackFilter !== 'all' && m.trackId !== trackFilter) return false;
    if (tierFilter !== 'all' && m.tier !== tierFilter) return false;
    if (statusFilter !== 'all' && m.status !== statusFilter) return false;
    if (query) {
      const haystack = `${m.title} ${m.description} ${m.interviewPrompt} ${m.subtopics.map((s) => s.label).join(' ')}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const activeTrackSummary = trackFilter === 'all'
    ? null
    : analytics.trackSummaries.find((t) => t.id === trackFilter);

  const scopeDone = activeTrackSummary ? activeTrackSummary.doneTopics : analytics.doneTopics;
  const scopeTotal = activeTrackSummary ? activeTrackSummary.totalTopics : analytics.totalTopics;
  const scopePct = activeTrackSummary ? activeTrackSummary.completionPct : analytics.overallTopicPct;
  const scopeTitle = activeTrackSummary ? activeTrackSummary.name : 'All Standard Sheets Combined';

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${icon('book', 18)} Standard Topic Checklist (Striver DSA, ML, GenAI/LLM &amp; WebD)</h2>
          <div class="card-sub">Just tick each topic as you finish it — progress percentage updates automatically per step, track &amp; overall</div>
        </div>
        <div class="controls-row">
          <button class="btn btn-sm" data-action="expand-all-modules">Expand All</button>
          <button class="btn btn-sm" data-action="collapse-all-modules">Collapse All</button>
          <button class="btn btn-primary btn-sm" data-action="open-add-module">
            ${icon('plus', 14)} Add Topic Group
          </button>
        </div>
      </div>

      <div style="padding:12px 14px; border-radius:10px; background:rgba(6,10,20,0.65); border:1px solid var(--border-subtle); margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:7px; flex-wrap:wrap;">
          <span style="font-size:13px; font-weight:650;">${escapeHtml(scopeTitle)}</span>
          <span class="pill pill-emerald mono">${scopeDone} / ${scopeTotal} Topics Ticked &middot; ${scopePct}% Done</span>
        </div>
        <div class="progress-track" style="height:9px;">
          <div class="progress-fill" style="width:${scopePct}%; background:linear-gradient(90deg, #38bdf8, #34d399);"></div>
        </div>
      </div>

      <div class="tab-strip" style="margin-bottom:14px;">
        <button class="tab-chip ${trackFilter === 'all' ? 'active' : ''}" data-action="filter-track" data-track="all">
          All (${analytics.overallTopicPct}%)
        </button>
        ${analytics.trackSummaries.map((t) => `
          <button class="tab-chip ${trackFilter === t.id ? 'active' : ''}" data-action="filter-track" data-track="${escapeHtml(t.id)}">
            <span class="track-dot" style="background:${escapeHtml(t.color)};"></span>
            ${escapeHtml(t.shortName)} <span class="mono" style="color:${escapeHtml(t.color)};">(${t.completionPct}%)</span>
          </button>
        `).join('')}
      </div>

      <div class="filter-bar">
        <input class="input" type="search" placeholder="Search Striver DSA, ML, RAG, PyTorch, React, SQL topics..."
          value="${escapeHtml(ui.curriculumSearch || '')}"
          data-action="curriculum-search" style="flex:1; min-width:220px;" />

        <select class="select" data-action="filter-tier" style="width:170px;">
          <option value="all" ${tierFilter === 'all' ? 'selected' : ''}>All Difficulty Tiers</option>
          <option value="foundation" ${tierFilter === 'foundation' ? 'selected' : ''}>Foundation</option>
          <option value="intermediate" ${tierFilter === 'intermediate' ? 'selected' : ''}>Intermediate</option>
          <option value="40lpa" ${tierFilter === '40lpa' ? 'selected' : ''}>40+ LPA Edge</option>
        </select>

        <select class="select" data-action="filter-status" style="width:165px;">
          <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Progress</option>
          <option value="not_started" ${statusFilter === 'not_started' ? 'selected' : ''}>Unticked (0%)</option>
          <option value="in_progress" ${statusFilter === 'in_progress' ? 'selected' : ''}>In Progress</option>
          <option value="mastered" ${statusFilter === 'mastered' ? 'selected' : ''}>100% Ticked</option>
        </select>
      </div>
    </section>

    <section class="list-stack">
      ${filtered.length === 0
        ? `<div class="card" style="color:var(--text-secondary);">No topics match the active filters.</div>`
        : filtered.map((m) => {
            const track = tracks.find((t) => t.id === m.trackId);
            const isExpanded =
              ui.expandedModules[m.id] !== undefined
                ? Boolean(ui.expandedModules[m.id])
                : trackFilter !== 'all';
            const doneSubs = m.subtopics.filter((s) => s.done).length;
            const totalSubs = m.subtopics.length;
            const modPct = totalSubs > 0 ? Math.round((doneSubs / totalSubs) * 100) : 0;
            const allDone = totalSubs > 0 && doneSubs === totalSubs;

            return `
              <div class="module-card ${allDone ? 'mastered' : ''}">
                <div class="module-head">
                  <div style="display:flex; align-items:flex-start; gap:11px; flex:1; min-width:0;">
                    <input type="checkbox" ${allDone ? 'checked' : ''}
                      title="Tick / untick entire step"
                      style="width:19px; height:19px; margin-top:4px; accent-color:#34d399; cursor:pointer; flex-shrink:0;"
                      data-action="toggle-module-all" data-id="${escapeHtml(m.id)}" />
                    <div style="flex:1; min-width:0;">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                        <span class="pill" style="border-color:${escapeHtml(track?.color || '#38bdf8')}; color:${escapeHtml(track?.color || '#38bdf8')};">
                          ${escapeHtml(track?.shortName || m.trackId)}
                        </span>
                        <span class="pill ${m.tier === '40lpa' ? 'pill-emerald' : ''}">
                          ${escapeHtml(TIER_LABELS[m.tier] || m.tier)}
                        </span>
                        <span class="pill ${allDone ? 'pill-emerald' : ''} mono" style="font-size:11.5px;">
                          ${doneSubs}/${totalSubs} ticked &middot; ${modPct}%
                        </span>
                      </div>
                      <div style="font-size:15px; font-weight:650; ${allDone ? 'color:var(--accent-emerald);' : ''}">${escapeHtml(m.title)}</div>
                      <div style="font-size:12.5px; color:var(--text-secondary); margin-top:3px;">${escapeHtml(m.description)}</div>
                    </div>
                  </div>

                  <div class="controls-row" style="flex-shrink:0;">
                    <button class="btn btn-sm" data-action="toggle-module-expand" data-id="${escapeHtml(m.id)}">
                      ${isExpanded ? icon('chevronUp', 14) : icon('chevronDown', 14)}
                    </button>
                  </div>
                </div>

                ${isExpanded ? `
                  <div class="module-body">
                    <div class="subtopic-grid">
                      ${m.subtopics.map((sub) => `
                        <label class="subtopic-item" style="${sub.done ? 'border-color:rgba(52,211,153,0.4); background:rgba(52,211,153,0.08);' : ''}">
                          <input type="checkbox" ${sub.done ? 'checked' : ''}
                            style="accent-color:#34d399;"
                            data-action="toggle-subtopic"
                            data-module="${escapeHtml(m.id)}"
                            data-sub="${escapeHtml(sub.id)}" />
                          <span style="${sub.done ? 'text-decoration:line-through; color:var(--text-muted);' : ''}">
                            ${escapeHtml(sub.label)}
                          </span>
                        </label>
                      `).join('')}
                    </div>

                    ${m.interviewPrompt ? `
                      <div class="interview-box">
                        <strong style="color:var(--accent-violet);">Interview Check:</strong>
                        ${escapeHtml(m.interviewPrompt)}
                      </div>
                    ` : ''}

                    <div class="field">
                      <label>Personal Notes / Key Takeaways</label>
                      <textarea class="textarea" rows="2"
                        placeholder="Write formulas, edge cases, problem links, or takeaways..."
                        data-action="module-notes-blur"
                        data-id="${escapeHtml(m.id)}">${escapeHtml(m.notes || '')}</textarea>
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
    </section>
  `;
}
