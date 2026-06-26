// scheduler.js · 每日推荐算法(本原型简化版)
// 完整版在 Task 10 扩展:加入"答对压缩学时 / 答错拉长学时 / 同 tag 加权"

/**
 * 从所有材料的章节中选 N 个作为今日学习单元
 * 排序:masteryScore 升序(掌握差的优先)+ 同材料不超过 2 章节
 * @param {Array} materials
 * @param {number} n
 * @returns {Array<{material, chapter}>}
 */
export function getTodaySchedule(materials, n = 3) {
  if (!materials || materials.length === 0) return [];

  const candidates = [];
  for (const material of materials) {
    for (const chapter of material.chapters) {
      candidates.push({ material, chapter });
    }
  }

  // 排序:masteryScore 升序 → 0/未学的优先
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
