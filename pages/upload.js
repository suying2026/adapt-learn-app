// pages/upload.js · 上传 + 真解析(LLM 优先,规则 fallback)+ 拆章节预览
import { state, save } from '../assets/state.js';
import { navigate } from '../assets/app.js';
import { processUpload, hasLLMConfigured, getLLMConfig } from '../assets/llm.js';

export default function render(view) {
  const useLLM = hasLLMConfigured();
  const config = getLLMConfig();

  view.innerHTML = `
    <div class="mb-24">
      <div class="eyebrow">UPLOAD</div>
      <div class="h1 mt-8">上传新资料</div>
      <div class="muted mt-8">支持 PDF / EPUB / Word / Markdown / 纯文本。当前模式:
        <span class="chip ${useLLM ? 'chip-green' : 'chip-amber'}" style="vertical-align: middle; margin-left: 4px;">
          ${useLLM ? '⚡ LLM 模式' : '本地规则模式'}
        </span>
      </div>
    </div>

    ${!useLLM ? `
      <div class="card mb-24" style="background: var(--amber-soft); border-color: rgba(183,121,31,0.3);">
        <div class="flex items-center gap-12">
          <div style="font-size: 28px;">💡</div>
          <div style="flex: 1;">
            <div class="h3" style="color: var(--amber);">当前是本地规则模式</div>
            <div class="muted" style="font-size: 12px;">上传后只能拆章节、生成骨架讲解。<strong>想要真 AI 深度讲解</strong>?去 <a data-action="goto-settings" style="color: var(--accent); cursor: pointer; text-decoration: underline;">设置 → LLM API</a> 配置。</div>
          </div>
        </div>
      </div>
    ` : ''}

    <div class="card mb-24" id="dropzone"
      style="border: 2px dashed var(--line-2); padding: 60px 24px; text-align: center; cursor: pointer; transition: all 0.15s;">
      <div style="font-size: 48px; margin-bottom: 16px;">📤</div>
      <div class="h3 mb-8">拖文件到此处,或点击选择</div>
      <div class="muted" style="font-size: 12px;">${useLLM ? '⚡ LLM 会自动解析内容、拆章节、生成讲解和题目' : '本地规则会拆章节 + 生成骨架讲解'}</div>
      <input type="file" id="file-input" accept=".pdf,.epub,.docx,.md,.txt" style="display:none" />
    </div>

    <div id="progress-area" style="display:none;">
      <div class="card mb-24">
        <div class="flex items-center gap-12 mb-12">
          <div class="spinner" style="width: 18px; height: 18px; border: 2px solid var(--bg-3); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
          <div>
            <div class="h3" id="progress-stage">处理中…</div>
            <div class="muted" style="font-size: 12px;" id="progress-msg">请稍候</div>
          </div>
        </div>
        <div class="progress"><div class="progress-fill" id="progress-bar" style="width: 0%"></div></div>
      </div>
    </div>

    <div class="card mb-24" id="parse-preview" style="display:none;">
      <div class="flex items-center justify-between mb-16">
        <div>
          <div class="eyebrow">解析结果</div>
          <div class="h2 mt-8" id="parsed-title">—</div>
          <div class="muted" id="parsed-meta" style="font-size: 12px; margin-top: 4px;">—</div>
        </div>
        <div class="chip chip-accent" id="parsed-mode">—</div>
      </div>
      <div class="eyebrow mb-8">章节列表(可编辑 / 删除)</div>
      <div id="chapter-list" class="flex-col gap-8"></div>
    </div>

    <div id="action-bar" style="display:none; text-align: right;">
      <button class="btn btn-ghost" data-action="cancel">取消</button>
      <button class="btn btn-primary" data-action="generate">✓ 生成学习计划</button>
    </div>
  `;

  // 注入动画
  if (!document.getElementById('upload-spin-style')) {
    const s = document.createElement('style');
    s.id = 'upload-spin-style';
    s.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
    document.head.appendChild(s);
  }

  const dz = view.querySelector('#dropzone');
  const input = view.querySelector('#file-input');
  const gotoSettings = view.querySelector('[data-action="goto-settings"]');
  if (gotoSettings) gotoSettings.addEventListener('click', () => navigate('settings'));

  dz.addEventListener('click', () => input.click());
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.style.borderColor = 'var(--accent)'; dz.style.background = 'var(--accent-soft)'; });
  dz.addEventListener('dragleave', () => { dz.style.borderColor = ''; dz.style.background = ''; });
  dz.addEventListener('drop', e => {
    e.preventDefault();
    dz.style.borderColor = ''; dz.style.background = '';
    if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
  });
  input.addEventListener('change', e => {
    if (e.target.files.length > 0) handleFile(e.target.files[0]);
  });

  view.querySelector('[data-action="cancel"]').addEventListener('click', () => {
    _parsed = null;
    navigate('library');
  });
  view.querySelector('[data-action="generate"]').addEventListener('click', generatePlan);
}

