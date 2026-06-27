// pages/quiz.js · 答题(游戏化核心)
import { state, getMaterial, getChapter, save } from '../assets/state.js';
import { navigate } from '../assets/app.js';
import { selectQuestions, submitAnswer, currentStreak } from '../assets/quiz-engine.js';

let _session = null;     // 当前答题 session

export default function render(view, params = {}) {
  const { materialId, chapterId } = params;
  const material = getMaterial(materialId);
  const chapter = material && material.chapters.find(c => c.id === chapterId);

  if (!material || !chapter) {
    view.innerHTML = `<div class="empty">章节未找到</div>`;
    return;
  }

  const questions = selectQuestions(materialId, chapterId, 5);
  if (questions.length === 0) {
    view.innerHTML = `
      <div class="empty">
        <div style="font-size: 32px; margin-bottom: 12px;">📝</div>
        <div class="h3 mb-8">本章暂无题目</div>
        <div class="muted mb-16">点击上传新材料生成题目,或返回选择其他章节</div>
        <button class="btn btn-primary" data-action="back">返回今日</button>
      </div>
    `;
    view.querySelector('[data-action="back"]').addEventListener('click', () => navigate('today'));
    return;
  }

  _session = {
    materialId, chapterId,
    questions,
    current: 0,
    answers: [],
    streak: 0,
    startedAt: Date.now()
  };

  renderQuestion(view);
}

function renderQuestion(view) {
  const q = _session.questions[_session.current];
  const isMulti = q.type === 'multiple';
  const mastery = (getChapter(_session.materialId, _session.chapterId).masteryScore || 0) * 100;
  const isLast = _session.current === _session.questions.length - 1;

  view.innerHTML = `
    <div class="flex items-center justify-between mb-16">
      <a class="btn btn-ghost btn-sm" data-action="back">← 退出</a>
      <div class="eyebrow">第 ${_session.current + 1} / ${_session.questions.length} 题</div>
      <div class="streak-badge">
        <span class="flame">🔥</span>
        <span>${_session.streak}</span>
      </div>
    </div>

    <div class="progress mb-16">
      <div class="progress-fill" style="width: ${((_session.current) / _session.questions.length) * 100}%"></div>
    </div>

    <div class="card mb-16" style="padding: 28px;">
      <div class="flex items-center gap-8 mb-16">
        <span class="chip ${q.difficulty === 1 ? 'chip-green' : q.difficulty === 2 ? 'chip-amber' : 'chip-red'}">
          ${q.difficulty === 1 ? '易' : q.difficulty === 2 ? '中' : '难'}
        </span>
        <span class="chip">${q.type === 'boolean' ? '判断' : isMulti ? '多选' : '单选'}</span>
        <span class="dim mono" style="font-size: 11px;">${q.tags.join(' · ')}</span>
      </div>
      <div style="font-size: 18px; line-height: 1.5; font-weight: 500;">${q.stem}</div>
    </div>

    <div class="flex-col gap-8 mb-16" id="options">
      ${q.options.map((opt, i) => {
        // 判断题用 "T" / "F" 作为内部 key(answer 字段已规范化为 T/F)
        // 单选/多选用首字母("A"/"B"/"C"/"D")
        const dataOpt = q.type === 'boolean' ? (i === 0 ? 'T' : 'F') : opt.charAt(0);
        return `<button class="option-btn" data-opt="${dataOpt}">${opt}</button>`;
      }).join('')}
    </div>

    ${isMulti ? '<div class="muted mb-16" style="font-size: 12px;">💡 多选题 · <strong>再次点击已选选项</strong>提交</div>' : ''}

    <div class="flex justify-between">
      <div class="muted mono" style="font-size: 11px;">掌握度 ${mastery.toFixed(0)}%</div>
      <button class="btn btn-primary" data-action="submit" disabled>${isLast ? '提交并查看结果' : '提交 →'}</button>
    </div>
  `;

  // 选项交互
  const selected = new Set();
  view.querySelectorAll('.option-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const opt = btn.dataset.opt;
      if (isMulti) {
        if (selected.has(opt)) {
          // 多选题:再次点已选中的项 = "我选完了",触发提交
          if (selected.size >= 1) {
            doSubmit(view);
            return;
          }
        }
        // 普通多选切换
        if (selected.has(opt)) { selected.delete(opt); btn.classList.remove('selected'); }
        else { selected.add(opt); btn.classList.add('selected'); }
      } else {
        view.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
        selected.clear();
        selected.add(opt);
        btn.classList.add('selected');
        // 单选:选中后自动提交(更顺滑)
        setTimeout(() => doSubmit(view), 200);
      }
      const submit = view.querySelector('[data-action="submit"]');
      if (submit) submit.disabled = selected.size === 0;
    });
  });

  view.querySelector('[data-action="back"]').addEventListener('click', () => {
    if (confirm('退出本轮答题?已答题数不计入 mastery。')) navigate('today');
  });
  if (isMulti) {
    view.querySelector('[data-action="submit"]').addEventListener('click', () => doSubmit(view));
  }
}

