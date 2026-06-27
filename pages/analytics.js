// pages/analytics.js · 学习数据分析页
import { state } from '../assets/state.js';
import { navigate } from '../assets/app.js';
import {
  getDailyStats, getChapterHistory, getAllChaptersProgress,
  getOverview, sortChaptersByMastery
} from '../assets/analytics.js';

export default function render(view) {
  const ov = getOverview();
  const daily = getDailyStats(7);
  const chapters = sortChaptersByMastery(getAllChaptersProgress());

  view.innerHTML = `
    <div class="mb-24">
      <div class="eyebrow">ANALYTICS</div>
      <div class="h1 mt-8">学习分析</div>
      <div class="muted mt-8">你的学习情况、章节进度、每日习惯</div>
    </div>

    ${ov.totalQuestions === 0 ? `
      <div class="empty">
        <div style="font-size: 48px; margin-bottom: 16px;">📊</div>
        <div class="h3 mb-8">还没有学习数据</div>
        <div class="muted mb-16">先去答几道题,这里会显示你的学习曲线</div>
        <button class="btn btn-primary" data-action="goto-today">去今日</button>
      </div>
    ` : `
      <!-- 概览 4 个数字 -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px;">
        <div class="card text-center">
          <div class="mono" style="font-size: 28px; font-weight: 700; color: var(--accent);">${ov.totalChapters}</div>
          <div class="eyebrow mt-8">总章节</div>
        </div>
        <div class="card text-center">
          <div class="mono" style="font-size: 28px; font-weight: 700; color: var(--green);">${ov.mastered}</div>
          <div class="eyebrow mt-8">已通关</div>
        </div>
        <div class="card text-center">
          <div class="mono" style="font-size: 28px; font-weight: 700; color: var(--blue);">${ov.overallAccuracy.toFixed(0)}%</div>
          <div class="eyebrow mt-8">总正确率</div>
        </div>
        <div class="card text-center">
          <div class="mono" style="font-size: 28px; font-weight: 700; color: var(--amber);">${ov.totalMinutes}<span style="font-size: 14px; color: var(--ink-40);"> min</span></div>
          <div class="eyebrow mt-8">累计学时</div>
        </div>
      </div>

      <!-- 过去 7 天 · 答题量柱状图 -->
      <div class="card mb-16">
        <div class="flex items-center justify-between mb-16">
          <div>
            <div class="h3">过去 7 天 · 每日答题量</div>
            <div class="muted" style="font-size: 12px;">柱高 = 答题数,深色 = 答对,浅色 = 答错</div>
          </div>
          <div class="muted" style="font-size: 12px;">${ov.studyDays} 天有学习 · 连续 ${ov.streak} 天</div>
        </div>
        ${renderDailyChart(daily)}
      </div>

      <!-- 过去 7 天 · 正确率折线 -->
      <div class="card mb-16">
        <div class="flex items-center justify-between mb-16">
          <div>
            <div class="h3">过去 7 天 · 正确率</div>
            <div class="muted" style="font-size: 12px;">看趋势,不一定天天都高</div>
          </div>
          <div class="muted" style="font-size: 12px;">平均 ${ov.overallAccuracy.toFixed(0)}%</div>
        </div>
        ${renderAccuracyChart(daily)}
      </div>

      <!-- 章节进度表格 -->
      <div class="card mb-16">
        <div class="flex items-center justify-between mb-16">
          <div>
            <div class="h3">章节进度(按掌握度排序)</div>
            <div class="muted" style="font-size: 12px;">最薄弱的章节排前面,优先攻克</div>
          </div>
          <div class="muted" style="font-size: 12px;">${chapters.length} 章节</div>
        </div>
        ${renderChapterTable(chapters)}
      </div>

      <!-- 单章节 mastery 曲线(选一个章节展示历史) -->
      <div class="card">
        <div class="flex items-center justify-between mb-16">
          <div>
            <div class="h3">单章节掌握度变化</div>
            <div class="muted" style="font-size: 12px;">看你最近学的章节,mastery 是怎么从 0 涨上来的</div>
          </div>
          <select id="chapter-select" style="padding: 6px 10px; background: var(--bg-2); border: 1px solid var(--line-2); border-radius: var(--radius); color: var(--ink); font-size: 13px;">
            ${chapters.map(c => `<option value="${c.materialId}:${c.chapterId}">${c.materialTitle} · ${c.chapterTitle}</option>`).join('')}
          </select>
        </div>
        <div id="chapter-chart">${renderChapterChart(chapters[0])}</div>
      </div>
    `}
  `;

  view.querySelector('[data-action="goto-today"]')?.addEventListener('click', () => navigate('today'));
  view.querySelector('#chapter-select')?.addEventListener('change', e => {
    const [mid, cid] = e.target.value.split(':');
    const ch = chapters.find(c => c.materialId === mid && c.chapterId === cid);
    document.getElementById('chapter-chart').innerHTML = renderChapterChart(ch);
  });
}

