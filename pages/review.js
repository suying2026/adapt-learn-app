// pages/review.js · 复盘
import { state, save } from '../assets/state.js';
import { navigate } from '../assets/app.js';

const ACHIEVEMENT_DEFS = [
  { id: 'first-step',     icon: '🌱', name: '初学者',     desc: '完成第一次答题' },
  { id: 'perfectionist',  icon: '🎯', name: '完美主义',   desc: '单章节全对通关' },
  { id: 'hard-master',    icon: '🏔️', name: '难度大师',   desc: '3 道难题全对' },
  { id: 'streak-7',       icon: '🔥', name: '七日打卡',   desc: '连续 7 天签到' },
  { id: 'streak-30',      icon: '💎', name: '三十日打卡', desc: '连续 30 天签到' },
  { id: 'wrong-killer',   icon: '🗡️', name: '错题克星',   desc: '错题重做 5 题全对' },
  { id: 'speed-runner',   icon: '⚡', name: '速通者',     desc: '5 分钟内完成 5 题' },
  { id: 'cross-domain',   icon: '🌐', name: '触类旁通',   desc: '同 tag 答对 10 题' }
];

export default function render(view) {
  const tab = (location.hash.split('?tab=')[1]) || 'overview';
  const history = state.quiz.history;
  const wrongAnswers = history.filter(h => !h.correct);
  const totalAnswered = history.length;
  const correctCount = history.filter(h => h.correct).length;
  const overallRate = totalAnswered > 0 ? (correctCount / totalAnswered * 100).toFixed(0) : 0;

  view.innerHTML = `
    <div class="mb-24">
      <div class="eyebrow">REVIEW</div>
      <div class="h1 mt-8">复盘</div>
      <div class="muted mt-8">已答 ${totalAnswered} 题 · 正确率 ${overallRate}%</div>
    </div>

    <div class="flex gap-4 mb-24" style="border-bottom: 1px solid var(--line);">
      <button class="tab-btn ${tab==='overview' ? 'active' : ''}" data-tab="overview">概览</button>
      <button class="tab-btn ${tab==='wrong' ? 'active' : ''}" data-tab="wrong">错题本 (${wrongAnswers.length})</button>
      <button class="tab-btn ${tab==='mastery' ? 'active' : ''}" data-tab="mastery">掌握曲线</button>
      <button class="tab-btn ${tab==='achievements' ? 'active' : ''}" data-tab="achievements">勋章 (${state.achievements.length})</button>
    </div>

    <div id="tab-content"></div>
  `;

  // tab 样式注入
  if (!document.getElementById('tab-style')) {
    const s = document.createElement('style');
    s.id = 'tab-style';
    s.textContent = `
      .tab-btn { padding: 10px 16px; background: none; color: var(--ink-60); font-size: 13px; font-weight: 500; border-bottom: 2px solid transparent; margin-bottom: -1px; transition: all 0.15s; }
      .tab-btn:hover { color: var(--ink); }
      .tab-btn.active { color: var(--ink); border-bottom-color: var(--accent); }
    `;
    document.head.appendChild(s);
  }

  view.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      location.hash = `#review?tab=${btn.dataset.tab}`;
      render(view);
    });
  });

  const content = view.querySelector('#tab-content');
  if (tab === 'overview') renderOverview(content);
  if (tab === 'wrong') renderWrongBook(content);
  if (tab === 'mastery') renderMasteryChart(content);
  if (tab === 'achievements') renderAchievements(content);
}

function renderOverview(view) {
  // 各章节 mastery
  const allChapters = [];
  for (const m of state.materials) {
    for (const c of m.chapters) {
      allChapters.push({ material: m, chapter: c });
    }
  }
  allChapters.sort((a, b) => (a.chapter.masteryScore || 0) - (b.chapter.masteryScore || 0));

  view.innerHTML = `
    <div class="flex-col gap-8">
      ${allChapters.length === 0 ? '<div class="empty">还没有学习记录</div>' :
        allChapters.map(({ material, chapter }) => {
          const ms = chapter.masteryScore || 0;
          const qCount = (chapter.questions || []).length;
          return `
            <div class="card">
              <div class="flex items-center justify-between mb-8">
                <div style="flex: 1; min-width: 0;">
                  <div class="eyebrow">${material.title}</div>
                  <div class="h3 mt-8">${chapter.title}</div>
                </div>
                <div class="mono" style="font-size: 22px; font-weight: 700; color: ${ms >= 0.8 ? 'var(--green)' : ms > 0 ? 'var(--amber)' : 'var(--ink-40)'};">
                  ${(ms*100).toFixed(0)}%
                </div>
              </div>
              <div class="progress"><div class="progress-fill ${ms >= 0.8 ? 'green' : ms > 0 ? 'amber' : ''}" style="width: ${ms*100}%"></div></div>
              <div class="flex items-center justify-between mt-8">
                <div class="muted" style="font-size: 12px;">${qCount} 道题 · ${ms >= 0.8 ? '✓ 已通关' : ms > 0 ? '进行中' : '未开始'}</div>
                <button class="btn btn-sm btn-ghost" data-chapter="${material.id}:${chapter.id}">${ms > 0 ? '继续' : '开始'}</button>
              </div>
            </div>
          `;
        }).join('')
      }
    </div>
  `;

  view.querySelectorAll('[data-chapter]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [mid, cid] = btn.dataset.chapter.split(':');
      navigate('quiz', { materialId: mid, chapterId: cid });
    });
  });
}