function doSubmit(view) {
  const q = _session.questions[_session.current];
  const selected = [...view.querySelectorAll('.option-btn.selected')].map(b => b.dataset.opt);
  if (selected.length === 0) return;

  const result = submitAnswer({
    materialId: _session.materialId,
    chapterId: _session.chapterId,
    question: q,
    userAnswer: selected
  });

  _session.answers.push({ q, userAnswer: selected, ...result });
  if (result.correct) _session.streak++;
  else _session.streak = 0;

  renderFeedback(view, q, selected, result);
}

function renderFeedback(view, q, userAnswer, result) {
  const correctLetters = q.answer;
  const isMulti = q.type === 'multiple';

  // 标记选项颜色
  view.querySelectorAll('.option-btn').forEach(btn => {
    const opt = btn.dataset.opt;
    btn.classList.remove('selected');
    if (correctLetters.includes(opt)) btn.classList.add('correct');
    if (userAnswer.includes(opt) && !correctLetters.includes(opt)) btn.classList.add('wrong');
    btn.disabled = true;
  });

  // 反馈气泡
  const isLast = _session.current === _session.questions.length - 1;
  const fb = document.createElement('div');
  fb.className = 'card mb-16';
  fb.style.cssText = `padding: 24px; animation: fadeIn 0.3s; border-left: 3px solid ${result.correct ? 'var(--green)' : 'var(--red)'}; background: var(--bg-3);`;
  fb.innerHTML = `
    <div class="flex items-center gap-12 mb-12">
      <div style="font-size: 28px;">${result.correct ? '✓' : '✗'}</div>
      <div style="flex:1;">
        <div class="h3" style="color: ${result.correct ? 'var(--green)' : 'var(--red)'};">
          ${result.correct ? `答对了! +${(result.masteryDelta*100).toFixed(0)}% 掌握度` : `差一点  ${(result.masteryDelta*100).toFixed(0)}% 掌握度`}
        </div>
        ${_session.streak >= 3 ? `<div class="muted" style="font-size:12px;">🔥 连击 ×${_session.streak}!</div>` : ''}
      </div>
    </div>
    <div class="muted mb-8" style="font-size: 12px; font-weight: 600; color: var(--ink-60);">📖 通俗讲解</div>
    <div style="line-height: 1.65; font-size: 14px; margin-bottom: 16px;">${q.explanation}</div>
    <div class="muted mb-8" style="font-size: 12px; font-weight: 600; color: var(--ink-60);">💡 生活类比</div>
    <div style="line-height: 1.65; font-size: 14px; color: var(--ink-80); font-style: italic;">${q.analogy}</div>
  `;
  view.querySelector('#options').after(fb);

  // 按钮:下一题 / 答完
  const submit = view.querySelector('[data-action="submit"]');
  if (submit) submit.remove();
  const next = document.createElement('button');
  next.className = 'btn btn-primary';
  next.textContent = isLast ? '查看本章结果' : '下一题 →';
  next.style.cssText = 'display: block; margin-left: auto; margin-top: 16px;';
  next.addEventListener('click', () => {
    _session.current++;
    if (_session.current >= _session.questions.length) {
      renderSummary(view);
    } else {
      renderQuestion(view);
    }
  });
  // 直接 append 到 view 末尾(不再用 .after 链式,因为 fb 还没 insert)
  view.appendChild(next);
}

