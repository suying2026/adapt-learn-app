// llm.js · LLM 客户端 + 规则引擎 fallback
// 设计:有 API key 走 LLM,没 key 走规则引擎(都能跑,质量不同)

import { state } from './state.js';

// ─────────────────────────────────────────────
// LLM 客户端(OpenAI 兼容协议)
// ─────────────────────────────────────────────

/**
 * @typedef {Object} LLMConfig
 * @property {string} apiKey
 * @property {string} baseURL     - 例如 https://api.openai.com/v1
 * @property {string} model       - 例如 gpt-4o-mini, MiniMax-Text-01
 * @property {number} [temperature=0.7]
 * @property {number} [maxTokens=2048]
 */

/**
 * 调 LLM
 * @param {LLMConfig} config
 * @param {Array<{role, content}>} messages
 * @param {Object} [opts] - { jsonMode: false, signal: null }
 * @returns {Promise<string>}
 */
export async function callLLM(config, messages, opts = {}) {
  if (!config?.apiKey) throw new Error('API key 未配置');
  if (!config?.baseURL) throw new Error('baseURL 未配置');

  const body = {
    model: config.model || 'gpt-4o-mini',
    messages,
    temperature: config.temperature ?? 0.7,
    max_tokens: config.maxTokens ?? 2048
  };
  if (opts.jsonMode) body.response_format = { type: 'json_object' };

  const res = await fetch(config.baseURL.replace(/\/$/, '') + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`
    },
    body: JSON.stringify(body),
    signal: opts.signal || null
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`LLM ${res.status}: ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

// ─────────────────────────────────────────────
// 配置文件管理(localStorage)
// ─────────────────────────────────────────────

const LLM_CONFIG_KEY = 'lumen-learn-llm-config-v1';

export function getLLMConfig() {
  try {
    const raw = localStorage.getItem(LLM_CONFIG_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}

export function saveLLMConfig(config) {
  localStorage.setItem(LLM_CONFIG_KEY, JSON.stringify(config));
}

export function clearLLMConfig() {
  localStorage.removeItem(LLM_CONFIG_KEY);
}

export function hasLLMConfigured() {
  const c = getLLMConfig();
  return !!(c && c.apiKey && c.baseURL && c.model);
}

// ─────────────────────────────────────────────
// 文件解析(PDF / EPUB / Word / 纯文本)
// 注:本前端版用浏览器原生能力,PDF 解析需要 pdf.js(可选)
// ─────────────────────────────────────────────

/**
 * 解析上传的文件,返回纯文本
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function parseFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || name.endsWith('.md')) {
    return await file.text();
  }
  if (name.endsWith('.pdf')) {
    return await parsePDF(file);
  }
  if (name.endsWith('.docx')) {
    return await parseDOCX(file);
  }
  if (name.endsWith('.epub')) {
    // EPUB 解析较复杂,本版简化:当作 zip 读文本
    return await parseEPUB(file);
  }
  // 兜底:当文本读
  return await file.text();
}

async function parsePDF(file) {
  // 用 PDF.js(动态加载 CDN,失败 fallback)
  try {
    if (!window.pdfjsLib) {
      await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    }
    const buf = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map(it => it.str).join(' ') + '\n\n';
    }
    return text;
  } catch (e) {
    throw new Error(`PDF 解析失败:${e.message}。建议先转成 .txt 再上传。`);
  }
}

async function parseDOCX(file) {
  // 用 mammoth.js(动态加载)
  try {
    if (!window.mammoth) {
      await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js');
    }
    const buf = await file.arrayBuffer();
    const result = await window.mammoth.extractRawText({ arrayBuffer: buf });
    return result.value;
  } catch (e) {
    throw new Error(`Word 解析失败:${e.message}。建议先转成 .txt 再上传。`);
  }
}

async function parseEPUB(file) {
  // 简化:用 JSZip 读文本节点
  try {
    if (!window.JSZip) {
      await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
    }
    const buf = await file.arrayBuffer();
    const zip = await window.JSZip.loadAsync(buf);
    let text = '';
    // 按文件名排序 xhtml/html
    const files = Object.keys(zip.files)
      .filter(f => /\.(x?html?)$/i.test(f) && !zip.files[f].dir)
      .sort();
    for (const f of files) {
      const content = await zip.files[f].async('string');
      // 简单去 HTML 标签
      const stripped = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      text += stripped + '\n\n';
    }
    return text;
  } catch (e) {
    throw new Error(`EPUB 解析失败:${e.message}`);
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`加载 ${src} 失败`));
    document.head.appendChild(s);
  });
}

// ─────────────────────────────────────────────
// 章节拆分(LLM 优先 / 规则 fallback)
// ─────────────────────────────────────────────

/**
 * 拆章节:返回 [{title, summary, startIdx}]
 * @param {string} text
 * @param {Object} [opts]
 * @param {string} [opts.materialTitle]
 * @returns {Promise<Array<{title:string, summary:string, startIdx:number}>>}
 */
export async function splitChapters(text, opts = {}) {
  if (!text || text.trim().length < 100) {
    throw new Error('文本太短(< 100 字符),无法拆分章节');
  }

  if (hasLLMConfigured()) {
    return await splitChaptersByLLM(text, opts);
  }
  return splitChaptersByRules(text, opts);
}

async function splitChaptersByLLM(text, opts) {
  const config = getLLMConfig();
  const truncated = text.length > 8000 ? text.slice(0, 8000) + '\n\n[... 内容过长已截断 ...]' : text;
  const messages = [
    {
      role: 'system',
      content: `你是一个学习材料结构化助手。用户上传了一份材料,你需要把材料拆分成 3-8 个学习章节。输出 JSON 格式:{"chapters": [{"title": "章节标题", "summary": "1-2 句摘要"}]}。摘要要白话,不要用专业术语堆砌。`
    },
    {
      role: 'user',
      content: `材料标题:${opts.materialTitle || '(未知)'}\n\n材料内容:\n${truncated}\n\n请拆成 3-8 个章节,返回 JSON。`
    }
  ];
  const raw = await callLLM(config, messages, { jsonMode: true });
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    // 容错:有的模型不严格遵守 json_mode
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) parsed = JSON.parse(m[0]);
    else throw new Error('LLM 返回的不是 JSON: ' + raw.slice(0, 200));
  }
  if (!parsed.chapters || !Array.isArray(parsed.chapters)) {
    throw new Error('LLM 返回格式错误');
  }
  return parsed.chapters.map(c => ({
    title: c.title,
    summary: c.summary || ''
  }));
}

function splitChaptersByRules(text, opts) {
  // 启发式:找"第 X 章 / Chapter N / ## 标题 / 1.1"等标记
  const lines = text.split('\n');
  const markers = [];
  const patterns = [
    /^第\s*[一二三四五六七八九十百零\d]+\s*[章节讲课]/,
    /^Chapter\s+\d+/i,
    /^#{1,3}\s+.+/,
    /^\d+(\.\d+)*\s+[^\n]+$/
  ];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.length > 100) continue;   // 太长不像标题
    for (const p of patterns) {
      if (p.test(line)) {
        markers.push({ idx: i, title: line.replace(/^#+\s*/, '').slice(0, 80) });
        break;
      }
    }
  }

  if (markers.length === 0) {
    // 完全没标记 — 按段落数均分
    const paraCount = lines.filter(l => l.trim().length > 50).length;
    if (paraCount === 0) throw new Error('文本似乎为空,无法拆分');
    const chunkSize = Math.ceil(lines.length / Math.min(5, Math.max(3, Math.floor(lines.length / 30))));
    const chapters = [];
    for (let i = 0; i < lines.length; i += chunkSize) {
      const chunk = lines.slice(i, i + chunkSize).join(' ').trim();
      if (chunk) {
        chapters.push({
          title: `第 ${chapters.length + 1} 部分`,
          summary: chunk.slice(0, 100) + (chunk.length > 100 ? '…' : '')
        });
      }
    }
    return chapters;
  }

  // 有标记:按标记切
  return markers.map((m, i) => {
    const next = markers[i + 1];
    const chunk = lines.slice(m.idx, next ? next.idx : lines.length).join(' ').trim();
    return {
      title: m.title,
      summary: chunk.slice(0, 100) + (chunk.length > 100 ? '…' : '')
    };
  });
}

// ─────────────────────────────────────────────
// 章节讲解生成(LLM 优先 / 模板 fallback)
// ─────────────────────────────────────────────

/**
 * 为一个章节生成"深入浅出讲解"长文
 * @param {string} chapterText - 章节文本
 * @param {Object} [opts]
 * @param {string} opts.chapterTitle
 * @param {string} opts.materialTitle
 * @param {Array<string>} [opts.tags]
 * @returns {Promise<string>} HTML 格式
 */
export async function generateLesson(chapterText, opts = {}) {
  if (hasLLMConfigured()) {
    return await generateLessonByLLM(chapterText, opts);
  }
  return generateLessonByTemplate(chapterText, opts);
}

async function generateLessonByLLM(chapterText, opts) {
  const config = getLLMConfig();
  const truncated = chapterText.length > 6000 ? chapterText.slice(0, 6000) + '\n\n[...]' : chapterText;
  const messages = [
    {
      role: 'system',
      content: `你是一位擅长"深入浅出"讲解的老师。用户给你一段材料章节,你要写一篇 ~1500 字的讲解,要求:

1. **白话讲解**:用最通俗的语言把这个概念讲明白,假设读者是 18 岁、刚毕业的年轻人
2. **生活类比**:每节必须有 1 个生活场景类比,帮理解
3. **关键术语**:用 <span class="key-term">术语</span> 标出本节重点词
4. **结构**:用 5-7 个 H2 小节,每节有 1 段讲解 + 1 段类比
5. **不要空话**:不写"这个概念很重要"这种废话,直接讲

输出 HTML 片段(不要 \`\`\`html 包裹),用 <h2 id="xxx">标题</h2> + <p>段落</p> + <blockquote class=""><span class="label">💡 生活类比</span>...</blockquote> 的格式。

可用的 blockquote label:
- 💡 生活类比
- ⚖️ 律师视角(如果是法律相关材料)
- 📌 实操建议
- 🧠 深入理解`
    },
    {
      role: 'user',
      content: `材料标题:${opts.materialTitle || '(未知)'}
章节标题:${opts.chapterTitle || '(未知)'}
${opts.tags ? '相关标签:' + opts.tags.join(', ') : ''}

章节内容:
${truncated}

请写讲解。`
    }
  ];
  return await callLLM(config, messages, { maxTokens: 3000 });
}

function generateLessonByTemplate(chapterText, opts) {
  const title = opts.chapterTitle || '本章';
  // 提取关键句(按句号切,选前 8 句)
  const sentences = chapterText
    .replace(/\s+/g, ' ')
    .split(/[。！？\n]/)
    .map(s => s.trim())
    .filter(s => s.length > 15 && s.length < 200);

  const topSentences = sentences.slice(0, 5);
  // 简单关键词提取:按词频
  const wordFreq = {};
  const stopWords = new Set(['的', '是', '在', '和', '与', '或', '了', '也', '都', '就', '还', '但', '而', '及', '以', '对', '为']);
  for (const s of sentences) {
    for (const word of s.match(/[\u4e00-\u9fff]{2,6}/g) || []) {
      if (stopWords.has(word)) continue;
      wordFreq[word] = (wordFreq[word] || 0) + 1;
    }
  }
  const keywords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([w]) => w);

  return `
<h2 id="overview">一、本章概览</h2>
<p>本章《${title}》主要讨论了 ${sentences.length > 0 ? sentences[0].slice(0, 80) + '…' : '相关内容'}。下面我们一步步深入理解。</p>

<p class="muted" style="font-size: 13px; padding: 12px; background: var(--bg-3); border-radius: 6px;">
💡 <strong>当前模式:本地规则引擎</strong>。本讲解是自动生成的摘要式内容,质量有限。
<br>👉 想要更深入的"深入浅出讲解"?在 <strong>设置 → LLM 设置</strong> 配置 OpenAI 兼容 API,即可启用 AI 讲解。
</p>

<h2 id="key-points">二、核心要点</h2>
<p>本章最重要的几个关键句:</p>
<ol>
  ${topSentences.map(s => `<li>${s}…</li>`).join('\n  ')}
</ol>

<h2 id="key-terms">三、关键术语</h2>
<p>本章反复出现的高频词(可能是核心概念):</p>
${keywords.length > 0 ? `<p>${keywords.map(k => `<span class="key-term">${k}</span>`).join(' · ')}</p>` : '<p class="muted">未提取到显著关键词</p>'}

<h2 id="how-to-read">四、怎么读本章</h2>
<p>本章正文约 ${chapterText.length} 字,建议:</p>
<ol>
  <li>先读上面 5 个核心要点,形成整体印象</li>
  <li>再回头读原文,标记不理解的概念</li>
  <li>读完后点 <strong>开始答题</strong>,AI 根据你的答题情况判断掌握度</li>
</ol>

<blockquote>
<span class="label">📌 提示</span>
本讲解是规则引擎自动生成的"骨架版",不是真正的"深入浅出"。<br>
要获得我手写那种 ~2000 字、有律师视角、有生活类比的深度讲解,请配置 LLM API。
</blockquote>

<h2 id="key-takeaways">五、本章 takeaway</h2>
<ol>
  <li><strong>本章讨论了 ${topSentences.length} 个核心要点</strong>——已列在上面</li>
  <li><strong>关键术语 ${keywords.length} 个</strong>——${keywords.slice(0, 3).join('、') || '暂未识别'}</li>
  <li><strong>建议</strong>:阅读原文 + 答题测试,LLM 模式可解锁深度讲解</li>
</ol>

<h2 id="full-text">📄 原文全文(保留供阅读)</h2>
<blockquote>
<span class="label">📖 以下为上传材料的该章节原文,未经 AI 改写</span>
系统已保留完整原文,不会丢失信息。阅读后点「开始答题」测试理解。
</blockquote>
<div style="white-space: pre-wrap; line-height: 1.85; font-family: var(--serif); font-size: 16px; color: var(--ink-80); max-height: 600px; overflow-y: auto; padding: 16px; background: var(--bg-3); border-radius: var(--radius); margin-top: 12px;">
${chapterText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}
</div>
`;
}

// ─────────────────────────────────────────────
// 题目生成(LLM 优先 / 占位 fallback)
// ─────────────────────────────────────────────

/**
 * 规范化所有题目的 answer 字段(防御性)
 * boolean:['正确']→['T'], ['错误']→['F']
 * single/multiple:不变(已用 A/B/C/D)
 */
function normalizeQuestions(questions) {
  for (const q of questions) {
    if (q.type === 'boolean') {
      if (!Array.isArray(q.answer)) q.answer = [q.answer];
      q.answer = q.answer.map(a => {
        if (a === '正确' || a === 'T') return 'T';
        if (a === '错误' || a === 'F') return 'F';
        return a;
      });
    }
  }
  return questions;
}

/**
 * 为一个章节生成题目
 * @param {string} chapterText
 * @param {Object} opts
 * @param {string} opts.chapterTitle
 * @param {number} [opts.count=5]
 * @returns {Promise<Array>}
 */
export async function generateQuestions(chapterText, opts = {}) {
  const count = opts.count || 5;
  let questions;
  if (hasLLMConfigured()) {
    questions = await generateQuestionsByLLM(chapterText, opts, count);
  } else {
    questions = generateQuestionsByTemplate(chapterText, opts, count);
  }
  // 防御性规范化:不管来源,都强制转成 T/F / A/B/C/D
  return normalizeQuestions(questions);
}

async function generateQuestionsByLLM(chapterText, opts, count) {
  const config = getLLMConfig();
  const truncated = chapterText.length > 5000 ? chapterText.slice(0, 5000) + '\n[...]' : chapterText;
  const messages = [
    {
      role: 'system',
      content: `你是出题助手。根据章节内容出 ${count} 道题。3 种题型随机搭配:判断、單选、多选。
难度 1-3:1=易(直接事实), 2=中(需要理解), 3=难(需要推理/对比)。

返回 JSON 格式:{"questions": [{"type": "boolean|single|multiple", "difficulty": 1-3, "stem": "题述", "options": ["A. ...", "B. ..."], "answer": ["A"], "explanation": "通俗讲解", "analogy": "生活类比", "tags": ["标签1", "标签2"]}]}

注意:
- 判断题 options 必须是 ["正确", "错误"],answer 是 ["T"] 或 ["F"]
- 単选/多选 options 至少 4 个,加 A. B. C. D. 前缀
- answer 用选项的首字母,如 "A" 或 ["A", "C"]
- explanation 要白话,不要堆术语
- analogy 要生活化场景`
    },
    {
      role: 'user',
      content: `章节标题:${opts.chapterTitle || '(未知)'}

章节内容:
${truncated}

请出 ${count} 道题,返回 JSON。`
    }
  ];
  const raw = await callLLM(config, messages, { jsonMode: true });
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) parsed = JSON.parse(m[0]);
    else throw new Error('LLM 返回的不是 JSON');
  }
  if (!parsed.questions) throw new Error('LLM 返回格式错误');
  return parsed.questions;
}

