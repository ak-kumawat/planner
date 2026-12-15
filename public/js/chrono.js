import { api, formatCountdownParts, formatDurationReadable, formatStopwatchParts } from './api.js';

const LOCAL_TIMER_KEY = 'apex40_active_timer_v2';

export function computeAdjustedTimer(timer, { deltaMs = 0, targetMs = null } = {}, now = Date.now()) {
  const base = Number(timer?.accumulatedMs || 0);
  const runningDelta =
    timer?.isRunning && timer?.startedEpochMs
      ? Math.max(0, now - Number(timer.startedEpochMs))
      : 0;
  const currentMs = Math.max(0, base + runningDelta);

  const nextMs =
    targetMs !== null && targetMs !== undefined
      ? Math.max(0, Math.round(Number(targetMs) || 0))
      : Math.max(0, Math.round(currentMs + Number(deltaMs || 0)));

  const d = new Date(now);
  const localDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  return {
    previousMs: currentMs,
    nextMs,
    timer: {
      isRunning: Boolean(timer?.isRunning),
      trackId: timer?.trackId || 'general',
      moduleId: timer?.moduleId || '',
      startedEpochMs: timer?.isRunning ? now : null,
      accumulatedMs: nextMs,
      notes: timer?.notes || '',
      lastActiveDate: localDate
    }
  };
}

export class ChronoEngine {
  constructor(getStateFn) {
    this.getState = getStateFn;
    this.rafId = null;
    this.lastTitleUpdateMs = 0;
    this.lastServerSyncMs = 0;
    this.timer = {
      isRunning: false,
      trackId: 'general',
      moduleId: '',
      startedEpochMs: null,
      accumulatedMs: 0,
      notes: '',
      lastActiveDate: ''
    };
  }

  hydrate(serverTimer) {
    let chosen = serverTimer || this.timer;
    try {
      const cachedRaw = localStorage.getItem(LOCAL_TIMER_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        const today = this.localDate();
        if (cached && cached.lastActiveDate === today) {
          const serverElapsed = this.computeElapsed(serverTimer);
          const cachedElapsed = this.computeElapsed(cached);
          if (cachedElapsed > serverElapsed && cached.isRunning) {
            chosen = cached;
          }
        }
      }
    } catch {
      // ignore localStorage read errors
    }
    this.timer = {
      isRunning: Boolean(chosen.isRunning),
      trackId: chosen.trackId || 'general',
      moduleId: chosen.moduleId || '',
      startedEpochMs: chosen.startedEpochMs || null,
      accumulatedMs: Number(chosen.accumulatedMs || 0),
      notes: chosen.notes || '',
      lastActiveDate: chosen.lastActiveDate || this.localDate()
    };
    this.saveLocal();
  }