function renderWrongBook(view) {
  const history = state.quiz.history.filter(h => !h.correct);
  if (history.length === 0) {
    view.innerHTML = '<div class="empty"><div style="font-size: 48px; margin-bottom: 12px;">🎉</div><div class="h3">还没有错题</div><div class="muted mt-8">答错的题目会自动收集在这里</div></div>';
    return;
  }

  // 按 tag 分组
  const byTag = {};
  for (const h of history) {
    for (const tag of (h.tags || [])) {
      if (!byTag[tag]) byTag[tag] = [];
      byTag[tag].push(h);
    }
  }

  view.innerHTML = `
    <div class="card mb-16">
      <div class="eyebrow mb-8">错题热区(按 tag)</div>
      <div class="flex gap-8" style="flex-wrap: wrap;">
        ${Object.entries(byTag).sort((a,b) => b[1].length - a[1].length).map(([tag, items]) => `
          <span class="chip chip-red">${tag} · ${items.length}</span>
        `).join('')}
      </div>
    </div>

    <div class="flex-col gap-8">
      ${history.slice().reverse().slice(0, 30).map((h, i) => `
        <div class="card">
          <div class="flex items-center justify-between mb-8">
            <div class="muted" style="font-size: 11px;">${formatTime(h.at)} · ${(h.tags||[]).join(' · ')}</div>
            <span class="chip chip-red">答错</span>
          </div>
          <div style="font-size: 14px; line-height: 1.5; margin-bottom: 8px;">
            你的答案: <span style="color: var(--red);">${(h.userAnswer || []).join(', ') || '未作答'}</span>
            <span class="muted">· 正确答案:</span>
            <span style="color: var(--green);">${(h.correctAnswer || []).join(', ')}</span>
          </div>
        </div>
      `).join('')}
    </div>
    ${history.length > 30 ? `<div class="muted text-center mt-16" style="font-size: 12px;">仅显示最近 30 条错题</div>` : ''}
  `;
}

function renderMasteryChart(view) {
  // 按天聚合 mastery 平均
  const byDate = {};
  for (const m of state.materials) {
    for (const c of m.chapters) {
      // 没有历史变化数据,用当前值
    }
  }
  // 简化:用 quiz.history 每日正确率
  const byDayCorrect = {};
  for (const h of state.quiz.history) {
    const d = h.at.slice(0, 10);
    if (!byDayCorrect[d]) byDayCorrect[d] = { right: 0, total: 0 };
    byDayCorrect[d].total++;
    if (h.correct) byDayCorrect[d].right++;
  }
  const days = Object.keys(byDayCorrect).sort().slice(-7);
  if (days.length === 0) {
    view.innerHTML = '<div class="empty">还没有答题记录,先去答几道题吧</div>';
    return;
  }
  const values = days.map(d => byDayCorrect[d].right / byDayCorrect[d].total * 100);
  const w = 600, h = 180, pad = 30;
  const maxY = 100, minY = 0;
  const stepX = (w - pad * 2) / Math.max(1, days.length - 1);
  const points = days.map((d, i) => {
    const x = pad + i * stepX;
    const y = h - pad - ((values[i] - minY) / (maxY - minY)) * (h - pad * 2);
    return { x, y, v: values[i], d };
  });
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  view.innerHTML = `
    <div class="card">
      <div class="eyebrow mb-8">最近 7 日正确率</div>
      <svg viewBox="0 0 ${w} ${h}" style="width: 100%; height: auto; max-height: 240px;">
        <defs>
          <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.4"/>
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="${path} L ${points[points.length-1].x} ${h-pad} L ${points[0].x} ${h-pad} Z" fill="url(#grad)"/>
        <path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2"/>
        ${points.map(p => `
          <circle cx="${p.x}" cy="${p.y}" r="4" fill="var(--accent)"/>
          <text x="${p.x}" y="${p.y - 12}" text-anchor="middle" font-size="11" fill="var(--ink-80)" font-family="JetBrains Mono">${p.v.toFixed(0)}%</text>
          <text x="${p.x}" y="${h - 6}" text-anchor="middle" font-size="10" fill="var(--ink-40)" font-family="JetBrains Mono">${p.d.slice(5)}</text>
        `).join('')}
      </svg>
    </div>

    <div class="mt-24" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;">
      <div class="card text-center">
        <div class="mono" style="font-size: 24px; font-weight: 700; color: var(--green);">${state.quiz.history.filter(h=>h.correct).length}</div>
        <div class="eyebrow mt-8">总答对</div>
      </div>
      <div class="card text-center">
        <div class="mono" style="font-size: 24px; font-weight: 700; color: var(--red);">${state.quiz.history.filter(h=>!h.correct).length}</div>
        <div class="eyebrow mt-8">总答错</div>
      </div>
      <div class="card text-center">
        <div class="mono" style="font-size: 24px; font-weight: 700; color: var(--amber);">${state.user.streak}</div>
        <div class="eyebrow mt-8">连续打卡</div>
      </div>
    </div>
  `;
}

function renderAchievements(view) {
  view.innerHTML = `
    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px;">
      ${ACHIEVEMENT_DEFS.map(a => {
        const earned = state.achievements.find(x => x.id === a.id);
        return `
          <div class="card" style="opacity: ${earned ? 1 : 0.35}; ${earned ? 'border-color: var(--amber);' : ''}">
            <div style="font-size: 36px; margin-bottom: 8px;">${a.icon}</div>
            <div class="h3">${a.name}</div>
            <div class="muted" style="font-size: 12px; margin-top: 4px;">${a.desc}</div>
            ${earned ? `<div class="chip chip-amber mt-8" style="font-size: 10px;">${formatTime(earned.earnedAt).split(' ')[0]} 获得</div>` : '<div class="dim mt-8" style="font-size: 11px;">未获得</div>'}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function formatTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