// ─────────────────────────────────────────────
// 图表 1:每日答题量(柱状图)
// ─────────────────────────────────────────────
function renderDailyChart(daily) {
  const w = 800, h = 200, pad = 30, barW = 70, gap = 30;
  const maxCount = Math.max(1, ...daily.map(d => d.answered));
  const stepX = (w - pad * 2 - barW) / (daily.length - 1 || 1);

  return `
    <svg viewBox="0 0 ${w} ${h + 30}" style="width: 100%; height: auto;">
      <!-- 基线 -->
      <line x1="${pad}" y1="${h - 20}" x2="${w - pad}" y2="${h - 20}" stroke="var(--line-2)" stroke-width="1"/>

      ${daily.map((d, i) => {
        const x = pad + i * stepX;
        const totalH = ((d.answered / maxCount) * (h - 40)) || 2;
        const correctH = d.answered > 0 ? (d.correct / d.answered * totalH) : 0;
        const wrongH = totalH - correctH;
        const y = h - 20;
        return `
          <!-- 答错(浅) -->
          ${wrongH > 0 ? `<rect x="${x - barW/2}" y="${y - correctH - wrongH}" width="${barW}" height="${wrongH}" fill="var(--ink-20)" rx="3 3 0 0" />` : ''}
          <!-- 答对(深) -->
          ${correctH > 0 ? `<rect x="${x - barW/2}" y="${y - correctH}" width="${barW}" height="${correctH}" fill="var(--accent)" rx="3 3 0 0" />` : ''}
          <!-- 顶部数字 -->
          ${d.answered > 0 ? `<text x="${x}" y="${y - totalH - 6}" text-anchor="middle" font-size="11" fill="var(--ink)" font-weight="600" font-family="JetBrains Mono">${d.answered}</text>` : ''}
          <!-- 日期标签 -->
          <text x="${x}" y="${h - 4}" text-anchor="middle" font-size="10" fill="var(--ink-60)" font-family="JetBrains Mono">${d.label}</text>
          <text x="${x}" y="${h + 12}" text-anchor="middle" font-size="9" fill="var(--ink-40)">周${d.weekday}</text>
        `;
      }).join('')}
    </svg>
    <div class="flex gap-16 mt-8" style="font-size: 11px; color: var(--ink-60);">
      <span><span style="display:inline-block; width:10px; height:10px; background:var(--accent); border-radius:2px; vertical-align:middle; margin-right:4px;"></span>答对</span>
      <span><span style="display:inline-block; width:10px; height:10px; background:var(--ink-20); border-radius:2px; vertical-align:middle; margin-right:4px;"></span>答错</span>
    </div>
  `;
}

// ─────────────────────────────────────────────
// 图表 2:每日正确率(折线图)
// ─────────────────────────────────────────────
function renderAccuracyChart(daily) {
  const w = 800, h = 200, pad = 30;
  const maxY = 100, minY = 0;
  const data = daily.filter(d => d.answered > 0);
  if (data.length === 0) {
    return '<div class="muted text-center" style="padding: 32px;">还没有答题数据,先去答几道题</div>';
  }
  // 索引映射
  const idxMap = new Map(daily.map((d, i) => [d.date, i]));
  const validIdxs = data.map(d => idxMap.get(d.date));
  const stepX = (w - pad * 2) / (daily.length - 1 || 1);

  const points = daily.map((d, i) => {
    if (d.answered === 0) return null;
    const x = pad + i * stepX;
    const y = h - pad - ((d.accuracy - minY) / (maxY - minY)) * (h - pad * 2);
    return { x, y, v: d.accuracy, d };
  }).filter(p => p);

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return `
    <svg viewBox="0 0 ${w} ${h + 20}" style="width: 100%; height: auto;">
      <defs>
        <linearGradient id="accGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.3"/>
          <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <!-- 50% 参考线 -->
      <line x1="${pad}" y1="${h - pad - (50/(maxY-minY))*(h-pad*2)}" x2="${w - pad}" y2="${h - pad - (50/(maxY-minY))*(h-pad*2)}" stroke="var(--line-2)" stroke-dasharray="4 4" stroke-width="1"/>
      <text x="${w - pad - 30}" y="${h - pad - (50/(maxY-minY))*(h-pad*2) - 4}" font-size="10" fill="var(--ink-40)">50%</text>

      <!-- 区域填充 -->
      <path d="${pathD} L ${points[points.length-1].x} ${h - pad} L ${points[0].x} ${h - pad} Z" fill="url(#accGrad)"/>
      <!-- 折线 -->
      <path d="${pathD}" fill="none" stroke="var(--accent)" stroke-width="2"/>
      <!-- 圆点 + 数字 -->
      ${points.map(p => `
        <circle cx="${p.x}" cy="${p.y}" r="4" fill="var(--accent)"/>
        <text x="${p.x}" y="${p.y - 12}" text-anchor="middle" font-size="11" fill="var(--ink)" font-weight="600" font-family="JetBrains Mono">${p.v.toFixed(0)}%</text>
      `).join('')}
      <!-- 日期 -->
      ${daily.map((d, i) => {
        const x = pad + i * stepX;
        return `<text x="${x}" y="${h - 4}" text-anchor="middle" font-size="10" fill="var(--ink-60)" font-family="JetBrains Mono">${d.label}</text>`;
      }).join('')}
    </svg>
  `;
}