  localDate(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  computeElapsed(t = this.timer) {
    if (!t) return 0;
    const base = Number(t.accumulatedMs || 0);
    if (t.isRunning && t.startedEpochMs) {
      return Math.max(0, base + (Date.now() - Number(t.startedEpochMs)));
    }
    return Math.max(0, base);
  }

  saveLocal() {
    try {
      localStorage.setItem(LOCAL_TIMER_KEY, JSON.stringify(this.timer));
    } catch {
      // ignore
    }
  }

  async syncToServer() {
    this.lastServerSyncMs = Date.now();
    this.saveLocal();
    try {
      await api.saveTimer(this.timer);
    } catch {
      // Ignore transient network errors during background sync
    }
  }

  async start() {
    if (!this.timer.isRunning) {
      this.timer.isRunning = true;
      this.timer.startedEpochMs = Date.now();
      this.timer.lastActiveDate = this.localDate();
      await this.syncToServer();
    }
  }

  async pause() {
    if (this.timer.isRunning) {
      this.timer.accumulatedMs = this.computeElapsed();
      this.timer.isRunning = false;
      this.timer.startedEpochMs = null;
      await this.syncToServer();
    }
  }

  async reset() {
    this.timer.isRunning = false;
    this.timer.startedEpochMs = null;
    this.timer.accumulatedMs = 0;
    this.timer.notes = '';
    this.timer.lastActiveDate = this.localDate();
    await this.syncToServer();
  }

  async adjustMs(deltaMs) {
    const res = computeAdjustedTimer(this.timer, { deltaMs });
    this.timer = res.timer;
    this.updateDom();
    await this.syncToServer();
    return res;
  }

  async setElapsedMs(targetMs) {
    const res = computeAdjustedTimer(this.timer, { targetMs });
    this.timer = res.timer;
    this.updateDom();
    await this.syncToServer();
    return res;
  }

  async setNotes(notes) {
    this.timer.notes = notes;
    await this.syncToServer();
  }

  startLoop() {
    if (this.rafId) return;
    const tick = () => {
      this.updateDom();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  updateDom() {
    const state = this.getState();
    const now = Date.now();
    const elapsedMs = this.computeElapsed();
    const sw = formatStopwatchParts(elapsedMs);

    const setByAttr = (attr, value) => {
      const nodes = document.querySelectorAll(`[data-chrono="${attr}"]`);
      for (const el of nodes) {
        if (el.textContent !== value) el.textContent = value;
      }
    };

    setByAttr('sw-hms', sw.hms);
    setByAttr('sw-ms', `.${sw.ms}`);
    setByAttr('sw-full', sw.full);

    if (state && state.analytics) {
      const savedToday = Number(state.analytics.savedTodayMs ?? state.analytics.todayLoggedMs ?? 0);
      const savedTotal = Number(state.analytics.savedTotalMs ?? state.analytics.totalLoggedMs ?? 0);
      const todayLiveMs = savedToday + elapsedMs;
      const totalLiveMs = savedTotal + elapsedMs;
      const todayLive = formatStopwatchParts(todayLiveMs);
      const totalLive = formatStopwatchParts(totalLiveMs);

      setByAttr('today-live', todayLive.hms);
      setByAttr('today-live-hrs', `${(todayLiveMs / 3600000).toFixed(2)} hrs`);
      setByAttr('total-live', totalLive.hms);
      setByAttr('total-live-hrs', `${(totalLiveMs / 3600000).toFixed(2)} hrs`);

      const dailyTargetHrs = Number(state.settings?.dailyTargetHours || 6);
      const dailyPct = Math.min(100, Math.round(((todayLiveMs / 3600000) / Math.max(0.5, dailyTargetHrs)) * 100));
      setByAttr('daily-goal-pct', `${dailyPct}%`);
      const dailyBar = document.querySelector('[data-chrono-bar="daily-goal"]');
      if (dailyBar) dailyBar.style.width = `${dailyPct}%`;

      const todayStr = this.localDate();
      const todayHrs = (todayLiveMs / 3600000).toFixed(2);
      const heatCells = document.querySelectorAll(`[data-heat-date="${todayStr}"]`);
      for (const cell of heatCells) {
        const hrsNum = todayLiveMs / 3600000;
        cell.classList.remove('heat-1', 'heat-2', 'heat-3', 'heat-4');
        if (todayLiveMs > 0) {
          const lvl = hrsNum >= 6 ? 4 : hrsNum >= 3.5 ? 3 : hrsNum >= 1.5 ? 2 : 1;
          cell.classList.add(`heat-${lvl}`);
        }
        const label = `${todayStr} (Today): ${todayHrs} hrs (${formatDurationReadable(todayLiveMs)})`;
        if (cell.title !== label) {
          cell.title = label;
          cell.dataset.heatLabel = label;
          const wrap = cell.closest('.heatmap-wrap');
          const readout = wrap?.querySelector('[data-heatmap-readout]');
          if (readout && readout.textContent.startsWith(todayStr)) {
            readout.textContent = label;
          }
        }
      }
    }

    const finishBtn = document.querySelector('[data-action="sw-finish"]');
    if (finishBtn) finishBtn.disabled = elapsedMs < 1000;
    const resetBtn = document.querySelector('[data-action="sw-reset"]');
    if (resetBtn) resetBtn.disabled = elapsedMs === 0 && !this.timer.isRunning;
    const adjustBtns = document.querySelectorAll('[data-action="sw-adjust"]');
    for (const btn of adjustBtns) {
      const delta = Number(btn.dataset.deltaMs || 0);
      if (delta < 0) {
        btn.disabled = elapsedMs === 0;
      }
    }

    const targetIso = state?.settings?.targetDateIso || '2027-07-01T00:00:00+05:30';
    const startIso = state?.settings?.startDateIso || '2026-12-12T00:00:00+05:30';
    const targetEpoch = new Date(targetIso).getTime();
    const startEpoch = new Date(startIso).getTime();
    const remainingMs = Math.max(0, targetEpoch - now);
    const cd = formatCountdownParts(remainingMs);

    setByAttr('cd-days', cd.days);
    setByAttr('cd-hours', cd.hours);
    setByAttr('cd-minutes', cd.minutes);
    setByAttr('cd-seconds', cd.seconds);
    setByAttr('cd-millis', cd.millis);
    setByAttr('cd-total-seconds', cd.totalSecondsStr);
    setByAttr('cd-total-millis', cd.totalMillisStr);

    const totalSpan = Math.max(1, targetEpoch - startEpoch);
    const journeyElapsedPct = Math.min(100, Math.max(0, ((now - startEpoch) / totalSpan) * 100));
    setByAttr('cd-journey-pct', `${journeyElapsedPct.toFixed(5)}%`);

    const journeyBar = document.querySelector('[data-chrono-bar="cd-journey"]');
    if (journeyBar) {
      journeyBar.style.width = `${journeyElapsedPct.toFixed(3)}%`;
    }

    if (now - this.lastTitleUpdateMs > 900) {
      this.lastTitleUpdateMs = now;
      if (this.timer.isRunning) {
        document.title = `[${sw.hms}] Studying — APEX 40+`;
      } else if (document.title !== 'APEX 40+ | Millisecond Placement Command Center') {
        document.title = 'APEX 40+ | Millisecond Placement Command Center';
      }
    }

    if (this.timer.isRunning && now - this.lastServerSyncMs > 5000) {
      this.lastServerSyncMs = now;
      this.syncToServer();
    }
  }
}
