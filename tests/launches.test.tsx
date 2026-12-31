// What Codex and Agy are started with, and how they are drawn, against values captured from the code
// before each harness had a file of its own (fe002a4). Not to be updated to make a change pass:
// a difference here means a launch changed.
// Corrected once, on 2026-12-25: the four reviewed Codex launches held `-s` next to `--approve-for-me`, which Codex refuses.

import { expect, test } from 'claude-code/testing'

import { LOOKS, bandSvg, critterSvg } from '../hooks/art'
import { agy } from '../hooks/harness/agy'
import { codex } from '../hooks/harness/codex'
import type { Kind, RunState } from '../types'
import { LAUNCHES } from './golden/launches'
import { DRAWINGS, PANES, TOOLS } from './golden/shown'

declare const setTimeout: (run: () => void, ms: number) => unknown

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type On = Parameters<Body>[1]
type Spawned = { argv: string[]; cwd?: string; env?: Record<string, string>; input?: string }

const NOW = 1_760_000_000_000
const AT = new Date(NOW + 1_000).toISOString()

/** FNV-1a, enough to tell two texts apart without storing them. */
const hash = (text: string): string => {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0
  return `${h.toString(16)}:${text.length}`
}

/** A host with both CLIs on PATH: Windows with a Store pwsh and one in the profile, or a plain Unix. */
const host = (on: On, windows: boolean) => {
  const seen: Spawned[] = []
  const tools: unknown[] = []
  let ended = 0
  const vars: Record<string, string> = windows
    ? { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\u', PATH: 'C:\\bin;C:\\Users\\u\\AppData\\Local\\Microsoft\\WindowsApps;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7' }
    : { HOME: '/home/u', PATH: '/usr/bin' }
  const top = windows ? 'D:/r/app' : '/r/app'
  on('command.register', () => ({ value: { command: 'runs' } }))
  on('tool.register', (_, e) => {
    tools.push(e)
    return { value: { tool: `mcp__harness-seer__${(e as { name: string }).name}` } }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.toast', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: NOW }))
  on('clock.every', () => ({ value: {} }) as never)
  on('env.get', (_, e) => ({ value: vars[(e as { name: string }).name] }))
  on('process.run', (_, e) => {
    const { argv, init } = e as unknown as { argv: string[]; init?: { cwd?: string } }
    const ok = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '' } }) as never
    if (argv[0] === 'where.exe' && argv[1] === 'pwsh')
      return ok('C:\\Users\\u\\AppData\\Local\\Microsoft\\WindowsApps\\pwsh.exe\r\nC:\\Users\\u\\pwsh\\pwsh.exe\r\nC:\\Program Files\\PowerShell\\7\\pwsh.exe\r\n')
    if (argv[0] === 'where.exe') return ok(`C:\\bin\\${argv[1]}.exe\r\n`)
    if (argv[0] === 'git' && argv.includes('--git-common-dir')) {
      const cwd = init?.cwd ?? ''
      return ok(`${cwd.includes('/worktrees/') ? cwd.replace(/\/sub$/, '') : top}\n${top}/.git\n`)
    }
    if (argv[0] === 'git' && argv.includes('--show-toplevel')) return ok(`${top}\n`)
    if (argv[0] === 'git' && argv.includes('--show-prefix')) return ok('sub/\n')
    if (argv[0] === 'git' && argv[1] === 'worktree') return ok('')
    return { value: { exitCode: 1, stdout: '', stderr: '' } } as never
  })
  const logs = new Map<string, string>()
  const day = new Date(NOW)
  const folder = `${day.getFullYear()}/${String(day.getMonth() + 1).padStart(2, '0')}/${String(day.getDate()).padStart(2, '0')}`
  const norm = (path: string) => path.replace(/\\/g, '/')
  on('fs.exists', (_, e) => ({ value: !/worktrees\/.*(AGENTS|CLAUDE)/.test(norm((e as { path: string }).path)) }))
  on('fs.write', () => ({ value: undefined }) as never)
  on('fs.list', (_, e) => {
    const path = norm(String((e as { path?: string }).path ?? ''))
    const names = path.endsWith('/.system_generated/logs')
      ? ['transcript.jsonl']
      : [...logs.keys()].filter(one => (path.endsWith('/brain') ? !one.endsWith('.jsonl') : path.endsWith(folder) && one.endsWith('.jsonl')))
    return { value: names.map(name => ({ name, kind: name.endsWith('.jsonl') ? 'file' : 'dir', size: 10, mtimeMs: 1, isLink: false })) as never }
  })
  on('fs.read', (_, e) => {
    const path = norm((e as { path: string }).path)
    for (const [name, text] of logs) if (path.includes(name)) return { value: text }
    throw new Error('missing')
  })
  on('process.spawn', async function* (_, e) {
    const one = e as unknown as Spawned
    seen.push(one)
    const brief = one.input ?? one.argv.at(-1) ?? ''
    if (!one.argv.includes('resume') && !one.argv.includes('--conversation')) {
      const uuid = `01a26f86-6205-7f22-824e-${String(seen.length).padStart(12, '0')}`
      if (one.input !== undefined)
        logs.set(
          `rollout-x-${uuid}.jsonl`,
          [
            { timestamp: AT, type: 'session_meta', payload: {} },
            { timestamp: AT, type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: brief }] } },
            { timestamp: AT, type: 'event_msg', payload: { info: { total_token_usage: { total_tokens: 5000, cached_input_tokens: 500 } } } },
          ].map(row => JSON.stringify(row)).join('\n'),
        )
      else logs.set(uuid, JSON.stringify({ type: 'USER_INPUT', created_at: AT, content: `<USER_REQUEST>\n${brief}`, input_tokens: 4000, output_tokens: 10 }))
    }
    yield { stream: 'stdout', text: 'ok' } as never
    return { value: { code: 0 } } as never
  })
  on('prompt.submit', (_, e) => {
    ended += 1
    return { text: (e as { text: string }).text } as never
  })
  return { seen, tools, ended: () => ended, top }
}

