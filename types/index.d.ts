/** The CLIs the mod runs; each has a file in hooks/harness. */
export type HarnessId = 'codex' | 'agy' | 'copilot'

export type Kind = HarnessId | 'claude' | 'shell'

export type RunState = 'running' | 'done' | 'failed' | 'cancelled' | 'lost'

/** What a run is for. It picks the prop its character wears or holds; none is drawn without one. */
export type Task = 'review' | 'explore' | 'code'

/** A check a run made, as its own log has it. */
export type Check = {
  kind: 'test' | 'build' | 'lint' | 'types' | 'check'
  command: string
  /** Null when the log gives none. */
  exit: number | null
  /** The exit code is that of a longer command line, so it may not be this check's own. */
  partOfLine?: true
}

/** The checks a run made, in order, from its log and never from its words. */
export type Receipt = {
  checks: Check[]
  /** All of them; `checks` holds the latest. */
  count: number
  /** Whether files changed after the last check (after the start, when there was none). `maybe`: only a command that could have. */
  changedAfter: 'yes' | 'maybe' | 'no'
  /** Why there is nothing to say, when its log could not be read. */
  unknown?: string
}

/** Runs that report in one notice, kept until it is sent. */
export type RunGroup = {
  id: string
  name: string
  /** The turn still adding members: `main` or a subagent's id. */
  openIn?: string
  /** A member that ended has its state and what the notice says of it. */
  members: { id: string; state?: RunState; notice?: string }[]
}

export type Run = {
  id: string
  kind: Kind
  source: 'tool' | 'shell' | 'agent' | 'terminal'
  title: string
  model: string
  effort: string
  state: RunState
  startedAt: number
  endedAt?: number
  exitCode?: number | null
  summary: string
  output: string
  outputPath?: string
  outputTruncated?: boolean
  outputError?: string
  receipt?: Receipt
  /** The group it reports with. Never shared. */
  group?: string
  /** The Bash or PowerShell background task that carries this run. */
  taskId?: string
  /** The Terminal panel tab (`run_in_terminal`) this run types into. */
  tabId?: string
  /** Tokens served from cache, out of `tokens`. */
  cached?: number
  /** The log grew too large to read, so `tokens` and `cached` stop at the last counts seen. */
  usageCut?: boolean
  /** The harness's own log this run's usage comes from (a session file or a conversation id). */
  logId?: string
  /** Which of its kind's characters draws this run (a hat and a coat). */
  look?: number
  /** What the run is for, which picks its prop. Set when the run starts. */
  task?: Task
  /** The subagent this run is, as `$.agent.list()` names it. */
  agentId?: string
  tokens?: number
  /** AI credits of $0.01 this run cost, for a harness paid per use. */
  credits?: number
  steps?: number
  /** The git worktree a write run was given, made for it from the caller's HEAD. Never shared. */
  worktree?: string
  /** That worktree's branch. */
  branch?: string
  /** What a `run` tool run may do, kept so a follow-up gets the same. Never shared. */
  access?: 'read' | 'write'
  approvals?: 'review'
  /** Its conversation had automatic review, in this run or an earlier one. Unlike `approvals`, it grants a follow-up nothing. Never shared. */
  reviewed?: boolean
  /** The folder a `run` tool run works in, absolute. Never shared. */
  cwd?: string
  /** The earlier run whose conversation this one continues. Never shared. */
  resumes?: string
  /** When its conversation last sent a request, from its log's last timestamp (its modified time for a log over 4 MiB); its prompt cache ages from here. */
  lastRequestAt?: number
  /** Hidden from the pane by Clear ended, and kept so the result tool and a resume still find it. Never shared. */
  cleared?: boolean
}

/** A run as other sessions read it: never the output, nor a summary drawn from it. */
export type SharedRun = Omit<Run, 'output'>

export type SharedSession = {
  session: string
  project: string
  updatedAt: number
  runs: SharedRun[]
}

declare module 'claude-code' {
  interface PluginState {
    'harness-seer': {
      runs: Run[]
      others: SharedSession[]
      groups: RunGroup[]
      showAll: boolean
      autoOpened: boolean
    }
  }
}
