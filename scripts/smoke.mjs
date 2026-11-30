/**
 * CLI smoke tests for the Codex helper scripts.
 *
 * selftest.mjs covers the engines; this covers the entry points users actually
 * run, so a broken stdin path or argument check fails before publishing.
 * Run with `node scripts/smoke.mjs` (or `npm test`).
 */

import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const run = (script, args = [], input = '') => spawnSync(
  process.execPath,
  [fileURLToPath(new URL(`../codex-plugin/scripts/${script}`, import.meta.url)), ...args],
  { input, encoding: 'utf8' },
)

const cases = []
const check = (name, result, status, stdoutPattern, stderrPattern) => {
  const problems = []
  if (result.status !== status) problems.push(`exit ${result.status}, expected ${status}`)
  if (stdoutPattern && !stdoutPattern.test(result.stdout)) problems.push('unexpected stdout')
  if (stderrPattern && !stderrPattern.test(result.stderr)) problems.push('unexpected stderr')
  cases.push({ name, problems: problems.length ? problems : null, result })
}

check('check.mjs with input', run('check.mjs', [], '值得注意的是，这不仅仅是一次更新，而是一次变革。'), 0, /判定：(some templating|heavily templated)/, null)
check('check.mjs with clean input', run('check.mjs', [], '机房空置是因为地方盲目采购了低端卡。'), 0, /判定：/, null)
check('check.mjs with empty stdin', run('check.mjs', [], '  \n '), 2, null, /标准输入/)
check('check.mjs with bad --lang', run('check.mjs', ['--lang=fr'], 'x'), 2, null, /用法/)
check('writing.mjs full text', run('writing.mjs', ['overview']), 0, /总纲/, null)
check('writing.mjs bad part', run('writing.mjs', ['nope']), 2, null, /可用部分/)
check('rules.mjs part', run('rules.mjs', ['direct']), 0, /./, null)
check('rules.mjs bad part', run('rules.mjs', ['nope']), 2, null, /可用部分/)

let failed = 0
for (const { name, problems, result } of cases) {
  if (problems) {
    failed += 1
    console.log(`FAIL ${name}: ${problems.join('; ')}`)
    if (result.stderr.trim()) console.log(`  stderr: ${result.stderr.trim().split('\n')[0]}`)
  } else {
    console.log(`ok   ${name}`)
  }
}

console.log(`\n${cases.length - failed}/${cases.length} passed`)
process.exitCode = failed === 0 ? 0 : 1
