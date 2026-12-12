import {
  getModules,
  getProjects,
  getRawSettings,
  getSessions,
  getTasks,
  getTracks,
  computeAnalytics,
  saveAiPlan,
  localDateStr
} from './db.js';

function formatHours(ms) {
  return (Number(ms || 0) / 3600000).toFixed(2);
}

async function buildContextSnapshot() {
  const [settings, tracks, modules, sessions, projects, tasks] = await Promise.all([
    getRawSettings(),
    getTracks(),
    getModules(),
    getSessions(300),
    getProjects(),
    getTasks()
  ]);
  const analytics = computeAnalytics(tracks, modules, sessions, projects, settings);

  const targetMs = new Date(settings.targetDateIso).getTime();
  const remainingDays = Math.max(1, Math.ceil((targetMs - Date.now()) / (24 * 3600 * 1000)));

  const nextModulesByTrack = {};
  for (const t of tracks) {
    const candidates = modules
      .filter((m) => m.trackId === t.id && m.status !== 'mastered')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    nextModulesByTrack[t.id] = candidates.slice(0, 3).map((m) => ({
      id: m.id,
      title: m.title,
      tier: m.tier,
      targetHours: m.targetHours,
      loggedHours: Number(formatHours(m.loggedMs)),
      status: m.status
    }));
  }

  return {
    settings,
    tracks,
    modules,
    projects,
    tasks: tasks.filter((t) => t.status === 'pending').slice(0, 12),
    analytics,
    remainingDays,
    nextModulesByTrack
  };
}

function pickPriorityModules(snapshot, focusTracks = [], limit = 5) {
  const { modules, analytics } = snapshot;
  const trackOrder = [...analytics.trackSummaries]
    .sort((a, b) => a.completionPct - b.completionPct)
    .map((t) => t.id);

  const activeSet = new Set(focusTracks.length > 0 ? focusTracks : trackOrder);
  const candidates = modules.filter(
    (m) => m.status !== 'mastered' && activeSet.has(m.trackId)
  );

  const picked = [];
  const trackBuckets = new Map();
  for (const id of trackOrder) {
    if (!activeSet.has(id)) continue;
    const list = candidates
      .filter((m) => m.trackId === id)
      .sort((a, b) => {
        const aScore = a.status === 'in_progress' ? -100 : a.status === 'needs_revision' ? -80 : a.sortOrder;
        const bScore = b.status === 'in_progress' ? -100 : b.status === 'needs_revision' ? -80 : b.sortOrder;
        return aScore - bScore;
      });
    if (list.length > 0) trackBuckets.set(id, list);
  }

  let round = 0;
  while (picked.length < limit && trackBuckets.size > 0) {
    let addedInRound = false;
    for (const [tid, list] of trackBuckets.entries()) {
      if (round < list.length && picked.length < limit) {
        picked.push(list[round]);
        addedInRound = true;
      }
      if (round >= list.length - 1) {
        trackBuckets.delete(tid);
      }
    }
    if (!addedInRound) break;
    round += 1;
  }
  return picked;
}

