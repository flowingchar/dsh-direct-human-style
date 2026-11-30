#!/usr/bin/env node
/**
 * Regenerate writing.js from writing-rules.zh.md.
 *
 * The markdown is the upstream text, kept byte-for-byte; the tool serves it
 * embedded rather than reading the file at runtime, so a linked bundle works
 * without fs or path assumptions. Run this after replacing the markdown.
 */

import fs from 'node:fs'

const SRC = new URL('../writing-rules.zh.md', import.meta.url)
const OUT = new URL('../writing.js', import.meta.url)
const CODEX_OUT = new URL('../codex-plugin/writing.js', import.meta.url)

/** Heading text → export key. Anything else aborts the build. */
const KEYS = {
  '总纲': 'OVERVIEW',
  '一、句子': 'SENTENCES',
  '二、句与句、段与段': 'COHESION',
  '三、写什么，不写什么': 'CONTENT',
  '四、改写已有文稿时': 'REWRITE',
}

const md = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n')
const lines = md.split('\n')

const cuts = []
lines.forEach((line, index) => {
  if (!line.startsWith('## ')) return
  const title = line.slice(3).trim()
  const key = KEYS[title]
  if (!key) throw new Error(`unmapped section heading: ${title}`)
  cuts.push({ index, key })
})

if (cuts.length !== Object.keys(KEYS).length) {
  throw new Error(`expected ${Object.keys(KEYS).length} sections, found ${cuts.length}`)
}

const intro = lines.slice(0, cuts[0].index).join('\n').trim()

const sections = cuts.map((cut, i) => {
  const end = i + 1 < cuts.length ? cuts[i + 1].index : lines.length
  return { key: cut.key, text: lines.slice(cut.index, end).join('\n').trim() }
})

/** Template literals cannot hold raw backticks or `${`. */
function literal(text) {
  if (text.includes('`') || text.includes('${')) {
    return JSON.stringify(text)
  }
  return `\`${text}\``
}

const body = sections.map(s => `export const ${s.key} = ${literal(s.text)}\n`).join('\n')

const out = `/**
 * 长篇写作规则（自然语言写作规则），逐字取自 writing-rules.zh.md。
 *
 * Source: https://github.com/starx237/readable-ai-writing
 * Author: @starx237 — https://github.com/starx237
 * License: CC BY 4.0 (see LICENSE-CC-BY-4.0.txt)
 * Unmodified copy; only the export wrapping is generated.
 *
 * Do not edit by hand: run \`node scripts/build-writing.mjs\` after replacing
 * the markdown. \`selftest.mjs\` checks the section sizes.
 */

export const INTRO = ${literal(intro)}

${body}
export const ALL = ${literal(md.trim())}

export const WRITING_PARTS = ['intro', 'overview', 'sentences', 'cohesion', 'content', 'rewrite', 'all']

export const WRITING_INDEX = '可用部分：intro（适用范围）、overview（总纲）、sentences（一、句子）、cohesion（二、句与句、段与段）、content（三、写什么，不写什么）、rewrite（四、改写已有文稿时）、all（全文）。'

const PART_MAP = {
  intro: INTRO,
  overview: OVERVIEW,
  sentences: SENTENCES,
  cohesion: COHESION,
  content: CONTENT,
  rewrite: REWRITE,
  all: ALL,
}

/** @param {string} part @returns {string | null} */
export function writingLookup(part) {
  if (!Object.hasOwn(PART_MAP, part)) return null
  return PART_MAP[part]
}
`

fs.writeFileSync(OUT, out, 'utf8')
fs.writeFileSync(CODEX_OUT, out, 'utf8')
console.log(`writing.js: ${sections.length + 2} parts, ${out.length} chars (root + codex-plugin)`)
