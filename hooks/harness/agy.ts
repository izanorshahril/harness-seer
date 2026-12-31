// Agy, Google's Antigravity CLI, run as `agy --print`.

import type { EngineInterface } from 'claude-code'

import { CANNOT_START, UUID, exeOf, jsonLines, seePage, windowName } from './shared'
import type { Harness, HostFacts, Launch, Limit, LogUsage, Step } from './types'

// ---------- Start ----------

// Where Agy finds the skills it offers its model, under the home folder; its built-in ones need no grant.
// A skill it cannot open would end the run. Named one by one, since ~/.gemini also holds its login and logs.
const SKILLS = ['.agents/skills', '.gemini/skills', '.gemini/config/skills', '.gemini/config/plugins']

// For this run only; the CLI's saved settings, which the user's own sessions use, stay as they are.
// Commands run only inside Agy's sandbox: with "always-proceed" saved, the model could leave it by
// setting BypassSandbox itself. The allow list replaces the saved one, whose command grants would
// also run outside the sandbox. Anything else is refused, since a headless run cannot ask.
// Never grant read_url: it lets sandboxed commands reach the network, and still brings no URL tool.
const settingsFor = (reads: readonly string[]) =>
  JSON.stringify({
    agentMode: '',
    enableTerminalSandbox: true,
    toolPermission: 'proceed-in-sandbox',
    allowNonWorkspaceAccess: false,
    permissions: { allow: reads.map(path => `read_file(${path})`) },
  })

// Agy runs its commands with the first pwsh on PATH, but its Windows sandbox cannot read the user's
// profile: with a pwsh there (a portable one, or the Store's alias) every command fails with "Failed to
// resolve full path of the current executable". Without those folders on PATH, Agy uses a pwsh outside
// the profile, else Windows PowerShell. agy itself is found on the full PATH first.
const launch = ({ windows, path, home, found, pwsh }: HostFacts): Launch => {
  if (!windows || !path || !home) return { exe: 'agy' }
  const plain = (folder: string) => folder.replace(/^"|"$/g, '').replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()
  const profile = `${plain(home)}\\`
  const hidden = new Set(pwsh.map(file => plain(file.replace(/[\\/][^\\/]*$/, ''))).filter(folder => `${folder}\\`.startsWith(profile)))
  if (hidden.size === 0) return { exe: 'agy' }
  const kept = path
    .split(';')
    .filter(folder => folder && !hidden.has(plain(folder)))
    .join(';')
  // Both spellings, so whichever the host's environment uses is replaced, not doubled.
  return { exe: exeOf(found, 'agy'), env: { PATH: kept, Path: kept } }
}

// ---------- Plan limits ----------

/** One Agy model group's windows, as its quota summary reports them. */
export type AgyGroup = { name: string; windows: Limit[] }
export type AgyLimits = { groups: AgyGroup[]; seenAt: number }

const WINDOW_MINUTES: Readonly<Record<string, number>> = { '5h': 300, daily: 1440, weekly: 10080 }

/** A short name for an Agy model group: `Gemini Models` is gemini, `Claude and GPT models` is claude/gpt. */
export const agyGroupName = (display: string): string => {
  const name = display.toLowerCase().replace(/\bmodels?\b/g, '').replace(/\s+and\s+/g, '/').replace(/\s+/g, ' ').trim()
  const short = name.replace(/^gemini \d+(\.\d+)? /, '')
  return (short || name || 'agy').slice(0, 16)
}

/**
 * Agy's usage, as `agy --print /usage --output-format json` prints it (`command.data.groups`), as limits per
 * model group; buckets without a window are left out.
 */
