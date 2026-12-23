// GitHub Copilot CLI, run as `copilot -p`. Paid per use, so it is off until its owner turns it on, and every run is capped.

import { UUID, exeOf, jsonLines } from './shared'
import type { Harness, HostFacts, Launch, LogUsage, Options } from './types'

// ---------- What the owner allows ----------

const DEFAULT_MODEL = 'gpt-6-luna'
/** Copilot Fusion, which picks among models and bills each at its own rate. */
const FUSION = 'fusion'
/** The least the CLI takes, in AI credits of $0.01. */
const MIN_CREDITS = 30

const capOf = (options: Options): number => {
  const asked = Math.floor(Number(options.copilotCredits))
  return Number.isFinite(asked) ? Math.max(MIN_CREDITS, asked) : MIN_CREDITS
}
const allowedModels = (options: Options): string[] => [
  DEFAULT_MODEL,
  FUSION,
  ...String(options.copilotModels ?? '')
    .split(/[\s,]+/)
    .filter(Boolean),
]

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']

// ---------- Start ----------

// VS Code puts a shim of the same name on PATH, which may start another version than the CLI's own program.
const SHIM = /[\\/]copilot-shim[\\/]/i
const launch = ({ found }: HostFacts): Launch => ({
  exe: exeOf(found.filter(path => !SHIM.test(path)), 'copilot'),
  // Set in the user's environment, either would let the run approve its own requests.
  env: { COPILOT_ALLOW_ALL: 'false', COPILOT_ASSISTED_APPROVAL: 'false' },
})

// The only tools the model gets: it has no way to edit or to run a command at all. Copilot's sandbox alone would not
// do, since it covers commands only and lets them write in the working folder. Left out with the rest are the
// subagent and workflow tools, whose runs may use other models, and memory, skills, MCP and web tools.
const TOOLS = ['view', 'grep', 'glob']

// ---------- Usage of a run ----------

const sessions = (home: string) => `${home}/.copilot/session-state`

const CONVERSATION = new RegExp(`^(${UUID.source})$`, 'i')

/** A Copilot session log (`~/.copilot/session-state/<id>/events.jsonl`): its start, and its calls' tokens and credits summed. */
export const copilotLogUsage = (text: string): LogUsage | undefined => {
  let startedAt: number | undefined
  let lastAt: number | undefined
  let effort: string | undefined
  let tokens = 0
  let cached = 0
  let nano = 0
  const models = new Set<string>()
  const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : 0)
  for (const line of jsonLines(text)) {
    try {
      const row = JSON.parse(line) as { type?: unknown; timestamp?: unknown; data?: { usage?: Record<string, unknown> } }
      const at = typeof row.timestamp === 'string' ? Date.parse(row.timestamp) : NaN
      if (Number.isFinite(at)) startedAt ??= at
      const usage = row.type === 'session.usage_record' ? row.data?.usage : undefined
      if (!usage) continue
      if (Number.isFinite(at)) lastAt = at
      // Input counts what the cache served.
      tokens += num(usage.inputTokens) + num(usage.outputTokens)
      cached += num(usage.cacheReadTokens)
      // 10^9 nano AIU is one AI credit.
      nano += num((usage.copilotUsage as { totalNanoAiu?: unknown } | undefined)?.totalNanoAiu)
      if (typeof usage.model === 'string') models.add(usage.model)
      if (typeof usage.reasoningEffort === 'string') effort = usage.reasoningEffort
    } catch {
      // A line cut off while Copilot writes it.
    }
  }
  // Several models are Fusion's choice, or a small helper's: none of them is the run's model.
  return startedAt === undefined ? undefined : { startedAt, lastAt, tokens, cached, credits: nano / 1e9, model: models.size === 1 ? [...models][0] : undefined, effort }
}