async function generateSmartLocalPlan({ userPrompt, horizon, focusTracks, dailyHoursOverride }) {
  const snapshot = await buildContextSnapshot();
  const { analytics, remainingDays, settings, projects } = snapshot;
  const dailyHours = Number(dailyHoursOverride || settings.dailyTargetHours || 6);
  const targetLpa = settings.targetPackageLpa || '45';
  const picked = pickPriorityModules(snapshot, focusTracks, horizon === 'today' ? 4 : 6);

  const weakest = [...analytics.trackSummaries].sort((a, b) => a.completionPct - b.completionPct)[0];
  const strongest = [...analytics.trackSummaries].sort((a, b) => b.completionPct - a.completionPct)[0];
  const totalLoggedHrs = formatHours(analytics.totalLoggedMs);
  const todayStr = localDateStr(new Date());

  const items = [];
  let summary = '';
  let markdown = '';

  if (horizon === 'today') {
    const totalMinutes = Math.round(dailyHours * 60);
    const weights = [0.30, 0.28, 0.24, 0.18];
    picked.forEach((mod, idx) => {
      const mins = Math.max(30, Math.round((totalMinutes * (weights[idx] || 0.2)) / 15) * 15);
      const nextSub = mod.subtopics.find((s) => !s.done)?.label || mod.description;
      items.push({
        title: `${mod.title.split(':')[0]} — ${nextSub}`,
        trackId: mod.trackId,
        moduleId: mod.id,
        plannedMinutes: mins,
        priority: idx < 2 ? 'high' : 'medium',
        scheduledDate: todayStr,
        rationale: `Advances ${mod.trackId} (${mod.tier} tier) toward ${targetLpa}+ LPA readiness.`
      });
    });

    summary = `Today's ${dailyHours}h precision schedule (${remainingDays} days to placement). Prioritizes ${weakest?.shortName || 'GenAI & LLMs'} alongside balanced ML & WebD execution.`;
    markdown = [
      `### Precision Daily Plan (${todayStr}) — ${dailyHours}h Target`,
      `- **Placement Target**: ${targetLpa}+ LPA | **Days Remaining**: ${remainingDays}d | **Current Readiness**: ${analytics.readinessScore}/100`,
      `- **Required Pace**: ${analytics.requiredHoursPerDay}h/day to cover remaining curriculum hours`,
      ``,
      `#### Time-Boxed Execution Blocks`,
      ...items.map(
        (it, i) =>
          `${i + 1}. **[${it.plannedMinutes} min | ${it.priority.toUpperCase()}]** ${it.title}\n   - _Why_: ${it.rationale}`
      ),
      ``,
      `#### End-of-Day Verification`,
      `- Track your focus hours with the stopwatch & tick off finished topics in the Standard Sheet.`,
      `- Answer prompt: _"${picked[0]?.interviewPrompt || 'Explain trade-offs of your current architecture.'}"_`
    ].join('\n');
  } else if (horizon === 'week') {
    const days = ['Day 1 (Mon)', 'Day 2 (Tue)', 'Day 3 (Wed)', 'Day 4 (Thu)', 'Day 5 (Fri)', 'Day 6 (Sat)', 'Day 7 (Sun)'];
    const baseDate = new Date();
    picked.forEach((mod, idx) => {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + idx);
      const nextSub = mod.subtopics.find((s) => !s.done)?.label || 'Hands-on implementation + interview drill';
      items.push({
        title: `[${days[idx % 7].split(' ')[0]}] ${mod.title}: ${nextSub}`,
        trackId: mod.trackId,
        moduleId: mod.id,
        plannedMinutes: Math.min(180, Math.round(dailyHours * 30)),
        priority: mod.tier === '40lpa' ? 'high' : 'medium',
        scheduledDate: localDateStr(d),
        rationale: `Builds depth in ${mod.trackId}; needed for ${targetLpa}+ LPA technical rounds.`
      });
    });

    const activeProject = projects.find((p) => p.status !== 'shipped') || projects[0];
    if (activeProject) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + 6);
      items.push({
        title: `Weekend Build Sprint: ${activeProject.title}`,
        trackId: activeProject.tracks[0] || 'genai-llm',
        moduleId: null,
        plannedMinutes: 180,
        priority: 'high',
        scheduledDate: localDateStr(d),
        rationale: 'Shipping deployed proof-of-work projects carries 20% of your 40+ LPA readiness score.'
      });
    }

    summary = `7-day multi-track sprint balancing ${picked.length} core modules + weekend flagship build (${Math.round(dailyHours * 7)}h weekly budget).`;
    markdown = [
      `### 7-Day Multi-Track Placement Sprint (${Math.round(dailyHours * 7)}h Weekly Budget)`,
      `- **Focus Gap**: ${weakest?.shortName} (${weakest?.completionPct}% done) needs immediate momentum; ${strongest?.shortName} leads at ${strongest?.completionPct}%.`,
      ``,
      `#### Weekly Action Queue`,
      ...items.map(
        (it, i) =>
          `${i + 1}. **${it.scheduledDate} (${it.plannedMinutes}m)** — ${it.title}\n   - _Impact_: ${it.rationale}`
      ),
      ``,
      `#### Weekly 40+ LPA Milestone`,
      `- Complete at least **1 deployed/benchmarked project checkpoint** and **2 timed mock interview drills**.`
    ].join('\n');
  } else if (horizon === 'roadmap') {
    const phases = [
      {
        label: 'Phase 1 (Weeks 1-4): Foundations Lock-In',
        trackId: 'basic-ml',
        mins: 120,
        goal: 'Finish Basic ML math/XGBoost + JS/TS/React internals + Striver Arrays & Binary Search.'
      },
      {
        label: 'Phase 2 (Weeks 5-10): Deep Learning & Transformers',
        trackId: 'good-ml',
        mins: 150,
        goal: 'Implement GPT/Attention in PyTorch, Recommender Two-Tower, MLOps & ONNX serving.'
      },
      {
        label: 'Phase 3 (Weeks 11-18): Production GenAI, RAG, Agents & Fine-Tuning',
        trackId: 'genai-llm',
        mins: 150,
        goal: 'Ship Hybrid RAG + RAGAS evals, QLoRA/DPO fine-tune, LangGraph + MCP agents & vLLM benchmarks.'
      },
      {
        label: 'Phase 4 (Weeks 19-26): Full-Stack AI SaaS + Distributed HLD',
        trackId: 'webd',
        mins: 120,
        goal: 'Deploy 3 flagship ML+LLM+WebD apps with SSE streaming, pgvector, Docker & observability.'
      },
      {
        label: 'Phase 5 (Pre-Placement Final 60 Days): 40+ LPA Interview Siege',
        trackId: 'dsa-sys',
        mins: 120,
        goal: 'Striver Graphs/DP mastery, timed ML/LLM system design mocks, resume metric polish & referrals.'
      }
    ];

    phases.forEach((ph, idx) => {
      const mod = picked[idx % picked.length];
      items.push({
        title: `${ph.label}: ${ph.goal}`,
        trackId: ph.trackId,
        moduleId: mod?.id || null,
        plannedMinutes: ph.mins,
        priority: 'high',
        scheduledDate: todayStr,
        rationale: ph.goal
      });
    });

    summary = `Full ${remainingDays}-day roadmap to July 1, 2027 (${targetLpa}+ LPA): 5 phased milestones across Striver DSA, Basic ML, Good ML, GenAI/LLMs & WebD.`;
    markdown = [
      `### ${remainingDays}-Day 40+ LPA Placement Roadmap`,
      `- **Total Logged So Far**: ${totalLoggedHrs}h | **Topics Ticked**: ${analytics.doneTopics}/${analytics.totalTopics} (${analytics.overallTopicPct}%)`,
      `- **Recommended Daily Cadence**: ${Math.max(dailyHours, analytics.requiredHoursPerDay)}h/day split 60% deep build/theory + 40% coding/mock practice.`,
      ``,
      ...phases.map((p) => `#### ${p.label}\n- ${p.goal}`),
      ``,
      `#### Non-Negotiable 40+ LPA Differentiators`,
      `1. **Quantified Benchmarks**: Show TTFT/latency, NDCG/RAGAS Faithfulness, and F1 numbers in every project README.`,
      `2. **Full-Stack Ownership**: Don't stop at notebooks—wrap your ML & LLM models in streaming TypeScript/Next.js + FastAPI/Node apps.`,
      `3. **Interview Fluency**: Rehearse the interview prompt inside every standard sheet module aloud.`
    ].join('\n');
  } else {
    picked.forEach((mod, idx) => {
      items.push({
        title: `Close Gap: ${mod.title}`,
        trackId: mod.trackId,
        moduleId: mod.id,
        plannedMinutes: 90,
        priority: idx < 2 ? 'high' : 'medium',
        scheduledDate: todayStr,
        rationale: `Targeted from your prompt: "${userPrompt || '40+ LPA readiness audit'}"`
      });
    });

    summary = `40+ LPA Readiness Audit (${analytics.readinessScore}/100): ${analytics.doneTopics}/${analytics.totalTopics} topics ticked (${analytics.overallTopicPct}%), ${totalLoggedHrs}h logged. Top leverage: ${weakest?.shortName}.`;
    markdown = [
      `### AI Placement Gap Analysis (${targetLpa}+ LPA Standard)`,
      userPrompt ? `> **Your Request**: ${userPrompt}` : '',
      `- **Overall Readiness Score**: **${analytics.readinessScore}/100** (${analytics.currentStreak}-day active streak)`,
      `- **Sheet Progress**: ${analytics.doneTopics}/${analytics.totalTopics} topics ticked (${analytics.overallTopicPct}%)`,
      ``,
      `#### Track Telemetry Snapshot`,
      ...analytics.trackSummaries.map(
        (t) =>
          `- **${t.shortName}**: ${t.completionPct}% complete (${t.doneTopics}/${t.totalTopics} topics ticked, ${t.masteredModules}/${t.totalModules} modules)`
      ),
      ``,
      `#### Highest-ROI Next Actions`,
      ...items.map((it, i) => `${i + 1}. **${it.title}** (${it.plannedMinutes}m) — ${it.rationale}`)
    ]
      .filter(Boolean)
      .join('\n');
  }

  return { summary, items, markdown };
}