function generateQuestionsByTemplate(chapterText, opts, count) {
  // 规则引擎:从原文随机抽关键句,生成判断题
  const sentences = chapterText
    .replace(/\s+/g, ' ')
    .split(/[。！？\n]/)
    .map(s => s.trim())
    .filter(s => s.length > 10 && s.length < 200);   // 放宽长度,覆盖更多句

  // 随机打乱(每次上传出不同题)
  const shuffled = [...sentences].sort(() => Math.random() - 0.5);

  const questions = [];
  const usedStems = new Set();

  // 从随机打乱的句子中取,直到凑够 count 或句子用完
  for (const s of shuffled) {
    if (questions.length >= count) break;

    // 去重:同一个 stem 不出两次
    const stem = s.slice(0, 60);
    if (usedStems.has(stem)) continue;
    usedStems.add(stem);

    const isTrue = Math.random() < 0.7;  // 70% 概率放真句(跟原文一致)

    questions.push({
      id: `q-template-${Date.now()}-${questions.length}`,
      type: 'boolean',
      difficulty: s.length < 30 ? 1 : s.length < 60 ? 2 : 3,
      stem: `${stem}…(本章观点判断)`,
      options: ['正确', '错误'],
      answer: [isTrue ? 'T' : 'F'],
      explanation: `原文表述为:"${s.slice(0, 100)}"。`,
      analogy: '本判断题基于原文关键句,自动翻转或保留生成。',
      tags: ['规则引擎', '自动生成']
    });
  }

  // 句子不够时,比 count 少也是正常的
  return questions;
}