let _parsed = null;

function showProgress(stage, msg, pct) {
  const area = document.getElementById('progress-area');
  if (area) area.style.display = '';
  const stageEl = document.getElementById('progress-stage');
  const msgEl = document.getElementById('progress-msg');
  const bar = document.getElementById('progress-bar');
  if (stageEl) stageEl.textContent = stage;
  if (msgEl) msgEl.textContent = msg;
  if (bar && pct !== undefined) bar.style.width = pct + '%';
}

function hideProgress() {
  const area = document.getElementById('progress-area');
  if (area) area.style.display = 'none';
}

async function handleFile(file) {
  // 显示进度
  const preview = document.getElementById('parse-preview');
  if (preview) preview.style.display = 'none';
  const bar = document.getElementById('action-bar');
  if (bar) bar.style.display = 'none';
  showProgress('准备解析', file.name, 5);

  try {
    const material = await processUpload(file, {
      onProgress: (stage, msg) => {
        const pct = {
          'parse': 25,
          'split': 45,
          'lesson': 70,
          'done': 100
        }[stage] || 30;
        showProgress(stage, msg, pct);
      }
    });
    _parsed = material;
    showProgress('✓ 完成', `${material.chapters.length} 章节已生成讲解`, 100);
    setTimeout(() => {
      hideProgress();
      renderPreview();
    }, 400);
  } catch (e) {
    showProgress('✗ 失败', e.message, 0);
    // 3 秒后隐藏
    setTimeout(() => hideProgress(), 3000);
  }
}

function renderPreview() {
  const preview = document.getElementById('parse-preview');
  const bar = document.getElementById('action-bar');
  const titleEl = document.getElementById('parsed-title');
  const metaEl = document.getElementById('parsed-meta');
  const modeEl = document.getElementById('parsed-mode');
  const list = document.getElementById('chapter-list');

  if (!_parsed) { preview.style.display = 'none'; bar.style.display = 'none'; return; }

  preview.style.display = '';
  bar.style.display = '';
  titleEl.textContent = _parsed.title;
  metaEl.textContent = `${_parsed.source} · ${_parsed.chapters.length} 章节`;
  modeEl.textContent = hasLLMConfigured() ? '⚡ LLM 生成' : '本地规则';

  list.innerHTML = _parsed.chapters.map((ch, i) => {
    const lesson = ch.lesson;
    const wordCount = lesson ? (lesson.body || '').replace(/<[^>]+>/g, '').length : 0;
    const qCount = (ch.questions || []).length;
    return `
      <div class="flex items-start gap-8" data-chapter-idx="${i}" style="padding: 12px; background: var(--bg-3); border-radius: var(--radius);">
        <span class="chip" style="min-width: 32px; justify-content: center; flex-shrink: 0;">${i+1}</span>
        <div style="flex: 1; min-width: 0;">
          <input class="ch-title-input" value="${(ch.title || '').replace(/"/g, '&quot;')}"
            style="width: 100%; background: transparent; border: 1px solid transparent; padding: 6px 8px; border-radius: 4px; color: var(--ink); font-size: 13px; font-weight: 500;"
            onfocus="this.style.borderColor='var(--accent)'; this.style.background='var(--bg-2)';"
            onblur="this.style.borderColor='transparent'; this.style.background='transparent';" />
          <div class="muted" style="font-size: 11px; margin-top: 4px;">
            📖 讲解 ${wordCount} 字 · ⚡ ${qCount} 道题
            ${lesson && lesson.readTimeMin ? ` · ⏱ 约 ${lesson.readTimeMin} 分钟` : ''}
          </div>
        </div>
        <button class="btn btn-sm btn-icon btn-danger" data-remove="${i}" title="删除">×</button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.ch-title-input').forEach((inp, i) => {
    inp.addEventListener('input', e => _parsed.chapters[i].title = e.target.value);
  });
  list.querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = +btn.dataset.remove;
      _parsed.chapters.splice(i, 1);
      renderPreview();
    });
  });
}

function generatePlan() {
  if (!_parsed || _parsed.chapters.length === 0) {
    alert('请先上传文件');
    return;
  }
  state.materials.push(_parsed);
  save();
  const ch = _parsed.chapters.length;
  showToast(`✓ 已添加:${_parsed.title} (${ch} 章节)`);
  setTimeout(() => navigate('library'), 800);
}

function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