export const copilot: Harness = {
  id: 'copilot',
  name: 'Copilot',

  off: options =>
    options.copilot === 'on'
      ? undefined
      : 'Copilot is off on this computer, since it is paid per use. To turn it on, its owner sets the harness-seer plugin option "copilot" to "on" and starts a new session.',

  launch,
  command({ exe, brief, model, effort, options, conversation, newConversation }) {
    // The CLI would otherwise hand over to a newer version it downloaded, whose limits nobody has checked.
    const argv = [exe, '--no-auto-update', '--model', model, '--max-ai-credits', String(capOf(options))]
    if (effort) argv.push('--reasoning-effort', effort)
    // Each holds alone: the tool list, the rules, which win over any allow rule, and the sandbox.
    argv.push(`--available-tools=${TOOLS.join(',')}`, '--deny-tool=write', '--deny-tool=shell', '--sandbox')
    argv.push('--disable-builtin-mcps', '--no-ask-user', '--no-color', '--silent')
    argv.push(conversation ? `--resume=${conversation}` : `--session-id=${newConversation}`)
    return { argv: [...argv, '--prompt', brief] }
  },
  settings(model, effort, options) {
    const allowed = allowedModels(options)
    const chosen = model || DEFAULT_MODEL
    if (!allowed.includes(chosen))
      return { deny: `Copilot model ${chosen} is not allowed here: use ${allowed.join(' or ')}. Its owner can allow it in the harness-seer plugin option "copilotModels".` }
    if (effort && !EFFORTS.includes(effort)) return { deny: `Copilot has no effort "${effort}": use ${EFFORTS.join(', ')}.` }
    // Fusion sets the effort of each model it picks.
    return { model: chosen, effort: chosen === FUSION ? '' : effort }
  },
  efforts: EFFORTS,
  can: { write: false, review: false, readMain: false, nameConversation: true },

  notes: () => [
    'You can view, grep and glob files in your folder and the temp folder, and nothing else: no commands, no edits, no web, no files elsewhere. Do not look for a way around that.',
    'Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them.',
  ],
  closing: () => ['If a check needs a command, name it at the end for the caller to run.'],
  tool: {
    cli: 'Copilot CLI (copilot -p)',
    read: 'Copilot with view and search tools only',
    reach: options =>
      `Copilot is paid per use, so use it only when the user asks for it. It has read runs only, in cwd and the temp folder, with no shell, so put a diff or command output it needs in the brief or a file there. It runs ${DEFAULT_MODEL} by default; pass model "${FUSION}" (Copilot Fusion, which bills every model it picks) only when the user names Fusion. Each conversation is capped at ${capOf(options)} AI credits ($${(capOf(options) / 100).toFixed(2)}), a soft cap: one reply can pass it.`,
    effort: 'Copilot takes low to max',
  },

  log: {
    /** Conversation ids. */
    folders: home => [{ dir: sessions(home), prefix: '', kind: 'dir' }],
    path: (home, name) => `${sessions(home)}/${name}/events.jsonl`,
    usage: copilotLogUsage,
    message(row) {
      const { type, data } = row as { type?: unknown; data?: { content?: unknown } }
      return type === 'user.message' && typeof data?.content === 'string' ? data.content : undefined
    },
    share: (rows, from) => copilotLogUsage(rows.slice(from).join('\n')),
    conversation: name => CONVERSATION.exec(name)?.[1],
  },

  // Its log gives GPT models 30 minutes (`cacheTtlSeconds`); 5 for the rest, whose window was not seen.
  cacheWindowMs: model => (/^gpt/i.test(model ?? '') ? 30 * 60_000 : 5 * 60_000),
  effortMayKeepCache: false,

  shell: {
    // The subcommands of copilot 1.0.116 that start no agent; `workflow` does.
    noAgent: ['init', 'config', 'version', 'sessions', 'memories', 'skill', 'instruction', 'lsp'],
    inScript: String.raw` (?:-p|--prompt)\b`,
    model: ['--model'],
    effort: ['--reasoning-effort'],
  },

  typicalMs: 3 * 60_000,
  // A little plane, nose up: goggles, wings out to the sides and a propeller of its own for a tail.
  look: {
    hue: '#e58fc6',
    label: 'COPILOT',
    coat: { H: '#f7cde6', B: '#e58fc6', S: '#b9609a', D: '#7f3d69', K: '#2a1424', G: '#fff0c2' },
    body: {
      x: 2,
      y: 4,
      eyes: [6, 12],
      eyeRow: 7,
      lid: 'K',
      rows: [
        '....HHHHHHHH....',
        '...HBBBBBBBBS...',
        '..KKKKKKKKKKKK..',
        '..KKGGKKKKGGKK..',
        '..KKGGKKKKGGKK..',
        '..SKKKKBBKKKKS..',
        'HHHBBBBBBBBBBSSS',
        'HBBBBBBBBBBBBBBS',
        '.SSSBBBBBBBBSSS.',
        '....SSSSSSSS....',
        '......DDDD......',
      ],
    },
    motion:
      '.fig{animation:sway 2s ease-in-out infinite}@keyframes sway{25%{transform:translate(.5px,-.9px)}75%{transform:translate(-.5px,-.9px)}}' +
      '.flame{animation:tail .3s steps(2) infinite}@keyframes tail{50%{transform:scaleX(.3)}}',
    extra: '<path class="flame" d="M7 15h6v1h-6z" fill="#f7cde6"/>',
    shadow: 4,
  },
}
