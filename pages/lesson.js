// pages/lesson.js · 章节学习 · 深入浅出讲解阅读
import { state, getMaterial, getChapter, save } from '../assets/state.js';
import { navigate } from '../assets/app.js';

export default function render(view, params = {}) {
  const { materialId, chapterId } = params;
  const material = getMaterial(materialId);
  const chapter = material ? material.chapters.find(c => c.id === chapterId) : null;

  if (!material || !chapter) {
    view.innerHTML = `<div class="empty">章节未找到</div>`;
    return;
  }

  const lesson = chapter.lesson;
  const chIdx = material.chapters.findIndex(c => c.id === chapterId);
  const prev = chIdx > 0 ? material.chapters[chIdx-1] : null;
  const next = chIdx < material.chapters.length - 1 ? material.chapters[chIdx+1] : null;
  const mastery = chapter.masteryScore || 0;
  const questionCount = chapter.questions ? chapter.questions.length : 0;
  const readPct = chapter.lessonReadPct || 0;

  // 没 lesson 时的 fallback
  if (!lesson) {
    view.innerHTML = `
      <div class="flex items-center justify-between mb-16">
        <a class="btn btn-ghost btn-sm" data-action="back">← 返回今日</a>
        <div class="eyebrow">${material.title}</div>
        <div style="min-width: 80px;"></div>
      </div>
      <div class="card">
        <div class="eyebrow mb-8">第 ${chIdx+1} 章</div>
        <div class="h1" style="font-size: 28px;">${chapter.title}</div>
        <div class="muted mt-16" style="line-height: 1.7;">${chapter.summary || '本章还没有讲解。'}</div>
        <div class="mt-24 empty" style="padding: 32px;">本章暂未配置深入浅出讲解</div>
      </div>
    `;
    view.querySelector('[data-action="back"]').addEventListener('click', () => navigate('today'));
    return;
  }

  view.innerHTML = `
    <div class="flex items-center justify-between mb-16">
      <a class="btn btn-ghost btn-sm" data-action="back">← 返回今日</a>
      <div class="eyebrow">${material.title}</div>
      <div class="muted" style="font-size: 12px;">📖 约 ${lesson.readTimeMin} 分钟</div>
    </div>

    <div class="progress mb-16" style="height: 4px;">
      <div class="progress-fill" id="read-progress" style="width: ${readPct}%"></div>
    </div>

    <div style="display: grid; grid-template-columns: 200px 1fr; gap: 32px; align-items: start;">
      <!-- 左侧锚点导航 -->
      <aside style="position: sticky; top: 80px; max-height: calc(100vh - 100px); overflow-y: auto;">
        <div class="eyebrow mb-8">本章目录</div>
        <nav id="anchor-nav" class="flex-col">
          ${lesson.anchors.map(a => `
            <a class="lesson-anchor" data-anchor="${a.id}">${a.label}</a>
          `).join('')}
          ${lesson._weakness ? '<a class="lesson-anchor" data-anchor="weakness-review" style="color: var(--red);">📌 你的薄弱点</a>' : ''}
        </nav>
      </aside>

      <!-- 右侧正文 -->
      <article id="lesson-body" class="card lesson-content">
        <div class="eyebrow mb-8">第 ${chIdx+1} 章 · 共 ${material.chapters.length} 章</div>
        <div class="h1" style="font-size: 30px; margin-bottom: 16px;">${chapter.title}</div>
        <div class="muted mb-24" style="font-size: 13px; line-height: 1.7;">${chapter.summary || ''}</div>
        <div id="lesson-body-content">${lesson.body}${
          lesson._weakness
            ? `\n<hr style="border: none; border-top: 1px dashed var(--line-2); margin: 32px 0;">\n<div class="lesson-weakness">${lesson._weakness}</div>`
            : ''
        }</div>

        <div class="mt-32" style="display: flex; gap: 12px; flex-wrap: wrap; padding-top: 24px; border-top: 1px solid var(--line);">
          <span class="chip chip-accent">掌握度 ${(mastery*100).toFixed(0)}%</span>
          <span class="chip">${questionCount} 道题</span>
          ${questionCount === 0 ? '<span class="chip chip-amber">⚠ 本章暂无题目</span>' : ''}
          <span class="chip">已读 ${readPct.toFixed(0)}%</span>
          ${lesson._weakness ? '<span class="chip chip-red">📌 有薄弱点</span>' : ''}
        </div>

        <div class="mt-16 lesson-cta">
          <div style="font-size: 32px;">⚡</div>
          <div style="flex: 1;">
            <div class="h3" style="font-size: 16px; color: var(--ink);">学完了?开始答题</div>
            <div class="muted" style="font-size: 12px;">答题结果会决定后续节奏</div>
          </div>
          <button class="btn btn-primary" data-action="start-quiz" style="font-size: 14px; padding: 10px 20px;">开始答题 →</button>
        </div>

        <div class="flex items-center justify-between mt-32">
          <button class="btn btn-ghost" data-action="prev" ${!prev ? 'disabled' : ''}>← 上一章</button>
          <button class="btn btn-ghost" data-action="next" ${!next ? 'disabled' : ''}>下一章 →</button>
        </div>
      </article>
    </div>
  `;

  // 锚点滚动
  view.querySelectorAll('.lesson-anchor').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      const id = a.dataset.anchor;
      const target = view.querySelector(`#${id}`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // 标记 active
        view.querySelectorAll('.lesson-anchor').forEach(x => x.classList.remove('active'));
        a.classList.add('active');
      }
    });
  });

  // 滚动时更新阅读进度 + active 锚点
  const body = view.querySelector('#lesson-body-content');
  const progressBar = view.querySelector('#read-progress');
  let readPctTracked = readPct;

  function updateProgress() {
    if (!body) return;
    const rect = body.getBoundingClientRect();
    const totalH = body.offsetHeight;
    const scrolled = Math.max(0, -rect.top);
    const pct = Math.min(100, Math.max(0, (scrolled / totalH) * 100 + 10));
    if (progressBar) progressBar.style.width = pct + '%';
    // 每涨 5% 保存一次
    if (pct - readPctTracked >= 5) {
      readPctTracked = pct;
      chapter.lessonReadPct = pct;
      save();
    }
    // active 锚点
    let activeId = null;
    for (const a of lesson.anchors) {
      const t = view.querySelector(`#${a.id}`);
      if (t && t.getBoundingClientRect().top <= 120) activeId = a.id;
    }
    view.querySelectorAll('.lesson-anchor').forEach(x => {
      x.classList.toggle('active', x.dataset.anchor === activeId);
    });
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  setTimeout(updateProgress, 100);   // 初始

  // 离开时强制保存当前进度
  const cleanup = () => window.removeEventListener('scroll', updateProgress);
  window.addEventListener('hashchange', cleanup, { once: true });
  window.addEventListener('beforeunload', () => {
    chapter.lessonReadPct = readPctTracked;
    save();
  });

  // 事件
  view.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', () => {
      const a = el.dataset.action;
      if (a === 'back') navigate('today');
      if (a === 'start-quiz') navigate('quiz', { materialId, chapterId });
      if (a === 'prev' && prev) navigate('lesson', { materialId, chapterId: prev.id });
      if (a === 'next' && next) navigate('lesson', { materialId, chapterId: next.id });
    });
  });
}
