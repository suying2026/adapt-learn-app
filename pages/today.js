// pages/today.js · 今日学习主屏
import { state, todayStr } from '../assets/state.js';
import { navigate } from '../assets/app.js';
import { getTodaySchedule } from '../assets/scheduler.js';

export default function render(view) {
  const today = todayStr();
  const isNewDay = state.progress.lastDate !== today;
  const schedule = getTodaySchedule(state.materials, 3);
  const totalQuestions = state.quiz.history.length;
  const correctCount = state.quiz.history.filter(h => h.correct).length;
  const overallRate = totalQuestions > 0 ? (correctCount / totalQuestions * 100).toFixed(0) : '—';

  view.innerHTML = `
    <div class="flex items-start justify-between mb-32">
      <div>
        <div class="eyebrow">${formatTodayChinese()}</div>
        <div class="h1 mt-8">晚上好,<span style="color: var(--accent)">${state.user.name}</span></div>
        <div class="muted mt-8">今天有 <strong style="color: var(--ink)">${schedule.length}</strong> 个学习单元等你 · 整体正确率 <strong style="color: var(--ink)">${overallRate}%</strong></div>
      </div>
      <div style="text-align: right;">
        <div class="streak-badge" style="font-size: 14px; padding: 8px 14px;">
          <span class="flame">🔥</span>
          <span>${state.user.streak} 天</span>
        </div>
        <div class="eyebrow mt-8">连续打卡</div>
      </div>
    </div>

    ${isNewDay && state.materials.length > 0 ? `
      <div class="card mb-24" style="background: linear-gradient(135deg, rgba(139,92,246,0.10) 0%, rgba(79,70,229,0.05) 100%); border-color: rgba(139,92,246,0.3);">
        <div class="flex items-center gap-12">
          <div style="font-size: 28px;">✨</div>
          <div style="flex: 1;">
            <div class="h3">新的一天,从签到开始</div>
            <div class="muted" style="font-size: 12px;">每日签到可保持连击 +1,并解锁今日所有学习内容</div>
          </div>
          <button class="btn btn-primary" data-action="sign-in">今日签到</button>
        </div>
      </div>
    ` : ''}

    <div class="eyebrow mb-16">今日 3 个学习单元</div>
    <div class="flex-col gap-12 mb-32">
      ${schedule.length === 0 ? `
        <div class="empty">
          <div style="font-size: 32px; margin-bottom: 12px;">📭</div>
          <div class="muted">没有可推荐的学习内容</div>
          <button class="btn btn-primary mt-16" data-action="upload">上传第一份资料</button>
        </div>
      ` : schedule.map(item => renderUnitCard(item)).join('')}
    </div>

    ${state.quiz.history.length > 0 ? `
      <div class="eyebrow mb-16">最近活动</div>
      <div class="card">
        <div class="flex items-center justify-between">
          <div>
            <div class="h3">已答 ${totalQuestions} 题</div>
            <div class="muted" style="font-size: 12px;">对 ${correctCount} 题 · 错 ${totalQuestions - correctCount} 题</div>
          </div>
          <button class="btn btn-ghost" data-action="review">查看复盘</button>
        </div>
      </div>
    ` : ''}
  `;

  // 事件
  view.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', () => {
      const action = el.dataset.action;
      if (action === 'sign-in') doSignIn();
      if (action === 'open-chapter') {
        navigate('lesson', { materialId: el.dataset.materialId, chapterId: el.dataset.chapterId });
      }
      if (action === 'start-quiz') {
        navigate('quiz', { materialId: el.dataset.materialId, chapterId: el.dataset.chapterId });
      }
      if (action === 'upload') navigate('upload');
      if (action === 'review') navigate('review');
    });
  });
}

function renderUnitCard(item) {
  const { material, chapter, estMinutes, reason } = item;
  const mastery = chapter.masteryScore || 0;
  // T6: 使用 scheduler 给的 estMinutes(已根据 mastery + 错题数算好)
  const minutes = estMinutes || Math.max(5, Math.round(15 * (1 - mastery)));
  const status = mastery >= 0.8 ? '已通关 · 复习巩固' :
                 mastery > 0 ? `进行中 · ${(mastery*100).toFixed(0)}%` :
                 '未开始';
  const statusColor = mastery >= 0.8 ? 'var(--green)' :
                      mastery > 0 ? 'var(--amber)' :
                      'var(--ink-60)';

  // T5: 下次复习时间
  const nextReview = chapter.scheduledNext ? new Date(chapter.scheduledNext) : null;
  const isDue = nextReview && nextReview <= new Date();
  const isFuture = nextReview && nextReview > new Date();
  const nextStr = nextReview ? nextReview.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) : '';
  const daysFromNow = nextReview ? Math.round((nextReview - new Date()) / (1000*60*60*24)) : null;

  return `
    <div class="card card-hover">
      <div class="flex items-start gap-16">
        <div style="flex: 1; min-width: 0;">
          <div class="eyebrow mb-8">${material.title}</div>
          <div class="h2" style="font-size: 18px;">${chapter.title}</div>
          <div class="muted mt-8" style="font-size: 12px; line-height: 1.5;">${reason || chapter.summary || ''}</div>
          ${isFuture ? `<div class="chip mt-8" style="font-size: 10px; background: var(--bg-3); color: var(--ink-60);">📅 ${daysFromNow} 天后再推(${nextStr})</div>` : ''}
          ${isDue ? `<div class="chip mt-8 chip-amber" style="font-size: 10px;">📅 已到期(今天)</div>` : ''}
        </div>
        <div style="text-align: right; min-width: 90px;">
          <div class="mono" style="font-size: 18px; font-weight: 700;">${minutes}<span style="font-size: 11px; color: var(--ink-40);"> min</span></div>
          <div class="eyebrow mt-8" style="color: ${statusColor}">${status}</div>
        </div>
      </div>
      <div class="progress mt-16 mb-16">
        <div class="progress-fill ${mastery >= 0.8 ? 'green' : mastery > 0 ? 'amber' : ''}" style="width: ${mastery*100}%"></div>
      </div>
      <div class="flex gap-8">
        <button class="btn btn-ghost btn-sm" data-action="open-chapter"
          data-material-id="${material.id}" data-chapter-id="${chapter.id}">
          📖 读章节
        </button>
        <button class="btn btn-primary btn-sm" data-action="start-quiz"
          data-material-id="${material.id}" data-chapter-id="${chapter.id}">
          ⚡ 直接答题
        </button>
      </div>
    </div>
  `;
}

function doSignIn() {
  const today = todayStr();
  const last = state.user.lastSignDate;
  if (last === today) return;

  // 连续天数:昨天签过 → +1,否则重置为 1
  if (last) {
    const lastDate = new Date(last);
    const todayDate = new Date(today);
    const diff = Math.round((todayDate - lastDate) / (1000 * 60 * 60 * 24));
    state.user.streak = diff === 1 ? state.user.streak + 1 : 1;
  } else {
    state.user.streak = 1;
  }

  state.user.lastSignDate = today;
  state.user.totalStars = (state.user.totalStars || 0) + 1;
  state.progress.lastDate = today;
  localStorage.setItem('lumen-learn-state-v1', JSON.stringify(state));
  showToast(`✓ 签到成功 · 连续 ${state.user.streak} 天 · +1 颗专注星`);
  setTimeout(() => location.reload(), 800);
}

function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function formatTodayChinese() {
  const d = new Date();
  const days = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
  return `${d.getFullYear()} 年 ${d.getMonth()+1} 月 ${d.getDate()} 日 · ${days[d.getDay()]}`;
}
