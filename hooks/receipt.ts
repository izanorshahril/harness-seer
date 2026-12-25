// Which checks a run really made, from the commands and edits in its own log. Never from what it says it did.

import type { Check, Receipt } from '../types'
import type { Step } from './harness/types'
import { maskQuoted, redact, withoutHeredocs, wordsOf } from './logic'
import { contained } from './notice'

const MAX_COMMAND = 200
/** Checks kept on a run; the count says how many there were. */
const MAX_CHECKS = 60

type CheckKind = Check['kind']
type Piece = { text: string; before: string; after: string }

// PowerShell's here-strings hold file text, not commands.
const HERE_STRING = /@(['"])[ \t]*\r?\n[\s\S]*?\n\1@/g
// `&` alone splits too, but not PowerShell's call operator, `&1` or `&>`.
const BREAK = /&&|\|\||[;|\n{}]|(?<=\s)&(?=\s*$)/g
const EXITS_WITH_LAST = /^exit\s+\$(?:LASTEXITCODE|\?)$/i

/** A command line's statements, each with the separators around it; text inside quotes is never split. */
const piecesOf = (command: string): Piece[] => {
  const text = withoutHeredocs(command.replace(HERE_STRING, "''").replace(/\r\n/g, '\n').replace(/[`\\]\n/g, '  '))
  const out: Piece[] = []
  let from = 0
  let before = ''
  const add = (to: number, after: string) => {
    const piece = text.slice(from, to).trim()
    // Blank statements, comments and a closing `exit $LASTEXITCODE` change nothing about the exit code before them.
    if (!piece || piece.startsWith('#') || EXITS_WITH_LAST.test(piece)) {
      if (after && after !== '\n' && after !== ';') before = after
      return
    }
    const last = out.at(-1)
    if (last) last.after = before
    out.push({ text: piece, before, after: '' })
    before = after
  }
  for (const hit of maskQuoted(text).replace(/[{}](?=[^\s;|&]*,)|(?<=,[^\s;|&]*)[{}]/g, '_').matchAll(BREAK)) {
    add(hit.index, hit[0])
    from = hit.index + hit[0].length
  }
  add(text.length, '')
  // A brace or trailing `&` after the last statement still means it may not have run or waited.
  const end = out.at(-1)
  if (end && /[{}&]/.test(before)) end.after = before
  return out
}

const nameOf = (word: string) => (word.split(/[\\/]/).pop() ?? '').replace(/\.(?:exe|cmd|bat)$/i, '').toLowerCase()
const plainWords = (words: readonly string[]) => words.filter(word => !/^[-+]/.test(word))

// Programs that run the program after them.
const CARRIER = /^(?:npx|pnpx|bunx|uvx|time|nohup|env|call|sudo|cross-env|xvfb-run|command)$/
const CARRIER_PAIR = /^(?:uv run|poetry run|pipx run|pdm run|hatch run|bun x|pnpm exec|pnpm dlx|npm exec|yarn exec|yarn dlx|bundle exec|python3? -m|py -m)$/
const TAKES_VALUE = /^(?:--with|--python|-p|--package|--from|--extra|--group|--project|--directory|-u)$/

/** The program a statement runs and its words, past assignments and carriers such as `npx` or `uv run`. */
const programOf = (statement: string): string[] => {
  let words = wordsOf(statement.replace(/^\$[\w:]+\s*=\s*/, '').replace(/^[($&\s]+(?=[^\s])/, ''))
  for (let i = 0; i < 6; i += 1) {
    while (/^[A-Za-z_]\w*=/.test(words[0] ?? '')) words = words.slice(1)
    const first = nameOf(words[0] ?? '')
    const skip = CARRIER.test(first) ? 1 : CARRIER_PAIR.test(`${first} ${words[1] ?? ''}`) ? 2 : first === 'timeout' ? 2 : 0
    if (!skip) break
    words = words.slice(skip)
    while (words[0]?.startsWith('-')) words = words.slice(TAKES_VALUE.test(words[0]) ? 2 : 1)
  }
  return words
}

const SHELL = /^(?:pwsh|powershell|bash|sh|zsh|cmd)$/
/** The command line a shell is handed (`pwsh -c "..."`), or undefined. */
const innerOf = (words: readonly string[]): string | undefined => {
  if (!SHELL.test(nameOf(words[0] ?? ''))) return undefined
  const at = words.findIndex(word => /^(?:-\w*c|-command|\/c)$/i.test(word))
  return at > 0 && words.length > at + 1 ? words.slice(at + 1).join(' ') : undefined
}

const TESTS = /^(?:pytest|unittest|vitest|jest|mocha|ava|phpunit|rspec|ctest|tox|nox|karma|invoke-pester)$/
const LINTS = /^(?:eslint|flake8|pylint|golangci-lint|shellcheck|stylelint|oxlint|markdownlint|markdownlint-cli2|hadolint|actionlint|yamllint|ktlint|swiftlint|rubocop|invoke-scriptanalyzer)$/
const TYPES = /^(?:tsc|vue-tsc|svelte-check|mypy|pyright|basedpyright|py_compile|compileall)$/
const BUILDS = /^(?:msbuild|xcodebuild|webpack|rollup|esbuild|tsup)$/
const SCRIPT = /\.(?:py|ps1|sh|ts|mts|mjs|cjs|js)$/i

/** What a script or make target is for, by its name. */
const byName = (name: string): CheckKind | undefined =>
  /test|spec|e2e/i.test(name) ? 'test'
  : /lint|format:check|fmt:check/i.test(name) ? 'lint'
  : /type|tsc/i.test(name) ? 'types'
  : /build|compile|bundle/i.test(name) ? 'build'
  : /check|verify|validate/i.test(name) ? 'check'
  : undefined

const byScript = (path: string | undefined): CheckKind | undefined => {
  if (!path || !SCRIPT.test(path)) return undefined
  const stem = (path.split(/[\\/]/).pop() ?? '').replace(/\.\w+$/, '')
  if (/(?:^|[._-])(?:tests?|spec|e2e|smoke)(?:[._-]|$)/i.test(stem)) return 'test'
  if (/(?:^|[._-])(?:check|lint|verify|validate)(?:[._-]|$)/i.test(stem)) return 'check'
  return /(?:^|[\\/])(?:tests?|__tests__|spec|e2e)[\\/]/i.test(path) ? 'test' : undefined
}

/** Which kind of check a program and its words are, or undefined for anything else. */
const kindOf = (words: readonly string[]): CheckKind | undefined => {
  const [first = '', ...rest] = words
  const program = nameOf(first)
  if (rest.some(word => /^(?:--help|--version|-h|-V)$/.test(word))) return undefined
  const plain = plainWords(rest)
  const [sub = '', next = ''] = plain
  const has = (flag: RegExp) => rest.some(word => flag.test(word))
  if (TESTS.test(program)) return 'test'
  if (LINTS.test(program)) return has(/^--(?:fix|write)$/) ? undefined : 'lint'
  if (TYPES.test(program)) return 'types'
  if (BUILDS.test(program)) return 'build'
  switch (program) {
    case 'cargo':
      if (/^(?:test|t|nextest)$/.test(sub)) return 'test'
      if (/^(?:build|b)$/.test(sub)) return 'build'
      if (/^(?:check|c)$/.test(sub)) return 'types'
      return sub === 'clippy' || (sub === 'fmt' && has(/^--check$/)) ? 'lint' : undefined
    case 'go':
    case 'dotnet':
    case 'swift':
    case 'zig':
    case 'mix':
    case 'flutter':
      return sub === 'test' ? 'test' : sub === 'build' ? 'build' : sub === 'vet' || sub === 'analyze' ? 'lint' : undefined
    case 'npm':
    case 'pnpm':
    case 'yarn':
    case 'bun':
    case 'deno': {
      const name = /^run(?:-script)?$/.test(sub) ? next : sub
      if (SCRIPT.test(name)) return byScript(name)
      // `npm ci` and `npm install x-test` install; only a script's own name counts.
      return /^(?:ci|install|i|add|remove|init|create|update|link|publish|pack)$/.test(name) ? undefined : byName(name)
    }
    case 'node':
      if (has(/^--test$/)) return 'test'
      if (has(/^(?:--check|-c)$/)) return 'types'
      return has(/^(?:-e|--eval|-p|--print)$/) ? undefined : byScript(sub)
    case 'python':
    case 'python3':
    case 'py':
    case 'tsx':
    case 'ts-node':
    case 'pwsh':
    case 'powershell':
    case 'bash':
    case 'sh':
      return has(/^(?:-c|-command)$/i) ? undefined : byScript(sub)
    case 'make':
    case 'ninja':
      return plain.length ? plain.map(byName).find(Boolean) : 'build'
    case 'just':
    case 'task':
    case 'rake':
    case 'nx':
    case 'turbo':
    case 'gradle':
    case 'gradlew':
    case 'mvn':
    case 'mvnw':
      return plain.map(byName).find(Boolean) ?? (plain.includes('package') ? 'build' : undefined)
    case 'playwright':
    case 'cypress':
      return sub === 'test' || sub === 'run' ? 'test' : undefined
    case 'biome':
      return /^(?:check|lint|ci)$/.test(sub) && !has(/^--(?:fix|write)$/) ? 'lint' : undefined
    case 'ruff':
      return (sub === 'check' && !has(/^--fix$/)) || (sub === 'format' && has(/^--(?:check|diff)$/)) ? 'lint' : undefined
    case 'prettier':
    case 'black':
    case 'isort':
      return has(/^(?:--check|--check-only|-c)$/) ? 'lint' : undefined
    case 'ty':
      return sub === 'check' ? 'types' : undefined
    case 'git':
      return sub === 'diff' && has(/^--check$/) ? 'lint' : undefined
    case 'vite':
    case 'next':
    case 'docker':
      return sub === 'build' ? 'build' : undefined
    case 'cmake':
      return has(/^--build$/) ? 'build' : undefined
    case 'claude':
      return sub === 'plugin' && next === 'validate' ? 'lint' : sub === 'plugin' && next === 'test' ? 'test' : undefined
    default:
      return byScript(first)
  }
}

const WRITES = /^(?:set-content|add-content|out-file|tee-object|new-item|remove-item|move-item|copy-item|rename-item|rm|mv|cp|touch|tee|patch|truncate|apply_patch)$/
const GIT_WRITES = /^(?:apply|am|checkout|switch|restore|stash|reset|merge|rebase|pull|cherry-pick|revert|mv|rm|clean)$/
const REDIRECT = /(?:^|[^-=<>])>{1,2}\s*(?!&|\$null|\/dev\/null|nul\b)[^\s>=]/i

/** Whether a statement may write files: by the program, a redirect or a file-writing call in inline code. */
const mayWrite = (statement: string): boolean => {
  const words = programOf(statement)
  const program = nameOf(words[0] ?? '')
  const sub = plainWords(words.slice(1))[0] ?? ''
  const has = (flag: RegExp) => words.some(word => flag.test(word))
  return (
    WRITES.test(program) ||
    (program === 'git' && GIT_WRITES.test(sub)) ||
    (/^(?:sed|perl)$/.test(program) && has(/^-\w*i/)) ||
    (program === 'cargo' && /^(?:fmt|fix)$/.test(sub) && !has(/^--check$/)) ||
    (/^(?:ruff|black|isort)$/.test(program) && kindOf(words) === undefined) ||
    has(/^--(?:fix|write)$/) ||
    /writeFile|write_text|\.write\(|WriteAll/.test(statement) ||
    REDIRECT.test(statement.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, 'x'))
  )
}

type Part = { check?: Check; writes?: boolean }

const partsOf = (command: string, exit: number | null, part = false, depth = 0): Part[] => {
  const pieces = piecesOf(command)
  let piped = false
  return pieces.flatMap((piece, at): Part[] => {
    // The rest of a check's own pipeline only cuts or saves its output.
    piped = piece.before === '|' && (piped || kindOf(programOf(pieces[at - 1]?.text ?? '')) !== undefined)
    if (piped) return []
    const after = pieces.slice(at).map(one => one.after)
    const before = pieces.slice(0, at + 1).map(one => one.before)
    // Is this exit code the check's own? A later statement or a pipe hides its failure, and an earlier one may be what failed.
    const own =
      exit === 0
        ? after.every(one => one === '' || one === '&&') && before.every(one => one !== '||' && one !== '{' && one !== '}')
        : at === pieces.length - 1 && after.every(one => one === '') && before.every(one => one === '' || one === ';' || one === '\n')
    const words = programOf(piece.text)
    const inner = depth < 2 ? innerOf(words) : undefined
    if (inner !== undefined) return partsOf(inner, exit, part || !own, depth + 1)
    // A quoted path on its own is text, such as one line of a list; PowerShell runs it only after `&`.
    const kind = /^["']/.test(piece.text) ? undefined : kindOf(words)
    if (!kind) return [{ writes: mayWrite(piece.text) }]
    const text = piece.text.replace(/\s+/g, ' ')
    return [{ check: { kind, command: text.length > MAX_COMMAND ? `${text.slice(0, MAX_COMMAND - 1)}…` : text, exit, ...((part || !own) && exit !== null ? { partOfLine: true as const } : {}) } }]
  })
}

/** The receipt of a run's steps, in the order they began. */
export const receiptOf = (steps: readonly Step[]): Receipt => {
  const checks: Check[] = []
  let changed: Receipt['changedAfter'] = 'no'
  const order = steps.map((step, at) => ({ step, at })).sort((a, b) => (a.step.at !== undefined && b.step.at !== undefined ? a.step.at - b.step.at : 0) || a.at - b.at)
  for (const { step } of order) {
    if (step.kind === 'edit') {
      changed = 'yes'
      continue
    }
    for (const { check, writes } of partsOf(step.command, step.exit)) {
      if (check) {
        checks.push(check)
        changed = 'no'
      } else if (writes && changed === 'no') changed = 'maybe'
    }
  }
  return { checks: checks.slice(-MAX_CHECKS), count: checks.length, changedAfter: changed }
}

const SHOWN = 4
const badness = (check: Check) => (check.exit === null ? 1 : check.exit === 0 ? 2 : 0)

/** A receipt in a few lines: the last run of each command, failures first. */
export const receiptText = (receipt: Receipt | undefined): string => {
  if (!receipt || receipt.unknown) return `Checks: unknown${receipt?.unknown ? `, ${receipt.unknown}` : ''}.`
  const { checks, count, changedAfter } = receipt
  if (count === 0) return `Checks in its log: none${changedAfter === 'yes' ? ', though it changed files' : changedAfter === 'maybe' ? ', though a command may have changed files' : ''}.`
  const last = new Map<string, { check: Check; times: number }>()
  for (const check of checks) {
    const times = (last.get(check.command)?.times ?? 0) + 1
    last.delete(check.command)
    last.set(check.command, { check, times })
  }
  const rows = [...last.values()].reverse().sort((a, b) => badness(a.check) - badness(b.check))
  const line = ({ check, times }: { check: Check; times: number }) => {
    const text = contained(redact(check.command))
    const exit = check.exit === null ? 'exit unknown' : `exit ${check.exit}${check.partOfLine ? ' of a longer command line' : ''}`
    return `- ${check.kind}, ${exit}${times > 1 ? `, last of ${times}` : ''}: ${text.length > 90 ? `${text.slice(0, 89)}…` : text}`
  }
  const after = { yes: 'Files changed after the last check.', maybe: 'A command after the last check may have changed files.', no: 'No file change seen after the last check.' }[changedAfter]
  return [
    `Checks in its log: ${count}. ${after}`,
    ...rows.slice(0, SHOWN).map(line),
    ...(rows.length > SHOWN ? [`- ${rows.length - SHOWN} more in result`] : []),
  ].join('\n')
}