function renderSummary(view) {
  const ans = _session.answers;
  const correctCount = ans.filter(a => a.correct).length;
  const total = ans.length;
  const accuracy = (correctCount / total * 100).toFixed(0);
  const mastery = (getChapter(_session.materialId, _session.chapterId).masteryScore || 0) * 100;
  const elapsed = Math.round((Date.now() - _session.startedAt) / 1000);
  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;

  // 检查勋章
  const newAchievements = checkAchievements(_session);

  // T8: 遗忘曲线 — 显示下次复习时间
  const ch = getChapter(_session.materialId, _session.chapterId);
  const nextReview = ch.scheduledNext ? new Date(ch.scheduledNext) : null;
  const nextReviewStr = nextReview ? nextReview.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }) : '—';
  const daysUntil = nextReview ? Math.max(0, Math.ceil((nextReview - new Date()) / (1000*60*60*24))) : null;

  view.innerHTML = `
    <div class="card" style="padding: 40px; text-align: center;">
      <div style="font-size: 64px; margin-bottom: 16px;">${mastery >= 80 ? '🏆' : mastery >= 50 ? '⭐' : '💪'}</div>
      <div class="h1">${mastery >= 80 ? '本章通关!' : mastery >= 50 ? '稳步前进' : '继续努力'}</div>
      <div class="muted mt-8">${ch.title}</div>
    </div>

    <div class="mt-24" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;">
      <div class="card text-center">
        <div class="mono" style="font-size: 28px; font-weight: 700; color: var(--accent);">${correctCount}/${total}</div>
        <div class="eyebrow mt-8">正确</div>
      </div>
      <div class="card text-center">
        <div class="mono" style="font-size: 28px; font-weight: 700; color: var(--green);">${mastery.toFixed(0)}%</div>
        <div class="eyebrow mt-8">掌握度</div>
      </div>
      <div class="card text-center">
        <div class="mono" style="font-size: 28px; font-weight: 700; color: var(--amber);">${minutes}:${String(seconds).padStart(2,'0')}</div>
        <div class="eyebrow mt-8">用时</div>
      </div>
    </div>

    ${daysUntil !== null ? `
      <div class="card mt-24" style="background: linear-gradient(135deg, var(--blue-soft) 0%, transparent 100%); border-color: rgba(30,77,114,0.2);">
        <div class="flex items-center gap-12">
          <div style="font-size: 28px;">📅</div>
          <div style="flex: 1;">
            <div class="h3">下次复习</div>
            <div class="muted" style="font-size: 12px;">
              ${mastery >= 80 ? `遗忘曲线保护:通关后 ${daysUntil} 天后自动复习` :
                mastery >= 50 ? `${daysUntil} 天后再推,巩固所学` :
                `明天(${nextReviewStr})会再推一次,搭配同类题强化`}
            </div>
          </div>
          <div class="mono" style="font-size: 18px; font-weight: 700; color: var(--blue);">${nextReviewStr}</div>
        </div>
      </div>
    ` : ''}

    ${newAchievements.length > 0 ? `
      <div class="card mt-24" style="background: linear-gradient(135deg, var(--amber-soft) 0%, transparent 100%); border-color: rgba(245,158,11,0.3);">
        <div class="eyebrow mb-8" style="color: var(--amber);">🎉 获得勋章</div>
        <div class="flex-col gap-8">
          ${newAchievements.map(a => `
            <div class="flex items-center gap-12">
              <div style="font-size: 32px;">${a.icon}</div>
              <div>
                <div class="h3">${a.name}</div>
                <div class="muted" style="font-size: 12px;">${a.desc}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    ${ans.some(a => !a.correct) ? `
      <div class="card mt-24">
        <div class="eyebrow mb-8">📋 错题回顾</div>
        <div class="flex-col gap-8">
          ${ans.filter(a => !a.correct).map((a, i) => `
            <div style="padding: 10px 12px; background: var(--bg-3); border-radius: var(--radius); font-size: 13px;">
              <div style="font-weight: 500;">${i+1}. ${a.q.stem}</div>
              <div class="muted" style="font-size: 12px; margin-top: 4px;">
                你的答案: <span style="color: var(--red);">${a.userAnswer.join(', ') || '未作答'}</span>
                · 正确答案: <span style="color: var(--green);">${a.q.answer.join(', ')}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div class="flex gap-8 mt-24" style="justify-content: center;">
      <button class="btn btn-ghost" data-action="review">查看复盘</button>
      <button class="btn btn-primary" data-action="back-today">回今日</button>
    </div>
  `;

  view.querySelector('[data-action="back-today"]').addEventListener('click', () => navigate('today'));
  view.querySelector('[data-action="review"]').addEventListener('click', () => navigate('review'));
}

function checkAchievements(session) {
  const newOnes = [];
  const ans = session.answers;
  const accuracy = ans.filter(a => a.correct).length / ans.length;

  // 完美主义:全对
  if (accuracy === 1.0 && ans.length >= 3) {
    if (!state.achievements.find(a => a.id === 'perfectionist')) {
      state.achievements.push({ id: 'perfectionist', earnedAt: new Date().toISOString() });
      newOnes.push({ id: 'perfectionist', icon: '🎯', name: '完美主义', desc: '单章节全对通关' });
    }
  }

  // 难度大师:3 道题难度 3 全对
  const hardCorrect = ans.filter(a => a.correct && a.q.difficulty === 3).length;
  if (hardCorrect >= 3) {
    if (!state.achievements.find(a => a.id === 'hard-master')) {
      state.achievements.push({ id: 'hard-master', earnedAt: new Date().toISOString() });
      newOnes.push({ id: 'hard-master', icon: '🏔️', name: '难度大师', desc: '3 道难题全对' });
    }
  }

  // 初学者:第一次完成
  if (state.quiz.history.length === ans.length) {
    if (!state.achievements.find(a => a.id === 'first-step')) {
      state.achievements.push({ id: 'first-step', earnedAt: new Date().toISOString() });
      newOnes.push({ id: 'first-step', icon: '🌱', name: '初学者', desc: '完成第一次答题' });
    }
  }

  if (newOnes.length > 0) save();
  return newOnes;
}
