// Helpers more than one harness file uses. Nothing here is true of one harness only.

import type { EngineInterface } from 'claude-code'

/** No log over this size is read. */
export const MAX_LOG = 4_000_000
/** How long after a run's start its log may begin. */
export const LOG_WINDOW_MS = 3 * 60_000

export async function homeOf($: EngineInterface) {
  return (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))
}

export async function onWindows($: EngineInterface) {
  return (await $.env.get('OS').catch(() => undefined)) === 'Windows_NT'
}

/** Every place a program is found on PATH, in order, as Windows looks it up. */
export async function whereIs($: EngineInterface, name: string): Promise<string[]> {
  const found = await $.process.run(['where.exe', name], { timeoutMs: 10_000 }).catch(() => undefined)
  if (found?.exitCode !== 0) return []
  return found.stdout
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
}
export const exeOf = (found: readonly string[], name: string) => found.find(line => /\.exe$/i.test(line)) ?? name

/** The rows of a JSONL log, unparsed. */
export const jsonLines = (text: string) => text.split('\n').filter(line => line.trim().startsWith('{'))

/** A window's name from its length: `5h`, `7D`, `1D`. */
export const windowName = (minutes: number): string =>
  minutes === 10080 ? '7D' : minutes === 1440 ? '1D' : minutes % 60 === 0 ? `${minutes / 60}h` : `${minutes}m`

export const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/

/** The last note of a run that has no way out of its sandbox. */
export const CANNOT_START = 'If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.'

/**
 * How a write run on Windows looks at a page it made. Chromium's own sandbox cannot start inside the CLI's, so it
 * is off there and the CLI's sandbox holds the browser: for the project's own pages only, never outside it.
 * In both the Codex (0.180.0) and Agy (1.6.6) sandbox, Edge ends about a second after its start and Chrome opens
 * no DevTools port.
 */
export const seePage = (view: string): string =>
  `To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. ${view} and fix what you see, and close the browser after.`
