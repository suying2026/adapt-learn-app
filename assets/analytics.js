// analytics.js · 学习数据计算(纯函数,不渲染 UI)
// 供 analytics 页 + 复盘页共享

import { state } from './state.js';

// ─────────────────────────────────────────────
// 1. 每日聚合(过去 N 天)
// ─────────────────────────────────────────────

/**
 * 获取过去 N 天(含今天)的每日数据
 * @param {number} days
 * @returns {Array<{date, answered, correct, minutes, accuracy, chapters}>}
 */
export function getDailyStats(days = 7) {
  const today = new Date();
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const raw = state.dailyStats[key] || { answered: 0, correct: 0, minutes: 0, chapters: [] };
    result.push({
      date: key,
      label: `${d.getMonth()+1}/${d.getDate()}`,
      weekday: ['日','一','二','三','四','五','六'][d.getDay()],
      answered: raw.answered,
      correct: raw.correct,
      minutes: raw.minutes,
      accuracy: raw.answered > 0 ? (raw.correct / raw.answered * 100) : 0,
      chapters: raw.chapters || []
    });
  }
  return result;
}

// ─────────────────────────────────────────────
// 2. 章节 mastery 历史(单章)
// ─────────────────────────────────────────────

/**
 * 获取某章节的 mastery 时间序列(从 state.masteryHistory 过滤)
 * @param {string} materialId
 * @param {string} chapterId
 * @returns {Array<{at, mastery}>}  按时间升序
 */
export function getChapterHistory(materialId, chapterId) {
  const h = state.masteryHistory
    .filter(p => p.materialId === materialId && p.chapterId === chapterId)
    .sort((a, b) => new Date(a.at) - new Date(b.at));
  // 合并连续相同值(避免曲线过平)
  const merged = [];
  for (const p of h) {
    const last = merged[merged.length - 1];
    if (!last || Math.abs(last.mastery - p.mastery) > 0.001) {
      merged.push(p);
    }
  }
  return merged;
}

/**
 * 所有章节的当前进度(给表格/卡片用)
 * @returns {Array<{materialId, materialTitle, chapterId, chapterTitle, mastery, status, estMinutes, scheduledNext, wrongCount}>}
 */
export function getAllChaptersProgress() {
  const result = [];
  for (const m of state.materials) {
    for (const c of (m.chapters || [])) {
      result.push({
        materialId: m.id,
        materialTitle: m.title,
        chapterId: c.id,
        chapterTitle: c.title,
        mastery: c.masteryScore || 0,
        status: c.status || 'new',
        estMinutes: estimateMinutes(c, c.masteryScore || 0),
        scheduledNext: c.scheduledNext,
        wrongCount: c._wrongCount || 0,
        questionCount: (c.questions || []).length
      });
    }
  }
  return result;
}

// ─────────────────────────────────────────────
// 3. 概览统计
// ─────────────────────────────────────────────

export function getOverview() {
  const chapters = getAllChaptersProgress();
  const totalChapters = chapters.length;
  const mastered = chapters.filter(c => c.mastery >= 0.8).length;
  const inProgress = chapters.filter(c => c.mastery > 0 && c.mastery < 0.8).length;
  const avgMastery = totalChapters > 0
    ? chapters.reduce((s, c) => s + c.mastery, 0) / totalChapters
    : 0;
  const totalQuestions = state.quiz.history.length;
  const correctQuestions = state.quiz.history.filter(h => h.correct).length;
  const overallAccuracy = totalQuestions > 0 ? (correctQuestions / totalQuestions * 100) : 0;
  // 累计学时(分钟)
  const totalMinutes = Object.values(state.dailyStats).reduce((s, d) => s + (d.minutes || 0), 0);
  // 学习天数(有答题的天)
  const studyDays = Object.keys(state.dailyStats).filter(k => state.dailyStats[k].answered > 0).length;
  return {
    totalChapters,
    mastered,
    inProgress,
    notStarted: totalChapters - mastered - inProgress,
    avgMastery,
    totalQuestions,
    correctQuestions,
    overallAccuracy,
    totalMinutes,
    studyDays,
    streak: state.user.streak || 0,
    totalStars: state.user.totalStars || 0
  };
}

// ─────────────────────────────────────────────
// 4. 章节预计耗时(跟 scheduler 一致,这里复制一遍保持 analytics 独立)
// ─────────────────────────────────────────────

function estimateMinutes(chapter, mastery) {
  const base = 15;
  const masteryFactor = Math.max(0.2, 1 - mastery);
  let mins = Math.round(base * masteryFactor);
  if ((chapter._wrongCount || 0) > 0) mins = Math.round(mins * 1.3);
  return Math.max(3, Math.min(25, mins));
}

// ─────────────────────────────────────────────
// 5. 章节排序(为表格 / 推荐用)
// ─────────────────────────────────────────────

/** 按 mastery 升序排,最薄弱在前 */
export function sortChaptersByMastery(chapters) {
  return [...chapters].sort((a, b) => a.mastery - b.mastery);
}

/** 按"今日"activity 排(最近答过题的章节在前) */
export function sortChaptersByRecent(chapters) {
  return [...chapters].sort((a, b) => {
    const aHistory = state.masteryHistory.filter(p => p.chapterId === a.chapterId && p.materialId === a.materialId);
    const bHistory = state.masteryHistory.filter(p => p.chapterId === b.chapterId && p.materialId === b.materialId);
    const aLast = aHistory.length > 0 ? new Date(aHistory[aHistory.length - 1].at).getTime() : 0;
    const bLast = bHistory.length > 0 ? new Date(bHistory[bHistory.length - 1].at).getTime() : 0;
    return bLast - aLast;
  });
}