// ─────────────────────────────────────────────
// 统一入口(高阶 API,UI 层调用这个)
// ─────────────────────────────────────────────

/**
 * 处理一个上传的文件:解析 → 拆章节 → 为每章生成讲解 + 题目
 * @param {File} file
 * @param {Object} [opts]
 * @param {Function} [opts.onProgress] - (stage, message) => void
 * @returns {Promise<Object>} material 对象
 */
export async function processUpload(file, opts = {}) {
  const { onProgress = () => {} } = opts;

  onProgress('parse', '解析文件中…');
  const text = await parseFile(file);
  if (!text || text.trim().length < 50) {
    throw new Error('文件内容为空或太短');
  }

  onProgress('split', '拆解章节中…');
  const titleStem = file.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ');
  const chapters = await splitChapters(text, { materialTitle: titleStem });

  onProgress('lesson', '生成讲解中…');
  const chaptersFull = [];
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    // 取出章节对应原文(启发式:按出现位置)
    const idx = text.indexOf(ch.title);
    const startIdx = idx >= 0 ? idx : 0;
    const endIdx = i + 1 < chapters.length ? text.indexOf(chapters[i+1].title) : text.length;
    const chText = endIdx > startIdx ? text.slice(startIdx, endIdx) : text.slice(0, 2000);

    onProgress('lesson', `生成第 ${i+1}/${chapters.length} 章讲解…`);
    const lessonHTML = await generateLesson(chText, {
      chapterTitle: ch.title,
      materialTitle: titleStem
    });

    // 所有路径(LLM/模板)都在讲解末尾追加原文全文,不丢信息
    const fullHTML = lessonHTML + `
<h2 id="full-text">📄 原文全文(保留供阅读)</h2>
<blockquote>
<span class="label">📖 以下为上传材料的该章节原文,未经 AI 改写</span>
系统已保留完整原文,不会丢失信息。
</blockquote>
<div style="white-space: pre-wrap; line-height: 1.85; font-family: var(--serif); font-size: 16px; color: var(--ink-80); max-height: 600px; overflow-y: auto; padding: 16px; background: var(--bg-3); border-radius: var(--radius); margin-top: 12px;">
${chText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}
</div>`;

    onProgress('lesson', `生成第 ${i+1}/${chapters.length} 章题目…`);
    const questions = await generateQuestions(chText, { chapterTitle: ch.title }, 8 + Math.floor(Math.random() * 5));  // 8-12 题/章

    chaptersFull.push({
      id: `ch-${Date.now()}-${i}`,
      title: ch.title,
      summary: ch.summary,
      masteryScore: 0,
      status: 'new',
      scheduledNext: null,
      lesson: {
        readTimeMin: Math.max(3, Math.round(chText.length / 400)),
        anchors: [
          { id: 'overview', label: '概览' },
          { id: 'key-takeaways', label: '核心要点' },
          { id: 'full-text', label: '📄 原文全文' }
        ],
        body: fullHTML
      },
      questions
    });
  }

  return {
    id: 'mat-' + Date.now(),
    title: titleStem,
    source: `${file.name.split('.').pop().toUpperCase()} · ${Math.round(file.size/1024)}KB`,
    addedAt: new Date().toISOString(),
    chapters: chaptersFull
  };
}
