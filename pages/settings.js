// pages/settings.js · LLM API 设置 + 数据管理
import { state, save, exportJSON, importJSON, reset } from '../assets/state.js';
import { navigate } from '../assets/app.js';
import { getLLMConfig, saveLLMConfig, clearLLMConfig, hasLLMConfigured, callLLM } from '../assets/llm.js';

// 常用 OpenAI 兼容服务预设
const PRESETS = [
  { name: 'OpenAI',  baseURL: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { name: 'DeepSeek', baseURL: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { name: 'Moonshot(Kimi)', baseURL: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
  { name: 'MiniMax', baseURL: 'https://api.MiniMax.chat/v1', model: 'MiniMax-Text-01' },
  { name: 'OpenRouter', baseURL: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
  { name: '自定义', baseURL: '', model: '' }
];

export default function render(view) {
  const config = getLLMConfig() || { apiKey: '', baseURL: '', model: '' };
  const configured = hasLLMConfigured();

  view.innerHTML = `
    <div class="mb-24">
      <div class="eyebrow">SETTINGS</div>
      <div class="h1 mt-8">设置</div>
      <div class="muted mt-8">配置 LLM API(可选)· 数据管理 · 重置</div>
    </div>

    <!-- LLM 配置 -->
    <div class="card mb-24">
      <div class="flex items-center justify-between mb-16">
        <div>
          <div class="h3">🔑 LLM API</div>
          <div class="muted" style="font-size: 12px; margin-top: 4px;">
            配置后,上传材料时会用 LLM 真实解析 + 生成讲解 + 出题。
            <strong>不配置也能用</strong>(走本地规则引擎)。
          </div>
        </div>
        <span class="chip ${configured ? 'chip-green' : ''}">${configured ? '✓ 已配置' : '未配置'}</span>
      </div>

      <div class="flex-col gap-12">
        <div>
          <label class="eyebrow" style="display: block; margin-bottom: 6px;">服务商(快速选择)</label>
          <select id="preset-select" style="width: 100%; padding: 9px 12px; background: var(--bg-2); border: 1px solid var(--line-2); border-radius: var(--radius); color: var(--ink); font-size: 13px;">
            ${PRESETS.map(p => `<option value="${p.name}" ${p.baseURL === config.baseURL ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </div>

        <div>
          <label class="eyebrow" style="display: block; margin-bottom: 6px;">Base URL</label>
          <input id="base-url" value="${config.baseURL || ''}" placeholder="https://api.openai.com/v1"
            style="width: 100%; padding: 9px 12px; background: var(--bg-2); border: 1px solid var(--line-2); border-radius: var(--radius); color: var(--ink); font-size: 13px; font-family: var(--mono);">
        </div>

        <div>
          <label class="eyebrow" style="display: block; margin-bottom: 6px;">Model</label>
          <input id="model" value="${config.model || ''}" placeholder="gpt-4o-mini"
            style="width: 100%; padding: 9px 12px; background: var(--bg-2); border: 1px solid var(--line-2); border-radius: var(--radius); color: var(--ink); font-size: 13px; font-family: var(--mono);">
        </div>

        <div>
          <label class="eyebrow" style="display: block; margin-bottom: 6px;">API Key</label>
          <input id="api-key" type="password" value="${config.apiKey || ''}" placeholder="sk-..."
            style="width: 100%; padding: 9px 12px; background: var(--bg-2); border: 1px solid var(--line-2); border-radius: var(--radius); color: var(--ink); font-size: 13px; font-family: var(--mono);">
          <div class="muted" style="font-size: 11px; margin-top: 6px;">
            ⚠️ 浏览器本地存储,不上传服务器。但<strong>浏览器拿 key 调 API</strong>,任何能看到此页面源码的人都能看到 key。<br>
            <strong>生产环境请走后端代理</strong>——key 放在服务端,前端只发请求。
          </div>
        </div>

        <div class="flex gap-8 mt-8">
          <button class="btn btn-primary" data-action="save-config">保存配置</button>
          <button class="btn btn-ghost" data-action="test-config" ${!configured ? 'disabled' : ''}>测试连接</button>
          ${configured ? '<button class="btn btn-danger" data-action="clear-config">清除</button>' : ''}
        </div>

        <div id="config-msg"></div>
      </div>
    </div>

    <!-- 数据管理 -->
    <div class="card mb-24">
      <div class="h3 mb-16">📦 数据管理</div>
      <div class="flex-col gap-8">
        <div class="flex items-center justify-between" style="padding: 12px; background: var(--bg-3); border-radius: var(--radius);">
          <div>
            <div style="font-weight: 500; font-size: 13px;">导出进度</div>
            <div class="muted" style="font-size: 12px;">下载 JSON 文件,放到 learning-app/data/ 目录备份</div>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="export">⤓ 导出</button>
        </div>
        <div class="flex items-center justify-between" style="padding: 12px; background: var(--bg-3); border-radius: var(--radius);">
          <div>
            <div style="font-weight: 500; font-size: 13px;">导入进度</div>
            <div class="muted" style="font-size: 12px;">选 JSON 文件覆盖当前 state</div>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="import">⤒ 导入</button>
          <input type="file" id="import-file" accept=".json" style="display:none" />
        </div>
        <div class="flex items-center justify-between" style="padding: 12px; background: var(--red-soft); border-radius: var(--radius); border: 1px solid rgba(178,58,42,0.2);">
          <div>
            <div style="font-weight: 500; font-size: 13px; color: var(--red);">重置所有数据</div>
            <div class="muted" style="font-size: 12px;">清空 state,重置为初始状态(示例材料会重新注入)</div>
          </div>
          <button class="btn btn-danger btn-sm" data-action="reset">⚠ 重置</button>
        </div>
      </div>
    </div>

    <!-- 关于 -->
    <div class="card">
      <div class="h3 mb-8">关于 Lumen Learn</div>
      <div class="muted" style="font-size: 12px; line-height: 1.7;">
        浅色版 · 总代码 ${countLines()} 行 · 16 个文件<br>
        配色:暖白底 + 赤陶橙 #C04A1A + 墨绿 #2D4A3A<br>
        字体:Inter(UI) + Newsreader(正文阅读)<br>
        模式:本地方案(无 key 也能用) + 可选 LLM(更深度讲解)
      </div>
    </div>
  `;

  // 预设切换
  const presetSel = view.querySelector('#preset-select');
  presetSel.addEventListener('change', () => {
    const preset = PRESETS.find(p => p.name === presetSel.value);
    if (preset && preset.baseURL) {
      view.querySelector('#base-url').value = preset.baseURL;
      view.querySelector('#model').value = preset.model;
    }
  });

  // 保存
  view.querySelector('[data-action="save-config"]').addEventListener('click', () => {
    const baseURL = view.querySelector('#base-url').value.trim();
    const model = view.querySelector('#model').value.trim();
    const apiKey = view.querySelector('#api-key').value.trim();
    if (!apiKey) return showConfigMsg('请填写 API Key', 'red');
    if (!baseURL) return showConfigMsg('请填写 Base URL', 'red');
    if (!model) return showConfigMsg('请填写 Model', 'red');
    saveLLMConfig({ baseURL, model, apiKey });
    showConfigMsg('✓ 已保存。下次上传材料时会用 LLM 解析。', 'green');
    setTimeout(() => location.reload(), 600);
  });

  // 测试
  const testBtn = view.querySelector('[data-action="test-config"]');
  if (testBtn) {
    testBtn.addEventListener('click', async () => {
      testBtn.disabled = true;
      testBtn.textContent = '测试中…';
      try {
        const c = getLLMConfig();
        const reply = await callLLM(c, [
          { role: 'user', content: '回复 OK 两个字即可。' }
        ]);
        showConfigMsg(`✓ 连接成功!LLM 回复:"${reply.slice(0, 40)}"`, 'green');
      } catch (e) {
        showConfigMsg(`✗ 连接失败:${e.message}`, 'red');
      } finally {
        testBtn.disabled = false;
        testBtn.textContent = '测试连接';
      }
    });
  }

  // 清除
  const clearBtn = view.querySelector('[data-action="clear-config"]');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('清除 LLM 配置?')) {
        clearLLMConfig();
        location.reload();
      }
    });
  }

  // 导出/导入/重置
  view.querySelector('[data-action="export"]').addEventListener('click', () => {
    const json = exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lumen-learn-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showConfigMsg('✓ 已下载', 'green');
  });

  view.querySelector('[data-action="import"]').addEventListener('click', () => {
    view.querySelector('#import-file').click();
  });
  view.querySelector('#import-file').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const r = importJSON(reader.result);
      if (r.ok) { showConfigMsg('✓ 导入成功,刷新中…', 'green'); setTimeout(() => location.reload(), 600); }
      else showConfigMsg(`✗ 导入失败:${r.error}`, 'red');
    };
    reader.readAsText(file);
  });

  view.querySelector('[data-action="reset"]').addEventListener('click', () => {
    if (confirm('确定要重置所有数据?此操作不可撤销。')) {
      reset();
      location.reload();
    }
  });
}

function showConfigMsg(msg, color) {
  const el = document.getElementById('config-msg');
  if (!el) return;
  const colorMap = {
    green: 'var(--accent-2)',
    red: 'var(--red)',
    amber: 'var(--amber)'
  };
  el.innerHTML = `<div style="padding: 10px 14px; background: ${color === 'red' ? 'var(--red-soft)' : color === 'green' ? 'var(--green-soft)' : 'var(--amber-soft)'}; border-radius: var(--radius); color: ${colorMap[color] || 'var(--ink-80)'}; font-size: 13px; margin-top: 12px;">${msg}</div>`;
}

function countLines() {
  // 粗略统计
  return '~2800';
}
