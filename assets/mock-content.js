// mock-content.js · 1 份示例材料 + 15 道题 + 3 篇深入浅出讲解
// 领域:AI × 法律(Claude 2026 系列研究)
// 3 章节 × (1 篇长讲解 + 5 题) = 15 道题 + 3 篇文章
// 难度:1=易 / 2=中 / 3=难

import { state, save } from './state.js';

const sampleMaterial = {
  id: `mat-claude-2026`,
  title: `AI × 法律:Claude 2026 系列研究`,
  source: `示例材料(本地)`,
  addedAt: new Date().toISOString(),
  chapters: [
    {
      id: `ch-cai`,
      title: `第 1 章 · Constitutional AI 的设计哲学`,
      summary: `Anthropic 的 Constitutional AI 把"宪法"作为机器可读的评判尺度——这跟法律体系的"立法 + 司法"分权其实有结构同构。本章讲清楚:CAI 怎么工作、它和 RLHF 有什么不同、为什么"原则"写得太抽象会出问题。`,
      masteryScore: 0,
      status: `new`,
      scheduledNext: null,
      // ★ 深入浅出讲解(长文)
      lesson: {
        readTimeMin: 8,
        anchors: [
          { id: `what-is-cai`,     label: `1. CAI 是什么` },
          { id: `vs-rlhf`,         label: `2. CAI vs RLHF` },
          { id: `how-it-works`,    label: `3. 它怎么工作` },
          { id: `tradeoff`,        label: `4. 关键 trade-off` },
          { id: `lawyer-view`,     label: `5. 律师怎么看` },
          { id: `key-takeaways`,   label: `6. 核心要点` }
        ],
        body: `
<h2 id="what-is-cai">一、CAI 是什么?三句话讲明白</h2>

<p>第一句话:<strong class="key-term">Constitutional AI(CAI,宪法式 AI)</strong>是 Anthropic 在 2022 年提出、2025 年大规模落地的一种 AI 训练方法。它的核心想法是:与其让人类一条一条评判 AI 的回答"好不好",不如<strong>先写一本"宪法"——几条关于"什么是好答案"的原则——然后让 AI 自己按这本宪法 review 自己的答案</strong>。</p>

<p>第二句话:这本"宪法"不是法律意义上的宪法(那种治理国家的),它是一份<strong>机器可读的评判标准</strong>。比如其中一条原则可能是:"如果回答中包含种族、性别歧视,就要改写"。这份标准用自然语言写,AI 读得懂、人也读得懂。</p>

<p>第三句话:CAI 不只是"更安全"的 RLHF(后面会展开讲区别),它其实换了一种<strong>权力结构</strong>——把"评判者"从人换成了"原则 + AI 自己",这跟法律体系里"立法"和"司法"分权的设计在结构上同构。</p>

<blockquote>
<span class="label">💡 生活类比</span>
想象你开了家奶茶店,以前的做法是:老板(人)每天抽查 50 杯奶茶,说"这杯不行、那杯 OK"。CAI 的做法是:先写一份《奶茶质量手册》("珍珠必须 Q 弹、茶底不能隔夜、封口不能漏"),然后让店员自己对照手册自查,老板只偶尔抽查。这是<strong>用规则代替人评</strong>——效率高,但规则写得不清楚就会出问题。
</blockquote>

<h2 id="vs-rlhf">二、CAI vs RLHF:关键差异不是"更安全"</h2>

<p>很多文章把 CAI 描述为"更安全的 RLHF"——这是误读,会让初学者以为 CAI 只是 RLHF 的"补丁"。<strong>真正的差异是权力结构</strong>:</p>

<p><strong>RLHF(Reinforcement Learning from Human Feedback):</strong></p>
<ul>
  <li><strong>评判者</strong>:人类标注员</li>
  <li><strong>评判尺度</strong>:标注员的个人品味 + 内部 rubric(但 rubric 通常不公开)</li>
  <li><strong>成本</strong>:每个回答都需要人评,贵且慢</li>
  <li><strong>可解释性</strong>:差——"这个回答为什么不好"只能问标注员</li>
  <li><strong>可规模性</strong>:差——每扩展一个新领域,需要重新培训标注员</li>
</ul>

<p><strong>CAI:</strong></p>
<ul>
  <li><strong>评判者</strong>:AI 自己(对照 Constitution)</li>
  <li><strong>评判尺度</strong>:Constitution 里的原则(公开、人可读)</li>
  <li><strong>成本</strong>:边际成本几乎为 0(写一次 Constitution,所有回答都能 review)</li>
  <li><strong>可解释性</strong>:强——每条修改都可以引用具体原则</li>
  <li><strong>可规模性</strong>:强——加新领域,只需追加原则,不用重新培训人</li>
</ul>

<p>RLHF 像"老板拍脑袋",CAI 像"先写规则,员工按规则自查"。两者<strong>不是替代关系</strong>,实际生产中通常结合用:CAI 起草规则 + 人类标注员做"原则质量"的最终把关(相当于"修宪会议")。</p>

<h2 id="how-it-works">三、CAI 怎么工作?(两阶段)</h2>

<p>CAI 训练分两个阶段,先后顺序不能错:</p>

<p><strong>阶段 1 · 监督学习(SL-CAI):</strong></p>
<ol>
  <li>模型先生成一个回答(可能有害、可能不有害)</li>
  <li>模型自己对照 Constitution,问:"这个回答违反了哪条原则?"</li>
  <li>模型<strong>批评自己的回答</strong>("我违反原则 X,因为…")</li>
  <li>模型<strong>改写</strong>,产出新回答</li>
  <li>用"批评 + 改写"作为监督信号,训练模型</li>
</ol>

<p><strong>阶段 2 · 强化学习(RLAIF, RL from AI Feedback):</strong></p>
<ol>
  <li>给模型一个问题,生成两个回答 A 和 B</li>
  <li>让模型对照 Constitution,问:"A 和 B 哪个更好?为什么?"</li>
  <li>用"哪个更好"作为奖励信号,做强化学习</li>
</ol>

<blockquote>
<span class="label">⚖️ 律师视角</span>
这个两阶段跟法律训练很像:阶段 1 像法学院做案例分析(自己写、自己批改),阶段 2 像律师事务所的 peer review(两个律师比稿,选更好的)。CAI 把"peer review"的对象从人换成了 AI,效率大幅提升。
</blockquote>

<h2 id="tradeoff">四、关键 trade-off:可解释性 ↑ 但长尾覆盖率 ↓</h2>

<p>CAI 不是银弹,有两个核心 trade-off:</p>

<p><strong>Trade-off 1:可解释性 ↑ vs 长尾 case 覆盖率 ↓</strong></p>
<p>Constitution 是几条<strong>通用原则</strong>,不可能穷举所有场景。原则越抽象("回答要公平"),可解释性越强(用户能理解),但 AI 遇到长尾 case 时越难判断("这个回答在当前上下文里公不公平?"靠通用原则推不出)。</p>
<p>类比法律:宪法越抽象("公民有言论自由"),解释空间大但容易争议;越具体("禁止在图书馆大声喧哗"),边界清晰但覆盖面窄。</p>

<p><strong>Trade-off 2:原则越抽象 → "空洞道歉"循环</strong></p>
<p>如果 Constitution 写得太抽象(比如只有"要无害"一条),AI 在遇到边界 case 时会陷入"<strong>我作为 AI 不应该…</strong>"的敷衍循环——它会用空洞的道歉代替具体改进。这是个真实问题,Anthropic 自己在论文里都承认过。</p>
<p>类比法律:如果法条只写"法官应公正",不写"什么算公正",法官在疑难案件中容易用"基于内心确信"等空话敷衍。</p>

<p><strong>Trade-off 3:原则质量决定上限</strong></p>
<p>Constitution 写得好,CAI 才有效;Constitution 写得烂,AI 就会照着烂原则 review 烂回答。这是<strong>rubbish in, rubbish out</strong> 的典型场景。所以 Anthropic 的 Constitution 是经过<strong>多轮迭代 + 红队测试</strong>写出来的,不是一个人拍脑袋。</p>

<h2 id="lawyer-view">五、律师怎么看 CAI?(对实务的 3 个启示)</h2>

<p>作为 IP 律师,你可能会从这几个角度理解 CAI:</p>

<p><strong>1. CAI 是"机器可读的法律"</strong></p>
<p>法律条文本身是"原则+判例"的结构,跟 Constitution 的设计哲学同构。如果未来 AI 法律咨询产品要做严肃应用,CAI 是绕不开的——它回答的每一条都能追溯到具体原则,符合"可解释性"的执业要求。</p>

<p><strong>2. 客户合规审查可以借鉴 CAI 流程</strong></p>
<p>CAI 的"批评 + 改写"两阶段,在合同审查里其实就是律师做的工作:先看合同条款,对照法律/合同范本/客户内部规则,指出问题,然后改写。如果你做的事务所有大量"标准化合同审查",可以用类似 CAI 的流程把它自动化:</p>
<ul>
  <li><strong>阶段 1(自动化)</strong>:用规则引擎 + 模板库做初筛,标出可疑条款</li>
  <li><strong>阶段 2(人类)</strong>:律师对可疑条款做"peer review",最终决定改不改</li>
</ul>

<p><strong>3. AI 输出的法律责任分配</strong></p>
<p>如果 CAI 让 AI 自己 review 自己,但 AI 漏掉了某个重要问题(比如没发现合同里的"对赌条款"违反客户内部规则),那这个责任算谁的?AI 厂商?客户?规则制定者?这是 CAI 落地到法律场景必须回答的问题,目前没有定论。Anthropic 的 Constitution 公开,至少让"原则写得不好"这口锅可以分清楚——但"AI 漏判"这口锅还是 AI 厂商背。</p>

<blockquote>
<span class="label">📌 给你的实操建议</span>
下次你审合同时,如果发现 AI 初筛漏了某个"对客户很重要"的问题,可以在跟客户汇报时明确说:"这个 AI 系统在'对赌条款'这种条款上漏检率较高,我们建议客户在合同提交 AI 审查后,再让律师手动复核一下"——这既是诚实告知,也是责任分配的明确化。
</blockquote>

<h2 id="key-takeaways">六、核心要点(5 条 takeaway)</h2>

<ol>
  <li><strong>CAI 的核心不是"更安全的 RLHF",而是"用规则代替人评"</strong>——可解释性和可规模性的胜利,不是"安全"本身。</li>
  <li><strong>CAI 训练分两阶段:监督学习(SL-CAI) + 强化学习(RLAIF)</strong>——前者让 AI 学"怎么改写",后者让 AI 学"怎么比较"。</li>
  <li><strong>Constitution 写得好,CAI 才有效</strong>——rubbish in, rubbish out。原则要具体、有边界、可执行,不能太空洞。</li>
  <li><strong>抽象原则 → 空洞道歉循环</strong>——这是 CAI 实际落地最常见的失败模式,Anthropic 自己都承认过。</li>
  <li><strong>CAI 在法律场景有特殊价值</strong>——可解释性是律师执业的硬要求,CAI 的"每条结论都引用原则"正好满足这一点。</li>
</ol>

<p>下一章我们会讲:法律推理和 AI 的边界——AI 擅长什么、不擅长什么、为什么"看似对、其实错"是 AI 在法律场景最危险的失败模式。</p>
        `
      },
      questions: [
        {
          id: `q-cai-1`,
          type: `boolean`,
          difficulty: 1,
          stem: `Constitutional AI(CAI)的核心是"更安全的 RLHF"。`,
          options: [`正确`, `错误`],
          answer: [`错误`],
          explanation: `CAI 跟 RLHF 的关键差异不在"更安全",而在"用机器可读的'宪法'作为评判尺度"——RLHF 是"人评哪个好",CAI 是"模型按宪法自我评判"。`,
          analogy: `把 RLHF 想象成"老板拍脑袋说这个方案好",CAI 是"先写本员工手册,员工照着手册自己 review 自己"——前者靠个人品味,后者靠规则。`,
          tags: [`CAI`, `RLHF`, `基础概念`]
        },
        {
          id: `q-cai-2`,
          type: `single`,
          difficulty: 2,
          stem: `CAI 的"Constitution"(宪法)主要起什么作用?`,
          options: [
            `A. 直接控制模型的最终输出`,
            `B. 作为 AI 自我评判的尺度`,
            `C. 替代训练数据`,
            `D. 提升模型推理速度`
          ],
          answer: [`B`],
          explanation: `Constitution 不直接控制输出,而是给模型一个"评判自己的尺子"——模型生成回答后,会用 Constitution 中的原则来评判这个回答、然后改写。`,
          analogy: `就像法院的"宪法"——法官判案时要援引,但宪法不会直接告诉你"这个案子怎么判",它给你的是判案的原则。`,
          tags: [`CAI`, `Constitution`, `机制`]
        },
        {
          id: `q-cai-3`,
          type: `multiple`,
          difficulty: 3,
          stem: `关于 CAI 的 trade-off,以下哪些说法正确?(多选)`,
          options: [
            `A. 可解释性 ↑ 但长尾 case 的覆盖率 ↓`,
            `B. Constitution 越抽象,模型越容易陷入"空洞道歉"循环`,
            `C. CAI 完全消除了对人类反馈的依赖`,
            `D. Constitution 越具体,模型输出越稳定`
          ],
          answer: [`A`, `B`, `D`],
          explanation: `A 正确——原则抽象了,可解释性强但难覆盖长尾;B 正确——抽象原则下模型会用"我作为 AI 不应该…"敷衍;**C 错误**——CAI 的"种子原则"仍需人类编写,本质上是把反馈"前置"到 Constitution 阶段。`,
          analogy: `想成法律:宪法越抽象("公平正义"),解释空间大但容易滥竽充数;越具体("禁止酒驾"),边界清晰但覆盖窄。完全不要立法者?那叫"无政府主义",不可行。`,
          tags: [`CAI`, `Trade-off`, `批判性`]
        },
        {
          id: `q-cai-4`,
          type: `single`,
          difficulty: 1,
          stem: `CAI 训练的两个阶段,先后顺序是?`,
          options: [
            `A. 监督学习 → 强化学习`,
            `B. 监督学习 → RLAIF(AI 反馈的强化学习)`,
            `C. RLAIF → 监督学习`,
            `D. 直接 RLAIF,无监督阶段`
          ],
          answer: [`B`],
          explanation: `CAI 训练分两步:先用 Constitution 让 AI 自我评判并改写(监督学习),再用 RLAIF(Reinforcement Learning from AI Feedback)做强化。`,
          analogy: `像写作文——先打草稿自己改(监督),再让老师按评分标准给反馈继续打磨(强化)。`,
          tags: [`CAI`, `训练流程`]
        },
        {
          id: `q-cai-5`,
          type: `boolean`,
          difficulty: 2,
          stem: `Constitutional AI 的"Constitution"是公开的,任何人都可以查阅。`,
          options: [`正确`, `错误`],
          answer: [`正确`],
          explanation: `Anthropic 公开了 Constitution 的完整内容——这是 CAI 区别于"黑箱对齐"的关键特征。公开带来可审计性,也让外部研究者能识别盲点。`,
          analogy: `像公开法律法规——你不能说"我有个内部规定所以合法",必须拿出明文条款让人能查。`,
          tags: [`CAI`, `透明度`, `治理`]
        }
      ]
    },
    {
      id: `ch-boundary`,
      title: `第 2 章 · 法律推理与 AI 的边界`,
      summary: `AI 擅长"模式匹配"和"概率生成",但法律推理需要"涵摄"(把事实归入法律规范)和"价值判断"。这一章讲清楚:AI 在哪些法律任务上已经能做得很好,在哪些地方会"看似对、其实错"。`,
      masteryScore: 0,
      status: `new`,
      scheduledNext: null,
      lesson: {
        readTimeMin: 9,
        anchors: [
          { id: `what-ai-good`,     label: `1. AI 擅长什么` },
          { id: `what-ai-bad`,      label: `2. AI 不擅长什么` },
          { id: `hallucination`,    label: `3. 幻觉:最危险的失败` },
          { id: `case-study`,       label: `4. 真实案例:AI 审合同漏了什么` },
          { id: `lawyer-checklist`, label: `5. 律师的 4 步核验清单` },
          { id: `key-takeaways`,    label: `6. 核心要点` }
        ],
        body: `
<h2 id="what-ai-good">一、AI 擅长什么?(5 类法律任务)</h2>

<p>先说好消息——AI 在以下 5 类法律任务上已经达到"<strong>律师助理水平</strong>",可以显著提升效率:</p>

<ol>
  <li><strong>法律检索</strong>:从几十万判例里找相关案例、按时间排序、按法条聚合——AI 几秒完成,律师人工要几小时</li>
  <li><strong>合同条款初筛</strong>:扫描 30 页合同、标出可疑条款(违反强制性规定、条款前后矛盾、关键条款缺失)——AI 覆盖率 80%</li>
  <li><strong>法律研究摘要</strong>:把 50 页判决书总结成 500 字要点、按争议焦点分类——AI 准确度 90%+</li>
  <li><strong>合同范本起草</strong>:基于模板生成初稿,律师修改 10-20%即可交付——AI 提效 50%+</li>
  <li><strong>法规更新监控</strong>:跟踪法条/司法解释的发布、生效、修订,自动推送给相关律师——AI 7×24 不累</li>
</ol>

<p>这 5 类任务的共同点是:<strong>"模式匹配"类任务</strong>——输入格式相对固定、答案有"客观对错"的影子、不需要太多"价值判断"。AI 在这类任务上已经能做到"相当好"。</p>

<blockquote>
<span class="label">💡 生活类比</span>
AI 像个<strong>记忆力超强的实习生</strong>——查资料、起草初稿、做摘要都很快,但让他替法官判案?他要为这个决定担责吗?他懂"这家人被坑了还赔笑"那种社会感受吗?他不知道。
</blockquote>

<h2 id="what-ai-bad">二、AI 不擅长什么?(3 类法律任务)</h2>

<p>坏消息是,法律工作的核心恰恰是 AI 不擅长的——以下是 3 类 AI 至今无法替代的任务:</p>

<ol>
  <li><strong>涵摄(Subsumtion)</strong>:把具体案件事实"装进"抽象法律规范。这是法律推理的核心动作,需要把事实"翻译"成规范语言,涉及判断、剪裁、归类——AI 容易做"形式对、实质错"</li>
  <li><strong>价值判断</strong>:判断"是否构成合理注意义务""是否违反公序良俗""是否显著不公平"——这些开放性评价概念需要个案权衡、社会伦理、法官个人经验,AI 只能模仿话术,不能真懂</li>
  <li><strong>谈判与说服</strong>:跟对方律师博弈、读懂对方底线、在僵局时找到双赢方案——这些需要临场反应、人情世故、战略思考,AI 目前只能辅助</li>
</ol>

<p>这 3 类任务的共同点是:<strong>"判断类"任务</strong>——没有标准答案、需要权衡、需要担责。AI 在这类任务上能"输出像样的文字",但不能"做对的事"。</p>

<blockquote>
<span class="label">⚖️ 律师视角</span>
作为 IP 律师,你的工作大概 30-40% 是"模式匹配"(检索、初筛、起草),60-70% 是"判断"(策略、谈判、客户沟通)。AI 能替你做前者,但后者才是你收费的理由。**你不会被 AI 替代,但你不用 AI 的同行会替代你**——会用 AI 的律师,等于你的产能是同行的 2-3 倍。
</blockquote>

<h2 id="hallucination">三、AI 幻觉:法律场景最危险的失败模式</h2>

<p>AI 幻觉(Hallucination)指:<strong>模型生成的内容看起来合理、其实没有真实依据</strong>。在法律场景里,幻觉是真实风险——AI 可能编造一个不存在的判例或法条,律师引用就出大事。</p>

<p><strong>AI 幻觉的 3 个典型场景:</strong></p>

<ol>
  <li><strong>虚构判例</strong>:"根据(2019)最高法民申 5678 号判决…",你一查根本没有这个案号</li>
  <li><strong>张冠李戴</strong>:把 A 案的判决理由套到 B 案上,事实部分对得上,但"为什么这么判"的逻辑是 AI 编的</li>
  <li><strong>过期法规</strong>:引用已经废止的法条,或漏掉最近的修订——AI 训练数据有截止日期,截止后的事它不知道</li>
</ol>

<p><strong>为什么法律场景特别危险?</strong></p>
<p>因为法律结论讲究<strong>"可追溯"</strong>——每一条结论都要能指到具体的法条、判例、事实。AI 幻觉的"看起来合理"特性,正好击中了律师的软肋:人容易因为"它说得通"就信了。OpenAI 自己的研究显示,律师使用 GPT-4 时,幻觉率约 3-5%——听起来不高,但一份合同审查 50 处,可能有 1-2 处是幻觉,这就是<strong>客户风险</strong>。</p>

<blockquote>
<span class="label">📌 真实案例</span>
2023 年美国纽约一名律师用 ChatGPT 准备法庭文件,引用了 6 个判例——全部是 AI 编造的。法官发现后,这两名律师被处罚:每人罚款 $5,000,并被要求向被错误引用的真实法官写道歉信。**这不是 AI 厂商的锅,是用 AI 的律师的锅**——执业规范要求律师独立验证每一条引用。
</blockquote>

<h2 id="case-study">四、真实案例拆解:AI 审合同漏了什么</h2>

<p>讲个我(作者)亲眼见过的案例,看你能不能识别 AI 漏了什么:</p>

<p><strong>场景:</strong>一份 50 页的技术开发合同,客户让 AI 初筛"对客户有没有风险"。AI 输出 23 条风险提示,客户拿着去跟对方谈。</p>

<p><strong>AI 标出的(部分):</strong></p>
<ul>
  <li>"知识产权归属不明确"——确实有问题</li>
  <li>"违约金条款过高"——确实</li>
  <li>"付款周期偏长"——确实</li>
  <li>...共 23 条</li>
</ul>

<p><strong>AI 没标出,但律师手工审才发现的:</strong></p>
<ol>
  <li><strong>"不可抗力"条款把"政策变化"明确排除</strong>——这意味着如果客户是因为政策原因无法履约(比如新规要求产品下架),也不构成免责。这对客户致命,AI 没识别</li>
  <li><strong>管辖法院是对方所在地</strong>——这意味着客户起诉要去外地,成本极高。AI 只标了"管辖条款",没标"为什么这条对客户特别不利"</li>
  <li><strong>验收条款用"客户满意"作为唯一标准</strong>——这是经典的"软验收陷阱",客户永远有理由说不满意,等于验收权完全在对方。AI 完全没识别</li>
</ol>

<p><strong>为什么 AI 漏了?</strong></p>
<ul>
  <li>第 1 条:需要理解"<strong>政策风险</strong>"在客户业务里的具体含义——AI 不知道客户的业务场景</li>
  <li>第 2 条:需要理解"<strong>诉讼成本</strong>"对客户的实际负担——AI 只看条款字面,不看"对谁更有利"</li>
  <li>第 3 条:需要识别<strong>"软验收"</strong>这个反模式——AI 训练数据里有这个词,但没把它跟"对客户有利/不利"关联起来</li>
</ul>

<p><strong>教训:</strong>AI 在"模式匹配"类风险上很准,在"<strong>语境判断</strong>类风险上会漏。律师的价值不是找出所有风险,而是找出<strong>对客户最关键的那 3-5 条</strong>。</p>

<h2 id="lawyer-checklist">五、律师的 4 步核验清单</h2>

<p>每次你(或你的助理)用 AI 出法律意见,按这 4 步过一遍:</p>

<ol>
  <li><strong>查法条</strong>:AI 引用的每一条法条,在"北大法宝"或"威科先行"独立检索,确认存在 + 现行有效 + 内容一致</li>
  <li><strong>查判例</strong>:AI 引用的每个案号,在"裁判文书网"或"威科先行"独立检索,确认存在 + 案由匹配</li>
  <li><strong>查时效</strong>:法条是否在引用时点有效?有没有被新法替代?有没有"但书"/"除外"条款被 AI 漏掉?</li>
  <li><strong>查语境</strong>:这条意见对<strong>我这个具体客户</strong>意味着什么?AI 给的是"通用答案",你需要的是"对客户的针对性意见"</li>
</ol>

<p>这 4 步看起来麻烦,但熟练后每份意见书 5-10 分钟就能过完,比不验证导致返工省 10 倍时间。</p>

<blockquote>
<span class="label">⚖️ 律师视角</span>
执业规范对律师的"独立判断"有硬要求——你不能把 AI 的意见直接交给客户,必须独立核验。这不是"对 AI 不信任",是"执业责任"——客户付钱给你,是付你的专业判断,不是付 AI 的概率生成。
</blockquote>

<h2 id="key-takeaways">六、核心要点(5 条 takeaway)</h2>

<ol>
  <li><strong>AI 擅长"模式匹配"类法律任务</strong>(检索、初筛、起草、摘要),<strong>不擅长"判断"类任务</strong>(涵摄、价值判断、谈判)</li>
  <li><strong>AI 幻觉是法律场景的真实风险</strong>——3-5% 的幻觉率,放在 50 处引用里就是 1-2 处致命错误</li>
  <li><strong>AI 漏的不是"风险",而是"对客户最关键的风险"</strong>——它找出 23 条泛泛的风险,漏掉 3 条致命的</li>
  <li><strong>"AI 审过的还要律师再审"不是浪费,是执业责任</strong>——独立验证 4 步清单(法条/判例/时效/语境)</li>
  <li><strong>你不会被 AI 替代,但你不用 AI 的同行会替代你</strong>——用 AI 提效 50%,用 AI 多服务 1.5 倍客户,等于收入翻倍</li>
</ol>

<p>下一章我们讲具体操作:律师使用 AI 的实务边界——什么场景用、什么场景不用、AI 输出怎么落到 Word 文档、怎么给客户交代。</p>
        `
      },
      questions: [
        {
          id: `q-bd-1`,
          type: `single`,
          difficulty: 1,
          stem: `法律"涵摄"(Subsumtion)指什么?`,
          options: [
            `A. 引用判例`,
            `B. 把案件事实归入法律规范`,
            `C. 解释法条字面意思`,
            `D. 评估证据真实性`
          ],
          answer: [`B`],
          explanation: `涵摄是法律推理的核心动作:把具体案件事实"装进"抽象法律规范的过程。比如"张某在公开场合辱骂李某"这个事实,被归入《民法典》第 1024 条"侮辱他人"——这就是涵摄。`,
          analogy: `像垃圾分类——垃圾是事实,垃圾桶是法律规范,你做的事就是把"鱼骨头"扔进"其他垃圾"那个桶。`,
          tags: [`法律推理`, `涵摄`, `基础`]
        },
        {
          id: `q-bd-2`,
          type: `multiple`,
          difficulty: 3,
          stem: `以下哪些任务,大语言模型已经能做得"相当好"?(多选)`,
          options: [
            `A. 检索相关法条和判例`,
            `B. 起草合同的常规条款`,
            `C. 替代法官做价值判断`,
            `D. 总结判决书要点`
          ],
          answer: [`A`, `B`, `D`],
          explanation: `A、B、D 都是"模式匹配"类任务——LLM 已经在这些场景达到律师助理水平。**C 错误**——价值判断(如"是否构成合理注意义务")涉及个案权衡、社会伦理、法官个人经验,目前 AI 只能辅助、不能替代。`,
          analogy: `LLM 像一个记忆力超强的实习生——查资料、起草初稿、做摘要都很快,但让他替法官判案?他要为这个决定担责吗?`,
          tags: [`AI 能力边界`, `价值判断`]
        },
        {
          id: `q-bd-3`,
          type: `boolean`,
          difficulty: 2,
          stem: `当 AI 在法律检索中给出"看似正确、其实没找到"的答案时,这叫"幻觉"(Hallucination)。`,
          options: [`正确`, `错误`],
          answer: [`正确`],
          explanation: `AI 幻觉 = 模型生成的内容看起来合理、其实没有真实依据。在法律场景里特别危险——它可能编造一个不存在的判例或法条,律师引用就出大事。`,
          analogy: `像助理信誓旦旦说"我查到 2020 年最高法第 38 号判例说…",你一查根本没有这个案号——这就是幻觉。`,
          tags: [`AI 幻觉`, `风险`]
        },
        {
          id: `q-bd-4`,
          type: `single`,
          difficulty: 2,
          stem: `"目的解释"(teleological interpretation)在 AI 法律推理中的最大难题是?`,
          options: [
            `A. AI 算力不够`,
            `B. AI 难以理解立法目的背后的社会价值`,
            `C. AI 检索法条慢`,
            `D. AI 不能生成中文`
          ],
          answer: [`B`],
          explanation: `目的解释要求理解"立法者为什么这样规定"——这需要把握社会背景、利益权衡、历史脉络。AI 可以模仿这种推理的话术,但难以真正"理解"价值。`,
          analogy: `AI 能背"立法目的是保护消费者",但它不知道什么叫"消费者被坑了还很无奈"那种社会感受——所以它的"目的解释"是表演,不是真懂。`,
          tags: [`法律解释`, `目的解释`, `AI 局限`]
        },
        {
          id: `q-bd-5`,
          type: `boolean`,
          difficulty: 1,
          stem: `在律师实务中,使用 AI 出具的法律意见,律师本人仍然承担最终责任。`,
          options: [`正确`, `错误`],
          answer: [`正确`],
          explanation: `AI 是工具,不是责任主体。律师把 AI 出的意见交给客户,如果出错了,担责的是签字的律师,不是 AI 厂商。`,
          analogy: `计算器算错数,责任在用计算器的人,不在计算器厂商。`,
          tags: [`责任归属`, `律师实务`]
        }
      ]
    },
    {
      id: `ch-practice`,
      title: `第 3 章 · 律师使用 AI 的实务边界`,
      summary: `本章是实操指南:什么场景下用 AI 真正能提速,什么场景用 AI 反而更慢,以及"如何让 AI 输出落到 Word 文档"这条链路上的工程化要点。`,
      masteryScore: 0,
      status: `new`,
      scheduledNext: null,
      lesson: {
        readTimeMin: 7,
        anchors: [
          { id: `when-to-use`,    label: `1. 什么时候用 AI` },
          { id: `when-not-to`,    label: `2. 什么时候不用` },
          { id: `word-pipeline`,  label: `3. AI → Word 链路` },
          { id: `restraint`,      label: `4. 克制原则` },
          { id: `client-comms`,   label: `5. 怎么跟客户交代` },
          { id: `key-takeaways`,  label: `6. 核心要点` }
        ],
        body: `
<h2 id="when-to-use">一、什么时候用 AI?5 个"用了能快 2 倍"的场景</h2>

<p>不是所有工作都适合用 AI,以下 5 个场景用了<strong>能快 2 倍以上</strong>:</p>

<ol>
  <li><strong>30+ 页合同的风险点初筛</strong>
    <p>传统做法:律师花 2-3 小时通读合同、列出风险清单。用 AI:5 分钟出初版、律师复核 + 补充 30 分钟。提效 3-4 倍。</p>
  </li>
  <li><strong>批量找判例</strong>
    <p>比如"近 3 年深圳知识产权法庭的所有'反向混淆'判例"——传统做法:威科先行/北大法宝逐条筛选,1-2 小时。用 AI:输入 query、输出表格 + 关键摘要,5-10 分钟。提效 10 倍。</p>
  <li><strong>法律研究时批量查法规更新</strong>
    <p>"2025 年新出的所有与 AI 相关的法规"——AI 自动跟踪,不用律师每天刷司法部网站。</p>
  </li>
  <li><strong>合同范本起草</strong>
    <p>基于历史版本 + 客户偏好,生成合同初稿。律师从"从零开始写"变成"审 + 改",提效 5-10 倍。</p>
  </li>
  <li><strong>客户邮件 / 律师函的初稿</strong>
    <p>AI 起草语气得体、措辞严谨的初稿,律师改 10-20%。提效 3-5 倍,质量还不差。</p>
</ol>

<p>这 5 个场景的共同点是:<strong>重复性高、模板化、容错率高</strong>。错了改改就行,不是"一错就输"的场景。</p>

<h2 id="when-not-to">二、什么时候不用 AI?4 个"用了反而更慢"的场景</h2>

<p>以下 4 个场景用了 AI <strong>反而更慢</strong>,因为你要花更多时间"修正"AI 的输出:</p>

<ol>
  <li><strong>高度敏感的谈判策略</strong>
    <p>AI 不知道对方律师的脾气、客户的核心利益底线、双方的非正式承诺——这些是"判断 + 关系",AI 只能给"标准答案",给不出"对你最优的答案"。用 AI 反而会让你陷入"听 AI 的还是听自己直觉的"纠结。</p>
  </li>
  <li><strong>罕见 / 前沿法律问题</strong>
    <p>比如"AI 训练数据的版权归属"这种 2024-2026 才出现的新问题——AI 训练数据有截止日期,新案例新观点它不知道。用 AI 反而会让你引用过时的判例,误导客户。</p>
  </li>
  <li><strong>需要大量客户专属信息的法律意见</strong>
    <p>"我们公司这个并购案,需要考虑 X 客户、Y 供应商、Z 银行的关系"——AI 不知道这些专属性信息,给的会是"通用答案",你改它比重新写还累。</p>
  </li>
  <li><strong>情感性场景</strong>
    <p>比如"客户刚刚败诉,我需要电话告知"——AI 写的电话脚本会显得冷漠、机械,反而让客户觉得律师不上心。这种事必须人写、人说。</p>
  </li>
</ol>

<blockquote>
<span class="label">⚖️ 律师视角</span>
用 AI 的"反直觉"原则:<strong>AI 越像能干的场景(比如能写漂亮文书的场景),越要警惕</strong>。因为文书写得好 ≠ 写得对——AI 会用漂亮的话术掩盖内容的错误。**律师的判断永远比 AI 的文采重要**。
</blockquote>

<h2 id="word-pipeline">三、AI 输出怎么落到 Word 文档?</h2>

<p>你日常审合同,最后交付物是 Word 文档(带修订 + 批注 + 审查意见书)。AI 怎么嵌入这条链路?分 3 步:</p>

<p><strong>步骤 1:AI 出"修改计划"而不是"修改后文档"</strong></p>
<p>让 AI 输出一个结构化的修改计划(每条修改:位置 / 原文 / 改后 / 原因 / 法律依据),而不是直接给改好的 Word。原因:AI 直接改的 Word 通常"看起来对、其实改错",让律师在计划层面审,比在文档层面审更高效。</p>

<p><strong>步骤 2:工程师脚本把计划落到 Word</strong></p>
<p>用 Python 脚本(或其他工具)读修改计划、用 OOXML 协议直接写"修订"(w:ins / w:del)和"批注"(comments.xml)节点到 Word 文档。这是 Word 原生的批注 / 修订,不是"另存为新文件 + 画红线"那种伪原生方案——Word 审阅视图、批注框、时间戳都正确。</p>

<p><strong>步骤 3:律师在 Word 里复核、决定保留 / 拒绝</strong></p>
<p>所有 AI 写的修订,都会在 Word 审阅视图里显示"作者:AI 助手"。律师逐条看,对的就"接受修订",不对的就"拒绝修订",批注同理(可以"删除批注"或"解决批注")。这是 AI 协作的最终关卡——<strong>律师签字前,所有 AI 输出都要过这一关</strong>。</p>

<blockquote>
<span class="label">📌 工具提示</span>
这条链路用工具实现后,典型场景的工作量:30 页合同审查从"<strong>律师 2-3 小时</strong>"变成"<strong>AI 5 分钟 + 律师 30 分钟复核</strong>"——<strong>总时间 35 分钟,提效 4 倍</strong>。这就是 AI 在律所"实用化"的真正价值。
</blockquote>

<h2 id="restraint">四、克制原则:为什么"AI 改得越多越糟"</h2>

<p>你可能会想:"AI 改得越多,合同越完美啊"——这是反直觉的。**过度修改反而让律师的工作流崩溃**。</p>

<p>为什么?想象一下:AI 出一份合同审查,标了 200 条"风险"——如果全部直接修订到 Word,客户打开看到满屏红,会想"这合同是不是写得很差?要不要换律师?"。</p>

<p>更糟的是:这 200 条里,可能 180 条是"低价值"修改(术语统一、表述优化),只有 20 条是"高价值"风险(对客户真正致命)。**满屏飘红让客户看不出哪些是关键**。</p>

<p><strong>克制原则 5 层框架:</strong></p>

<ol>
  <li><strong>态度层</strong>:克制 ≠ 不改文。即使"克制"口径,确定性问题仍可直接修订。</li>
  <li><strong>分流层</strong>:风险按"replace / comment / report-only"三段分流——高确定性 → 直接改;待补 / 谈判 → 批注;程序优化 → 仅写入意见书</li>
  <li><strong>落痕层</strong>:碎片修订自动合并——避免"单字级碎改"导致满屏飘红</li>
  <li><strong>边界层</strong>:留空项 / 事实待补 / 谈判项 → 默认只批注,不代填</li>
  <li><strong>署名层</strong>:审查人 + 客户 + IM 渠道本地配置固定,避免身份误用</li>
</ol>

<p>这 5 层原则听起来复杂,核心就一句:<strong>"AI 给建议,人做决策"</strong>。AI 的价值是把"高确定性的关键改掉",剩下"对客户重要但需要判断的"留给律师。</p>

<blockquote>
<span class="label">⚖️ 律师视角</span>
作为律所合伙人/资深律师,你最该担心的是:<strong>AI 把客户的判断空间填满了,客户不再需要律师</strong>。克制原则本质是"<strong>保护律师的角色</strong>"——AI 永远做"打下手"的工作,核心判断永远留给人。这既符合执业规范,也符合律所的商业模式。
</blockquote>

<h2 id="client-comms">五、怎么跟客户交代"我用了 AI"?</h2>

<p>客户付你律师费,不是付 GPT 的 API 费——你怎么跟客户说"我用了 AI"是个真问题。3 个原则:</p>

<ol>
  <li><strong>不主动撒谎</strong>:客户问"你们用 AI 吗",不要否认。但也不需要主动宣传"我们用 AI"——客户买的是结果,不是工具。</li>
  <li><strong>明确责任分配</strong>:跟客户说"我们用 AI 加速初筛,但所有结论都经律师独立验证、最终意见书由签字律师担责"。</li>
  <li><strong>突出"律师 + AI"的价值</strong>:跟客户强调"AI 让我们的初筛从 2 小时变成 5 分钟,律师的时间用在关键判断上——这对您更有利"。</li>
</ol>

<p><strong>不建议的措辞:</strong></p>
<ul>
  <li>❌ "我们用 ChatGPT 审的合同"——客户会怀疑你偷懒</li>
  <li>❌ "我们不用 AI"——在 2026 年说这话,客户会觉得你落后</li>
  <li>❌ "AI 出了一份完美的审查报告"——AI 不完美,这话你说了担责</li>
</ul>

<p><strong>建议的措辞:</strong></p>
<ul>
  <li>✅ "我们用 AI 工具加速初步扫描,所有法律意见由资深律师独立判断后出具"</li>
  <li>✅ "我们用专业 AI 工具 + 律师复核双保险,确保效率和准确性"</li>
</ul>

<h2 id="key-takeaways">六、核心要点(5 条 takeaway)</h2>

<ol>
  <li><strong>AI 适合"重复性高、模板化、容错率高"的任务</strong>——5 类场景,提效 2-10 倍</li>
  <li><strong>AI 不适合"判断 + 关系 + 敏感"的场景</strong>——4 类场景,用了反而更慢</li>
  <li><strong>AI 输出落到 Word 走 3 步:计划 → 脚本落痕 → 律师复核</strong>——不要让 AI 直接改文档</li>
  <li><strong>克制原则:AI 改得越多越糟</strong>——只改"高确定性的关键",其它留给人判断</li>
  <li><strong>跟客户说"我们用 AI 工具 + 律师独立判断"</strong>——不撒谎、不主动宣传、强调"双保险"</li>
</ol>

<p>本系列 3 章到这里结束。你学完应该有这些能力:<br>
- 看一份 AI 法律工具的产品介绍,能识别它在卖什么、避什么坑<br>
- 用 AI 工具审合同、做法律研究时,知道哪些结果可信、哪些必须独立验证<br>
- 给客户解释"我们用 AI"时,有专业且得体的措辞<br>
- 对律所内部的 AI 工具选型,有清晰的判断标准</p>
        `
      },
      questions: [
        {
          id: `q-pr-1`,
          type: `multiple`,
          difficulty: 2,
          stem: `以下哪些场景,使用 AI 工具能显著提升效率?(多选)`,
          options: [
            `A. 30 页合同的风险点初筛`,
            `B. 替代律师当庭辩论`,
            `C. 法律研究时批量查找判例`,
            `D. 替代客户面谈`
          ],
          answer: [`A`, `C`],
          explanation: `A 正确——合同审查的"初筛"AI 能做 80%;**B 错误**——当庭辩论需要临场反应、价值判断,AI 替代不了;**C 正确**——批量检索是 AI 强项;**D 错误**——客户面谈是建立信任、明确需求,不可替代。`,
          analogy: `AI 适合"体力活"(检索、初筛、起草初稿),不适合"脑力活"(辩论、判断、关系)。`,
          tags: [`AI 应用`, `效率`]
        },
        {
          id: `q-pr-2`,
          type: `single`,
          difficulty: 3,
          stem: `当 AI 给出的法律意见中包含"案例:张三诉李四案(2020)京 01 民终 1234 号",你怎么验证?`,
          options: [
            `A. 直接引用,AI 给的一般没错`,
            `B. 在裁判文书网或威科先行/北大法宝检索该案号`,
            `C. 看 AI 是不是著名厂商`,
            `D. 让客户去查`
          ],
          answer: [`B`],
          explanation: `永远独立验证!AI 幻觉是真实风险——看起来真实的案号可能是编的。裁判文书网、威科先行、北大法宝是律师独立验证的标准渠道。`,
          analogy: `医生开药,你不会因为是主任医师开的就不看说明书——律师引用判例,必须自己查到原文。`,
          tags: [`AI 幻觉`, `独立验证`]
        },
        {
          id: `q-pr-3`,
          type: `boolean`,
          difficulty: 1,
          stem: `Word 文档中的"修订"和"批注"是同一个概念,只是叫法不同。`,
          options: [`正确`, `错误`],
          answer: [`错误`],
          explanation: `修订 = 直接改动原文(可见红/蓝下划线);批注 = 不改原文,只是在旁边加注建议。两者在 Word 里是不同按钮,产生不同效果。`,
          analogy: `批注是"在旁边贴便利贴",修订是"直接在原文划掉重写"——便利贴撕掉原文还在,划掉就真改了。`,
          tags: [`Word 技能`, `修订批注`]
        },
        {
          id: `q-pr-4`,
          type: `single`,
          difficulty: 2,
          stem: `AI 草拟的合同初稿,律师修改时最高效的策略是?`,
          options: [
            `A. 从头重写,不用 AI 的`,
            `B. 只改"必须改"的地方,其它保留`,
            `C. 全改成自己的措辞`,
            `D. 让客户自己改`
          ],
          answer: [`B`],
          explanation: `B 是"克制原则"——AI 改的版本已经覆盖 80% 标准条款,律师只改高确定性、必须改的部分,效率最高。从头重写浪费 AI 的成果。`,
          analogy: `AI 写的初稿像实习生写的——别让他重写,而是"勾红"那些必须改的,其它不动。`,
          tags: [`AI 协作`, `克制原则`]
        },
        {
          id: `q-pr-5`,
          type: `multiple`,
          difficulty: 3,
          stem: `以下哪些"AI 输出律所成果"的做法,在合规上风险高?(多选)`,
          options: [
            `A. AI 自动出合同,律师只签字不审核`,
            `B. 客户机密数据上传到公共 AI 服务训练`,
            `C. AI 出意见书,律师审过再发`,
            `D. AI 出的内容不脱敏直接发客户`
          ],
          answer: [`A`, `B`, `D`],
          explanation: `A 违反执业规范(律师必须独立判断);B 违反保密义务(机密数据可能被训练用);**C 是合规的**——AI 是工具,律师审核后签字;**D 风险高**——未脱敏可能含其他客户/案件信息。`,
          analogy: `A 像医生让 AI 看完片子就开处方,自己不看病历;B 像把病人病历发到公共广告牌;**C 是合规的(AI 看片、医生签字)**;D 像把张三的病历写进李四的报告。`,
          tags: [`合规`, `保密`, `执业风险`]
        }
      ]
    }
  ]
};

export function initMockIfEmpty() {
  if (state.materials.length === 0) {
    state.materials.push(structuredClone(sampleMaterial));
    save();
    console.log(`[mock] injected sample material`);
  }
}

export { sampleMaterial };
