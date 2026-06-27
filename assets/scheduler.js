// scheduler.js · 每日推荐 + 学时自适应 (T5+T6)
// 完整规则:
//   1. 只推"已到期"的章节(scheduledNext <= now)或从未设过时间的
//   2. mastery 升序排(掌握差的优先)
//   3. 预计耗时 = base × (1 - mastery) × 难度系数
//      - base: 15 分钟(完整一章)
//      - mastery 0   → 1.0x → 15 min
//      - mastery 0.5 → 0.5x → 7-8 min
//      - mastery 0.8+ → 0.2x → 3 min(快速复习)
//   4. 同材料不超过 2 章节(避免疲劳)
//   5. 答对过的 tag 出现的章节适当拉长(深度学习)

/**
 * 从所有材料的章节中选 N 个作为今日学习单元
 * @param {Array} materials
 * @param {number} n
 * @returns {Array<{material, chapter, estMinutes, reason}>}
 */
export function getTodaySchedule(materials, n = 3) {
  if (!materials || materials.length === 0) return [];

  const now = Date.now();
  const candidates = [];

  for (const material of materials) {
    for (const chapter of (material.chapters || [])) {
      const ms = chapter.masteryScore || 0;
      if (ms >= 0.8) continue;     // 已通关不推(避免重复)

      // T5: 检查 scheduledNext
      if (chapter.scheduledNext) {
        const due = new Date(chapter.scheduledNext).getTime();
        if (due > now) continue;   // 还没到,不推
      }

      // T6: 算预计耗时
      const estMinutes = estimateMinutes(chapter, ms);

      // T6: 算推荐理由
      const reason = pickReason(chapter, ms);

      candidates.push({ material, chapter, estMinutes, reason });
    }
  }

  // 排序:mastery 升序(薄弱优先)+ 同 tag 优先(关联强)
  candidates.sort((a, b) => (a.chapter.masteryScore || 0) - (b.chapter.masteryScore || 0));

  // 同材料不超过 2 章节
  const result = [];
  const perMaterial = {};
  for (const item of candidates) {
    if (result.length >= n) break;
    const count = perMaterial[item.material.id] || 0;
    if (count >= 2) continue;
    result.push(item);
    perMaterial[item.material.id] = count + 1;
  }

  return result;
}

/**
 * T6 · 预计耗时自适应 (export for testability)
 * 基础 15 分钟一章,根据 mastery 缩放
 * - 答错多的章节(历史中有 wrong)→ 拉长 30%
 * - 答对多但掌握度没到 0.8 → 正常
 * - 已接近通关(>= 0.7) → 压缩到 5 分钟(快复习)
 */
export function estimateMinutes(chapter, mastery) {
  const base = 15;
  const masteryFactor = Math.max(0.2, 1 - mastery);     // 0.2 - 1.0
  let mins = Math.round(base * masteryFactor);

  // 如果历史有错题,拉长 30%(强化需求)
  const wrongCount = (chapter._wrongCount || 0);
  if (wrongCount > 0) mins = Math.round(mins * 1.3);

  // 至少 3 分钟,最多 25 分钟
  return Math.max(3, Math.min(25, mins));
}

/**
 * 推荐理由(给 today 页展示)
 */
function pickReason(chapter, mastery) {
  if (mastery === 0) return '新章节,建议今天开始';
  if (mastery < 0.3) return '掌握度低,优先巩固';
  if (mastery < 0.7) return '继续推进,强化理解';
  if (mastery < 0.8) return '接近通关,再练几题';
  return '快速复习,保持手感';
}

/**
 * T7 · 章节前置依赖检查
 * 返回某章节是否被前置章节"锁住"
 * @param {string} materialId
 * @param {string} chapterId
 * @param {Array} allChapters
 * @returns {{locked: boolean, reason?: string, requiredMastery?: number}}
 */
export function checkChapterLock(materialId, chapterId, allChapters) {
  const ch = allChapters.find(c => c.id === chapterId);
  if (!ch) return { locked: false };
  const idx = allChapters.indexOf(ch);
  if (idx === 0) return { locked: false };

  // 前一章必须 mastery >= 0.7 才解锁下一章
  const prev = allChapters[idx - 1];
  const prevMs = prev.masteryScore || 0;
  if (prevMs < 0.7) {
    return {
      locked: true,
      reason: `需要先掌握上一章「${prev.title}」(当前 ${(prevMs*100).toFixed(0)}% / 需 70%)`,
      requiredMastery: 0.7
    };
  }
  return { locked: false };
}
