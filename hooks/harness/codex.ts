// Codex CLI, run as `codex exec`.

import type { EngineInterface } from 'claude-code'

import { CANNOT_START, LOG_WINDOW_MS, MAX_LOG, UUID, exeOf, homeOf, jsonLines, lastLineWith, seePage, windowName } from './shared'
import type { Harness, HostFacts, Launch, Limit, LogUsage, Step } from './types'

// ---------- Start ----------

// Codex's Windows sandbox runs commands under a restricted token, which cannot start an app
// execution alias such as the Microsoft Store's pwsh.exe in WindowsApps: every shell command
// then fails with CreateProcessAsUserW error 5. Without those folders on PATH, Codex's shell is
// PowerShell 7 if a folder left on PATH has pwsh.exe, else Windows PowerShell 5.1. codex itself is
// found on the full PATH first, in case it lives there.
const WINDOWS_APPS = /[\\/]Microsoft[\\/]WindowsApps([\\/]|$)/i
const WINDOWS_POWERSHELL = 'Windows PowerShell 5.1; pwsh is not available to you'
const launch = ({ windows, path, found, pwsh }: HostFacts): Launch => {
  if (!windows) return { exe: 'codex' }
  if (!path) return { exe: 'codex', shell: WINDOWS_POWERSHELL }
  const kept = path
    .split(';')
    .filter(dir => dir && !WINDOWS_APPS.test(dir))
    .join(';')
  // Only matches outside WindowsApps count: those are the folders kept on PATH, so Codex can reach them.
  const usable = pwsh.some(line => !WINDOWS_APPS.test(line))
  // Both spellings, so whichever the host's environment uses is replaced, not doubled.
  return { exe: exeOf(found, 'codex'), env: { PATH: kept, Path: kept }, shell: usable ? 'PowerShell 7 (pwsh)' : WINDOWS_POWERSHELL }
}

// ---------- Plan limits ----------

export type CodexLimits = { primary?: Limit; secondary?: Limit; seenAt: number }

const limitOf = (value: unknown): Limit | undefined => {
  const v = value as { used_percent?: unknown; window_minutes?: unknown; resets_at?: unknown } | null
  if (!v || typeof v.used_percent !== 'number' || typeof v.window_minutes !== 'number') return undefined
  return {
    usedPercent: Math.max(0, Math.min(100, v.used_percent)),
    windowMinutes: v.window_minutes,
    resetsAt: typeof v.resets_at === 'number' ? v.resets_at * 1000 : undefined,
  }
}

// On each row that has the plan limits. A run stopped by its limit ends on a row whose `primary` is null.
const LIMITS = '"primary":{'

/** The last rate limits a Codex session log recorded (`"rate_limits":{"primary":...,"secondary":...}`). */
export const codexLimits = (log: string, seenAt: number): CodexLimits | undefined => {
  const at = log.lastIndexOf(LIMITS)
  if (at < 0) return undefined
  const lineEnd = log.indexOf('\n', at)
  const line = log.slice(log.lastIndexOf('\n', at) + 1, lineEnd < 0 ? undefined : lineEnd)
  try {
    const find = (node: unknown): unknown => {
      if (!node || typeof node !== 'object') return undefined
      const o = node as Record<string, unknown>
      if (o.rate_limits && typeof o.rate_limits === 'object') return o.rate_limits
      for (const child of Object.values(o)) {
        const hit = find(child)
        if (hit) return hit
      }
      return undefined
    }
    const limits = find(JSON.parse(line)) as { primary?: unknown; secondary?: unknown } | undefined
    if (!limits) return undefined
    const out = { primary: limitOf(limits.primary), secondary: limitOf(limits.secondary), seenAt }
    return out.primary || out.secondary ? out : undefined
  } catch {
    return undefined
  }
}

const dayPart = (at: number) => {
  const day = new Date(at)
  return `${day.getFullYear()}/${String(day.getMonth() + 1).padStart(2, '0')}/${String(day.getDate()).padStart(2, '0')}`
}
const sessions = (home: string) => `${home}/.codex/sessions`

