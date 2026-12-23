// Copilot runs with a stubbed CLI: what is refused, what it is started with, and what its log says it cost.

import { expect, test } from 'claude-code/testing'

import { copilot, copilotLogUsage } from '../hooks/harness/copilot'
import { asSharedSession, harnessOf, share } from '../hooks/logic'

declare const setTimeout: (run: () => void, ms: number) => unknown

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type Dollar = Parameters<Body>[0]
type On = Parameters<Body>[1]
type Spawned = { argv: string[]; cwd?: string; env?: Record<string, string>; input?: string }

const NOW = 1_760_000_000_000
const ON = { options: { copilot: 'on' } }
const SHIM = 'C:\\Users\\u\\AppData\\Roaming\\Code\\copilot-shim\\copilot.exe'
const EXE = 'C:\\bin\\copilot.exe'
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

const at = (ms: number) => new Date(NOW + ms).toISOString()
const said = (brief: string, ms = 1_000) => ({ timestamp: at(ms), type: 'user.message', data: { content: brief } })
/** One model call as Copilot logs it; `credits` in AI credits. */
const call = (credits: number, more: Record<string, unknown> = {}, ms = 2_000) => ({
  timestamp: at(ms),
  type: 'session.usage_record',
  data: { usage: { model: 'gpt-6-luna', inputTokens: 10_000, outputTokens: 200, cacheReadTokens: 8_000, reasoningEffort: 'low', copilotUsage: { totalNanoAiu: credits * 1e9 }, ...more } },
})
const lines = (...rows: unknown[]) => rows.map(row => JSON.stringify(row)).join('\n')

/** A Windows host with the VS Code shim first on PATH. Each start writes the log the CLI would. */
const host = (on: On, credits = 0.25) => {
  const seen: Spawned[] = []
  const tools: Record<string, unknown>[] = []
  const notices: string[] = []
  const written = new Map<string, string>()
  const logs = new Map<string, string>()
  const vars: Record<string, string> = { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\u', PATH: 'C:\\bin' }
  const idIn = (path: string) => /session-state\/([^/]+)/.exec(path.replace(/\\/g, '/'))?.[1] ?? ''
  on('command.register', () => ({ value: { command: 'runs' } }))
  on('tool.register', (_, e) => {
    tools.push(e as never)
    return { value: { tool: `mcp__harness-seer__${(e as { name: string }).name}` } }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.toast', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: NOW }))
  on('clock.every', () => ({ value: {} }) as never)
  on('env.get', (_, e) => ({ value: vars[(e as { name: string }).name] }))
  on('process.run', (_, e) => {
    const { argv } = e as unknown as { argv: string[] }
    if (argv[0] === 'where.exe' && argv[1] === 'copilot') return { value: { exitCode: 0, stdout: `${SHIM}\r\n${EXE}\r\n`, stderr: '' } } as never
    return { value: { exitCode: 1, stdout: '', stderr: '' } } as never
  })
  on('fs.exists', (_, e) => {
    const { path } = e as { path: string }
    return { value: !path.includes('session-state/') || logs.has(idIn(path)) }
  })
  on('fs.write', (_, e) => {
    const { path, text, content } = e as unknown as { path: string; text?: string; content?: string }
    written.set(path, String(text ?? content ?? ''))
    return { value: undefined } as never
  })
  on('fs.list', (_, e) => {
    const id = idIn(String((e as { path?: string }).path))
    return { value: (logs.has(id) ? [{ name: 'events.jsonl', kind: 'file', size: 10, mtimeMs: 1, isLink: false }] : []) as never }
  })
  on('fs.read', (_, e) => {
    const text = logs.get(idIn((e as { path: string }).path))
    if (text === undefined) throw new Error('missing')
    return { value: text }
  })
  on('process.spawn', async function* (_, e) {
    const one = e as unknown as Spawned
    seen.push(one)
    const id = one.argv.map(arg => /^--(?:session-id|resume)=(.+)$/.exec(arg)?.[1]).find(Boolean) ?? ''
    const rows = lines(said(one.argv.at(-1) ?? ''), call(credits))
    logs.set(id, logs.has(id) ? `${logs.get(id)}\n${rows}` : rows)
    yield { stream: 'stdout', text: 'ok' } as never
    return { value: { code: 0 } } as never
  })
  on('prompt.submit', (_, e) => {
    notices.push((e as { text: string }).text)
    return { text: (e as { text: string }).text } as never
  })
  return { seen, tools, notices, written }
}

type Host = ReturnType<typeof host>
const open = ($: Dollar) => $.session.start({ cwd: 'D:/r/app', surface: 'desktop', isInteractive: true })
const ask = ($: Dollar, more: Record<string, unknown> = {}) =>
  $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'copilot', prompt: 'Read notes.txt', cwd: 'D:/r/app', ...more } as never)
/** Starts a run, waits for its end notice and gives its id. */
const go = async ($: Dollar, one: Host, more: Record<string, unknown> = {}) => {
  const before = one.notices.length
  const ran = await ask($, more)
  if (ran.deny !== undefined) throw new Error(ran.deny)
  for (let i = 0; i < 200 && one.notices.length === before; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  return (JSON.parse(String(ran.result)) as { id: string }).id
}
const result = async ($: Dollar, id: string) =>
  JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id } as never)).result)) as Record<string, unknown>
