# dsh-direct-human-style

常驻文风约束插件，给 DeepSeek Harness 用。一轮对话开始时把两份契约写进系统提示词：通用直白文风，以及给人读的长文写作规则。另配三个按需调用的工具：一个扫描稿子，一个查腔调清单，一个取长篇写作规则的全文与示例。

An always-on prose contract for DeepSeek Harness: two system-prompt sections applied to every turn — the general style contract and a condensed long-form writing standard — plus `humanize_check` (pattern and rhythm scan), `humanize_rules` (the long-form lists) and `writing_rules` (the full writing standard with ✗/✓ examples), the latter two pulled on demand. Zero runtime dependencies.

## 为什么常驻而不是按需

写作风格约束只有在每轮都生效时才有意义。按需触发的 skill 要用户先说「帮我润色」，模型才想起规则；那时候稿子已经写完、AI 腔已经落地。这个插件在 order 100（persona 之后、工具段落之前）挂 1977 字符的契约：1476 字符的通用文风，加 499 字符的长文写作精简版，默认对所有对话生效。

代价是每轮多花约 1400 tokens。所以四份腔调清单和写作规则的完整版不放进提示词，放工具后面；长文契约只留可执行的禁令，不留教程式的逐条自查。

## 装了什么

**常驻提示词段。** 两块。通用文风：七条原则——结论先行、直接说是什么、该下判断就下、去掉元话语、具体压抽象、句长自然交替、长度跟着信息走；加必删套话表、必拆句式表、英文镜像和例外条款（纯代码、引文、法条、错误日志不动）。长文写作：从 readable-ai-writing 压出十组禁令，管功能词、逗号位置、对举、防御句、命题式连接词、段尾格言、免责句，以及「严谨归定义、冗余不是毛病、规则只用来检查」三条尺度。只约束给人读的说明文，对话与代码不受影响。

**`humanize_check`。** 58 条规则（中文 45、英文 13）分八组：平行否定、元话语、伪严谨、套话收尾、抽象大词、拔高、借权威、中文冗余。输入一段文本，返回命中位置、类别和改法，外加统计指标：破折号密度、加粗占比、列表占比、平均句长、段落长度变异系数。纯文本（Notion、网页抽取）里没有任何 Markdown 标记时，格式类指标会单独标注为不可信。判两轴取重的一轴。词级：严重度按 3/2/1 加权，除以「字数/300」（下限 8，避免长文被稀释成 clean）。结构级：序数骨架、标签冒号开头、短句先行、对称否定这四项按绝对条数给分，不随长度衰减。两轴取最大值判四档：`clean` / `mostly clean` / `some templating`（≥4）/ `heavily templated`（≥9）。命中是线索不是判决书，报告里会注明。

**`humanize_rules`。** 取清单全文，四份：

| part | 内容 |
| --- | --- |
| `direct` | 全局直白风格七条原则与替换示例 |
| `gpt` | GPT 腔调 16 条（英文模型特征与中文对应） |
| `deepseek` | DeepSeek 腔调 20 条（中文模型特征） |
| `checkpoints` | A–F 31 个检查点，改别人稿子时用 |
| `all` | 四份拼接 |

**`writing_rules`。** 长篇说明文的写作标准，24 条编号规则，每条带 ✗/✓ 对照示例，按章节取回：

| part | 内容 |
| --- | --- |
| `intro` | 适用范围（哪些文字受约束） |
| `overview` | 总纲 |
| `sentences` | 一、句子（规则 1–10） |
| `cohesion` | 二、句与句、段与段（11–16） |
| `content` | 三、写什么，不写什么（17–22） |
| `rewrite` | 四、改写已有文稿时（23–24） |
| `all` | 全文，15071 字符 |

这套规则分两层。常驻层是上面那 499 字符的精简契约，管最常犯的几处，跟着系统提示词走，每轮生效。工具层是全文加 24 条规则的 ✗/✓ 示例，写报告、讲稿、论文、技术文档时按章节拉取，改完再拉 `rewrite` 一节对照。

全文也常驻需要显式打开：`writingRules: "full"` 会把整个 15071 字符的文档拼进系统提示词，每轮多付约一万 token。默认不开，原因是上游作者明确不建议进 system prompt，文档里的「交稿前逐项对照」会让每轮对话都背上一次写作任务的自查框架。

## 安装

```bash
dsh plugin --profile desktop add github:pseudonymzjt/dsh-direct-human-style
```

本地开发挂目录：

```bash
dsh plugin --profile desktop add "link:D:\path\to\dsh-direct-human-style"
```

装完重载 profile。插件列表里显示「直白文风 Direct Human Style」。

### Codex 本地插件

公开插件目录不允许包含 lifecycle hooks，所以目录里的一键安装无法复现每轮常驻约束；它最多提供按需使用的写作 skill。GitHub 本地 marketplace 可以分发完整的 Codex 功能，包括审稿 skill、扫描命令和用户级 SessionStart hook。Marketplace 文件位于 `.claude-plugin/marketplace.json`，插件本体位于 `codex-plugin/`。

```bash
codex plugin marketplace add https://github.com/pseudonymzjt/dsh-direct-human-style.git
codex plugin add direct-human-style --marketplace direct-human-style
node ~/.codex/plugins/cache/direct-human-style/direct-human-style/0.2.0/scripts/install-hook.mjs
```

