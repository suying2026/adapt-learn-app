// state.js · 全局 state + localStorage 持久化
// 单例对象,所有 page 通过 import 共享

const STORAGE_KEY = 'lumen-learn-state-v1';

const _default = {
  version: 1,
  user: { name: '苏律师', avatar: 'SS', streak: 0, totalStars: 0, lastSignDate: null },
  materials: [],         // {id, title, source, addedAt, chapters: [{id, title, masteryScore, status}]}
  progress: { todayDone: 0, lastDate: null },
  quiz: {
    history: [],         // {questionId, chapterId, materialId, correct, userAnswer, at}
    currentSession: null
  },
  achievements: [],      // {id, earnedAt}
  // 新增:章节 mastery 历史(每次答题打点)+ 每日聚合
  masteryHistory: [],    // {chapterId, materialId, mastery, at}
  dailyStats: {}         // { 'YYYY-MM-DD': { answered, correct, minutes, chapters: Set/Array } }
};

export const state = structuredClone(_default);

// 从 localStorage 恢复
export function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.version !== _default.version) {
      console.warn('[state] version mismatch, reset');
      return;
    }
    // 浅合并,保留新字段
    Object.assign(state, saved);
  } catch (e) {
    console.error('[state] load failed:', e);
  }
}

// 持久化(防抖,200ms 内多次变更合并写一次)
let _saveTimer = null;
export function save() {
  if (_saveTimer) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('[state] save failed:', e);
    }
  }, 200);
}

// 调试用:导出 JSON 字符串
export function exportJSON() {
  return JSON.stringify({
    version: state.version,
    exportedAt: new Date().toISOString(),
    user: state.user,
    materials: state.materials,
    progress: state.progress,
    quiz: state.quiz,
    achievements: state.achievements
  }, null, 2);
}

// 从 JSON 字符串导入
export function importJSON(json) {
  try {
    const data = JSON.parse(json);
    if (data.version !== _default.version) throw new Error('version mismatch');
    Object.assign(state, data);
    save();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// 重置(开发用)
export function reset() {
  Object.assign(state, structuredClone(_default));
  save();
}

// 触发保存(供 page 模块调用)
load();
save();

// ───────── Helpers ─────────
export function getMaterial(materialId) {
  return state.materials.find(m => m.id === materialId);
}

export function getChapter(materialId, chapterId) {
  const m = getMaterial(materialId);
  return m?.chapters.find(c => c.id === chapterId);
}

export function updateChapter(materialId, chapterId, patch) {
  const c = getChapter(materialId, chapterId);
  if (!c) return;
  Object.assign(c, patch);
  save();
}

// ───────── 推送节奏 (T5) ─────────
// 每章节的下次推荐学习时间(ISO 字符串)。scheduler 会优先推"已到期"的。
// 字段挂在 chapter.scheduledNext 上,跟 masteryScore 同级
export function setScheduledNext(materialId, chapterId, daysFromNow) {
  const c = getChapter(materialId, chapterId);
  if (!c) return;
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  c.scheduledNext = d.toISOString();
  save();
}

// 返回今天"应学"的章节:已到期(scheduledNext <= now)+ 还没学的
export function getDueChapters(materials) {
  const now = Date.now();
  const due = [];
  for (const m of (materials || [])) {
    for (const c of (m.chapters || [])) {
      const ms = c.masteryScore || 0;
      if (ms >= 0.8) continue;   // 已通关的不推
      if (c.scheduledNext) {
        const t = new Date(c.scheduledNext).getTime();
        if (t > now) continue;    // 未到期
      }
      due.push({ material: m, chapter: c });
    }
  }
  return due;
}

export function addQuestion(materialId, chapterId, question) {
  const c = getChapter(materialId, chapterId);
  if (!c) return;
  if (!c.questions) c.questions = [];
  c.questions.push(question);
  save();
}

export function recordAnswer(record) {
  state.quiz.history.push({ ...record, at: new Date().toISOString() });

  // T6: 统计每章的错题数(用于学时拉长)
  if (!record.correct) {
    const ch = getChapter(record.materialId, record.chapterId);
    if (ch) {
      ch._wrongCount = (ch._wrongCount || 0) + 1;
    }
  }

  // Part 2: 触发"薄弱点分析"重算
  // 任何答题后,如果该章节已通关,自动重算薄弱点
  // (轻量操作,只在通关后才显示)
  recomputeWeaknessIfMastered(record.materialId, record.chapterId);

  save();
}

/**
 * Part 2 · 错题薄弱点分析
 * 当章节通关(mastery >= 0.8)且有错题时,自动生成"薄弱点"摘要
 * 写入 chapter.lesson._weakness(HTML 片段)
 */
function recomputeWeaknessIfMastered(materialId, chapterId) {
  const ch = getChapter(materialId, chapterId);
  if (!ch) return;
  if ((ch.masteryScore || 0) < 0.8) {
    // 未通关,清空旧数据
    if (ch.lesson) delete ch.lesson._weakness;
    return;
  }
  if (!ch.lesson) return;

  // 收集该章节所有错题
  const wrongs = state.quiz.history.filter(
    h => h.materialId === materialId && h.chapterId === chapterId && !h.correct
  );
  if (wrongs.length === 0) {
    delete ch.lesson._weakness;
    return;
  }

  // 按 tag 聚合
  const tagCount = {};
  for (const w of wrongs) {
    for (const tag of (w.tags || [])) {
      tagCount[tag] = (tagCount[tag] || 0) + 1;
    }
  }
  const sortedTags = Object.entries(tagCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);  // 最多 5 个 tag

  // 收集该章节的"错题摘要"(题干 + 正确答案)
  const wrongQuestions = wrongs.map(w => {
    const q = (ch.questions || []).find(qq => qq.id === w.questionId);
    if (!q) return null;
    return {
      stem: q.stem,
      userAnswer: w.userAnswer,
      correctAnswer: q.answer,
      difficulty: q.difficulty
    };
  }).filter(Boolean).slice(0, 5);

  // 生成 HTML(本地模板)
  const tagsHtml = sortedTags.length > 0
    ? `<p>你常错的关键词:<strong>${sortedTags.map(([t, n]) => `${t}(${n})`).join('、')}</strong></p>`
    : '';

  const wrongListHtml = wrongQuestions.length > 0
    ? `<div style="margin-top: 12px;">${wrongQuestions.map((q, i) => `
        <div style="padding: 10px 12px; background: var(--bg-2); border-radius: 6px; margin-bottom: 6px; font-size: 13px; line-height: 1.5;">
          <div style="color: var(--ink-80);">${i+1}. ${q.stem}</div>
          <div class="muted" style="font-size: 11px; margin-top: 4px;">
            你选了 <span style="color: var(--red);">${q.userAnswer.join(', ')}</span>
            · 正确是 <span style="color: var(--green);">${q.correctAnswer.join(', ')}</span>
          </div>
        </div>
      `).join('')}</div>`
    : '';

  ch.lesson._weakness = `
<h2 id="weakness-review">📌 你的薄弱点</h2>
<blockquote>
<span class="label">⚠ 智能分析</span>
本章虽然通关(${((ch.masteryScore||0)*100).toFixed(0)}%),但有 <strong>${wrongs.length} 道错题</strong>。${tagsHtml}
</blockquote>
${wrongListHtml}
<p style="margin-top: 16px; color: var(--ink-60); font-size: 13px;">
💡 建议:返回「复盘 → 错题本」重做这些题,或点对应章节复习材料。<br>
⏭ 几天后系统会自动再推本章(遗忘曲线),你会有机会强化这些点。
</p>
`;
}

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
