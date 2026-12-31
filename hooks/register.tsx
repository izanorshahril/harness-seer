import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderElement } from 'claude-code'

import type { Kind, Receipt, Run, RunGroup, RunState, SharedRun, SharedSession, Task } from '../types'
import { BG, EMPTY, MUTED, STATE_HUE, TEXT, TONE, bandSvg, critterSvg, kindHue } from './art'
import { HARNESSES, harnessFor, isHarnessId, refreshPlan } from './harness'
import { MAX_LOG, homeOf, lastLineWith, onWindows, whereIs } from './harness/shared'
import type { Access, Harness, Launch, Limit, LogUsage, Options } from './harness/types'
import type { TaskEnd } from './logic'
import {
  agentState,
  applyEnds,
  applyTabs,
  cacheStateOf,
  withChangedSettings,
  claimTabsByTitle,
  conversationOf,
  asSharedSession,
  asTask,
  compactCount,
  countRunning,
  creditText,
  elapsed,
  expectedMs,
  expandVars,
  flagValue,
  freshOthers,
  harnessInScript,
  harnessOf,
  hasReferences,
  hostPath,
  isQuiet,
  markReloaded,
  logFitsRun,
  lookOf,
  nextLook,
  progressOf,
  redact,
  refusedArguments,
  resumeRefusal,
  runLogSteps,
  runLogUsage,
  runMark,
  scriptsOf,
  share,
  stillRunning,
  summarize,
  tabIdOf,
  tail,
  taskEnds,
  taskOfAgent,
  taskOfRun,
  closingTokens,
  tokenText,
  toneOf,
  usageFigure,
  terminalTabTitles,
  terminalTabs,
  trimRuns,
  shownRuns,
  isRunId,
  usageTokens,
  withoutHeredocs,
} from './logic'
import { answerText, closeGroups, endMember, groupNotice, isReady, joinGroup, reloadGroups } from './notice'
import { receiptOf, receiptText } from './receipt'

const PANE = 'harness-seer'
const TITLE = 'Runs'
const RUN_TOOL = 'mcp__harness-seer__run'
const RESULT_TOOL = 'mcp__harness-seer__result'
const MAX_OUTPUT = 16000
const ANSWER_BYTES = 5 * 1024
const MAX_PROMPT = 24000
const KEEP_RUNS = 80
const SHARE_EVERY_MS = 10_000

// Keep one extra character to distinguish an exact fit. Never split a UTF-8 character.
const preview = (head: string) => {
  const bytes = new TextEncoder().encode(head)
  if (bytes.length <= ANSWER_BYTES) return { output: head, outputTruncated: false }
  let end = ANSWER_BYTES
  while (((bytes[end] ?? 0) & 0xc0) === 0x80) end--
  const prefix = new TextDecoder().decode(bytes.subarray(0, end))
  return { output: head.startsWith('\uFEFF') ? '\uFEFF' + prefix : prefix, outputTruncated: true }
}

// fs.write creates parents but replaces the file and rejects writes above 4 MiB.
// For larger transcripts append raw stdin in bounded blocks. Neither path nor text is shell code.
const transcript = ($: EngineInterface, path: string | undefined, windows: boolean) => {
  const block = 1024 * 1024
  let pending = ''
  let started = false
  let error = path ? '' : 'No home directory for run output.'
  const flush = async (text: string) => {
    if (!path || error) return
    try {
      if (!started) {
        await $.fs.write(path, text)
        started = true
        return
      }
      const argv = windows
        ? ['pwsh.exe', '-NoProfile', '-NonInteractive', '-Command',
            '$ErrorActionPreference="Stop"; $f=[IO.File]::Open($env:HS_OUTPUT,"Append"); try { [Console]::OpenStandardInput().CopyTo($f) } finally { $f.Dispose() }']
        : ['sh', '-c', 'cat >> "$HS_OUTPUT"']
      const result = await $.process.run(argv, { env: { HS_OUTPUT: path }, stdin: text })
      if (result.exitCode !== 0) throw new Error('append failed')
    } catch {
      error = 'Could not save complete run output.'
    }
  }
  return {
    async add(text: string) {
      if (error) return
      pending += text
      while (pending.length > block) {
        const end = /[\uD800-\uDBFF]/.test(pending.charAt(block - 1)) ? block - 1 : block
        await flush(pending.slice(0, end))
        pending = pending.slice(end)
      }
    },
    async finish() {
      await flush(pending)
      return error
    },
  }
}

const runs = atom({ plugin: 'harness-seer', key: 'runs' } as const, [])
const others = atom({ plugin: 'harness-seer', key: 'others' } as const, [])
const groups = atom({ plugin: 'harness-seer', key: 'groups' } as const, [])
const showAll = atom({ plugin: 'harness-seer', key: 'showAll' } as const, false)
const autoOpened = atom({ plugin: 'harness-seer', key: 'autoOpened' } as const, false)
// Usage columns, in cells: the label fits a five-letter name and `used`, a window fits `5h 100%`, each with a cell to spare.
const LIMIT_LABEL_W = 11
const LIMIT_CELL_W = 8
// How many running characters move at once; the rest hold still.
const MAX_MOVING = 4

// Stop handles of child processes this copy of the module started.
const stops = new Map<string, () => void>()
// Task ends seen before their run knew its task id: a short task can end while its Bash call returns.
const early = new Map<string, TaskEnd>()
const KEEP_EARLY = 50
// Conversations a follow-up is continuing, from just before its row exists until it ends.
const resuming = new Set<string>()
let seq = 0

const rememberEarly = (ends: readonly TaskEnd[]) => {
  for (const end of ends) {
    early.delete(end.taskId)
    early.set(end.taskId, end)
  }
  for (const key of early.keys()) {
    if (early.size <= KEEP_EARLY) break
    early.delete(key)
  }
}

/** A folder as a later follow-up can find it, after the session has moved. */
const absolute = async ($: EngineInterface, path: string | undefined): Promise<string | undefined> => {
  if (path && /^(?:[A-Za-z]:[\\/]|[\\/])/.test(path)) return path
  const base = await $.session.cwd().catch(() => undefined)
  return base && path ? `${base.replace(/[\\/]$/, '')}/${path}` : base
}

/** Finds a harness's program and the environment it needs. */
const launchOf = async ($: EngineInterface, harness: Harness): Promise<Launch> => {
  try {
    const windows = await onWindows($)
    return harness.launch({
      windows,
      path: windows ? ((await $.env.get('PATH')) ?? (await $.env.get('Path'))) : undefined,
      home: await homeOf($),
      found: windows ? await whereIs($, harness.id) : [],
      pwsh: windows ? await whereIs($, 'pwsh') : [],
    })
  } catch {
    return { exe: harness.id }
  }
}

type Place = { cwd?: string; worktree?: string; branch?: string } | { deny: string }

const git = ($: EngineInterface, args: string[], cwd?: string) =>
  $.process.run(['git', ...args], { cwd, timeoutMs: 120_000 }).catch(() => undefined)

/** A write run gets its own worktree from the caller's HEAD, unless cwd is not in a git repository. */
const placeRun = async ($: EngineInterface, id: string, cwd: string | undefined): Promise<Place> => {
  const top = await git($, ['rev-parse', '--show-toplevel'], cwd)
  if (!top || top.exitCode !== 0) return { cwd }
  const root = top.stdout.trim()
  const prefix = ((await git($, ['rev-parse', '--show-prefix'], cwd))?.stdout ?? '').trim().replace(/\/$/, '')
  const home = await homeOf($)
  if (!home) return { deny: 'Could not find the home folder for the run\'s worktree. Pass worktree: false to run in place.' }
  const name = (root.split(/[\\/]/).pop() || 'repo').replace(/[^\w.-]/g, '_')
  const worktree = `${home.replace(/\\/g, '/')}/.claude/harness-seer/worktrees/${name}-${id}`
  const branch = `harness/${id}`
  const added = await git($, ['worktree', 'add', '-b', branch, worktree, 'HEAD'], root)
  if (!added || added.exitCode !== 0) {
    const why = (added?.stderr || 'git did not start').trim().slice(0, 300)
    return { deny: `Could not create a worktree for the run: ${why} Pass worktree: false to run in place.` }
  }
  return { cwd: prefix ? `${worktree}/${prefix}` : worktree, worktree, branch }
}

type Project = { main?: string; guide?: string }

/** The main checkout behind cwd, and its agent instructions when cwd's own worktree lacks them (they may be git-ignored). */
const projectOf = async ($: EngineInterface, cwd: string | undefined): Promise<Project> => {
  const dirs = await git($, ['rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir'], cwd)
  if (!dirs || dirs.exitCode !== 0) return {}
  const [top = '', common = ''] = dirs.stdout.split(/\r?\n/).map(line => line.trim())
  if (!/[\\/]\.git$/.test(common)) return {}
  const main = common.replace(/[\\/]\.git$/, '')
  if (main === top) return { main }
  const has = (path: string) => $.fs.exists(path).catch(() => false)
  for (const name of ['AGENTS.md', 'CLAUDE.md']) {
    if (await has(`${top}/${name}`)) return { main }
    if (await has(`${main}/${name}`)) return { main, guide: `${main}/${name}` }
  }
  return { main }
}

