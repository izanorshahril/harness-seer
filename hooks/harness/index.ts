// The harnesses the mod runs. A new one is a file here, a line below and its id in types/index.d.ts.

import type { EngineInterface } from 'claude-code'

import type { HarnessId, Kind } from '../../types'
import { agy, refreshAgyPlan } from './agy'
import { codex, refreshCodexPlan } from './codex'
import { copilot } from './copilot'
import type { Harness } from './types'

const BY_ID: Readonly<Record<HarnessId, Harness>> = { codex, agy, copilot }

/** Every harness, in the order the pane and the band show them. */
export const HARNESSES: readonly Harness[] = Object.values(BY_ID)

export const isHarnessId = (value: unknown): value is HarnessId => typeof value === 'string' && Object.hasOwn(BY_ID, value)

export const harnessById = (id: HarnessId): Harness => BY_ID[id]

/** The harness a run's kind is, or undefined for subagents and shell tasks. */
export const harnessFor = (kind: Kind): Harness | undefined => (isHarnessId(kind) ? BY_ID[kind] : undefined)

/** Reads a harness's plan limits again, for its `plan.shown()`. Never throws. */
export async function refreshPlan($: EngineInterface, id: HarnessId): Promise<void> {
  switch (id) {
    case 'codex':
      return refreshCodexPlan($)
    case 'agy':
      return refreshAgyPlan($)
    case 'copilot':
      // Paid per use: it has no plan window to show.
      return
  }
}