注意Windows环境最后一行需要使用`C:\Users\Username`的绝对路径
之后在 **Settings → Hooks** 审阅并信任 hook。Codex 桌面版和 CLI 可运行这套本地常驻约束；ChatGPT 的公开目录安装不执行本地 SessionStart hook，只能按需使用写作 skill。

`humanize-writing` skill 提供按需审稿流程；稿件扫描、腔调清单与长文规则查询命令也包含在插件里。若从仓库 checkout 后本地安装，可把上面脚本路径替换为 `node codex-plugin/scripts/install-hook.mjs`。

审稿扫描示例：

```bash
cat draft.md | node codex-plugin/scripts/check.mjs --lang=zh
node codex-plugin/scripts/rules.mjs checkpoints
node codex-plugin/scripts/writing.mjs sentences
```

## 配置

`cordis.patch.yml` 里可传：

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 关掉整段注入与工具 |
| `order` | `100` | 提示词段排序 |
| `registerTools` | `true` | 只留提示词、不注册工具 |
| `writingRules` | `compact` | 长文契约的常驻程度：`compact` 精简版、`full` 全文 15k 字符、`off` 不常驻 |
| `extraBanned` | `[]` | 追加到提示词末尾的禁用表达 |

## 目录

```
index.js          插件入口：注册提示词段与三个工具
prompt.js         DSH 常驻提示词文本
rules.js          DSH 四份清单全文（硬编码，不读 markdown）
writing.js        DSH 长篇写作规则分节（由 scripts/build-writing.mjs 生成）
writing-rules.zh.md  上游规则原文，逐字保留
analyze.js        DSH 扫描器：正则规则 + 统计指标
codex-plugin/     独立 Codex 插件包（提示词、规则、hook、skill、命令）
locale/{en,zh}.json  插件列表里的标题与描述
icon.svg          图标
cordis.patch.yml  bundle patch
selftest.mjs      开发自测，不随包发布
```

## 自测

```bash
npm test
```

`selftest.mjs` 跑脏中文、干净中文、英文三组样本，检查四份清单与写作规则各节长度，并比对 `codex-plugin/` 下 `analyze.js`、`rules.js`、`prompt.js`、`writing.js` 四份副本与根目录是否一致。`scripts/smoke.mjs` 用管道实跑 Codex 的 `check.mjs`、`writing.mjs`、`rules.mjs`，覆盖正常输入、空输入与非法参数。

`selftest.mjs` 也可以单独跑：`node selftest.mjs`。

## 规则来源

- A–F 31 个检查点来自 [Humanizer-zh](https://github.com/op7418/Humanizer-zh)（MIT，Copyright (c) 2026 歸藏），本插件把它的编辑逻辑提炼成常驻契约。
- GPT 腔调清单依据 [Wikipedia:Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)。
- DeepSeek 与中文腔调清单依据 [中文维基：AI生成文的特征](https://zh.wikipedia.org/wiki/Wikipedia:AI%E7%94%9F%E6%88%90%E6%96%87%E7%9A%84%E7%89%B9%E5%BE%B5)，并参考中文写作社区对「AI 味」的归纳。
- 长篇写作规则来自 [starx237/readable-ai-writing](https://github.com/starx237/readable-ai-writing)（作者 [@starx237](https://github.com/starx237)，CC BY 4.0），`writing-rules.zh.md` 为逐字副本，未做改写，只按 `##` 标题切成 `writing.js` 的分节。

## 致谢

感谢 [@starx237](https://github.com/starx237) 把《自然语言写作规则》按 CC BY 4.0 开放出来。这套规则原本面向「把全文交给模型、只写一篇」的用法；本插件把它压成常驻契约，并把逐条示例留在 `writing_rules` 里，取舍和错误都算在本插件头上。

## 实现说明

零依赖。刻意不 import `@deepseek-ai/dsh-tools`：以 link 方式安装的 bundle 没有自己的 `node_modules`，裸导入宿主包会抛 `ERR_MODULE_NOT_FOUND`，而且失败是静默的——工具不注册、插件不报错。`index.js` 里的 `makeTool` 自己做了参数校验，覆盖 `required` / `string` / `integer` / `array` / `enum`。

`rules.js` 是硬编码文本，与上游 markdown 分开维护。改了清单要同步到 `rules.js`，`selftest.mjs` 打印的四份字符数用来发现漏同步。`writing.js` 由 `scripts/build-writing.mjs` 从 `writing-rules.zh.md` 生成，根目录和 `codex-plugin/` 两份一次写出，换上游版本时重跑脚本，别手改。四份共享文件（含 `analyze.js`、`rules.js`、`prompt.js`）的副本一致性由 `npm test` 检查。

DSH 插件继续从根目录的 `prompt.js`、`rules.js` 和 `analyze.js` 加载原有实现。Codex 插件在 `codex-plugin/` 内维护独立副本，互不覆盖入口和打包配置。

## 许可

代码 MIT；上游 Humanizer-zh 同为 MIT，版权归 歸藏；见 [LICENSE](LICENSE)。

`writing-rules.zh.md`、`writing.js` 中的规则文本来自 starx237/readable-ai-writing，按 CC BY 4.0 使用，未修改，完整许可文本见 [LICENSE-CC-BY-4.0.txt](LICENSE-CC-BY-4.0.txt)。