/** What the agent is told about where it runs, so it does not spend turns finding out. */
const launchNote = (
  id: string,
  harness: Harness,
  access: Access,
  place: { worktree?: string; branch?: string },
  shell: string | undefined,
  project: Project = {},
  earlier?: { id: string; access: Access },
  effort = '',
  review = false,
  windows = false,
) => {
  const facts = { access, shell, main: project.main, effort, review, windows }
  const lines: string[] = []
  if (earlier) {
    const limits =
      earlier.access === access
        ? 'with the same limits'
        : access === 'write'
          ? 'but you may now edit files in it, which you could not before'
          : 'but you may no longer edit files'
    lines.push(
      `It continues your run ${earlier.id} in the same folder${place.worktree ? `, the git worktree ${place.worktree} on branch ${place.branch}` : ''}, ${limits}. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed.`,
    )
  } else if (place.worktree) {
    lines.push(
      `You are in a new git worktree, ${place.worktree}, on branch ${place.branch}, made from the caller's HEAD. Uncommitted and git-ignored files of the caller's checkout are not here: read any brief by the absolute path you were given.`,
    )
  }
  if (project.guide && harness.can.readMain && !earlier) lines.push(`This project's instructions are not in your folder: read ${project.guide} first.`)
  lines.push(...harness.notes(facts))
  lines.push(
    "Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it.",
  )
  lines.push(...harness.closing(facts))
  return `${runMark(id)} ${lines.join(' ')}\n\n`
}

type Earlier = { run: Run & { access: Access; cwd: string; logId: string }; conversation: string }

/** The run a follow-up continues, or why it cannot: never another conversation in its place. */
const earlierOf = async (
  $: EngineInterface,
  input: { resume?: unknown; cwd?: unknown; worktree?: unknown },
  harness: Harness,
): Promise<Earlier | { deny: string }> => {
  const id = input.resume
  if (typeof id !== 'string' || !id) return { deny: 'resume must be the id of an earlier run.' }
  if (input.cwd !== undefined || input.worktree !== undefined) return { deny: "resume keeps the earlier run's folder: leave out cwd and worktree." }
  const find = async () => (await read($, runs)).find(run => run.id === id)
  // A run that ended within seconds may not have claimed its log yet. A pass already under way may have missed it.
  for (let pass = 0; pass < 2 && (await find())?.logId === undefined; pass += 1) await syncUsage($)
  const refusal = resumeRefusal(await read($, runs), id, harness.id)
  if (refusal) return { deny: refusal }
  const run = await find()
  const conversation = conversationOf(harness.id, run?.logId)
  if (!run?.access || !run.cwd || !run.logId || !conversation) return { deny: `Run ${id} cannot be resumed.` }
  const has = (path: string) => $.fs.exists(path).catch(() => false)
  if (!(await has(run.cwd))) return { deny: `The folder of run ${id} is gone: ${run.cwd}. Start a new run.` }
  const home = await homeOf($)
  if (!home || !(await has(harness.log.path(home, run.logId)))) return { deny: `The conversation of run ${id} is no longer on disk. Start a new run.` }
  const fresh = await withLastRequest($, run)
  return { run: { ...fresh, access: run.access, cwd: run.cwd, logId: run.logId }, conversation }
}

const newId = (kind: Kind, now: number) => {
  seq += 1
  return `${kind}-${now.toString(36)}-${seq}`
}

// Variables a command may name a script folder by; only these are read from the environment,
// each by its literal name so the engine can list what the mod reads.
const folderVars = async ($: EngineInterface): Promise<Record<string, string | undefined>> => ({
  HOME: await $.env.get('HOME'),
  USERPROFILE: await $.env.get('USERPROFILE'),
  TEMP: await $.env.get('TEMP'),
  TMP: await $.env.get('TMP'),
  TMPDIR: await $.env.get('TMPDIR'),
  LOCALAPPDATA: await $.env.get('LOCALAPPDATA'),
  APPDATA: await $.env.get('APPDATA'),
})

// ---------- Usage from the harnesses' own logs ----------
// Each harness writes a log a run. A run claims the one that appeared after it started: the names present
// at its start are noted, so an older log is never taken for it.

const seenLogs = new Map<string, Set<string>>()
const USAGE_GRACE_MS = 3 * 60_000
// How many new logs one pass may read for a run.
const MAX_CANDIDATES = 5
let usagePending: Promise<void> | undefined

/** The logs a run could have written. None too large to read is among them. */
const logNames = async ($: EngineInterface, harness: Harness, home: string, at: number): Promise<string[]> => {
  const names: string[] = []
  for (const { dir, prefix, kind } of harness.log.folders(home, at)) {
    if (!(await $.fs.exists(dir))) continue
    for (const entry of await $.fs.list(dir)) {
      if (entry.kind === kind && (kind === 'dir' || (entry.name.endsWith('.jsonl') && entry.size < MAX_LOG))) names.push(prefix + entry.name)
    }
  }
  return names
}

/** Notes the logs already there when a harness run starts. */
const noteLogs = async ($: EngineInterface, run: Run) => {
  const harness = harnessFor(run.kind)
  if (!harness) return
  try {
    const home = await homeOf($)
    if (home) seenLogs.set(run.id, new Set(await logNames($, harness, home, run.startedAt)))
  } catch {
    // Usage then comes from matching start times alone.
  }
}

/**
 * When a conversation last sent a request: the last time its log records. A log over 4 MiB is not read, so its
 * modified time stands in, which on Windows can lag a log's last write by many minutes while it is open.
 */
const lastRequestOf = async ($: EngineInterface, harness: Harness, home: string, name: string): Promise<number | undefined> => {
  const path = harness.log.path(home, name)
  const cut = path.lastIndexOf('/')
  const file = path.slice(cut + 1)
  const entry = (await $.fs.list(path.slice(0, cut)).catch(() => [])).find(one => one.kind === 'file' && one.name === file)
  if (!entry) return undefined
  if (entry.size < MAX_LOG) {
    const text = await $.fs.read(path).catch(() => '')
    const at = harness.log.usage(text)?.lastAt
    if (at) return at
  }
  return Number.isFinite(entry.mtimeMs) && entry.mtimeMs > 0 ? entry.mtimeMs : undefined
}

/**
 * A run with its last request brought up to date from its log, which a later resume, or the CLI used by hand,
 * may have gone on writing. The newer time is kept on the row.
 */
const withLastRequest = async ($: EngineInterface, run: Run): Promise<Run> => {
  const harness = harnessFor(run.kind)
  if (!harness || !run.logId) return run
  const home = await homeOf($).catch(() => undefined)
  const at = home ? await lastRequestOf($, harness, home, run.logId).catch(() => undefined) : undefined
  if (at === undefined || at <= (run.lastRequestAt ?? 0)) return run
  await patchRun($, run.id, { lastRequestAt: at }).catch(() => undefined)
  return { ...run, lastRequestAt: at }
}

/** A run's usage from a log. A run of the `run` tool must find its own brief there; others go by the log's start. */
const readUsage = async ($: EngineInterface, run: Run, harness: Harness, home: string, name: string) => {
  const text = await $.fs.read(harness.log.path(home, name))
  return run.source === 'tool' && run.access ? runLogUsage(harness.id, text, run.id) : harness.log.usage(text)
}

/** One usage pass at a time: a pass still reading logs is not doubled by the next tick. */
const syncUsage = ($: EngineInterface): Promise<void> => {
  usagePending ??= syncUsageOnce($).finally(() => {
    usagePending = undefined
  })
  return usagePending
}

