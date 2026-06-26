// quiz-engine.js · 选题 + 评分 + mastery 更新

import { state, recordAnswer, updateChapter, getChapter, getMaterial } from './state.js';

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

  return { correct, masteryDelta: delta, newMastery, oldMastery };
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