function buildRemotePrompt(snapshot, { userPrompt, horizon, focusTracks, dailyHoursOverride }) {
  const { settings, analytics, remainingDays, nextModulesByTrack, projects } = snapshot;
  const dailyHours = Number(dailyHoursOverride || settings.dailyTargetHours || 6);

  const compactContext = {
    today: localDateStr(new Date()),
    targetDate: settings.targetDateIso,
    remainingDays,
    targetPackageLpa: settings.targetPackageLpa,
    dailyStudyHoursBudget: dailyHours,
    readinessScore: analytics.readinessScore,
    totalLoggedHours: Number(formatHours(analytics.totalLoggedMs)),
    currentStreakDays: analytics.currentStreak,
    tracks: analytics.trackSummaries.map((t) => ({
      id: t.id,
      name: t.shortName,
      completionPct: t.completionPct,
      doneTopics: t.doneTopics,
      totalTopics: t.totalTopics,
      targetHours: t.targetHours,
      nextModules: nextModulesByTrack[t.id]
    })),
    projects: projects.map((p) => ({
      title: p.title,
      status: p.status,
      progress: p.progress
    }))
  };

  return `You are an elite Staff ML / GenAI / Full-Stack Placement Mentor helping an engineering candidate secure a ${settings.targetPackageLpa}+ LPA offer by ${settings.targetDateIso}.

Current Live Telemetry (JSON):
${JSON.stringify(compactContext, null, 2)}

User Request:
- Horizon: ${horizon}
- Priority Tracks Filter: ${focusTracks.length ? focusTracks.join(', ') : 'All Tracks'}
- Prompt: ${userPrompt || `Build an actionable ${horizon} plan optimizing 40+ LPA readiness across Basic ML, Good ML/DL, GenAI/LLMs, WebD, and DSA/System Design.`}

Return ONLY valid JSON with this exact schema:
{
  "summary": "1-2 sentence executive summary referencing exact current stats",
  "markdown": "Well-structured markdown plan with concrete study blocks, interview drills, and measurable deliverables",
  "items": [
    {
      "title": "Specific actionable task title",
      "trackId": "one of: basic-ml | good-ml | genai-llm | webd | dsa-sys",
      "moduleId": "matching module id from context or null",
      "plannedMinutes": 60,
      "priority": "high | medium | low",
      "scheduledDate": "YYYY-MM-DD",
      "rationale": "Why this moves the needle for 40+ LPA placement"
    }
  ]
}`;
}