const paneText = async ($: Dollar) => {
  const ui = await $.ui.mount({
    plugin: 'harness-seer', component: 'Pane', requestId: 'harness-seer', surface: 'desktop',
    props: { title: 'Runs', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
  } as never)
  const text = (await ui.findAll({ type: 'Text' })).map(row => row.text).join('\n')
  await ui.unmount()
  return text
}
const after = (argv: readonly string[], flag: string) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined)

for (const [name, options] of [['by default', {}], ['when set to off', { copilot: 'off' }], ['for any word but on', { copilot: 'yes' }]] as const) {
  test(`Copilot is off ${name}: refused in one line that says how to turn it on, and not in the pane`, { options }, async ($, on) => {
    const one = host(on)
    await open($)
    const { deny } = await ask($)
    expect(deny).toContain('option "copilot" to "on"')
    expect(deny).not.toContain('\n')
    expect(one.seen).toEqual([])
    expect(await paneText($)).not.toMatch(/copilot/i)
    expect(String(one.tools[0]?.description)).not.toMatch(/copilot/i)
  })
}

test('a read run starts the CLI itself with view and search tools only, Luna and the least cap', ON, async ($, on) => {
  const one = host(on)
  await open($)
  await go($, one)
  const [{ argv, cwd, env, input } = {} as Spawned] = one.seen
  const conversation = argv?.find(arg => arg.startsWith('--session-id='))?.slice(13) ?? ''
  expect(conversation).toMatch(UUID)
  expect(argv?.slice(0, -1)).toEqual([
    EXE, '--no-auto-update', '--model', 'gpt-6-luna', '--max-ai-credits', '30',
    '--available-tools=view,grep,glob', '--deny-tool=write', '--deny-tool=shell', '--sandbox',
    '--disable-builtin-mcps', '--no-ask-user', '--no-color', '--silent', `--session-id=${conversation}`, '--prompt',
  ])
  expect(argv?.at(-1)).toMatch(/\n\nRead notes\.txt$/)
  expect(cwd).toBe('D:/r/app')
  expect(env).toEqual({ COPILOT_ALLOW_ALL: 'false', COPILOT_ASSISTED_APPROVAL: 'false' })
  expect(input).toBeUndefined()
})

test('a follow-up resumes the same conversation with the same limits, and counts its own credits', ON, async ($, on) => {
  const one = host(on)
  await open($)
  const first = await go($, one, { effort: 'low' })
  const second = await go($, one, { cwd: undefined, resume: first, prompt: 'And why?' })
  const [a, b] = one.seen.map(each => each.argv) as [string[], string[]]
  const conversation = a.find(arg => arg.startsWith('--session-id='))?.slice(13)
  expect(b.slice(0, -1)).toEqual(a.slice(0, -1).map(arg => (arg.startsWith('--session-id=') ? `--resume=${conversation}` : arg)))
  expect(after(b, '--reasoning-effort')).toBe('low')
  for (const id of [first, second]) expect(await result($, id)).toMatchObject({ state: 'done', credits: 0.25, tokens: 10_200, cached: 8_000 })
})

test('no run is started with an option that allows everything', () => {
  for (const conversation of [undefined, 'c1'])
    for (const access of ['read', 'write'] as const) {
      const { argv } = copilot.command({ exe: 'copilot', brief: 'b', access, model: 'gpt-6-luna', effort: 'low', windows: true, home: 'h', main: 'm', conversation, newConversation: 'c2', review: true, options: {} })
      expect(argv.join(' ')).not.toMatch(/--(?:allow|yolo|add-dir|autopilot)/)
      expect(argv).toContain('--available-tools=view,grep,glob')
    }
})

test('write runs, other models and unknown efforts are refused before anything starts', ON, async ($, on) => {
  const one = host(on)
  await open($)
  expect((await ask($, { access: 'write' })).deny).toContain('read runs only')
  expect((await ask($, { model: 'claude-opus-5-6' })).deny).toContain('"copilotModels"')
  expect((await ask($, { effort: 'ultra' })).deny).toContain('low, medium, high, xhigh, max')
  expect((await ask($, { approvals: 'review' })).deny).toBeDefined()
  expect(one.seen).toEqual([])
})

