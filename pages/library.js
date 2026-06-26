// pages/library.js · 资料库
import { state } from '../assets/state.js';
import { navigate } from '../assets/app.js';

export default function render(view) {
  const materials = state.materials;
  const totalChapters = materials.reduce((s, m) => s + m.chapters.length, 0);
  const avgMastery = totalChapters > 0
    ? materials.reduce((s, m) => s + m.chapters.reduce((cs, c) => cs + (c.masteryScore || 0), 0), 0) / totalChapters
    : 0;

  view.innerHTML = `
    <div class="flex items-center justify-between mb-24">
      <div>
        <div class="eyebrow">LIBRARY</div>
        <div class="h1 mt-8">你的学习资料</div>
        <div class="muted mt-8">${materials.length} 份材料 · ${totalChapters} 个章节 · 平均掌握度 ${(avgMastery*100).toFixed(0)}%</div>
      </div>
      <button class="btn btn-primary" data-action="upload">+ 上传新资料</button>
    </div>

    <div id="material-list" class="flex-col gap-16">
      ${materials.map(m => renderMaterialCard(m)).join('')}
    </div>

    ${materials.length === 0 ? `
      <div class="empty">
        <div style="font-size: 48px; margin-bottom: 16px;">📚</div>
        <div class="h3 mb-8">还没有学习资料</div>
        <div class="muted mb-16">上传一份 PDF / EPUB / Word,AI 会帮你拆成章节、生成学习计划</div>
        <button class="btn btn-primary" data-action="upload">上传第一份资料</button>
      </div>
    ` : ''}
  `;

  // 事件绑定
  view.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', e => {
      const action = el.dataset.action;
      if (action === 'upload') navigate('upload');
      if (action === 'open-chapter') {
        const { materialId, chapterId } = el.dataset;
        navigate('lesson', { materialId, chapterId });
      }
    });
  });
}

function renderMaterialCard(m) {
  const chaptersDone = m.chapters.filter(c => (c.masteryScore || 0) >= 0.8).length;
  const overall = m.chapters.reduce((s, c) => s + (c.masteryScore || 0), 0) / m.chapters.length;

  return `
    <div class="card card-hover">
      <div class="flex items-start justify-between mb-16">
        <div style="flex: 1; min-width: 0;">
          <div class="eyebrow mb-8">${m.source || '本地材料'}</div>
          <div class="h2">${m.title}</div>
          <div class="muted mt-8" style="font-size: 12px;">
            ${m.chapters.length} 章节 ·
            <span style="color: var(--green)">${chaptersDone} 已通关</span> ·
            上次添加 ${formatDate(m.addedAt)}
          </div>
        </div>
        <div style="text-align: right;">
          <div class="mono" style="font-size: 24px; font-weight: 700; color: var(--accent);">${(overall*100).toFixed(0)}%</div>
          <div class="eyebrow">平均掌握</div>
        </div>
      </div>

      <div class="progress mb-16">
        <div class="progress-fill" style="width: ${overall*100}%"></div>
      </div>

      <div class="flex-col gap-8">
        ${m.chapters.map(ch => `
          <div class="flex items-center justify-between" style="padding: 10px 12px; background: var(--bg-3); border-radius: var(--radius);">
            <div style="flex: 1; min-width: 0;">
              <div style="font-weight: 500; font-size: 13px;">${ch.title}</div>
              <div class="muted" style="font-size: 11px; margin-top: 2px;">
                ${(ch.masteryScore || 0) >= 0.8 ? '<span style="color: var(--green)">✓ 已通关</span>' :
                  (ch.masteryScore || 0) > 0 ? `学习中 · ${(ch.masteryScore*100).toFixed(0)}%` : '未开始'}
              </div>
            </div>
            <div style="display: flex; align-items: center; gap: 12px;">
              <div class="progress" style="width: 80px;">
                <div class="progress-fill ${(ch.masteryScore||0) >= 0.8 ? 'green' : ''}" style="width: ${(ch.masteryScore||0)*100}%"></div>
              </div>
              <button class="btn btn-sm btn-ghost" data-action="open-chapter"
                data-material-id="${m.id}" data-chapter-id="${ch.id}">
                ${(ch.masteryScore||0) >= 0.8 ? '复习' : (ch.masteryScore||0) > 0 ? '继续' : '开始'}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function formatDate(iso) {
  if (!iso) return '未知';
  const d = new Date(iso);
  return `${d.getMonth()+1} 月 ${d.getDate()} 日`;
}