export const agyLimits = (text: string, seenAt: number): AgyLimits | undefined => {
  try {
    const data = JSON.parse(text) as { command?: { data?: { groups?: unknown } } }
    const list = data?.command?.data?.groups
    if (!Array.isArray(list)) return undefined
    const groups: AgyGroup[] = []
    for (const group of list.slice(0, 8) as { name?: unknown; buckets?: unknown }[]) {
      if (!Array.isArray(group?.buckets)) continue
      const windows: Limit[] = []
      for (const bucket of group.buckets.slice(0, 8) as { window?: unknown; remaining_fraction?: unknown; reset_time?: unknown; disabled?: unknown }[]) {
        const minutes = WINDOW_MINUTES[String(bucket?.window ?? '')]
        if (!minutes || bucket.disabled === true) continue
        // An unused window resets at the epoch, which means no reset is pending.
        const reset = typeof bucket.reset_time === 'string' ? Date.parse(bucket.reset_time) : NaN
        const resetsAt = Number.isFinite(reset) && reset > 0 ? reset : undefined
        // A bucket that reports no fraction but a reset time is used up until then.
        const left = typeof bucket.remaining_fraction === 'number' ? bucket.remaining_fraction : resetsAt ? 0 : undefined
        if (left === undefined || !Number.isFinite(left)) continue
        windows.push({ usedPercent: Math.max(0, Math.min(100, (1 - left) * 100)), windowMinutes: minutes, resetsAt })
      }
      windows.sort((a, b) => a.windowMinutes - b.windowMinutes)
      if (windows.length > 0) groups.push({ name: agyGroupName(String(group.name ?? '')), windows })
    }
    return groups.length > 0 ? { groups, seenAt } : undefined
  } catch {
    return undefined
  }
}

// Agy's quota is asked of the official CLI (`agy --print /usage`), the route Antigravity's terms allow:
// its login and Google's internal endpoints are never touched here, since using that login outside the
// Antigravity runtime breaks the terms. The command runs no model turn and writes no conversation.
const USAGE = ['agy', '--print', '/usage', '--output-format', 'json', '--print-timeout', '60s']
const EVERY_MS = 5 * 60_000
let use: AgyLimits | undefined
let note = ''
let pending: Promise<void> | undefined

async function readOnce($: EngineInterface): Promise<void> {
  try {
    const answer = await $.process.run(USAGE, { timeoutMs: 90_000 })
    if (answer.exitCode !== 0) {
      note = `Agy quota unavailable (agy exited ${answer.exitCode})`
      return
    }
    const limits = agyLimits(answer.stdout, await $.clock.now())
    if (!limits) {
      note = 'Agy quota unavailable (agy gave no usage)'
      return
    }
    use = limits
    note = ''
  } catch {
    note = 'Agy quota unavailable'
  }
}

/** One read at a time: a second caller waits for the read already under way. */
export function refreshAgyPlan($: EngineInterface): Promise<void> {
  pending ??= readOnce($).finally(() => {
    pending = undefined
  })
  return pending
}

// ---------- Usage of a run ----------

const brain = (home: string) => `${home}/.gemini/antigravity-cli/brain`

/** An Agy conversation transcript (`brain/<id>/.system_generated/logs/transcript.jsonl`): its start and summed tokens. */
export const agyLogUsage = (text: string): LogUsage | undefined => {
  let startedAt: number | undefined
  let lastAt: number | undefined
  let tokens = 0
  let cached = 0
  for (const line of jsonLines(text)) {
    try {
      const step = JSON.parse(line) as { created_at?: unknown; input_tokens?: unknown; cache_read_tokens?: unknown; output_tokens?: unknown }
      if (typeof step.created_at === 'string') {
        const at = Date.parse(step.created_at)
        if (Number.isFinite(at)) {
          startedAt ??= at
          lastAt = at
        }
      }
      const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : 0)
      const read = num(step.cache_read_tokens)
      tokens += num(step.input_tokens) + read + num(step.output_tokens)
      cached += read
    } catch {
      // A step cut off while Agy writes it.
    }
  }
  return startedAt === undefined ? undefined : { startedAt, lastAt, tokens, cached }
}

// ---------- What a run did ----------