test('Fusion runs only when named, and sets its own effort', ON, async ($, on) => {
  const one = host(on)
  await open($)
  await go($, one, { model: 'fusion', effort: 'high' })
  await go($, one)
  const [named, plain] = one.seen.map(each => each.argv) as [string[], string[]]
  expect(after(named, '--model')).toBe('fusion')
  expect(named).not.toContain('--reasoning-effort')
  expect(after(plain, '--model')).toBe('gpt-6-luna')
})

test('the owner can allow more models and raise the cap', { options: { copilot: 'on', copilotModels: 'model-a, model-b', copilotCredits: '75' } }, async ($, on) => {
  const one = host(on)
  await open($)
  await go($, one, { model: 'model-b' })
  expect(after(one.seen[0]?.argv ?? [], '--model')).toBe('model-b')
  expect(after(one.seen[0]?.argv ?? [], '--max-ai-credits')).toBe('75')
  expect((await ask($, { model: 'model-c' })).deny).toContain('model-a or model-b')
  expect(String(one.tools[0]?.description)).toContain('capped at 75 AI credits ($0.75), a soft cap')
})

test('no option can lift the cap or set it under what the CLI takes', () => {
  for (const [asked, cap] of [['5', '30'], ['-1', '30'], ['0', '30'], ['', '30'], ['none', '30'], ['Infinity', '30'], [undefined, '30'], ['30.9', '30'], ['31', '31']] as const) {
    const { argv } = copilot.command({ exe: 'copilot', brief: 'b', access: 'read', model: 'gpt-6-luna', effort: '', windows: false, home: 'h', main: undefined, conversation: undefined, newConversation: 'c', review: false, options: { copilotCredits: asked } })
    expect(after(argv, '--max-ai-credits')).toBe(cap)
  }
})

test('credits come from the log to the row, the header and the end notice', ON, async ($, on) => {
  const one = host(on, 1.5)
  await open($)
  const id = await go($, one, { title: 'live read' })
  expect(await result($, id)).toMatchObject({ kind: 'copilot', model: 'gpt-6-luna', effort: 'low', credits: 1.5 })
  expect(one.notices[0]).toContain('It used 1.50 AI credits.')
  const pane = await paneText($)
  // Once on the row and once in the header.
  expect(pane.split('\n').filter(text => text.includes('1.50 cr')).length).toBeGreaterThan(1)
})

test('a Copilot log gives its calls, tokens and credits summed', () => {
  const log = lines(said('hi'), call(0.1), call(0.02, { inputTokens: 100, outputTokens: 1, cacheReadTokens: 0 }, 9_000))
  const usage = copilotLogUsage(`${log}\n{"type":"session.usage_rec`)
  expect(usage).toMatchObject({ startedAt: NOW + 1_000, lastAt: NOW + 9_000, tokens: 10_301, cached: 8_000, model: 'gpt-6-luna', effort: 'low' })
  expect((usage?.credits ?? 0).toFixed(6)).toBe('0.120000')
  // Fusion's calls name several models: the row keeps "fusion".
  expect(copilotLogUsage(lines(call(1), call(2, { model: 'other' })))).toMatchObject({ credits: 3, model: undefined })
  // A row without a price adds none, and an empty log is no usage.
  expect(copilotLogUsage(lines(call(0, { copilotUsage: undefined })))).toMatchObject({ credits: 0, tokens: 10_200 })
  expect(copilotLogUsage('')).toBeUndefined()
})

test('other sessions see a run with its credits, and a bad figure is dropped', () => {
  const run = { id: 'copilot-1', kind: 'copilot', source: 'tool', title: 't', model: 'gpt-6-luna', effort: 'low', state: 'done', startedAt: 1, endedAt: 2, summary: '', output: '' } as const
  const seen = (credits: unknown) => asSharedSession(JSON.parse(JSON.stringify(share('s', 'D:/r/app', NOW, [{ ...run, credits } as never]))))?.runs[0]
  expect(seen(1.5)).toMatchObject({ kind: 'copilot', credits: 1.5 })
  expect(seen('1.5')?.credits).toBeUndefined()
})

test('a copilot command typed in a shell is known only when Copilot is on', () => {
  const withIt = [copilot]
  expect(harnessOf('copilot -p "hi"', withIt)).toBe('copilot')
  expect(harnessOf('copilot --version', withIt)).toBeUndefined()
})

test('a shell copilot command shows no Copilot row while it is off', async ($, on) => {
  host(on)
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: 'ok', stderr: '' } }) as never)
  await open($)
  await $.tool.call({ tool: 'Bash', command: 'copilot -p "hi"' } as never)
  expect(await paneText($)).toContain('No runs in this session yet.')
})