/** Fills tokens, cached share and, where its log has them, the model and effort, from each run's own log. */
const syncUsageOnce = async ($: EngineInterface) => {
  try {
    const now = await $.clock.now()
    const list = await read($, runs)
    const due = list.filter(
      run =>
        isHarnessId(run.kind) &&
        run.source !== 'agent' &&
        (run.state === 'running' || now - (run.endedAt ?? now) < USAGE_GRACE_MS),
    )
    if (due.length === 0) return
    const home = await homeOf($)
    if (!home) return
    const claimed = new Set(list.map(run => run.logId).filter(Boolean))
    for (const run of due) {
      const harness = harnessFor(run.kind)
      if (!harness) continue
      let name = run.logId
      let usage: LogUsage | undefined
      if (name) {
        usage = await readUsage($, run, harness, home, name).catch(() => undefined)
        // Past the size limit its last row still has the total, which is this run's own when no other run shares the conversation.
        const word = harness.log.totalOn
        if (!usage && word && list.every(one => one.id === run.id || one.logId !== run.logId))
          usage = harness.log.usage(await lastLineWith($, harness.log.path(home, name), word))
      } else {
        const seen = seenLogs.get(run.id)
        const fresh = (await logNames($, harness, home, run.startedAt)).filter(one => !claimed.has(one) && !seen?.has(one))
        // The nearest start after the run's own wins.
        let best: { name: string; usage: LogUsage } | undefined
        // At most a few candidates a pass, so a busy log folder does not stall the host.
        for (const one of fresh.slice(-MAX_CANDIDATES)) {
          const found = await readUsage($, run, harness, home, one).catch(() => undefined)
          if (!found?.startedAt || !logFitsRun(found.startedAt, run.startedAt)) continue
          if (!best || Math.abs(found.startedAt - run.startedAt) < Math.abs((best.usage.startedAt ?? 0) - run.startedAt)) best = { name: one, usage: found }
        }
        if (best) {
          name = best.name
          usage = best.usage
          claimed.add(best.name)
        }
      }
      if (!name || !usage) {
        // Its log was read before and no longer is: past the size limit, the counts stay at the last ones seen.
        if (run.logId && run.cached !== undefined && !run.usageCut) await patchRun($, run.id, { usageCut: true })
        continue
      }
      const found = usage
      const logId = name
      // A follow-up's part of the log ends at its own last request, which is the conversation's latest too.
      const lastRequestAt = Math.max(found.lastAt ?? 0, run.lastRequestAt ?? 0)
      await patchRun($, run.id, {
        logId,
        ...(lastRequestAt ? { lastRequestAt } : {}),
        tokens: found.tokens || run.tokens,
        cached: found.cached,
        usageCut: undefined,
        ...(found.credits === undefined ? {} : { credits: found.credits }),
        ...(found.model && (!run.model || run.model === 'default') ? { model: found.model } : {}),
        // The log wins: a CLI may quietly run another level when the model lacks the one asked for.
        ...(found.effort ? { effort: found.effort } : {}),
      })
    }
  } catch {
    // The next pass tries again.
  }
}

/** The checks a run made, from its own log; undefined for a harness whose log gives no commands. */
const receiptFor = async ($: EngineInterface, harness: Harness, id: string): Promise<Receipt | undefined> => {
  if (!harness.log.steps) return undefined
  const unknown = (why: string): Receipt => ({ checks: [], count: 0, changedAfter: 'no', unknown: why })
  try {
    const name = (await read($, runs)).find(run => run.id === id)?.logId
    const home = await homeOf($)
    if (!name || !home) return unknown('its log was not found')
    const path = harness.log.path(home, name)
    const cut = path.lastIndexOf('/')
    const entry = (await $.fs.list(path.slice(0, cut))).find(one => one.name === path.slice(cut + 1))
    if (entry && entry.size >= MAX_LOG) return unknown('its log is over 4 MB')
    const steps = runLogSteps(harness.id, await $.fs.read(path), id)
    return steps ? receiptOf(steps) : unknown('its log could not be read')
  } catch {
    return unknown('its log could not be read')
  }
}

/** Sends a notice. One that does not get in is said on screen, never dropped without a word. */
const notify = async ($: EngineInterface, text: string, name: string) => {
  try {
    const sent = await $.prompt.submit({ text })
    if (sent.drop === undefined) return
  } catch {
    // Said below.
  }
  $.ui.toast(`${name} ended, but its notice was not delivered: see /runs`)
}

/** Groups are kept with the conversation, so one still ends when the session is closed and resumed. */
const editGroups = ($: EngineInterface, edit: (list: readonly RunGroup[]) => RunGroup[]) => update($, groups, list => edit(list), { lasts: 'transcript' })

/** Sends the one notice of each group whose members have all ended. Taking it off the list is what claims it. */
const wakeGroups = async ($: EngineInterface) => {
  if (!(await read($, groups)).some(isReady)) return
  let ready: RunGroup[] = []
  await editGroups($, list => {
    ready = list.filter(isReady)
    return list.filter(one => !isReady(one))
  })
  for (const group of ready) await notify($, groupNotice(group), `Group ${group.name}`)
}

/** Hands a run's notice to its group, or sends it when no group waits for it. */
const report = async ($: EngineInterface, id: string, state: RunState, text: string, title: string) => {
  const waiting = (await read($, groups).catch((): RunGroup[] => [])).some(group => group.members.some(one => one.id === id && !one.state))
  if (!waiting) return notify($, `[harness-seer] ${text}`, title)
  try {
    await editGroups($, list => endMember(list, id, state, text))
  } catch {
    // The engine keeps only so much text with a conversation. The report goes out alone and the group keeps a line.
    await notify($, `[harness-seer] ${text}`, title)
    await editGroups($, list => endMember(list, id, state, `Run ${id} ended: ${state}. It was too long to report here, so it was reported alone.`)).catch(() => undefined)
  }
  await wakeGroups($)
}

const sharedDir = async ($: EngineInterface) => {
  const home = await homeOf($)
  return home ? `${home}/.claude/harness-seer/sessions` : undefined
}

// One sync at a time, so a slow periodic pass cannot write an older list over Clear's.
let syncing: Promise<void> = Promise.resolve()
const syncShared = ($: EngineInterface): Promise<void> => {
  syncing = syncing.then(() => syncOnce($))
  return syncing
}

/** Writes this session's runs and reads the others'. Sharing never breaks the session. */
const syncOnce = async ($: EngineInterface) => {
  try {
    const dir = await sharedDir($)
    if (!dir) return
    const self = await $.session.id()
    const now = await $.clock.now()
    const mine = await read($, runs)
    const file = `${dir}/${self}.json`
    // Once written, the file is kept current, so clearing the list clears it for others too.
    if (mine.length > 0 || (await $.fs.exists(file))) {
      await $.fs.write(file, JSON.stringify(share(self, await $.session.root(), now, mine)))
    }
    if (!(await $.fs.exists(dir))) return
    const found: SharedSession[] = []
    for (const entry of await $.fs.list(dir)) {
      if (entry.kind !== 'file' || !entry.name.endsWith('.json') || entry.name === `${self}.json`) continue
      try {
        const one = asSharedSession(JSON.parse(await $.fs.read(`${dir}/${entry.name}`)))
        if (one) found.push(one)
      } catch {
        // Another session is mid-write, or the file is not one; the next pass reads it again.
      }
    }
    await update($, others, () => freshOthers(found, self, now))
  } catch {
    // The pane shows this session alone until the next pass.
  }
}

/** Ended subagents that no turn.complete reported, such as a stopped one. */
const syncAgents = async ($: EngineInterface) => {
  try {
    const live = await $.agent.list()
    const now = await $.clock.now()
    await update($, runs, list =>
      list.map(run => {
        if (run.state !== 'running' || !run.agentId) return run
        const state = agentState(live.find(one => one.id === run.agentId)?.status ?? '')
        return state ? { ...run, state, endedAt: now } : run
      }),
    )
  } catch {
    // The next pass tries again.
  }
}

const TERMINAL_RUN = 'mcp__terminal__run_in_terminal'
const TERMINAL_STOP = 'mcp__terminal__stop_terminal_tab'

/** A tool result's text, whether it came back as MCP content blocks, `{ text }` or a plain string. */
const textOf = (value: unknown): string => {
  if (typeof value === 'string') return value
  // An MCP tool's result may come as its bare array of content blocks.
  if (Array.isArray(value)) return value.map(block => textOf(block)).join('\n')
  const blocks = (value as { content?: unknown } | undefined)?.content
  if (Array.isArray(blocks)) return blocks.map(block => (block as { text?: unknown })?.text ?? '').join('\n')
  const text = (value as { text?: unknown } | undefined)?.text
  return typeof text === 'string' ? text : JSON.stringify(value ?? '')
}

/**
 * Whether a row is the engine's own task notice. One that waits for an idle session comes as a
 * `task-notification` row; one delivered into a running turn comes as the engine's `queued_command`
 * attachment under the engine's notification banner, and only counts in that form, not as a prompt that quotes one.
 */
const isNotificationRow = (e: { origin?: { kind?: string }; message?: { type?: string; name?: string } }, text: string) => {
  if (e.origin?.kind === 'task-notification') return true
  return (
    e.origin?.kind === 'engine' &&
    e.message?.type === 'attachment' &&
    e.message?.name === 'queued_command' &&
    text.includes('<task-notification>') &&
    (text.trimStart().startsWith('<task-notification>') || text.includes('[SYSTEM NOTIFICATION - NOT USER INPUT]'))
  )
}