// Read from the newest session log; held in the module, not shared.
let use: CodexLimits | undefined
// Limits older than this are labelled with their age: Codex writes them only while it runs.
const STALE_LIMITS_MS = 6 * 3_600_000

/** Codex's latest rate limits, from the newest log in today's or yesterday's session folder. */
export async function refreshCodexPlan($: EngineInterface): Promise<void> {
  try {
    const home = await homeOf($)
    if (!home) return
    const now = await $.clock.now()
    for (const back of [0, 1]) {
      const dir = `${sessions(home)}/${dayPart(now - back * 86_400_000)}`
      if (!(await $.fs.exists(dir))) continue
      const logs = (await $.fs.list(dir)).filter(entry => entry.kind === 'file' && entry.name.endsWith('.jsonl'))
      // Newest first; a log that has no limits yet (a run just started) gives way to the one before it.
      for (const entry of [...logs].sort((a, b) => b.mtimeMs - a.mtimeMs).slice(0, 3)) {
        const path = `${dir}/${entry.name}`
        // The run that used the most has the largest log, so skipping it would show old limits. A size listed while
        // the log is open can lag, so a failed read falls back to its end too.
        const whole = entry.size < MAX_LOG ? await $.fs.read(path).catch(() => undefined) : undefined
        const limits = codexLimits(whole ?? (await lastLineWith($, path, LIMITS)), entry.mtimeMs)
        if (limits) {
          use = limits
          return
        }
      }
    }
  } catch {
    // Codex is not installed here, or its log moved; the pane leaves the line out.
  }
}

// ---------- Usage of a run ----------

/** A Codex session log (`~/.codex/sessions/.../rollout-*.jsonl`): its start, last token totals and model. */
export const codexLogUsage = (text: string): LogUsage | undefined => {
  let startedAt: number | undefined
  let lastAt: number | undefined
  let model: string | undefined
  let effort: string | undefined
  let tokens = 0
  let cached = 0
  for (const line of jsonLines(text)) {
    try {
      const row = JSON.parse(line) as { timestamp?: unknown; type?: unknown; payload?: Record<string, unknown> }
      if (typeof row.timestamp === 'string') {
        const at = Date.parse(row.timestamp)
        if (Number.isFinite(at)) {
          startedAt ??= at
          lastAt = at
        }
      }
      const payload = row.payload ?? {}
      // A resumed conversation may change both: the latest turn's are the ones in use.
      if (row.type === 'turn_context') {
        if (typeof payload.model === 'string') model = payload.model
        const raw = payload.effort ?? payload.reasoning_effort
        if (typeof raw === 'string') effort = raw
      }
      // The last running total is the run's total.
      const info = (payload.info ?? payload) as { total_token_usage?: { total_tokens?: unknown; cached_input_tokens?: unknown } }
      const total = info.total_token_usage
      if (total && typeof total.total_tokens === 'number') {
        tokens = total.total_tokens
        cached = typeof total.cached_input_tokens === 'number' ? total.cached_input_tokens : 0
      }
    } catch {
      // A line cut off while Codex writes it.
    }
  }
  return startedAt === undefined ? undefined : { startedAt, lastAt, tokens, cached, model, effort }
}

// ---------- What a run did ----------

/** The commands and edits of a session log: `item_completed` events, which carry each command's own exit code. */
export const codexSteps = (rows: readonly string[]): Step[] | undefined => {
  const steps: Step[] = []
  let items = false
  let calls = false
  for (const line of rows) {
    try {
      const { timestamp, payload } = JSON.parse(line) as {
        timestamp?: unknown
        payload?: { type?: unknown; started_at_ms?: unknown; completed_at_ms?: unknown; item?: { type?: unknown; status?: unknown; command?: unknown; exit_code?: unknown } }
      }
      if (payload?.type === 'custom_tool_call' || payload?.type === 'function_call') calls = true
      if (payload?.type !== 'item_completed' || !payload.item) continue
      items = true
      const { type, status, command, exit_code: exit } = payload.item
      const logged = typeof timestamp === 'string' ? Date.parse(timestamp) : NaN
      const time = (value: unknown) => (typeof value === 'number' ? value : Number.isFinite(logged) ? logged : undefined)
      if (type === 'CommandExecution') {
        // The program and its flags come first; the last word is the command line.
        const text = Array.isArray(command) ? command.at(-1) : command
        if (typeof text === 'string') steps.push({ kind: 'command', command: text, exit: typeof exit === 'number' ? exit : null, at: time(payload.started_at_ms) })
      } else if (type === 'FileChange' && status === 'completed') steps.push({ kind: 'edit', at: time(payload.completed_at_ms) })
    } catch {
      // A line cut off while Codex writes it.
    }
  }
  // A version that logs its calls in another way: saying "no checks" would be wrong.
  return calls && !items ? undefined : steps
}

