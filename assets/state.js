// state.js · 全局 state + localStorage 持久化
// 单例对象,所有 page 通过 import 共享

const STORAGE_KEY = 'lumen-learn-state-v1';

const _default = {
  version: 1,
  user: { name: '苏律师', avatar: 'SS', streak: 0, totalStars: 0, lastSignDate: null },
  materials: [],         // {id, title, source, addedAt, chapters: [{id, title, masteryScore, status, questions, scheduledNext}]}
  progress: { todayDone: 0, lastDate: null },
  quiz: {
    history: [],         // {questionId, chapterId, materialId, correct, userAnswer, at}
    currentSession: null
  },
  achievements: [],      // {id, earnedAt}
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

export function addQuestion(materialId, chapterId, question) {
  const c = getChapter(materialId, chapterId);
  if (!c) return;
  if (!c.questions) c.questions = [];
  c.questions.push(question);
  save();
}

export function recordAnswer(record) {
  state.quiz.history.push({ ...record, at: new Date().toISOString() });
  save();
}

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