function extractJsonFromText(text) {
  const cleaned = text.trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('AI response did not contain a JSON object');
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

async function callGeminiApi(promptText, apiKey, model) {
  const modelId = model || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json'
      }
    })
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errBody.slice(0, 260)}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return extractJsonFromText(text);
}

async function callOpenAiCompatibleApi(promptText, apiKey, model, baseUrl) {
  const endpointBase = (baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const res = await fetch(`${endpointBase}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      temperature: 0.4,
      messages: [
        { role: 'system', content: 'You output strict JSON matching the requested schema.' },
        { role: 'user', content: promptText }
      ]
    })
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`OpenAI-compatible API HTTP ${res.status}: ${errBody.slice(0, 260)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return extractJsonFromText(text);
}

export async function generatePlacementPlan({
  userPrompt = '',
  horizon = 'today',
  focusTracks = [],
  dailyHoursOverride = null
}) {
  const snapshot = await buildContextSnapshot();
  const { settings } = snapshot;
  const provider = settings.aiProvider || 'smart';

  const resolvedGeminiKey = settings.aiApiKey || process.env.GEMINI_API_KEY || '';
  const resolvedOpenAiKey = settings.aiApiKey || process.env.OPENAI_API_KEY || '';

  let parsed = null;
  let usedProvider = 'smart';
  let notice = null;

  if (provider === 'gemini') {
    if (!resolvedGeminiKey) {
      notice = 'No Gemini API key configured yet — generated using Built-in Smart Placement Engine. Add your key in Settings to use live Gemini.';
      parsed = await generateSmartLocalPlan({ userPrompt, horizon, focusTracks, dailyHoursOverride });
    } else {
      try {
        const promptText = buildRemotePrompt(snapshot, { userPrompt, horizon, focusTracks, dailyHoursOverride });
        parsed = await callGeminiApi(promptText, resolvedGeminiKey, settings.aiModel);
        usedProvider = `gemini:${settings.aiModel || 'gemini-2.5-flash'}`;
      } catch (err) {
        notice = `Gemini API request failed (${err.message}). Fell back to Built-in Smart Engine.`;
        parsed = await generateSmartLocalPlan({ userPrompt, horizon, focusTracks, dailyHoursOverride });
      }
    }
  } else if (provider === 'openai') {
    if (!resolvedOpenAiKey && !settings.aiBaseUrl) {
      notice = 'No OpenAI-compatible API key configured — generated using Built-in Smart Placement Engine.';
      parsed = await generateSmartLocalPlan({ userPrompt, horizon, focusTracks, dailyHoursOverride });
    } else {
      try {
        const promptText = buildRemotePrompt(snapshot, { userPrompt, horizon, focusTracks, dailyHoursOverride });
        parsed = await callOpenAiCompatibleApi(
          promptText,
          resolvedOpenAiKey || 'local',
          settings.aiModel,
          settings.aiBaseUrl
        );
        usedProvider = `openai:${settings.aiModel || 'gpt-4o-mini'}`;
      } catch (err) {
        notice = `OpenAI-compatible request failed (${err.message}). Fell back to Built-in Smart Engine.`;
        parsed = await generateSmartLocalPlan({ userPrompt, horizon, focusTracks, dailyHoursOverride });
      }
    }
  } else {
    parsed = await generateSmartLocalPlan({ userPrompt, horizon, focusTracks, dailyHoursOverride });
    usedProvider = 'smart-local-engine';
  }

  const validTrackIds = new Set(snapshot.tracks.map((t) => t.id));
  const normalizedItems = Array.isArray(parsed.items)
    ? parsed.items.map((it) => ({
        title: String(it.title || 'Focused study block'),
        trackId: validTrackIds.has(it.trackId) ? it.trackId : 'genai-llm',
        moduleId: it.moduleId || null,
        plannedMinutes: Math.max(15, Number(it.plannedMinutes || 60)),
        priority: ['high', 'medium', 'low'].includes(it.priority) ? it.priority : 'medium',
        scheduledDate: it.scheduledDate || localDateStr(new Date()),
        rationale: String(it.rationale || '')
      }))
    : [];

  const saved = await saveAiPlan({
    prompt: userPrompt || `[${horizon.toUpperCase()}] Placement Plan`,
    horizon,
    provider: usedProvider,
    summary: String(parsed.summary || 'Generated custom placement execution plan.'),
    items: normalizedItems,
    rawMarkdown: String(parsed.markdown || '')
  });

  return {
    plan: saved,
    providerUsed: usedProvider,
    notice
  };
}