const EDITS = /^(?:edit_file|write_file|write_to_file|replace_file_content|multi_replace_file_content)$/
// Agy's own notes and scratch files, which are not the project's.
const OWN_FILES = /[\\/]antigravity-cli[\\/]brain[\\/]/
// The exit code stands above the command's output, where nothing the command printed can pass for it.
const exitIn = (text: string): number | null => {
  const head = text.split(/^(?:Command output|Output):/m)[0] ?? ''
  const hit = /^(?:The c|C)ommand exited with code (-?\d+)/m.exec(head)
  return hit ? Number(hit[1]) : null
}
// Agy writes each argument as JSON of its own (`"\"cargo test\""`).
const argument = (value: unknown): string => {
  if (typeof value !== 'string') return ''
  try {
    const inner: unknown = JSON.parse(value)
    return typeof inner === 'string' ? inner : value
  } catch {
    return value.replace(/^"/, '')
  }
}

type AgyRow = { step_index?: unknown; type?: unknown; status?: unknown; content?: unknown; exit_code?: unknown; tool_calls?: { name?: unknown; args?: Record<string, unknown> }[] }

/**
 * The commands and edits of a transcript. The result of a step's n-th tool call is the step n places after it. A
 * command moved to the background ends in a later system message that names its task.
 */
export const agySteps = (rows: readonly string[]): Step[] => {
  const parsed: AgyRow[] = []
  for (const line of rows) {
    try {
      parsed.push(JSON.parse(line) as AgyRow)
    } catch {
      // A step cut off while Agy writes it.
    }
  }
  const byIndex = new Map(parsed.map(row => [row.step_index, row]))
  const finished = new Map<string, number | null>()
  for (const { type, content } of parsed) {
    if (type !== 'SYSTEM_MESSAGE' || typeof content !== 'string') continue
    const hit = /content=Task id "([^"]+)" finished with result:\n([\s\S]*)/.exec(content)
    if (hit?.[1]) finished.set(hit[1], exitIn(hit[2] ?? ''))
  }
  const steps: Step[] = []
  for (const row of parsed) {
    if (typeof row.step_index !== 'number' || !Array.isArray(row.tool_calls)) continue
    for (const [n, call] of row.tool_calls.entries()) {
      const result = byIndex.get(row.step_index + 1 + n)
      // A refused call did nothing.
      if (result?.status === 'ERROR') continue
      const text = typeof result?.content === 'string' ? result.content : ''
      if (call.name === 'run_command') {
        const task = /running as a background task with task id: (\S+)/.exec(text)?.[1]
        const exit = typeof result?.exit_code === 'number' ? result.exit_code : task ? (finished.get(task) ?? null) : exitIn(text)
        steps.push({ kind: 'command', command: argument(call.args?.CommandLine), exit })
      } else if (EDITS.test(String(call.name))) {
        const path = argument(call.args?.Path ?? call.args?.TargetFile ?? call.args?.AbsolutePath)
        if (result && !OWN_FILES.test(path)) steps.push({ kind: 'edit' })
      }
    }
  }
  return steps
}

const CONVERSATION = new RegExp(`^(${UUID.source})$`, 'i')

