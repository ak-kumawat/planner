import { escapeHtml } from '../api.js';
import { icon } from '../icons.js';

export function renderProjectsView(state) {
  const { projects, tracks } = state;

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${icon('layers', 18)} 40+ LPA Portfolio Proof-of-Work (${projects.length} Projects)</h2>
          <div class="card-sub">Ship deployed ML + GenAI/LLM + Full-Stack projects with measurable latency &amp; accuracy benchmarks</div>
        </div>
        <button class="btn btn-primary btn-sm" data-action="open-add-project">
          ${icon('plus', 14)} Add Project
        </button>
      </div>
    </section>

    <section class="grid-2">
      ${projects.map((p) => `
        <div class="card" style="display:flex; flex-direction:column; gap:12px;">
          <div class="card-header" style="margin-bottom:0;">
            <div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                ${(p.tracks || []).map((tid) => {
                  const t = tracks.find((tr) => tr.id === tid);
                  return `<span class="pill" style="font-size:11px; color:${escapeHtml(t?.color || '#38bdf8')}; border-color:${escapeHtml(t?.color || '#38bdf8')};">${escapeHtml(t?.shortName || tid)}</span>`;
                }).join('')}
                <span class="pill ${p.status === 'shipped' ? 'pill-emerald' : p.status === 'in_progress' ? 'pill-cyan' : ''}">
                  ${escapeHtml(p.status.replace('_', ' ').toUpperCase())}
                </span>
              </div>
              <h3 style="margin:0; font-size:16px;">${escapeHtml(p.title)}</h3>
            </div>
            <strong class="mono" style="font-size:18px; color:var(--accent-emerald);">${p.progress}%</strong>
          </div>

          <div class="progress-track">
            <div class="progress-fill" style="width:${p.progress}%; background:linear-gradient(90deg, #38bdf8, #34d399);"></div>
          </div>

          <div style="font-size:12.5px; color:var(--text-secondary);">
            ${escapeHtml(p.architectureNotes)}
          </div>

          <div class="list-stack">
            ${(p.checklist || []).map((c) => `
              <label class="subtopic-item">
                <input type="checkbox" ${c.done ? 'checked' : ''}
                  data-action="toggle-project-check"
                  data-project="${escapeHtml(p.id)}"
                  data-check="${escapeHtml(c.id)}" />
                <span style="${c.done ? 'text-decoration:line-through; color:var(--text-muted);' : ''}">
                  ${escapeHtml(c.label)}
                </span>
              </label>
            `).join('')}
          </div>

          <div class="field-grid" style="margin-top:auto;">
            <div class="field">
              <label>GitHub Repo URL</label>
              <input class="input" type="url" placeholder="https://github.com/..."
                value="${escapeHtml(p.repoUrl || '')}"
                data-action="project-url-blur" data-field="repoUrl" data-id="${escapeHtml(p.id)}" />
            </div>
            <div class="field">
              <label>Live Demo URL</label>
              <input class="input" type="url" placeholder="https://..."
                value="${escapeHtml(p.demoUrl || '')}"
                data-action="project-url-blur" data-field="demoUrl" data-id="${escapeHtml(p.id)}" />
            </div>
          </div>
        </div>
      `).join('')}
    </section>
  `;
}
