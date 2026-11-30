import { STYLE_PROMPT, WRITING_PROMPT } from '../prompt.js'
import { ALL as WRITING_ALL } from '../writing.js'

const writing = process.env.DIRECT_HUMAN_STYLE_WRITING === 'full' ? WRITING_ALL : WRITING_PROMPT

const codexPrompt = STYLE_PROMPT.replace(
  '细节清单用 `humanize_rules` 检索，长文逐条示例用 `writing_rules` 取回，交付前审稿用 `humanize_check`。',
  '需要细则时读取插件 skill 的规则清单，长文规则用 `scripts/writing.mjs` 按章节取回；交付前可运行其中的稿件扫描命令。',
)

process.stdout.write(`${JSON.stringify({
  hookSpecificOutput: {
    hookEventName: 'SessionStart',
    additionalContext: `${codexPrompt}\n\n${writing}`,
  },
})}\n`)