export const agy: Harness = {
  id: 'agy',
  name: 'Agy',

  launch,
  // Write access lets the agent edit files in its working directory and no further: accept-edits mode, its terminal sandbox kept on.
  command({ exe, brief, access, model, effort, home, main, conversation }) {
    const reads = [main, ...(home ? SKILLS.map(path => `${home}/${path}`) : [])]
      .filter((path): path is string => !!path)
      .map(path => path.replace(/\\/g, '/'))
    const argv = [exe, '--mode', access === 'write' ? 'accept-edits' : 'plan', '--sandbox', '--settings', settingsFor(reads), '--output-format', 'text']
    if (model) argv.push('--model', model)
    if (effort) argv.push('--effort', effort)
    if (conversation) argv.push('--conversation', conversation)
    return { argv: [...argv, '--print', brief] }
  },
  settings(model, effort) {
    // Agy would end the run with an error after its row and worktree exist.
    if (effort === 'persistent') return { deny: 'effort "persistent" is for Codex with gpt-6.3-astra only; Agy has no persistent mode.' }
    // A model named with its effort (gemini-4-hydrogen-high) takes no other --effort: the CLI exits before any request.
    const named = /-(minimal|low|medium|high|xhigh|max)$/i.exec(model)?.[1]?.toLowerCase()
    if (named && effort && effort.toLowerCase() !== named)
      return { deny: `Agy model ${model} already sets effort ${named}. For effort ${effort}, pass model "${model.slice(0, -named.length)}${effort}" with no effort.` }
    return { model, effort: named ? '' : effort }
  },
  efforts: ['low', 'medium', 'high', 'xhigh'],
  can: { write: true, review: false, readMain: true, nameConversation: false },

  notes({ access, main }) {
    return [
      `Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders${main ? `, ${main} (read only)` : ''} or the paths in this brief: one refused action ends this run with no answer.`,
      'Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them.',
      ...(access === 'write' ? ['Do not commit: leave your changes in the working tree for the caller.'] : []),
    ]
  },
  closing: ({ access, windows }) => [
    ...(access === 'write' && windows ? [seePage('Open its screenshots with your file reader')] : []),
    CANNOT_START,
  ],
  tool: {
    cli: 'Agy CLI',
    read: 'Agy plan mode',
    write: 'Agy accept-edits mode with its sandbox on',
    reach: () =>
      "Agy can read only cwd, the repository's main checkout, its skill and plugin folders and the temp folder, and a refused action ends its run with no answer, so keep its briefs there. On Windows, Rust builds may need vcvars64.bat before Cargo. One dependency-free build linked successfully this way. cargo test was not checked.",
    effort: 'Agy refuses the run',
  },

  log: {
    /** Conversation ids. */
    folders: home => [{ dir: brain(home), prefix: '', kind: 'dir' }],
    path: (home, name) => `${brain(home)}/${name}/.system_generated/logs/transcript.jsonl`,
    usage: agyLogUsage,
    message(row) {
      const { type, content } = row as { type?: unknown; content?: unknown }
      // Agy wraps the prompt, and puts `/plan ` before one sent in plan mode.
      return type === 'USER_INPUT' && typeof content === 'string' ? content.replace(/^(?:<USER_REQUEST>\s*)?(?:\/plan\s+)?/, '') : undefined
    },
    share: (rows, from) => agyLogUsage(rows.slice(from).join('\n')),
    steps: agySteps,
    conversation: name => CONVERSATION.exec(name)?.[1],
  },

  // About 15 minutes on Gemini (measured, not documented) and Anthropic's 5-minute default on Claude models (docs/cache-reuse.md).
  cacheWindowMs: model => (/^claude/i.test(model ?? '') ? 5 * 60_000 : 15 * 60_000),
  effortMayKeepCache: false,

  plan: {
    everyMs: EVERY_MS,
    shown() {
      if (!use) return note ? { note } : undefined
      // Agy reports several model groups; only Gemini's windows show, in the 5h-then-7D order of the other lines.
      const group = use.groups.find(one => /gemini/i.test(one.name)) ?? use.groups[0]
      return {
        windows: {
          items: (group?.windows ?? []).map(part => ({ name: windowName(part.windowMinutes), part })),
          seenAt: use.seenAt,
          // Asked every 5 minutes: older figures, or a failed ask, say so beside them.
          staleAfter: EVERY_MS * 3,
        },
        note,
      }
    },
  },

  shell: {
    // Every subcommand of agy 1.5: none starts an agent.
    noAgent: ['changelog', 'usage', 'conversations', 'mic-serve'],
    inScript: ' --',
    model: ['--model', '-m'],
    effort: ['--effort', 'model_reasoning_effort'],
  },

  typicalMs: 15 * 60_000,
  // A round hoverer with a visor; it has no feet and floats on a thruster.
  look: {
    hue: '#6ea8ff',
    label: 'AGY',
    coat: { H: '#c2d9ff', B: '#6ea8ff', S: '#3f78d6', D: '#28508f', V: '#152238', W: '#e8f1ff' },
    body: {
      x: 2,
      y: 4,
      eyes: [7, 11],
      eyeRow: 8,
      lid: 'V',
      rows: [
        '.....HHHHHH.....',
        '...HHBBBBBBSS...',
        '..HBBBBBBBBBBS..',
        '.HBBVVVVVVVVBBS.',
        '.HBVVWWVVWWVVBS.',
        '.HBVVWWVVWWVVBS.',
        '.HBBVVVVVVVVBBS.',
        '..HBBBBBBBBBBS..',
        '...SBBBBBBBBS...',
        '....SSSSSSSS....',
        '......DDDD......',
      ],
    },
    motion:
      '.fig{animation:hover 2.4s ease-in-out infinite}@keyframes hover{50%{transform:translateY(-1.6px)}}' +
      '.flame{animation:flame .32s steps(2) infinite}@keyframes flame{50%{transform:scaleY(.55)}}',
    extra: '<path class="flame" d="M8 15h4v1h-1v1h-2v-1h-1z" fill="#ffb347"/>',
    hatDrop: 1,
    shadow: 4,
  },
}