const CONVERSATION = new RegExp(`-(${UUID.source})\\.jsonl$`, 'i')

export const codex: Harness = {
  id: 'codex',
  name: 'Codex',

  launch,
  // Write access lets the agent edit files in its working directory and no further: the workspace-write sandbox.
  command({ exe, brief, access, model, effort, windows, conversation, review, reviewed }) {
    // Outside a git repository Codex refuses to start; the sandbox, not the repository, bounds its writes.
    // --approve-for-me sets the workspace-write sandbox itself, over the saved settings, and Codex refuses it next to -s.
    const limits = review ? ['--approve-for-me'] : ['-s', access === 'write' ? 'workspace-write' : 'read-only']
    const argv = [exe, 'exec', ...limits, '--skip-git-repo-check']
    // The older Windows sandbox lets even a read-only run delete files in the home folder, and breaks
    // PowerShell 7 pipes. Named outright, so a PC without MXC refuses commands instead of falling back.
    if (windows) argv.push('-c', 'windows.sandbox="mxc"')
    // A conversation keeps its automatic review when resumed, whatever -s says: without this, a read follow-up
    // of a reviewed run could have a command approved outside its read-only sandbox.
    if (reviewed && !review) argv.push('-c', 'approval_policy="never"')
    if (model) argv.push('-m', model)
    if (effort) argv.push('-c', `model_reasoning_effort="${effort}"`)
    // `resume` takes no -s of its own: the sandbox and the rest must come before it, where they apply to it too.
    if (conversation) argv.push('resume', conversation)
    // The prompt goes in on stdin so long briefs do not hit argv limits.
    return { argv: [...argv, '-'], input: brief }
  },
  settings: (model, effort) => ({ model, effort }),
  efforts: ['low', 'medium', 'high', 'xhigh', 'max', 'ultra', 'persistent'],
  can: { write: true, review: true, readMain: true, nameConversation: false },

  notes({ access, shell }) {
    const lines = shell ? [`Your shell is ${shell}.`] : []
    // Codex's exec cells default to a 1-second yield, one shell command waits at most 30 s on Windows
    // (CLI 0.180.0), and each wait call re-reads the whole context. Yields end when the command does.
    lines.push('Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation.')
    if (access === 'write') lines.push('Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit.')
    return lines
  },
  closing({ access, effort, review, windows }) {
    return [
      ...(effort === 'persistent'
        ? ['A persistent run needs an explicit definition of done and a way to verify it: if this brief lacks either, state the one you assume at the start.']
        : []),
      ...(access === 'write' && windows
        ? [seePage('View its screenshots with view_image')]
        : []),
      review
        ? "You may request escalation through Codex automatic review to start a local headless browser on the project's own files or localhost. View its screenshots with view_image and fix what you see. If refused, report the command for the caller. Do not retry other blocked builds or apps."
        : CANNOT_START,
    ]
  },
  tool: {
    cli: 'Codex CLI (codex exec)',
    read: 'Codex read-only sandbox',
    write: 'Codex workspace-write sandbox',
    commits: 'Codex cannot commit from its sandbox, so its changes stay uncommitted in the worktree: you review and commit them.',
    effort: 'max and ultra are for Codex models that list them; Codex quietly runs another level when its model lacks the one asked for',
    effortMore:
      'persistent is not a higher effort but a separate mode, for Codex with model gpt-6.3-astra only: it keeps working on a long task and can run for hours, up to a day. Use it only when the user asks for it.',
    approvals: 'Codex write only. review lets Codex automatically approve commands outside the sandbox.',
  },

  log: {
    /**
     * `YYYY/MM/DD/rollout-*.jsonl` over each day the launch window touches: a run started just before midnight
     * logs under the next day.
     */
    folders: (home, at) =>
      [...new Set([dayPart(at), dayPart(at + LOG_WINDOW_MS)])].map(day => ({ dir: `${sessions(home)}/${day}`, prefix: `${day}/`, kind: 'file' as const })),
    path: (home, name) => `${sessions(home)}/${name}`,
    usage: codexLogUsage,
    totalOn: '"total_token_usage":{',
    message(row) {
      const { type, payload } = row as { type?: unknown; payload?: { type?: unknown; role?: unknown; content?: { text?: unknown }[] } }
      if (type !== 'response_item' || payload?.type !== 'message' || payload.role !== 'user') return undefined
      const first = Array.isArray(payload.content) ? payload.content[0]?.text : undefined
      return typeof first === 'string' ? first : undefined
    },
    share(rows, from) {
      // Codex counts up over the whole conversation, so what came before the brief is taken off.
      const total = codexLogUsage(rows.join('\n'))
      const before = codexLogUsage(rows.slice(0, from).join('\n'))
      if (!total) return undefined
      return {
        ...total,
        tokens: Math.max(0, total.tokens - (before?.tokens ?? 0)),
        cached: Math.max(0, total.cached - (before?.cached ?? 0)),
        // Codex logs a turn's model and effort just before its brief, so the next run's are in this part of the log too.
        model: before?.model ?? total.model,
        effort: before?.effort ?? total.effort,
      }
    },
    steps: codexSteps,
    conversation: name => CONVERSATION.exec(name)?.[1],
  },

  // OpenAI's default (docs/cache-reuse.md).
  cacheWindowMs: () => 30 * 60_000,
  // A new effort alone has both dropped the cache (0.177.0) and kept it (0.178.0).
  effortMayKeepCache: true,

  plan: {
    everyMs: 60_000,
    shown: () =>
      use && {
        windows: {
          items: [use.primary, use.secondary].filter((one): one is Limit => Boolean(one)).map(part => ({ name: windowName(part.windowMinutes), part })),
          seenAt: use.seenAt,
          staleAfter: STALE_LIMITS_MS,
        },
        note: '',
      },
  },

  shell: {
    // Every subcommand of codex 0.177 but those that start an agent: exec, e, review, resume and fork.
    noAgent: ['remote-control', 'features', 'debug', 'archive', 'unarchive', 'delete', 'queue', 'migrate-rollouts', 'migrate-nfs-db', 'app-server', 'exec-server'],
    inScript: String.raw` exec\b`,
    model: ['--model', '-m'],
    effort: ['--effort', 'model_reasoning_effort'],
  },

  typicalMs: 5 * 60_000,
  // A little CRT on two feet: a dim screen with two eyes and a cursor for a mouth.
  look: {
    hue: '#4eba65',
    label: 'CODEX',
    coat: { H: '#9fe0ad', B: '#4eba65', S: '#2f8a45', D: '#1d5a2c', K: '#10241a', G: '#c8ffd4' },
    body: {
      x: 2,
      y: 4,
      eyes: [6, 12],
      eyeRow: 7,
      lid: 'K',
      rows: [
        '.HHHHHHHHHHHHHH.',
        'HBBBBBBBBBBBBBBS',
        'HBKKKKKKKKKKKKBS',
        'HBKKGGKKKKGGKKBS',
        'HBKKGGKKKKGGKKBS',
        'HBKKKKKKKKKKKKBS',
        'HBKKKKKKKKKKKKBS',
        'HBBBBBBBBBBBBBBS',
        '.SSSSSSSSSSSSSS.',
        '...DD......DD...',
      ],
    },
    motion:
      '.fig{animation:bob 1.6s ease-in-out infinite}@keyframes bob{50%{transform:translateY(-.8px)}}' +
      '.cur{animation:cur 1s steps(2) infinite}@keyframes cur{50%{opacity:0}}',
    extra: '<path class="cur" d="M8 10h4v1h-4z" fill="#c8ffd4"/>',
  },
}