/** Terminal-tab runs that ended: their tab closed, or its shell is back at the prompt. */
const syncTabs = async ($: EngineInterface) => {
  try {
    if (!(await read($, runs)).some(run => run.state === 'running' && run.source === 'terminal')) return
    // The Terminal panel's server, asked directly; failing that, through its tool.
    const text = textOf(
      await $.mcp.call('terminal', 'list_terminal_tabs').catch(() => $.tool.call({ tool: 'mcp__terminal__list_terminal_tabs' } as never)),
    )
    const tabs = terminalTabs(text)
    if (!tabs) return
    const now = await $.clock.now()
    await update($, runs, list => applyTabs(claimTabsByTitle(list, terminalTabTitles(text)), tabs, now))
  } catch {
    // No Terminal panel here (the CLI), or it did not answer; the next pass tries again.
  }
}

const openOnce = async ($: EngineInterface, setting: string) => {
  if (setting === 'never' || (await read($, autoOpened))) return
  await update($, autoOpened, () => true)
  void $.ui.open({ id: PANE, title: TITLE })
}

/** Where a run's full output is saved, or undefined with no home folder. */
const outputPathOf = async ($: EngineInterface, id: string): Promise<string | undefined> => {
  const home = await homeOf($).catch(() => undefined)
  const session = await $.session.id().catch(() => undefined)
  return home ? `${home}/.claude/harness-seer/output/${session ?? 'local'}/${id}.txt` : undefined
}

const startRun = async ($: EngineInterface, setting: string, run: Run) => {
  await noteLogs($, run)
  await update($, runs, list => {
    const looked = run.look === undefined ? { ...run, look: nextLook(list, run.kind) } : run
    return trimRuns([...list.filter(one => one.id !== run.id), looked], KEEP_RUNS)
  })
  await openOnce($, setting)
}

const patchRun = ($: EngineInterface, id: string, patch: Partial<Run>) =>
  update($, runs, list => list.map(one => (one.id === id ? { ...one, ...patch } : one)))

/** A harness command's model and effort flags; another program's `-m` (`python -m`) is not a model. */
const specOf = (kind: Kind, typed: string) => {
  const flags = harnessFor(kind)?.shell
  if (!flags) return { model: 'default', effort: 'default' }
  const command = withoutHeredocs(typed)
  return {
    model: flagValue(command, flags.model) || 'default',
    effort: flagValue(command, flags.effort) || 'default',
  }
}

/** Which harness a shell command runs, looking one level into a script it names. */
const kindOfCommand = async ($: EngineInterface, typed: string, among: readonly Harness[]): Promise<Kind | undefined> => {
  const command = withoutHeredocs(typed)
  const direct = harnessOf(command, among)
  if (direct) return direct
  // `S=/x; python $S/a.py` names its script through a variable; put the values in before reading.
  let expanded = command
  if (hasReferences(command)) {
    expanded = expandVars(command, await folderVars($))
  }
  for (const path of scriptsOf(expanded)) {
    // A Git Bash path (`/c/Users/...`) is tried as written, then as Windows spells it.
    for (const candidate of new Set([path, hostPath(path)])) {
      try {
        const inside = harnessInScript(await $.fs.read(candidate), among)
        if (inside) return inside
        break
      } catch {
        // Not a readable file here; the name was only a word, or the path needs the other spelling.
      }
    }
  }
  return undefined
}

/** A span as the pane writes it: 45s, 3m05s, 2h10m, 3d4h. */
const clock = (ms: number) => {
  const hours = Math.floor(Math.max(0, ms) / 3_600_000)
  if (hours >= 48) return `${Math.floor(hours / 24)}d${hours % 24}h`
  return elapsed({ startedAt: 0, endedAt: Math.max(0, ms) }, 0)
}

/** `A or B`, `A, B or C`. */
const anyOf = (words: readonly string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words.at(-1)}` : (words[0] ?? ''))

/** The `run` tool as the model reads it, each harness adding what is true of it alone. */
const runTool = (among: readonly Harness[], options: Options) => {
  const parts = among.map(one => one.tool)
  const each = (pick: (part: Harness['tool']) => string | undefined) => parts.map(pick).filter((text): text is string => !!text)
  const sentences = (pick: (part: Harness['tool']) => string | undefined) => each(pick).map(text => ` ${text}`).join('')
  return {
    description:
      `Start a ${anyOf(each(part => part.cli))} run in the background and track it in the Runs pane. access "read" (default) is for reviews and research: ${each(part => part.read).join(', ')}, run in cwd. access "write" is for implementation: the agent edits files itself (${each(part => part.write).join(', ')}), by default in a new git worktree made from HEAD of cwd's repository on branch harness/<run id>; the result names the worktree and branch. That worktree lacks the checkout's uncommitted and git-ignored files, so give briefs by absolute path, or pass worktree: false to edit cwd in place (needed to change uncommitted work).${sentences(part => part.commits)} Resume a warm reviewer with write access only if you want edits in its original folder. A resume creates no worktree. Keep the same model and effort and send only confirmed findings (path:line, reason, expected behaviour). For a separate worktree or a cold cache, start a new write run at medium effort with those findings. To fix uncommitted changes, pass the folder that has them, such as the worktree of an earlier run, as cwd with worktree: false; a new worktree would not have them. To ask an ended run about its answer or findings, pass resume: "<its run id>": the same conversation goes on in the same folder. Resume while its prompt cache is likely warm (its notice says how long); after that, a resume sends the whole conversation again uncached. Keep its model and effort: a new model re-reads the whole conversation uncached, and a new effort may too. A cwd outside any git repository runs in place.${sentences(part => part.reach?.(options))} A run that must look at a page needs access "write", a review too, since a read run cannot start a browser. Run builds, commits and browser checks they could not do yourself. Returns a run id at once; when the run ends, a notice brings its answer (cut past 2,000 characters, with the output file's path) and the checks its log shows, so do not poll. Do not pass secrets in the prompt.`,
    efforts: [...new Set(among.flatMap(one => one.efforts))],
    effort: `${each(part => part.effort).join(', and ')}.${sentences(part => part.effortMore)}`,
    approvals: `${sentences(part => part.approvals).trim()} Inherited on write resumes. Otherwise escalation is refused.`,
  }
}