/** Ids hold the time and a counter, so they are named by their harness alone. */
const named = (value: unknown): unknown => JSON.parse(JSON.stringify(value).replace(/\b(codex|agy)-[a-z0-9]+-\d+/g, '$1-ID'))

type Call = { harness: 'codex' | 'agy' } & Record<string, unknown>
const CALLS: readonly { name: string; call: Call; then?: Record<string, unknown> }[] = (['codex', 'agy'] as const).flatMap(harness => [
  { name: `${harness} read`, call: { harness }, then: {} },
  { name: `${harness} write`, call: { harness, access: 'write', model: 'm1', effort: 'low' }, then: { effort: 'high' } },
  { name: `${harness} read to write`, call: { harness, model: 'm1' }, then: { access: 'write' } },
  { name: `${harness} write to read, in place`, call: { harness, access: 'write', worktree: false }, then: { access: 'read', model: 'm2' } },
  ...(harness === 'codex'
    ? [
        { name: 'codex reviewed write', call: { harness, access: 'write', approvals: 'review' } as Call, then: {} },
        { name: 'codex persistent', call: { harness, model: 'gpt-6.3-astra', effort: 'persistent' } as Call },
      ]
    : [{ name: 'agy model with its effort', call: { harness, model: 'gemini-4-hydrogen-high', effort: 'high' } as Call }]),
])

