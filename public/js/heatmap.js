import { escapeHtml, formatDurationReadable } from './api.js';

function toLocalKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toMidnightDate(isoOrDate) {
  const d = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function buildForwardHeatmapCells(dailyMap = {}, settings = {}) {
  const todayMidnight = toMidnightDate(new Date());
  const todayKey = toLocalKey(todayMidnight);

  const rawStart = settings.startDateIso ? toMidnightDate(settings.startDateIso) : todayMidnight;
  const startDay = rawStart > todayMidnight ? todayMidnight : rawStart;

  const rawTarget = settings.targetDateIso
    ? toMidnightDate(settings.targetDateIso)
    : toMidnightDate('2027-07-01T00:00:00+05:30');
  const targetKey = toLocalKey(rawTarget);

  const diffDays = Math.round((rawTarget.getTime() - startDay.getTime()) / 86400000) + 1;
  const totalDays = Math.min(540, Math.max(7, diffDays));

  const cells = [];
  for (let i = 0; i < totalDays; i += 1) {
    const d = new Date(startDay);
    d.setDate(startDay.getDate() + i);
    const key = toLocalKey(d);
    const ms = Number(dailyMap[key] || 0);
    const hrsNum = ms / 3600000;
    const hrsStr = hrsNum.toFixed(2);

    let level = 0;
    if (ms > 0) level = 1;
    if (hrsNum >= 1.5) level = 2;
    if (hrsNum >= 3.5) level = 3;
    if (hrsNum >= 6) level = 4;

    const isToday = key === todayKey;
    const isTarget = key === targetKey;
    const isFuture = d > todayMidnight;

    let tag = '';
    if (isToday) tag = ' (Today)';
    else if (isTarget) tag = ' (Target Day)';
    else if (isFuture) tag = ' (Upcoming)';

    const label = `${key}${tag}: ${hrsStr} hrs (${formatDurationReadable(ms)})`;
    cells.push({ key, ms, hrsStr, level, isToday, isTarget, isFuture, label });
  }

  return {
    cells,
    startKey: toLocalKey(startDay),
    targetKey,
    weekCount: Math.ceil(cells.length / 7),
    totalDays: cells.length
  };
}

export function renderStudyHeatmap(dailyMap, settings = {}) {
  const { cells, startKey, targetKey, weekCount, totalDays } = buildForwardHeatmapCells(dailyMap, settings);
  const todayCell = cells.find((c) => c.isToday) || cells[0];

  return `
    <div class="heatmap-wrap">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
        <span style="font-size:12px; color:var(--text-secondary);">
          Week 1 starts <strong class="mono">${escapeHtml(startKey)}</strong> &rarr; Target <strong class="mono">${escapeHtml(targetKey)}</strong> (${weekCount} wks / ${totalDays}d)
        </span>
        <span class="pill pill-emerald mono" data-heatmap-readout>
          ${escapeHtml(todayCell ? todayCell.label : '0.00 hrs')}
        </span>
      </div>

      <div style="overflow-x:auto; padding-bottom:4px;">
        <div class="heatmap-grid" style="--heat-cols:${weekCount};">
          ${cells.map((c) => {
            const classes = ['heat-cell'];
            if (c.level > 0) classes.push(`heat-${c.level}`);
            else if (c.isFuture) classes.push('heat-future');
            if (c.isToday) classes.push('heat-today');
            if (c.isTarget) classes.push('heat-target');
            return `<div class="${classes.join(' ')}"
              data-heat-date="${c.key}"
              data-heat-label="${escapeHtml(c.label)}"
              title="${escapeHtml(c.label)}"></div>`;
          }).join('')}
        </div>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; margin-top:10px; font-size:11.5px; color:var(--text-muted); flex-wrap:wrap; gap:8px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <span style="display:inline-flex; align-items:center; gap:4px;">
            <span class="heat-cell heat-today" style="width:11px; height:11px;"></span> Today
          </span>
          <span style="display:inline-flex; align-items:center; gap:4px;">
            <span class="heat-cell heat-target" style="width:11px; height:11px;"></span> Target
          </span>
          <span style="display:inline-flex; align-items:center; gap:4px;">
            <span class="heat-cell heat-future" style="width:11px; height:11px;"></span> Upcoming
          </span>
        </div>
        <div style="display:flex; align-items:center; gap:5px;">
          <span>0h</span>
          <span class="heat-cell" style="width:12px; height:12px;"></span>
          <span class="heat-cell heat-1" style="width:12px; height:12px;"></span>
          <span class="heat-cell heat-2" style="width:12px; height:12px;"></span>
          <span class="heat-cell heat-3" style="width:12px; height:12px;"></span>
          <span class="heat-cell heat-4" style="width:12px; height:12px;"></span>
          <span>6h+</span>
        </div>
      </div>
    </div>
  `;
}
