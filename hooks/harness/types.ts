// What a harness is to the rest of the mod. Each harness has one file here with all of these parts;
// the shared code asks the entry and names no harness.
//
// An entry is data and pure functions. The engine follows `$` across files only into function declarations, never
// into an object's method, so the shared code does the reading and starting, and the one part that needs `$` for
// itself, reading plan limits, is a function each file exports and index.ts picks.

import type { HarnessId } from '../../types'

/** The plugin's options, as its owner set them. */
export type Options = Readonly<Record<string, unknown>>

export type Access = 'read' | 'write'

/** What the host knows when a program is looked for: every match on PATH, in order. */
export type HostFacts = { windows: boolean; path?: string; home?: string; found: readonly string[]; pwsh: readonly string[] }

/** How a program is started: where it is, the environment it needs, and the shell its agent gets, when known. */
export type Launch = { exe: string; env?: Record<string, string>; shell?: string }

/** All that one launch depends on. */
export type Ask = {
  exe: string
  /** The brief, launcher note included. */
  brief: string
  access: Access
  model: string
  effort: string
  windows: boolean
  home?: string
  /** The main checkout of the repository the run works in. */
  main?: string
  /** The conversation to continue. */
  conversation?: string
  /** The id for a new conversation, for a harness that takes one. */
  newConversation?: string
  options: Options
  /** The CLI may approve commands outside its sandbox by itself. */
  review: boolean
  /** An earlier run of the conversation had that review, which the conversation may keep unless it is turned off. */
  reviewed?: boolean
}

export type Command = { argv: string[]; input?: string }

/** What a launcher note may depend on. */
export type NoteFacts = { access: Access; shell?: string; main?: string; effort: string; review: boolean; windows: boolean }

/** A usage window: how much is used and when it resets. */
export type Limit = { usedPercent: number; windowMinutes: number; resetsAt?: number }

/** What the pane says of a plan's usage: its windows, or only why there are none. */
export type PlanUse = { windows?: { items: { name: string; part: Limit }[]; seenAt: number; staleAfter: number }; note: string }

/** What a harness's own log says a run used: tokens in all, the cached share, and the model it ran. */
export type LogUsage = { startedAt?: number; lastAt?: number; tokens: number; cached: number; model?: string; effort?: string; /** AI credits of $0.01, for a harness paid per use. */ credits?: number }

/**
 * A command the run gave, with its exit code (null when the log has none), or an edit made with its own file tool.
 * `at` is when a command began or an edit was done.
 */
export type Step = { kind: 'command'; command: string; exit: number | null; at?: number } | { kind: 'edit'; at?: number }

export type Palette = Readonly<Record<string, string>>
export type Body = { rows: readonly string[]; x: number; y: number; eyes: readonly [number, number]; eyeRow: number; lid: string }

/** A kind's character, on the 20 by 18 grid of art.ts. */
export type Look = {
  hue: string
  /** Its name in the band. */
  label: string
  coat: Palette
  body: Body
  /** Its motion while it runs, as CSS on the classes `fig`, `cur` and `flame`. */
  motion: string
  /** A moving part drawn over the body. */
  extra?: string
  /** Rows the hat sits lower than the body's top. */
  hatDrop?: number
  /** Half the width of its shadow. */
  shadow?: number
}

export type Harness = {
  id: HarnessId
  /** Its name in text. */
  name: string

  /** Why it cannot be used here and how to change that; undefined when it can. Without this part it is always on. */
  off?(options: Options): string | undefined

  // ---------- Start and resume ----------
  /** Finds the program; with nothing found, its bare name. */
  launch(host: HostFacts): Launch
  /** The command line, holding the read and write limits. */
  command(ask: Ask): Command
  /** The settings a run really gets, or why it cannot have them. Empty means the CLI's own default. */
  settings(model: string, effort: string, options: Options): { model: string; effort: string } | { deny: string }
  /** Efforts the `run` tool offers for it, weakest first. */
  efforts: readonly string[]
  /** What this harness can do. Shared code asks these, never which harness it is. */
  can: {
    /** Run with write access. False until its write limits are proven. */
    write: boolean
    /** Read the repository's main checkout from another worktree. */
    readMain: boolean
    /** Take the id of a new conversation from the caller, so its log is known from the start. */
    nameConversation: boolean
    /** Approve commands outside its sandbox by itself, on write runs. */
    review: boolean
  }

  // ---------- What its agent and its caller are told ----------
  /** Launcher notes before the brief's finish line, and after it. */
  notes(facts: NoteFacts): string[]
  closing(facts: NoteFacts): string[]
  /** Its parts of the `run` tool's description. */
  tool: { cli: string; read: string; write?: string; commits?: string; reach?(options: Options): string; effort: string; effortMore?: string; approvals?: string }

  // ---------- Its own log, which usage and resume are read from ----------
  log: {
    /** Where the logs of a run started at `at` could be: each entry of that kind is one, named with `prefix` before it. */
    folders(home: string, at: number): { dir: string; prefix: string; kind: 'file' | 'dir' }[]
    path(home: string, name: string): string
    usage(text: string): LogUsage | undefined
    /** The user's message a parsed log row holds, as it was sent. */
    message(row: unknown): string | undefined
    /** The use of the rows from `from` on, when `rows` holds everything up to the run's end. */
    share(rows: readonly string[], from: number): LogUsage | undefined
    /** A word on the row that holds the conversation's running total, for a log too large to read whole. Left out when rows must be added up. */
    totalOn?: string
    /** The commands and edits in these rows, or undefined when they are in a form it does not know. Without this part a run has no receipt. */
    steps?(rows: readonly string[]): Step[] | undefined
    /** The id the CLI resumes a conversation by. */
    conversation(name: string): string | undefined
  }

  // ---------- Prompt cache ----------
  cacheWindowMs(model: string | undefined): number
  /** Whether a new effort alone has been seen to keep the cache, so it is a caution and not a loss. */
  effortMayKeepCache: boolean

  // ---------- Plan limits ----------
  plan?: {
    /** How often they are read again. */
    everyMs: number
    /** The last ones read. */
    shown(): PlanUse | undefined
  }

  // ---------- Recognising it in a shell command ----------
  shell: {
    /** Subcommands that start no agent, beyond the common ones. */
    noAgent: readonly string[]
    /** What follows its name in a script that runs it, as a regular expression. */
    inScript: string
    /** The flags that carry its model and effort. */
    model: readonly string[]
    effort: readonly string[]
  }

  /** How long its runs usually take, before a session has finished any. */
  typicalMs: number
  look: Look
}

