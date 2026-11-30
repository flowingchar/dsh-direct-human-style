import { writingLookup, WRITING_PARTS } from '../writing.js'

const part = process.argv[2] ?? 'all'
const markdown = writingLookup(part)
if (markdown === null) {
  process.stderr.write(`可用部分：${WRITING_PARTS.join(' / ')}\n`)
  process.exit(2)
}
process.stdout.write(`${markdown}\n`)
