// quiz-engine.js · 选题 + 评分 + mastery 更新 + 节奏调整

import { state, recordAnswer, updateChapter, getChapter, getMaterial, setScheduledNext, todayStr, save } from './state.js';

/**
 * 为某个章节选 N 道题
 * 规则:
 *   1. masteryScore 低 → 优先选低难度 + 错过的 tag
 *   2. masteryScore 高 → 优先选高难度
 *   3. 错题本(quiz.history 中 correct=false 的)按 tag 权重 +1
 * @param {string} materialId
 * @param {string} chapterId
 * @param {number} count
 * @returns {Array<question>}
 */
export function selectQuestions(materialId, chapterId, count = 5) {
  const ch = getChapter(materialId, chapterId);
  if (!ch || !ch.questions || ch.questions.length === 0) return [];
  const mastery = ch.masteryScore || 0;
  const wrongTags = state.quiz.history
    .filter(h => !h.correct && h.materialId === materialId && h.chapterId === chapterId)
    .flatMap(h => h.tags || []);

  // 算每题的权重
  const scored = ch.questions.map(q => {
    let w = 0;
    // 难度适配
    if (mastery < 0.3) w += (4 - q.difficulty) * 2;       // 低掌握 → 优先简单
    else if (mastery < 0.7) w += 1.5 - Math.abs(q.difficulty - 2);
    else w += q.difficulty * 2;                              // 高掌握 → 优先难

    // 错题 tag 加权
    const matchTags = (q.tags || []).filter(t => wrongTags.includes(t)).length;
    w += matchTags * 3;

    // 随机扰动
    w += Math.random();
    return { q, w };
  });
  scored.sort((a, b) => b.w - a.w);
  return scored.slice(0, Math.min(count, ch.questions.length)).map(s => s.q);
}

/**
 * 评判对错
 * @param {Array} userAnswer  - 选中的选项数组,如 ['A'] 或 ['A', 'C']
 * @param {Array} correctAnswer
 * @returns {boolean}
 */
export function judge(userAnswer, correctAnswer) {
  if (!Array.isArray(userAnswer) || !Array.isArray(correctAnswer)) return false;
  if (userAnswer.length !== correctAnswer.length) return false;
  const a = [...userAnswer].sort();
  const b = [...correctAnswer].sort();
  return a.every((v, i) => v === b[i]);
}

/**
 * 记录一次答题,更新 masteryScore
 * @returns {{correct, masteryDelta, newMastery}}
 */
export function submitAnswer({ materialId, chapterId, question, userAnswer }) {
  const correct = judge(userAnswer, question.answer);
  const ch = getChapter(materialId, chapterId);
  const oldMastery = ch.masteryScore || 0;

  // 难度加权
  const diff = question.difficulty || 2;
  let delta = 0;
  if (correct) {
    delta = 0.05 * diff + 0.03;        // 简单 +0.08, 中 +0.13, 难 +0.18
  } else {
    delta = -(0.05 * (4 - diff) + 0.03);  // 简单 -0.18, 中 -0.13, 难 -0.08
  }

  const newMastery = Math.max(0, Math.min(1, oldMastery + delta));
  updateChapter(materialId, chapterId, {
    masteryScore: newMastery,
    status: newMastery >= 0.8 ? 'mastered' : (newMastery > 0 ? 'learning' : 'new')
  });

  recordAnswer({
    materialId, chapterId,
    questionId: question.id,
    correct,
    userAnswer,
    correctAnswer: question.answer,
    tags: question.tags || [],
    difficulty: question.difficulty
  });

  // T5: 推送节奏自适应
  adjustSchedule({ materialId, chapterId, question, correct, newMastery, oldMastery });

  // T-Analytics: 章节 mastery 历史打点 + 每日聚合
  state.masteryHistory.push({
    chapterId, materialId,
    mastery: newMastery,
    at: new Date().toISOString()
  });
  // 每日 stats
  const day = todayStr();
  if (!state.dailyStats[day]) {
    state.dailyStats[day] = { answered: 0, correct: 0, minutes: 0, chapters: [] };
  }
  const ds = state.dailyStats[day];
  ds.answered += 1;
  if (correct) ds.correct += 1;
  if (!ds.chapters.includes(chapterId)) ds.chapters.push(chapterId);
  // 估算耗时:简单题 1 分钟,中等 2 分钟,难 3 分钟
  ds.minutes += (question.difficulty || 2);
  save();

  return { correct, masteryDelta: delta, newMastery, oldMastery };
}

/**
 * T5 · 推送节奏自适应
 * 规则:
 *   答对 + 掌握度上升 → 延后 1-3 天再推(已掌握就别天天推)
 *   答错 + 掌握度下降 → 明天再推 + 推同类题
 *   章节通关 (mastery >= 0.8) → 14 天后复习(遗忘曲线 1/14)
 *   从未学过 → 立即可学(默认值,scheduler 优先推)
 */
function adjustSchedule({ materialId, chapterId, question, correct, newMastery, oldMastery }) {
  // 章节通关 → 长间隔复习
  if (newMastery >= 0.8) {
    setScheduledNext(materialId, chapterId, 14);
    return;
  }
  // 答对 + 掌握度上升 → 延后
  if (correct && newMastery > oldMastery) {
    // 难题答对 → 2 天(给你消化时间)
    // 中等答对 → 1 天
    // 简单答对 → 今天(已经会,马上复习巩固)
    const diff = question.difficulty || 2;
    const days = diff === 3 ? 2 : diff === 2 ? 1 : 0;
    setScheduledNext(materialId, chapterId, days);
    return;
  }
  // 答错 → 明天再推
  if (!correct) {
    setScheduledNext(materialId, chapterId, 1);
    return;
  }
  // 其他情况(答对但 mastery 持平)→ 明天
  setScheduledNext(materialId, chapterId, 1);
}

/**
 * 连续答对计数(基于最近 N 次答题)
 */
export function currentStreak() {
  const h = state.quiz.history;
  let s = 0;
  for (let i = h.length - 1; i >= 0; i--) {
    if (h[i].correct) s++;
    else break;
  }
  return s;
}