// ─────────────────────────────────────────────
// 表格:章节进度
// ─────────────────────────────────────────────
function renderChapterTable(chapters) {
  if (chapters.length === 0) {
    return '<div class="empty" style="padding: 32px;">还没有章节</div>';
  }
  return `
    <div class="flex-col gap-8">
      ${chapters.map(c => {
        const isMastered = c.mastery >= 0.8;
        const isStarted = c.mastery > 0;
        const statusText = isMastered ? '✓ 已通关' : isStarted ? `${(c.mastery*100).toFixed(0)}%` : '未开始';
        const statusColor = isMastered ? 'var(--green)' : isStarted ? 'var(--amber)' : 'var(--ink-40)';
        return `
          <div class="flex items-center gap-12" style="padding: 12px; background: var(--bg-3); border-radius: var(--radius);">
            <div style="flex: 1; min-width: 0;">
              <div class="eyebrow" style="margin-bottom: 2px;">${c.materialTitle}</div>
              <div style="font-weight: 500; font-size: 13px; color: var(--ink); margin-bottom: 6px;">${c.chapterTitle}</div>
              <div class="progress" style="height: 4px;">
                <div class="progress-fill ${isMastered ? 'green' : isStarted ? 'amber' : ''}" style="width: ${c.mastery*100}%"></div>
              </div>
            </div>
            <div style="text-align: right; min-width: 90px;">
              <div class="mono" style="font-size: 16px; font-weight: 700; color: ${statusColor};">${statusText}</div>
              <div class="muted" style="font-size: 11px;">${c.estMinutes} min · ${c.questionCount} 题</div>
            </div>
            <button class="btn btn-sm btn-ghost" data-action="goto-chapter"
              data-material-id="${c.materialId}" data-chapter-id="${c.chapterId}">→</button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// ─────────────────────────────────────────────
// 单章节 mastery 曲线
// ─────────────────────────────────────────────
function renderChapterChart(chapter) {
  if (!chapter) return '<div class="muted">没有数据</div>';
  const w = 800, h = 200, pad = 30;
  const history = getChapterHistory(chapter.materialId, chapter.chapterId);

  if (history.length === 0) {
    return `<div class="muted text-center" style="padding: 32px;">该章节还没有答题数据,先去学几道题</div>`;
  }

  // X 轴:答题次序(1, 2, 3, ...)
  // Y 轴:mastery (0-1)
  const xStep = (w - pad * 2) / Math.max(1, history.length - 1);
  const points = history.map((p, i) => {
    const x = pad + i * xStep;
    const y = h - pad - (p.mastery * (h - pad * 2));
    return { x, y, mastery: p.mastery, at: p.at, i: i + 1 };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  // 80% 参考线
  const y80 = h - pad - (0.8 * (h - pad * 2));

  return `
    <svg viewBox="0 0 ${w} ${h + 20}" style="width: 100%; height: auto;">
      <defs>
        <linearGradient id="chGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--green)" stop-opacity="0.25"/>
          <stop offset="100%" stop-color="var(--green)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <!-- 80% 参考线(通关) -->
      <line x1="${pad}" y1="${y80}" x2="${w - pad}" y2="${y80}" stroke="var(--green)" stroke-dasharray="4 4" stroke-width="1"/>
      <text x="${w - pad - 30}" y="${y80 - 4}" font-size="10" fill="var(--green)">80% 通关</text>

      <!-- 区域 -->
      <path d="${pathD} L ${points[points.length-1].x} ${h - pad} L ${points[0].x} ${h - pad} Z" fill="url(#chGrad)"/>
      <!-- 折线 -->
      <path d="${pathD}" fill="none" stroke="var(--green)" stroke-width="2"/>
      <!-- 圆点 -->
      ${points.map(p => `
        <circle cx="${p.x}" cy="${p.y}" r="4" fill="var(--green)"/>
        <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" font-size="10" fill="var(--ink-80)" font-family="JetBrains Mono">${(p.mastery*100).toFixed(0)}%</text>
      `).join('')}
      <!-- X 轴 -->
      <text x="${pad}" y="${h - 4}" font-size="10" fill="var(--ink-40)">第 1 次</text>
      ${history.length > 1 ? `<text x="${w - pad}" y="${h - 4}" text-anchor="end" font-size="10" fill="var(--ink-40)">第 ${history.length} 次</text>` : ''}
    </svg>
    <div class="muted mt-8" style="font-size: 12px;">
      ${chapter.chapterTitle} · 当前 <strong style="color: var(--green);">${(chapter.mastery*100).toFixed(0)}%</strong> · ${history.length} 次答题
    </div>
  `;
}
