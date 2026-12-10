#!/usr/bin/env node
// PreToolUse(Edit|Write|MultiEdit): block agent edits to files that define the guardrails or hold secrets.
// The owner can lift it for a session by creating .claude/owner-mode (gitignored). Agents must never create it.
import { existsSync, readFileSync } from 'node:fs'
import { relative, resolve, sep } from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8'))
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd()
const file = input.tool_input?.file_path
if (!file) process.exit(0)

const path = relative(root, resolve(root, file)).split(sep).join('/')
const block = () => {
  process.stderr.write(
    `${path} is a protected file. Do not edit it. ` +
      'Describe the change you need in your final message or PR description so the owner can make it.\n',
  )
  process.exit(2)
}

// Secrets are protected wherever they live, owner mode or not.
if (/(^|\/)\.env(\.(?!sample$|example$|dist$)[^/]*)?$/.test(path)) block()
if (path.startsWith('../') || /^[A-Za-z]:/.test(path)) process.exit(0)

const guardrails = [/^AGENTS\.md$/, /^CLAUDE\.md$/, /^\.claude\/(settings\.json|hooks\/|agents\/|owner-mode$)/, /^\.github\//]
if (!existsSync(resolve(root, '.claude/owner-mode')) && guardrails.some((r) => r.test(path))) block()