export const register: Register = (on, options) => {
  const setting = String((options as { autoOpen?: unknown } | undefined)?.autoOpen ?? 'first-run')
  // Usage reads as percent used by default, as Claude shows it; `left` reads it as Codex does.
  const usageShows: 'used' | 'left' = (options as { usageShows?: unknown } | undefined)?.usageShows === 'left' ? 'left' : 'used'

  const settings: Options = (options as Options | undefined) ?? {}
  const among = HARNESSES.filter(one => !one.off?.(settings))
  const off = HARNESSES.filter(one => !among.includes(one))

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    // A reload loses the children of the previous copy; background tasks, subagents and terminal tabs outlive it.
    const now = await $.clock.now()
    await update($, runs, list => markReloaded(list, id => stops.has(id), now))
    if ((await read($, groups)).length > 0) {
      const rows = await read($, runs)
      await editGroups($, list => reloadGroups(list, rows, id => stops.has(id)))
    }
    // Not awaited: a notice waits for the session, which waits for this hook.
    void wakeGroups($).catch(() => undefined)
    await $.command.register({ name: 'runs', description: `Show ${among.map(one => one.name).join(', ')}, subagent and background runs in a pane` })
    const tool = runTool(among, settings)
    await $.tool.register({
      name: 'run',
      isDeferred: false,
      description: tool.description,
      inputSchema: {
        type: 'object',
        properties: {
          harness: {
            type: 'string',
            // One that is off stays listed, so a call for it reaches the answer that says how to turn it on.
            enum: HARNESSES.map(one => one.id),
            ...(off.length ? { description: `Off on this computer: ${off.map(one => one.id).join(', ')}.` } : {}),
          },
          prompt: { type: 'string', description: 'The full brief for the external agent.' },
          title: { type: 'string', description: 'Short label for the pane.' },
          model: { type: 'string', description: 'Model id; omit for the CLI default.' },
          effort: {
            type: 'string',
            enum: tool.efforts,
            description: tool.effort,
          },
          access: {
            type: 'string',
            enum: ['read', 'write'],
            description: 'read (default): no file edits. write: may edit files inside cwd.',
          },
          approvals: {
            type: 'string',
            enum: ['review'],
            description: tool.approvals,
          },
          task: {
            type: 'string',
            enum: ['review', 'explore', 'code'],
            description:
              'What the run is for; its character wears or holds a prop for it. review: glasses. explore: binoculars or a compass, for exploring a codebase or researching the web. code: a pickaxe, hammer or gamepad. Default: review for read, code for write.',
          },
          cwd: { type: 'string', description: 'Working directory, or the repository a write run\'s worktree is made from; default the session cwd.' },
          worktree: {
            type: 'boolean',
            description: 'Write access only. true (default): run in a new git worktree. false: edit cwd in place.',
          },
          group: {
            type: 'string',
            description: 'A name shared by runs you start in one turn: they wake you once, when the last has ended, failures first.',
          },
          resume: {
            type: 'string',
            description:
              'Id of an ended run of this session and harness to continue with this prompt. Keeps its folder, access, model and effort unless you pass access, model or effort. Not with cwd or worktree.',
          },
        },
        required: ['harness', 'prompt'],
      },
    })
    await $.tool.register({
      name: 'result',
      isDeferred: false,
      description: 'Read an ended run by id: output holds up to the first 5 KiB of the answer (if outputTruncated, read outputPath) and receipt every check in its log. Without an id, lists recent runs.',
      inputSchema: { type: 'object', properties: { id: { type: 'string' } } },
    })
    $.clock.every(1000, () => {
      if (stops.size > 0) $.ui.invalidate('ui.render')
    })
    $.clock.every(SHARE_EVERY_MS, () => {
      void syncAgents($)
        .then(() => syncTabs($))
        .then(() => syncUsage($))
        .then(() => syncShared($))
    })
    for (const { id, plan } of among) {
      if (!plan) continue
      const refresh = () => void refreshPlan($, id).then(() => $.ui.invalidate('ui.render'))
      $.clock.every(plan.everyMs, refresh)
      refresh()
    }
    await syncShared($)
    return started
  })

  on('command.run', { command: 'runs' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: 'Runs pane opened.' }
  })

  on('tool.call', { tool: RUN_TOOL }, async ($, e) => {
    const input = e as unknown as {
      harness?: string
      prompt?: string
      title?: string
      model?: string
      effort?: string
      access?: string
      approvals?: unknown
      task?: unknown
      cwd?: string
      worktree?: unknown
      resume?: unknown
      group?: unknown
    }
    const harness = among.find(one => one.id === input.harness)
    if (!harness) {
      const why = off.find(one => one.id === input.harness)?.off?.(settings)
      if (why) return { deny: why }
    }
    if (!harness) return { deny: `harness must be ${anyOf(among.map(one => `"${one.id}"`))}.` }
    const asked = input.access
    if (asked !== undefined && asked !== 'read' && asked !== 'write') return { deny: 'access must be "read" or "write".' }
    if (input.task !== undefined && asTask(input.task) === undefined) return { deny: 'task must be "review", "explore" or "code".' }
    if (input.worktree !== undefined && typeof input.worktree !== 'boolean') return { deny: 'worktree must be true or false.' }
    const groupName = typeof input.group === 'string' ? input.group.replace(/\s+/g, ' ').trim() : ''
    if (input.group !== undefined && (!groupName || groupName.length > 60)) return { deny: 'group must be a name of 1 to 60 characters.' }
    const kind = harness.id
    const prompt = input.prompt ?? ''
    if (!prompt.trim()) return { deny: 'prompt is empty.' }
    if (prompt.length > MAX_PROMPT) return { deny: `prompt is ${prompt.length} characters; the limit is ${MAX_PROMPT}.` }

    const found = input.resume === undefined ? undefined : await earlierOf($, input, harness)
    if (found && 'deny' in found) return found
    const earlier = found?.run
    const conversation = found?.conversation
    // A review may go on as the fix: the cached conversation survives a change of access.
    const access: Access = asked ?? earlier?.access ?? 'read'
    if (access === 'write' && !harness.can.write)
      return { deny: `${harness.name} has read runs only, since its write limits are not proven. Use ${anyOf(among.filter(one => one.can.write).map(one => one.id))} to write.` }
    if (input.approvals !== undefined && input.approvals !== 'review') return { deny: 'approvals must be "review" or omitted.' }
    const canReview = harness.can.review && access === 'write'
    if (input.approvals && !canReview) return { deny: `approvals: "review" is available only for ${anyOf(among.filter(one => one.can.review).map(one => one.name))} write runs.` }
    const review = canReview && (input.approvals ?? earlier?.approvals) === 'review'
    // Asked of every run of the conversation, not only the one resumed: a sibling follow-up may have been the reviewed one.
    const reviewed = earlier !== undefined && (await read($, runs)).some(one => one.kind === kind && one.logId === earlier.logId && (one.reviewed || one.approvals === 'review'))

    const now = await $.clock.now()
    const id = newId(kind, now)
    const saved = (value: string | undefined) => (value && value !== 'default' ? value : '')
    // "default" is no model name: it means the CLI's own choice, or the earlier run's on a follow-up, and never reaches argv.
    const chosen = harness.settings(saved(input.model) || saved(earlier?.model), saved(input.effort) || saved(earlier?.effort), settings)
    if ('deny' in chosen) return chosen
    const { model, effort } = chosen
    // Advice only: a cold resume still runs, but the caller learns it sends the whole conversation again.
    // A change of model costs the cache, and so may one of effort; access does not (README, Follow-ups).
    const changed = earlier ? [...(model !== saved(earlier.model) ? ['model'] : []), ...(effort !== saved(earlier.effort) ? ['effort'] : [])] : []
    const warmth = earlier ? cacheStateOf(earlier, now) : undefined
    const cache = earlier && warmth ? withChangedSettings(warmth, earlier.id, changed, kind) : undefined
    const title = (input.title ?? prompt.split('\n')[0] ?? '').slice(0, 80)
    // Placed before the row exists, so a refused worktree leaves no failed row behind.
    const place: Place = earlier
      ? { cwd: earlier.cwd, worktree: earlier.worktree, branch: earlier.branch }
      : access === 'write' && input.worktree !== false
        ? await placeRun($, id, input.cwd)
        : { cwd: input.cwd }
    if ('deny' in place) return { deny: place.deny }
    const cwd = await absolute($, place.cwd)
    const launch = await launchOf($, harness)
    const project = await projectOf($, place.cwd)
    const windows = await onWindows($)
    const home = await homeOf($).catch(() => undefined)
    const outputPath = await outputPathOf($, id)
    const newConversation = harness.can.nameConversation && !conversation ? crypto.randomUUID() : undefined
    // Held until the run ends, and taken with no await after the check, so two calls at once cannot both pass.
    if (conversation) {
      if (resuming.has(conversation)) return { deny: `The conversation of run ${earlier?.id} is already being continued.` }
      resuming.add(conversation)
    }
    const release = () => {
      if (conversation) resuming.delete(conversation)
    }
    await startRun($, setting, {
      id,
      kind,
      source: 'tool',
      title,
      model: model || 'default',
      effort: effort || 'default',
      state: 'running',
      startedAt: now,
      summary: '',
      output: '',
      task: taskOfRun(access, asTask(input.task) ?? (earlier?.access === access ? earlier.task : undefined)),
      worktree: place.worktree,
      branch: place.branch,
      access,
      outputPath,
      ...(review ? { approvals: 'review' as const } : {}),
      ...(review || reviewed ? { reviewed: true } : {}),
      cwd,
      // Its log is the earlier run's, which began long before this run, so it is named here and not searched for.
      ...(earlier ? { resumes: earlier.id, logId: earlier.logId } : newConversation ? { logId: newConversation } : {}),
    }).catch(err => {
      release()
      throw err
    })

    const brief = launchNote(id, harness, access, place, launch.shell, project, earlier, effort, review, windows) + prompt
    const { argv, input: stdin } = harness.command({ exe: launch.exe, brief, access, model, effort, windows, home, main: project.main, conversation, newConversation, review, reviewed, options: settings })
    let child: ReturnType<EngineInterface['process']['spawn']>
    try {
      child = $.process.spawn({ argv, cwd: place.cwd, input: stdin, ...(launch.env ? { env: launch.env } : {}) })
    } catch (err) {
      release()
      const summary = `Could not run ${kind}: ${String(err)}`
      await patchRun($, id, { state: 'failed', endedAt: await $.clock.now(), exitCode: null, summary })
      return { deny: summary }
    }
    // Joined once the process is started, so a refused call never holds a group up. If joining fails, it reports alone.
    let joinedGroup: string | undefined
    if (groupName) {
      const fresh = `group-${now.toString(36)}-${seq}`
      try {
        let candidate: string | undefined
        await editGroups($, list => {
          const joined = joinGroup(list, groupName, id, e.agentId ?? 'main', fresh)
          candidate = joined.find(one => one.name === groupName)?.id
          return joined
        })
        joinedGroup = candidate
      } catch {
        // Joining failed: it reports alone.
      }
      if (joinedGroup) await patchRun($, id, { group: joinedGroup }).catch(() => undefined)
    }
    let cancelled = false
    stops.set(id, () => {
      cancelled = true
      // Ending the stream kills the child.
      void child.return?.(undefined as never)
    })

    void (async () => {
      const file = transcript($, outputPath, windows)
      let outputError = ''
      let answer = ''
      let answerLength = 0
      let diagnostics = ''
      let recent = ''
      let code: number | null = null
      let failure = ''
      let state: RunState = 'failed'
      try {
        try {
          const it = child[Symbol.asyncIterator]()
          for (;;) {
            const step = await it.next()
            if (step.done) {
              code = step.value?.code ?? null
              break
            }
            const { stream, text } = step.value
            await file.add(text)
            if (stream === 'stdout') {
              answer += text.slice(0, Math.max(0, ANSWER_BYTES + 1 - answer.length))
              answerLength += text.length
            }
            else diagnostics += text.slice(0, Math.max(0, ANSWER_BYTES + 1 - diagnostics.length))
            recent = tail(recent + text, MAX_OUTPUT)
            // A missed live update only delays the pane; the final record carries the output.
            await patchRun($, id, { ...preview(answer || diagnostics), summary: summarize(recent) }).catch(() => undefined)
          }
        } catch (err) {
          failure = `Could not run ${kind}: ${String(err)}`
          // Whatever broke the loop, the child must not outlive it.
          void Promise.resolve(child.return?.(undefined as never)).catch(() => undefined)
        }
        outputError = await file.finish()
        if (!cancelled && !failure && code === 2 && !answer.trim()) failure = refusedArguments(harness.name, diagnostics)
        state = cancelled ? 'cancelled' : failure || code !== 0 ? 'failed' : 'done'
        await patchRun($, id, {
          state,
          endedAt: await $.clock.now(),
          exitCode: code,
          ...preview(answer || diagnostics),
          ...(outputError ? { outputError } : {}),
          // A closing figure covers the whole conversation; a follow-up's own share comes from the log.
          ...(earlier ? {} : closingTokens((await read($, runs)).find(one => one.id === id), recent)),
          summary: failure || summarize(recent) || '(no output)',
        })
      } catch {
        // The full record failed; a bare end still keeps the row from staying running.
        await patchRun($, id, { state, endedAt: Date.now(), exitCode: code }).catch(() => undefined)
      } finally {
        stops.delete(id)
        release()
      }
      try {
        $.ui.toast(`${kind} ${state}: ${redact(title)}`)
      } catch {
        // Only the toast is lost.
      }
      try {
        // Its log is claimed by now, or on a second pass if one was under way as it ended.
        for (let pass = 0; pass < 2 && (pass === 0 || (await read($, runs)).find(one => one.id === id)?.logId === undefined); pass += 1) await syncUsage($)
        const receipt = await receiptFor($, harness, id)
        if (receipt) await patchRun($, id, { receipt })
        const ended = (await read($, runs)).find(one => one.id === id)
        // A run its owner cancelled wakes nobody, unless a group waits for it.
        if (!cancelled || joinedGroup) {
          const cache = ended ? cacheStateOf(await withLastRequest($, ended), await $.clock.now()) : undefined
          const saved = outputError || (outputPath ? `Full output: ${outputPath}` : '')
          const lines = [
            `Run ${id} (${kind}, ${redact(title)}) ended: ${state}, exit ${code ?? 'unknown'}${ended ? `, ${elapsed(ended, now)}` : ''}.${ended?.credits ? ` It used ${ended.credits.toFixed(2)} AI credits.` : ''}`,
            place.worktree ? `It worked in the worktree ${place.worktree} (branch ${place.branch}); its changes may be uncommitted there.` : '',
            receipt ? receiptText(receipt) : '',
            saved,
            answerText(id, answer, answerLength, outputPath && !outputError ? 'The rest is in the full output file.' : 'The rest was not saved; result gives up to 5 KiB.', redact(failure || summarize(recent))),
            // Only a finished run has an answer to ask about; a failed one may have sent no request at all.
            state === 'done' ? `Follow up with resume: "${id}"${cache ? ` within about ${cache.windowMinutes} min, while its prompt cache is likely warm` : ''}.` : '',
          ]
          await report($, id, state, lines.filter(Boolean).join('\n'), redact(title))
        }
      } catch {
        // Building the notice failed: a bare one still tells the caller, and still ends its group.
        if (!cancelled || joinedGroup) await report($, id, state, `Run ${id} (${kind}) ended: ${state}. Read it with ${RESULT_TOOL}.`, kind).catch(() => undefined)
      }
    })()

    const where = place.worktree ? { worktree: place.worktree, branch: place.branch } : { cwd: place.cwd ?? '(session cwd)' }
    const cacheNote = cache ? ` Earlier run: ${cache.likelyWarm && changed.length === 0 ? `its cache was likely warm (last request ${cache.idleMinutes} min ago).` : cache.advice}` : ''
    return {
      result: JSON.stringify({
        id,
        state: 'running',
        ...(earlier ? { resumes: earlier.id } : {}),
        ...where,
        ...(cache ? { cache: { likelyWarm: cache.likelyWarm, idleMinutes: cache.idleMinutes, windowMinutes: cache.windowMinutes } } : {}),
        note: `Started. ${joinedGroup ? `Group "${groupName}" reports in one notice when all its runs have ended.` : 'A notice brings its answer.'}${cacheNote}`,
      }),
    }
  }).catch(() => ({ deny: 'harness-seer: the run tool failed to start.' }))

  on('tool.call', { tool: RESULT_TOOL }, async ($, e) => {
    const { id } = e as unknown as { id?: string }
    const list = await read($, runs)
    const now = await $.clock.now()
    if (!id) {
      return {
        result: JSON.stringify(
          list.slice(-15).map(run => ({ id: run.id, kind: run.kind, title: run.title, state: run.state, elapsed: elapsed(run, now), summary: run.summary })),
          null,
          1,
        ),
      }
    }
    const found = list.find(one => one.id === id)
    if (!found) {
      // The list ends with the session's process; the output files do not.
      const saved = isRunId(id) ? await outputPathOf($, id) : undefined
      if (!saved || !(await $.fs.exists(saved).catch(() => false))) return { deny: `No run has id ${id}.` }
      return { result: JSON.stringify({ id, outputPath: saved, note: 'This run is no longer in the list, as after a restart of the app. Its saved output is in outputPath; it is cut short if the run was still going then.' }, null, 1) }
    }
    // Only these runs send a notice of their own; a terminal or shell row still answers with what is known.
    if (found.state === 'running' && found.source === 'tool') return { result: stillRunning(found, now) }
    const run = await withLastRequest($, found)
    const cache = run.source === 'tool' ? cacheStateOf(run, now) : undefined
    return { result: JSON.stringify({ ...run, elapsed: elapsed(run, now), ...(cache ? { cache } : {}) }, null, 1) }
  }).catch(() => ({ deny: 'harness-seer: the result tool failed.' }))

  // Every background task shows, named or not, so this pane and the tasks list agree.
  // Bookkeeping never throws past next(e), so the command never runs twice.
  on('tool.call', { tool: ['Bash', 'PowerShell'] }, async ($, e, next) => {
    const input = e as { command?: unknown; run_in_background?: unknown; description?: unknown }
    const command = String(input.command ?? '')
    const harness = await kindOfCommand($, command, among)
    const asked = input.run_in_background === true
    let id: string | undefined

    const now = await $.clock.now()
    const begin = async (kind: Kind, at: number) => {
      id = newId(kind, at)
      // The description names the job; the command may carry paths, file names and secrets.
      const label = typeof input.description === 'string' && input.description.trim() ? input.description : command
      await startRun($, setting, {
        id,
        kind,
        source: 'shell',
        title: label.replace(/\s+/g, ' ').slice(0, 80),
        ...specOf(kind, command),
        state: 'running',
        startedAt: at,
        summary: '',
        output: '',
      })
    }
    if (harness || asked) await begin(harness ?? 'shell', now)

    const ran = await next(e)
    try {
      const result = (ran.result ?? {}) as { stdout?: string; stderr?: string; backgroundTaskId?: string; interrupted?: boolean }
      const taskId = result.backgroundTaskId
      // A foreground command the engine moved to the background shows from here.
      if (!id && taskId) await begin('shell', now)
      if (id) {
        if (taskId) {
          await patchRun($, id, { taskId, summary: `Background task ${taskId}` })
          // Its end may have arrived while the call was returning or the id was being attached;
          // from here on, the notification hook finds the id and ends the run itself.
          const end = early.get(taskId)
          early.delete(taskId)
          if (end) {
            const at = await $.clock.now()
            await update($, runs, list => applyEnds(list, [end], at))
          }
        } else {
          const output = tail([result.stdout, result.stderr].filter(Boolean).join('\n'), MAX_OUTPUT)
          const state: RunState = ran.deny !== undefined ? 'cancelled' : ran.isError || result.interrupted ? 'failed' : 'done'
          await patchRun($, id, {
            state,
            endedAt: await $.clock.now(),
            output,
            ...closingTokens((await read($, runs)).find(one => one.id === id), output),
            summary: ran.deny ?? (summarize(output) || '(no output)'),
          })
        }
      }
    } catch {
      // The pane misses this run's end; the command's result still goes back.
    }
    return ran
  }).catch(($, e, next) => (next.called ? { deny: 'harness-seer: tracker failed after the command ran.' } : next(e)))

  // The desktop app's Terminal panel: a harness command typed into a tab of its own.
  // Its end is read from the tab list, as nothing in the conversation reports it.
  on('tool.call', { tool: TERMINAL_RUN }, async ($, e, next) => {
    const input = e as { command?: unknown; title?: unknown }
    const command = String(input.command ?? '')
    let id: string | undefined
    try {
      const kind = await kindOfCommand($, command, among)
      if (kind) {
        const now = await $.clock.now()
        id = newId(kind, now)
        const label = typeof input.title === 'string' && input.title.trim() ? input.title : command
        await startRun($, setting, {
          id,
          kind,
          source: 'terminal',
          title: label.replace(/\s+/g, ' ').slice(0, 80),
          ...specOf(kind, command),
          state: 'running',
          startedAt: now,
          summary: 'Starting in a terminal tab',
          output: '',
        })
      }
    } catch {
      id = undefined
    }
    const ran = await next(e)
    if (!id) return ran
    try {
      const tabId = tabIdOf(textOf(ran.result))
      if (ran.deny !== undefined || ran.isError) {
        await patchRun($, id, {
          state: ran.deny !== undefined ? 'cancelled' : 'failed',
          endedAt: await $.clock.now(),
          summary: ran.deny !== undefined ? 'Not started: the call was refused' : 'Not started: no terminal tab opened',
        })
      } else if (!tabId) {
        // The command was typed, but the result named no tab: the tab list finds it by title.
        await patchRun($, id, { summary: 'Terminal tab' })
      } else {
        await patchRun($, id, { tabId, summary: `Terminal tab ${tabId}` })
      }
    } catch {
      // The pane misses this run's tab; the call's result still goes back.
    }
    return ran
  }).catch(($, e, next) => (next.called ? { deny: 'harness-seer: tracker failed after the command was typed.' } : next(e)))

  // Stopping or closing a tab ends the run typed into it.
  on('tool.call', { tool: TERMINAL_STOP }, async ($, e, next) => {
    const ran = await next(e)
    try {
      const tabId = String((e as { tab_id?: unknown }).tab_id ?? '')
      if (tabId && ran.deny === undefined && !ran.isError) {
        const now = await $.clock.now()
        await update($, runs, list =>
          list.map(run =>
            run.state === 'running' && run.tabId === tabId
              ? { ...run, state: 'cancelled', endedAt: now, summary: `Terminal tab ${tabId} stopped` }
              : run,
          ),
        )
      }
    } catch {
      // The tab list catches it on the next pass.
    }
    return ran
  }).catch(($, e, next) => (next.called ? { deny: 'harness-seer: tracker failed after the tab was stopped.' } : next(e)))

  // A task stopped through TaskStop may never get a notice of its own, so the stop itself ends the run.
  on('tool.call', { tool: 'TaskStop' }, async ($, e, next) => {
    const ran = await next(e)
    try {
      const input = e as { task_id?: unknown; shell_id?: unknown }
      const taskId = String(input.task_id ?? input.shell_id ?? '')
      if (taskId && ran.deny === undefined && !ran.isError) {
        const at = await $.clock.now()
        await update($, runs, list => applyEnds(list, [{ taskId, state: 'cancelled', summary: 'Stopped' }], at))
      }
    } catch {
      // A notice, if one comes, still ends it.
    }
    return ran
  }).catch(($, e, next) => (next.called ? { deny: 'harness-seer: tracker failed after the task was stopped.' } : next(e)))

  // A background task's end arrives as a notification row in the conversation.
  // Only the engine's own notification rows count: quoted text elsewhere must not end a run.
  on('session.append', async ($, e, next) => {
    try {
      const content = (e.message as { content?: unknown }).content
      const text = typeof content === 'string' ? content : textOf({ content })
      if (!isNotificationRow(e as { origin?: { kind?: string }; message?: { type?: string; name?: string } }, text)) return next(e)
      const ends = taskEnds(text)
      if (ends.length > 0) {
        const at = await $.clock.now()
        const list = await read($, runs)
        rememberEarly(ends.filter(end => !list.some(run => run.taskId === end.taskId)))
        await update($, runs, rows => applyEnds(rows, ends, at))
      }
    } catch {
      // A row is never held up by the pane.
    }
    return next(e)
  })

  on('agent.spawn', async ($, e, next) => {
    const started = await next(e)
    if (started.deny !== undefined) return started
    try {
      const at = await $.clock.now()
      const id = started.agentId ?? newId('claude', at)
      await startRun($, setting, {
        id,
        kind: 'claude',
        source: 'agent',
        title: (e.description || e.subagentType).slice(0, 80),
        model: started.model || 'default',
        effort: 'default',
        state: 'running',
        startedAt: at,
        summary: e.subagentType,
        output: '',
        task: taskOfAgent(e.subagentType),
        agentId: started.agentId,
        tokens: 0,
        steps: 0,
      })
    } catch {
      // The subagent still runs.
    }
    return started
  })

  on('turn.step', async function* ($, e, next) {
    const agentId = e.agentId
    if (agentId) {
      try {
        // Only a request names a subagent's effort: neither its spawn nor its usage does.
        const effort = String(e.effort ?? 'default')
        if ((await read($, runs)).some(run => run.agentId === agentId && run.effort !== effort))
          await update($, runs, list => list.map(run => (run.agentId === agentId ? { ...run, effort } : run)))
      } catch {
        // The request still goes out.
      }
    }
    const result = yield* next(e)
    const usage = result.usage
    if (agentId && usage) {
      await update($, runs, list =>
        list.map(run =>
          run.agentId === agentId
            ? { ...run, state: 'running', endedAt: undefined, cleared: undefined, model: usage.model || run.model, tokens: (run.tokens ?? 0) + usageTokens(usage), cached: (run.cached ?? 0) + (usage.cache_read_input_tokens ?? 0), steps: (run.steps ?? 0) + 1 }
            : run,
        ),
      )
    }
    return result
  })

  on('turn.complete', async ($, e, next) => {
    const agentId = e.agentId
    // The turn is over, so the groups it was starting have all their members.
    const turn = agentId ?? 'main'
    if ((await read($, groups)).some(group => group.openIn === turn)) {
      await editGroups($, list => closeGroups(list, turn))
      void wakeGroups($).catch(() => undefined)
    }
    if (agentId) {
      const at = await $.clock.now()
      await update($, runs, list =>
        list.map(run => (run.agentId === agentId ? { ...run, state: e.reason === 'answer' ? 'done' : 'failed', endedAt: at } : run)),
      )
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text, Button } = ui
    const Svg = e.surface !== 'terminal' && 'Svg' in ui ? ui.Svg : null
    const kept = await read($, runs)
    const list = shownRuns(kept)
    const elsewhere = await read($, others)
    const all = await read($, showAll)
    const now = await $.clock.now()
    const width = Math.max(24, e.props.bodyColumns ?? 40)
    const narrow = width < 50
    const barCols = narrow ? 6 : 12
    const usual = (kind: Kind) => expectedMs(kept, kind)

    // Summaries that only repeat the bookkeeping are left out.
    const worthShowing = (summary: string) => summary && !/^(Background task|Terminal tab|Starting in a terminal tab)\b/.test(summary)
    // Only the newest few running characters move, so a long list is not all motion beside the prompt.
    const moving = new Set(
      [...list, ...elsewhere.flatMap(one => one.runs)]
        .filter(run => run.state === 'running')
        .sort((a, b) => b.startedAt - a.startedAt)
        .slice(0, MAX_MOVING)
        .map(run => run.id),
    )

    const STATE_WORD: Readonly<Record<RunState, string>> = { running: '●', done: '✓ done', failed: '✕ failed', cancelled: '○ cancelled', lost: '? unknown' }

    const card = (run: SharedRun, mine: boolean, prefix: string): RenderElement => {
      const art = critterSvg(run.kind, run.state, lookOf(run), 1.5, !moving.has(run.id), run.task)
      const hue = kindHue(run.kind)
      const live = run.state === 'running'
      const expected = usual(run.kind)
      const fraction = progressOf(run, now, expected)
      const filled = Math.round(fraction * barCols)
      const past = live && now - run.startedAt > expected
      const estimate = live ? (past ? 'past usual' : `est ~${Math.round(fraction * 100)}%`) : run.state === 'done' ? '100%' : `${Math.round(fraction * 100)}%`
      const spec = [run.model, run.effort].filter(word => word && word !== 'default').map(redact).join(' ')
      // Tokens are what a harness run costs; a shell task spends none, so it shows none.
      const usage = run.kind === 'shell' || !run.tokens ? '' : `${tokenText(run)}${run.credits ? ` · ${creditText(run.credits)}` : ''}`
      const end =
        mine && live
          ? stops.has(run.id)
            ? { label: 'Cancel', press: () => stops.get(run.id)?.() }
            : // A run whose end never arrived (a stop the engine did not report) is closed by hand; nothing is stopped.
              {
                label: 'Mark ended',
                press: async () =>
                  patchRun($, run.id, { state: 'lost', endedAt: await $.clock.now(), summary: 'Marked ended by hand; the process itself was not stopped' }),
              }
          : undefined
      return (
        <Box key={`${prefix}${run.id}`} flexDirection="row">
          {Svg ? (
            <Box key="icon" flexShrink={0} marginRight={1}>
              <Svg source={art.source} alt={`${run.kind} ${run.state}`} width={art.width} height={art.height} />
            </Box>
          ) : null}
          <Box key="text" flexDirection="column" flexGrow={1} flexShrink={1}>
            <Box key="top" flexDirection="row">
              <Box key="title" flexGrow={1} flexShrink={1}>
                <Text bold wrap="truncate-end">
                  {redact(run.title)}
                </Text>
              </Box>
              <Box key="state" flexShrink={0}>
                <Text color={STATE_HUE[run.state]}>
                  {' '}
                  {STATE_WORD[run.state]} {elapsed(run, now)}
                </Text>
              </Box>
            </Box>
            <Box key="bottom" flexDirection="row" alignItems="center">
              <Box key="meta" flexGrow={1} flexShrink={1}>
                <Text wrap="truncate-end">
                  <Text color={hue} bold>
                    {run.kind}
                  </Text>
                  {spec ? <Text> {spec}</Text> : null}
                  <Text color={MUTED}> </Text>
                  <Text color={live ? hue : STATE_HUE[run.state]}>{'━'.repeat(filled)}</Text>
                  <Text color={EMPTY}>{'·'.repeat(barCols - filled)}</Text>
                  <Text color={MUTED} size="footnote">
                    {' '}
                    {estimate}
                  </Text>
                  {usage ? (
                    <Text color={TEXT} size="footnote">
                      {' · '}
                      {usage}
                    </Text>
                  ) : null}
                  {run.steps ? (
                    <Text color={MUTED} size="footnote">
                      {' · '}
                      {run.steps} steps
                    </Text>
                  ) : null}
                </Text>
              </Box>
              {end ? (
                <Box key="end" flexShrink={0}>
                  <Button label={end.label} onPress={end.press} />
                </Box>
              ) : null}
            </Box>
            {!live && (run.kind !== 'shell' || run.state !== 'done') && worthShowing(run.summary) ? (
              <Text key="summary" dimColor size="footnote" wrap="truncate-end">
                {redact(run.summary)}
              </Text>
            ) : null}
          </Box>
        </Box>
      )
    }

    const sorted = (rows: readonly SharedRun[]) =>
      [...rows].sort((a, b) => Number(b.state === 'running') - Number(a.state === 'running') || b.startedAt - a.startedAt)

    // The header counts this session's runs, and the other sessions' too when they are shown.
    const counted = all ? [...list, ...elsewhere.flatMap(one => one.runs)] : list
    const live = counted.filter(run => run.state === 'running')
    const tokens = counted.reduce((sum, run) => sum + (run.tokens ?? 0), 0)
    const credits = counted.reduce((sum, run) => sum + (run.credits ?? 0), 0)
    const longest = live.reduce((most, run) => Math.max(most, now - run.startedAt), 0)
    const facts = [
      `${live.length} running`,
      tokens ? `${compactCount(tokens)} tok` : '',
      credits ? creditText(credits) : '',
      live.length && !narrow ? `longest ${clock(longest)}` : '',
    ].filter(Boolean)

    // One line a harness: each window in a fixed-width column, so the lines align, then
    // when the soonest half-used window resets.
    const limitLine = (
      key: string,
      label: string,
      hue: string,
      items: readonly { name: string; part: Limit }[],
      seenAt: number,
      staleAfter: number,
      note = '',
    ) => {
      if (items.length === 0) return null
      const next = items
        .filter(item => item.part.resetsAt && item.part.resetsAt > now && item.part.usedPercent >= 50)
        .sort((a, b) => (a.part.resetsAt ?? 0) - (b.part.resetsAt ?? 0))[0]
      const age = now - seenAt
      const tail = [
        next?.part.resetsAt ? `${next.name} resets ${clock(next.part.resetsAt - now)}` : '',
        age > staleAfter ? `as of ${clock(age)} ago` : '',
        note,
      ].filter(Boolean)
      return (
        <Box key={key} flexDirection="row">
          <Box key="label" width={LIMIT_LABEL_W} flexShrink={0}>
            <Text size="footnote" color={hue} bold wrap="truncate-end">
              {label}
            </Text>
          </Box>
          {items.map(({ name, part }) => (
            <Box key={name} width={LIMIT_CELL_W} flexShrink={0}>
              <Text size="footnote" wrap="truncate-end">
                <Text color={MUTED}>{name} </Text>
                {/* The colour follows what is left, whichever way the figure reads. */}
                <Text color={TONE[toneOf(100 - part.usedPercent)]} bold>
                  {usageFigure(part.usedPercent, usageShows)}%
                </Text>
              </Text>
            </Box>
          ))}
          {tail.length ? (
            <Box key="tail" flexShrink={1}>
              <Text size="footnote" color={MUTED} wrap="truncate-end">
                {`· ${tail.join(' · ')}`}
              </Text>
            </Box>
          ) : null}
        </Box>
      )
    }
    const planLines = among.map(one => {
      const use = one.plan?.shown()
      if (use?.windows) return limitLine(one.id, `${one.name} ${usageShows}`, one.look.hue, use.windows.items, use.windows.seenAt, use.windows.staleAfter, use.note)
      return use?.note ? (
        <Text key={one.id} size="footnote" color={MUTED} wrap="truncate-end">
          <Text color={one.look.hue} bold>
            {one.name}
          </Text>{' '}
          {use.note}
        </Text>
      ) : null
    })

    return (
      <Box flexDirection="column" backgroundColor={Svg ? BG : undefined} paddingX={Svg ? 1 : 0}>
        <Box key="head" flexDirection="row" alignItems="center">
          <Box key="facts" flexGrow={1} flexShrink={1}>
            <Text color={MUTED} size="footnote" wrap="truncate-end">
              {facts.join(' · ')}
            </Text>
          </Box>
          <Box key="tools" flexDirection="row" flexShrink={0}>
            <Button key="scope" label={all ? 'This session' : `All sessions (${elsewhere.length})`} onPress={() => update($, showAll, isAll => !isAll)} />
            {!all && list.some(run => run.state !== 'running') ? (
              <Button
                key="clear"
                label="Clear ended"
                onPress={async () => {
                  await update($, runs, rows => rows.map(run => (run.state === 'running' ? run : { ...run, cleared: true })))
                  await syncShared($)
                }}
              />
            ) : null}
          </Box>
        </Box>
        {planLines}
        <Box key="gap" height={1} />
        {list.length === 0 ? <Text color={MUTED}>No runs in this session yet.</Text> : null}
        {sorted(list).map(run => card(run, true, ''))}
        {all
          ? elsewhere.map(one => (
              <Box key={one.session} flexDirection="column">
                <Text bold color={MUTED} size="footnote">
                  {one.project} · {one.session.slice(0, 8)}
                  {isQuiet(one, now) ? ' · quiet' : ''}
                </Text>
                {sorted(one.runs).map(run => card(run, false, `${one.session}-`))}
              </Box>
            ))
          : null}
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if ((e.props as { hasSurvey?: boolean }).hasSurvey) return next(e)
    const counts = countRunning(await read($, runs))
    const drawing = bandSvg(counts)
    if (!drawing) return next(e)
    // Other mods (cache-seer) draw here too: keep what the rest of the chain draws, under the band.
    const below = await next(e)
    const ui = $.ui.resolve(e)
    const { Box, Text, Button } = ui
    const Svg = e.surface !== 'terminal' && 'Svg' in ui ? ui.Svg : null
    const words = Object.entries(counts).map(([kind, n]) => `${kind} ${n}`).join(' · ')
    const band = (
      <Box key="harness-seer" flexDirection="row" alignItems="center" width="100%" gap={1} backgroundColor={Svg ? BG : undefined} paddingX={1}>
        {Svg ? (
          <Svg key="band" source={drawing.source} alt={`Running: ${words}`} width={drawing.width} height={drawing.height} />
        ) : (
          // The words keep their own width on one line, beside the button: a shrinkable box let the
          // desktop squeeze them to their narrowest word and wrap them under each other.
          <Box key="band" flexGrow={1} flexShrink={0}>
            <Text wrap="truncate-end">{`Running: ${words}`}</Text>
          </Box>
        )}
        <Box key="open" flexShrink={0}>
          <Button label={TITLE} onPress={() => void $.ui.open({ id: PANE, title: TITLE })} />
        </Box>
      </Box>
    )
    const rest = below && typeof below === 'object' && 'type' in below ? (below as RenderElement) : null
    return rest ? (
      <Box flexDirection="column">
        {band}
        {rest}
      </Box>
    ) : (
      band
    )
  })
}