const launches = async ($: Parameters<Body>[0], on: On, windows: boolean) => {
  const one = host(on, windows)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const out: Record<string, unknown> = {}
  const go = async (name: string, call: Record<string, unknown>) => {
    const before = one.ended()
    const at = one.seen.length
    const ran = await $.tool.call({ tool: 'mcp__harness-seer__run', prompt: 'Do the "thing"\nover two lines', ...call } as never)
    if (ran.deny !== undefined) throw new Error(`${name}: ${ran.deny}`)
    for (let i = 0; i < 200 && one.ended() === before; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
    const { argv, cwd, env, input } = one.seen[at] as Spawned
    out[name] = named({ argv, cwd, env, input })
    return (JSON.parse(String(ran.result)) as { id: string }).id
  }
  for (const { name, call, then } of CALLS) {
    const id = await go(name, { cwd: `${one.top}/sub`, ...call })
    if (then) await go(`${name}, resumed`, { harness: call.harness, ...then, resume: id })
  }
  return out
}

for (const os of ['windows', 'unix'] as const) {
  test(`Codex and Agy start exactly as before on ${os}`, async ($, on) => {
    const now = await launches($, on, os === 'windows')
    const then = LAUNCHES[os] as Record<string, unknown>
    expect(Object.keys(now)).toEqual(Object.keys(then))
    for (const name of Object.keys(now)) expect(now[name]).toEqual(then[name])
  })
}

test('a Codex launch sets its sandbox exactly once: by --approve-for-me when reviewed, else by -s', () => {
  for (const access of ['read', 'write'] as const)
    for (const review of access === 'write' ? [true, false] : [false])
      for (const reviewed of [true, false])
        for (const windows of [true, false])
          for (const conversation of [undefined, 'c1'])
            for (const model of ['', 'm1']) {
              const { argv } = codex.command({ exe: 'codex', brief: 'b', access, model, effort: model && 'low', windows, conversation, review, reviewed, options: {} })
              const at = argv.indexOf('-s')
              // Codex exits on the two together, and takes its saved sandbox, which may be full access, on neither.
              expect([argv.includes('--approve-for-me'), at >= 0]).toEqual([review, !review])
              if (at >= 0) expect(argv[at + 1]).toBe(access === 'write' ? 'workspace-write' : 'read-only')
              expect(argv.includes('windows.sandbox="mxc"')).toBe(windows)
              expect(argv.includes('approval_policy="never"')).toBe(reviewed && !review)
              expect(argv.join(' ')).not.toContain('bypass')
              // `resume` refuses the sandbox flags after it.
              if (conversation) expect(argv.slice(-3)).toEqual(['resume', conversation, '-'])
            }
})

test('the characters and the band are drawn exactly as before', () => {
  const drawn: Record<string, string> = {}
  for (const kind of ['codex', 'agy', 'claude', 'shell'] as const satisfies readonly Kind[]) {
    let all = ''
    for (const state of ['running', 'done', 'failed', 'cancelled', 'lost'] as const satisfies readonly RunState[])
      for (let look = 0; look < LOOKS; look += 1)
        for (const task of [undefined, 'review', 'explore', 'code'] as const) all += critterSvg(kind, state, look, 1.5, look % 2 === 1, task).source
    drawn[kind] = hash(all)
  }
  drawn.band = hash(bandSvg({ codex: 2, agy: 1, claude: 3, shell: 12 })?.source ?? '')
  expect(drawn).toEqual(DRAWINGS)
})

test('the run tool and the pane read exactly as before', async ($, on) => {
  const one = host(on, true)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  // The list of harnesses may grow; everything else said about the tools may not change.
  const tool = one.tools.map(each => {
    const { name, description, inputSchema } = each as { name: string; description: string; inputSchema: { properties: Record<string, unknown> } }
    const { harness: _, ...rest } = inputSchema.properties
    return `${name} ${hash(description)} ${hash(JSON.stringify({ ...inputSchema, properties: rest }))}`
  })
  for (const harness of ['codex', 'agy'] as const) {
    const before = one.ended()
    await $.tool.call({ tool: 'mcp__harness-seer__run', harness, prompt: 'look', cwd: 'D:/r/app', model: 'm1' } as never)
    for (let i = 0; i < 200 && one.ended() === before; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  }
  const panes: Record<string, unknown> = {}
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({
      plugin: 'harness-seer', component: 'Pane', requestId: 'harness-seer', surface,
      props: { title: 'Runs', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
    } as never)
    const rows = await ui.findAll({ type: 'Text' })
    panes[surface] = named(rows.map(row => row.text))
    await ui.unmount()
  }
  expect(panes).toEqual(PANES)
  expect(tool).toEqual(TOOLS)
})

test('only a write run on Windows is told how to open a browser in its sandbox', () => {
  for (const harness of [codex, agy])
    for (const access of ['read', 'write'] as const)
      for (const windows of [true, false]) {
        const text = harness.closing({ access, effort: '', review: false, windows }).join(' ')
        expect(text.includes('--no-sandbox')).toBe(access === 'write' && windows)
        // Without its own sandbox the browser is held only by the CLI's, so the flag never comes without its limit.
        if (text.includes('--no-sandbox')) expect(text).toContain('only inside your sandbox')
        expect(text).toContain('do not retry it')
      }
})
