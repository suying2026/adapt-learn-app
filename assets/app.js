// app.js · 路由 + nav active 态 + view 注入
import { state, save } from './state.js';
import { initMockIfEmpty } from './mock-content.js';

// 路由表
const views = {
  today:     () => import('../pages/today.js'),
  lesson:    () => import('../pages/lesson.js'),
  quiz:      () => import('../pages/quiz.js'),
  review:    () => import('../pages/review.js'),
  library:   () => import('../pages/library.js'),
  upload:    () => import('../pages/upload.js'),
  settings:  () => import('../pages/settings.js'),
  analytics: () => import('../pages/analytics.js'),
};

// 路由元信息(nav 顺序、icon 等)
const routeMeta = {
  today:   { label: '今日' },
  library: { label: '资料' },
  review:  { label: '复盘' },
  upload:  { label: '上传' },
};

async function navigate(route, params = {}) {
  if (!views[route]) {
    console.error('[router] unknown route:', route);
    route = 'today';
  }
  const mod = await views[route]();
  const view = document.getElementById('view');
  view.innerHTML = '';   // 清空
  try {
    await mod.default(view, params);
  } catch (e) {
    console.error(`[router] render ${route} failed:`, e);
    view.innerHTML = `<div class="empty">页面加载失败:<br><code>${e.message}</code></div>`;
  }
  // 滚动到顶
  window.scrollTo(0, 0);
  // 更新 nav active 态
  document.querySelectorAll('.nav-link').forEach(el => {
    el.classList.toggle('active', el.dataset.route === route);
  });
  // 更新 URL hash(不带参数)
  history.pushState({ route, params }, '', `#${route}`);
}

// ───────── 初始化 ─────────
function updateStreak() {
  const el = document.getElementById('streak-count');
  if (el) el.textContent = state.user.streak;
  const av = document.getElementById('user-avatar');
  if (av) av.textContent = state.user.avatar;
}

document.addEventListener('DOMContentLoaded', () => {
  // nav 点击
  document.querySelectorAll('.nav-link').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      navigate(el.dataset.route);
    });
  });

  // 导出/导入
  document.querySelector('[data-action="export"]')?.addEventListener('click', () => {
    const json = exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lumen-learn-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    alert('✓ 已下载。把它拖到 learning-app/data/ 目录保存。');
  });
  document.querySelector('[data-action="import"]')?.addEventListener('click', () => {
    document.getElementById('import-input')?.click();
  });
  document.getElementById('import-input')?.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const r = importJSON(reader.result);
      if (r.ok) { alert('✓ 导入成功,刷新页面查看'); location.reload(); }
      else alert('导入失败: ' + r.error);
    };
    reader.readAsText(file);
  });

  // 浏览器前进/后退
  window.addEventListener('popstate', e => {
    const route = e.state?.route || location.hash.slice(1).split('?')[0] || 'today';
    navigate(route, e.state?.params || {});
  });

  // 首次加载
  initMockIfEmpty();
  updateStreak();
  const initial = location.hash.slice(1).split('?')[0] || 'today';
  navigate(initial);
});

// 暴露给 page 模块做跨页跳转
export { navigate };
export { routeMeta };
