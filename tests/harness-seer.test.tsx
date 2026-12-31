import { expect, mock, test } from 'claude-code/testing'

import { LOOKS, PROPS, bandSvg, critterSvg, iconSvg, lookParts, propFor } from '../hooks/art'
import {
  applyEnds,
  agyGroupName,
  asTask,
  taskOfAgent,
  taskOfRun,
  agyLimits,
  agyLogUsage,
  applyTabs,
  claimTabsByTitle,
  codexLimits,
  codexLogUsage,
  expectedMs,
  nextLook,
  progressOf,
  redact,
  tokensOf,
  closingTokens,
  tokenText,
  toneOf,
  usageFigure,
  windowName,
  withoutHeredocs,
  asSharedSession,
  expandVars,
  freshOthers,
  markReloaded,
  projectName,
  cacheStateOf,
  conversationOf,
  resumeRefusal,
  runLogUsage,
  runMark,
  harnessInScript,
  harnessOf,
  hostPath,
  scriptsOf,
  share,
  tabIdOf,
  taskEnds,
  terminalTabs,
  trimRuns,
} from '../hooks/logic'
import type { CacheState } from '../hooks/logic'
import type { Run } from '../types'

// The test runner has timers; the mod's ES2023 lib does not declare them.
declare const setTimeout: (run: () => void, ms: number) => unknown

const PANE = {
  plugin: 'harness-seer',
  component: 'Pane',
  requestId: 'harness-seer',
  props: { title: 'Runs', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

const stubEngine = (on: Parameters<Parameters<typeof test>[1]>[1], now = () => 1_760_000_000_000) => {
  on('command.register', () => ({ value: { command: 'runs' } }))
  on('tool.register', (_, e) => ({ value: { tool: `mcp__harness-seer__${(e as { name: string }).name}` } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: now() }))
  on('clock.every', () => ({ value: {} }))
}

const running: Run = {
  id: 'a', kind: 'shell', source: 'shell', title: 't', model: 'default', effort: 'default',
  state: 'running', startedAt: 1, summary: '', output: 'secret', taskId: 'bg1',
}

test('finds a harness behind paths and wrappers, not in plain words', () => {
  for (const command of [
    'codex exec -m gpt "x"',
    'cd /d/x && codex exec "y"',
    '& "C:/Users/me/bin/codex.exe" exec "y"',
    'pwsh -NoProfile -c "agy --print hi"',
    'cmd /c agy --print hi',
    'npx codex exec hi',
    '& "C:/Program Files/codex/codex.exe" exec "review"',
    'pwsh -NoProfile -Command "codex exec review"',
    "powershell -Command 'agy --print hi'",
    'S="/c/x/agy-collect" && cd "$S" && date -u +%FT%TZ > run-start.txt && env -u GROQ_API_KEY -u OPENAI_API_KEY agy --print "hi"',
    'env FOO=1 -i codex exec hi',
    'codex exec "explain what --help prints"',
    'codex exec -m x - < brief.md; codex --help',
    'agy --model m --print hi',
    'codex review --uncommitted',
    'codex resume --last',
    'codex fork --last',
    'codex e hi',
    'codex "debug the parser"',
    'codex features list; codex exec "x"',
  ]) expect(harnessOf(command)).toBeDefined()
  for (const command of [
    'codex --version',
    'codex exec --help | head',
    'codex exec resume --help',
    'agy conversations list --help 2>&1 | head',
    'agy models | head',
    "codex features list | Select-String 'multi_agent|goals'",
    "'--- models'; codex debug models 2>$null | ConvertFrom-Json",
    'codex doctor',
    'codex app-server --listen x',
    'agy changelog | head',
    'agy -h',
    'git commit -m "Apply the codex exec review"',
    'grep codex exec file.txt',
    'Get-Process codex -ErrorAction SilentlyContinue',
    '& "C:/Program Files/codex/codex.exe" --version',
    'cd "D:/tools/codex" && ls',
    'echo "see C:/x/codex exec"',
    'pwsh -Command "Write-Output C:/Program Files/codex/codex.exe exec hi"',
    '"C:/Program Files/codex exec hi"',
    'echo "hi; codex exec hi"',
    "Write-Output 'a && agy --print x'",
    'echo "hi\\"; codex exec hi"',
    'echo "line one\n; codex exec hi"',
  ]) expect(harnessOf(command)).toBeUndefined()
  expect(harnessOf('& "C:/Program Files (x86)/codex/codex.exe" exec "a; b"')).toBe('codex')
})

test('a long run of slashes is matched in linear time', () => {
  const start = Date.now()
  for (const n of [22, 200, 5000]) expect(harnessOf(`${'/'.repeat(n)}missing exec hi`)).toBeUndefined()
  expect(harnessOf(`"${'/'.repeat(5000)}codex" exec hi`)).toBe('codex')
  expect(Date.now() - start).toBeLessThan(200)
})

test('finds scripts a command runs, not ones it only reads', () => {
  expect(scriptsOf('uv run "D:/My Tools/review.py" --fast')).toEqual(['D:/My Tools/review.py'])
  expect(scriptsOf('pwsh -File scripts/run.ps1')).toEqual(['scripts/run.ps1'])
  expect(scriptsOf('& "D:/My Tools/run.ps1" -Fast')).toEqual(['D:/My Tools/run.ps1'])
  expect(scriptsOf('cd x && ./review.sh')).toEqual(['./review.sh'])
  expect(scriptsOf('cat "D:/My Tools/review.py"')).toEqual([])
  expect(scriptsOf('grep codex scripts/run.ps1')).toEqual([])
  expect(scriptsOf('uv run python job.py')).toEqual(['job.py'])
  expect(scriptsOf('npx tsx tools/a.ts --x')).toEqual(['tools/a.ts'])
  expect(scriptsOf('uv run cat review.py')).toEqual([])
  expect(scriptsOf('python real.py data.py')).toEqual(['real.py'])
  expect(scriptsOf("pwsh -Command 'cat file.py'")).toEqual([])
  expect(scriptsOf('python -c "import x; open(\'a.py\')"')).toEqual([])
  expect(scriptsOf('python "scripts/a;b (1).py"')).toEqual(['scripts/a;b (1).py'])
  expect(scriptsOf('node --eval=0 review.js')).toEqual([])
  expect(scriptsOf('uv run --project . python review.py')).toEqual(['review.py'])
  expect(scriptsOf('python -W ignore review.py')).toEqual(['review.py'])
})

test('variables set in the command lead to the script it runs', () => {
  // The command a project session ran for its Codex reviews.
  const reviewCommand =
    'S=/c/Users/me/AppData/Local/Temp/claude/x/scratchpad; uv run --offline --python 3.13 python -I $S/review.py $S/review2_prompt.txt $S/out.txt'
  expect(scriptsOf(expandVars(reviewCommand, {}))).toEqual(['/c/Users/me/AppData/Local/Temp/claude/x/scratchpad/review.py'])
  expect(hostPath('/c/Users/me/a.py')).toBe('C:/Users/me/a.py')
  expect(hostPath('/home/me/a.py')).toBe('/home/me/a.py')
  expect(expandVars('export S="D:/My Tools" && python "$S/a.py"', {})).toContain('"D:/My Tools/a.py"')
  expect(expandVars("$S = 'D:/t'; & pwsh -File ${S}/a.ps1", {})).toContain('D:/t/a.ps1')
  expect(expandVars('python $env:TEMP/a.py %TEMP%/b.py ~/c.py', { TEMP: 'C:/T', USERPROFILE: 'C:/Users/me' })).toBe(
    'python C:/T/a.py C:/T/b.py C:/Users/me/c.py',
  )
  expect(expandVars('python $UNKNOWN/a.py', {})).toBe('python $UNKNOWN/a.py')
  expect(scriptsOf('FOO=1 python job.py')).toEqual(['job.py'])
  expect(scriptsOf('env -u KEY X=1 python job.py')).toEqual(['job.py'])
})

test('a background script reached through a variable shows as codex', async ($, on) => {
  stubEngine(on)
  on('env.get', () => ({ value: undefined }))
  on('fs.read', (_, e) => {
    const { path } = e as { path: string }
    // The engine hands the hook its resolved Windows path; `/c/s/...` as written resolves elsewhere.
    if (path.replace(/\\/g, '/').toLowerCase() === 'c:/s/review.py') return { value: 'r = call("codex", "gpt", "medium", prompt)' }
    throw new Error(`ENOENT ${path}`)
  })
  on('tool.call', () => ({ result: { stdout: '', stderr: '', backgroundTaskId: 'bg5' } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({
    tool: 'Bash',
    command: 'S=/c/s; uv run --offline python -I $S/review.py $S/p.txt',
    run_in_background: true,
    description: 'Run the Codex review',
  })
  const ran = await $.tool.call({ tool: 'mcp__harness-seer__result' })
  expect((JSON.parse(String(ran.result)) as { kind: string }[])[0]?.kind).toBe('codex')
})

test('script scanning stays linear on long words', () => {
  const start = Date.now()
  expect(harnessOf(`${'\n'.repeat(20_000)}missing exec hi`)).toBeUndefined()
  expect(harnessOf(`${'\n'.repeat(20_000)}codex exec hi`)).toBe('codex')
  expect(scriptsOf(`python ${'a'.repeat(40_000)}`)).toEqual([])
  expect(scriptsOf(`python -c "${'b'.repeat(40_000)}"`)).toEqual([])
  expect(Date.now() - start).toBeLessThan(200)
})

test('a shared file may hold more than 30 running runs', () => {
  const many = share('s1', '/p', 1, Array.from({ length: 35 }, (_, i) => ({ ...running, id: `r${i}` })))
  expect(asSharedSession(JSON.parse(JSON.stringify(many)))?.runs.length).toBe(35)
})

test('trimming keeps running runs however old', () => {
  const ended = (id: string): Run => ({ ...running, id, state: 'done' })
  const list = [{ ...running, id: 'old' }, ...Array.from({ length: 5 }, (_, i) => ended(`e${i}`))]
  expect(trimRuns(list, 3).map(run => run.id)).toEqual(['old', 'e3', 'e4'])
  const shared = share('s1', '/p', 1, [{ ...running, id: 'long' }, ...Array.from({ length: 40 }, (_, i) => ended(`e${i}`))])
  expect(shared.runs.length).toBe(30)
  expect(shared.runs[0]?.id).toBe('long')
})

test('summaries drawn from output are not shared', () => {
  // Includes a run saved before this rule existed: a foreground shell run whose summary is its output.
  const shared = share('s1', '/p', 1, [
    { ...running, taskId: undefined, summary: 'token=abc' },
    { ...running, id: 't', source: 'tool', kind: 'codex', taskId: undefined, summary: 'key=xyz' },
    { ...running, id: 'b', source: 'agent', kind: 'claude', taskId: undefined, summary: 'Explore' },
    { ...running, id: 'c', summary: 'Background task bg1' },
  ])
  expect(JSON.stringify(shared)).not.toContain('token=abc')
  expect(JSON.stringify(shared)).not.toContain('key=xyz')
  expect(shared.runs.map(run => run.summary)).toEqual(['', '', 'Explore', 'Background task bg1'])
})

test('malformed shared files are refused or cleaned', () => {
  expect(asSharedSession(null)).toBeUndefined()
  expect(asSharedSession({ session: 's', updatedAt: 1 })).toBeUndefined()
  expect(asSharedSession({ session: 's', updatedAt: 'x', runs: [] })).toBeUndefined()
  const one = asSharedSession({ session: 's', updatedAt: 1, runs: [{ id: 'x', kind: 'evil', state: 'running', startedAt: 1 }, { ...running, output: 'leak' }, 5] })
  expect(one?.runs.map(run => run.id)).toEqual(['a'])
  expect(JSON.stringify(one)).not.toContain('leak')
  expect(one?.project).toBe('')
})

test('finds a harness inside a script', () => {
  expect(harnessInScript('subprocess.run(["codex", "exec"])')).toBe('codex')
  expect(harnessInScript('agy --print hello')).toBe('agy')
  expect(harnessInScript('print("the codex of law")')).toBeUndefined()
})

test('a task notification ends the run it names', () => {
  const ends = taskEnds('<task-notification>\n<task-id>bg1</task-id>\n<status>completed</status>\n<summary>Ok</summary>\n</task-notification>')
  expect(ends).toEqual([{ taskId: 'bg1', state: 'done', summary: 'Ok' }])
  const after = applyEnds([running], ends, 9)
  expect(after[0]?.state).toBe('done')
  expect(after[0]?.endedAt).toBe(9)
  expect(taskEnds('<task-notification><task-id>x</task-id><status>killed</status></task-notification>')[0]?.state).toBe('cancelled')
  expect(taskEnds('plain text')).toEqual([])
})

test('sharing leaves output out, and drops self and old sessions', () => {
  const shared = share('s1', 'D:/Dev/foo', 5, [running])
  expect(shared.project).toBe('foo')
  expect(JSON.stringify(shared)).not.toContain('secret')
  const old = { ...shared, session: 's2', updatedAt: 0 }
  const fresh = { ...shared, session: 's3', updatedAt: 90_000_000 }
  expect(freshOthers([shared, old, fresh], 's1', 90_000_001).map(one => one.session)).toEqual(['s3'])
})

test('icons animate and stay bright only while running; ended ones dim', () => {
  for (const kind of ['codex', 'agy', 'claude', 'shell'] as const) {
    expect(iconSvg(kind, 'running').source).toContain('animation:')
    expect(iconSvg(kind, 'done').source).not.toContain('@keyframes')
    expect(iconSvg(kind, 'running').source).toContain('prefers-reduced-motion')
    expect(iconSvg(kind, 'running').source).not.toContain('<g opacity=".55">')
    expect(critterSvg(kind, 'running', 0, 2, true).source).not.toContain('<g opacity=".55">')
    for (const state of ['done', 'failed', 'cancelled', 'lost'] as const) {
      expect(iconSvg(kind, state).source).toContain('<g opacity=".55">')
    }
  }
  expect(bandSvg({})).toBeNull()
  expect(bandSvg({ codex: 2 })?.source).toContain('CODEX')
})

test('a task picks its prop, and a run with no task draws none', () => {
  expect(propFor(undefined, 3)).toBeUndefined()
  for (const task of ['review', 'explore', 'code'] as const) {
    expect(PROPS[task].length).toBeGreaterThan(0)
    for (const gear of PROPS[task]) {
      // Glasses cover a 12 by 4 face box; a held tool is a 6 by 9 box at the body's lower-left.
      expect(gear.rows.length).toBe(gear.worn ? 4 : 9)
      for (const row of gear.rows) expect(row.length).toBe(gear.worn ? 12 : 6)
    }
    // Neighbouring looks wear or hold different props, so every prop of a task is reachable.
    const picked = PROPS[task].map((_, i) => propFor(task, i)?.name)
    expect(new Set(picked).size).toBe(PROPS[task].length)
  }
  expect(critterSvg('codex', 'running', 0, 2, true).source).not.toContain('class="gear"')
  expect(critterSvg('codex', 'running', 0, 2, true, 'code').source).toContain('class="gear"')
  expect(critterSvg('codex', 'done', 0, 2, false, 'review').source).toContain('<g opacity=".55">')
})

test('the task comes from the caller, the access, or the subagent type', () => {
  expect(asTask('explore')).toBe('explore')
  expect(asTask('nope')).toBeUndefined()
  expect(asTask(7)).toBeUndefined()
  expect(taskOfRun('read', undefined)).toBe('review')
  expect(taskOfRun('write', undefined)).toBe('code')
  expect(taskOfRun('read', 'explore')).toBe('explore')
  expect(taskOfAgent('Explore')).toBe('explore')
  expect(taskOfAgent('code-review')).toBe('review')
  expect(taskOfAgent('implementer')).toBe('code')
  expect(taskOfAgent('general-purpose')).toBeUndefined()
  expect(taskOfAgent('claude-code-guide')).toBeUndefined()
})

test('a task survives sharing, and an unknown one is dropped', () => {
  const shared = share('s1', '/p', 1, [{ ...running, id: 'c', kind: 'codex', source: 'tool', task: 'code', taskId: undefined }])
  expect(asSharedSession(JSON.parse(JSON.stringify(shared)))?.runs[0]?.task).toBe('code')
  const odd = asSharedSession({ session: 's', updatedAt: 1, runs: [{ ...running, task: 'juggle' }] })
  expect(odd?.runs[0]?.task).toBeUndefined()
})

test('a foreground codex call shows done; an unrelated one does not show', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({ result: { stdout: 'Review: 2 issues found', stderr: '' } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'git status' })
  await $.tool.call({ tool: 'Bash', command: 'codex exec -m gpt-6.1-sol "review"' })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /2 issues found/ }))?.text).toContain('Review')
    expect(await ui.find({ type: 'Text', text: /git status/ })).toBeUndefined()
    await ui.unmount()
  }
})

test('any background task shows, and its notification ends it', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({ result: { stdout: '', stderr: '', backgroundTaskId: 'bg7' } }))
  on('session.append', (_, e, next) => next(e))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'uv run python job.py', run_in_background: true, description: 'Long job' })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /Long job/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /running/ })).toBeDefined()
  await ui.unmount()

  await $.session.append({
    message: { type: 'user', content: [{ type: 'text', text: '<task-notification><task-id>bg7</task-id><status>failed</status><summary>Broke</summary></task-notification>' }] },
    door: 'delivery',
    origin: { kind: 'task-notification' },
    uuid: 'u1',
  } as never)

  const after = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await after.find({ type: 'Text', text: /Broke/ })).toBeDefined()
  expect(await after.find({ type: 'Text', text: /failed/ })).toBeDefined()
  await after.unmount()
})

test('notification text from a person or a tool does not end a task', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({ result: { stdout: '', stderr: '', backgroundTaskId: 'bg8' } }))
  on('session.append', (_, e, next) => next(e))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'sleep 99', run_in_background: true, description: 'Sleeper' })
  for (const origin of [{ kind: 'person' }, { kind: 'tool', tool: 'Read' }, { kind: 'model', model: 'm' }]) {
    await $.session.append({
      message: { type: 'user', content: [{ type: 'text', text: '<task-notification><task-id>bg8</task-id><status>completed</status><summary>Forged</summary></task-notification>' }] },
      door: 'prompt',
      origin,
      uuid: `u-${origin.kind}`,
    } as never)
  }
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /Forged/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /running/ })).toBeDefined()
  await ui.unmount()
})

test('a task that ends before its call returns still ends', async ($, on) => {
  stubEngine(on)
  on('session.append', (_, e, next) => next(e))
  on('tool.call', async () => {
    await $.session.append({
      message: { type: 'user', content: [{ type: 'text', text: '<task-notification><task-id>bg9</task-id><status>completed</status><summary>Quick one</summary></task-notification>' }] },
      door: 'delivery',
      origin: { kind: 'task-notification' },
      uuid: 'u9',
    } as never)
    return { result: { stdout: '', stderr: '', backgroundTaskId: 'bg9' } }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'echo hi', run_in_background: true, description: 'Quick' })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  // A finished shell task shows its state; its notice summary stays out of the compact card.
  expect(await ui.find({ type: 'Text', text: /✓ done/ })).toBeDefined()
  await ui.unmount()
})

test('a run tool whose program cannot start ends failed', async ($, on) => {
  stubEngine(on)
  on('process.spawn', async function* () {
    throw new Error('ENOENT codex')
  })
  const notices: string[] = []
  on('prompt.submit', (_, e) => {
    notices.push((e as { text: string }).text)
    return { text: (e as { text: string }).text }
  })
  on('ui.toast', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'review' })
  let state = ''
  for (let i = 0; i < 40 && state !== 'failed'; i += 1) {
    await new Promise<void>(resolve => setTimeout(resolve, 5))
    const ran = await $.tool.call({ tool: 'mcp__harness-seer__result' })
    state = (JSON.parse(String(ran.result)) as { state: string }[])[0]?.state ?? ''
  }
  expect(state).toBe('failed')
  // A run that failed has no answer to resume for.
  for (let i = 0; i < 40 && notices.length === 0; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  expect(notices.at(-1)).toContain('ended: failed')
  expect(notices.at(-1)).not.toContain('resume:')
})

test('the run tool picks sandbox flags by access', async ($, on) => {
  stubEngine(on)
  const seen: string[][] = []
  on('process.spawn', async function* (_, e) {
    seen.push((e as unknown as { argv: string[] }).argv)
    throw new Error('stop')
  })
  on('prompt.submit', (_, e) => ({ text: (e as { text: string }).text }))
  on('ui.toast', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'review' })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'build', access: 'write' })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'agy', prompt: 'review' })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'agy', prompt: 'build', access: 'write' })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'x', access: 'full' })
  for (let i = 0; i < 40 && seen.length < 4; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  expect(seen.length).toBe(4)
  expect(seen[0]?.slice(0, 4)).toEqual(['codex', 'exec', '-s', 'read-only'])
  expect(seen[1]?.slice(0, 4)).toEqual(['codex', 'exec', '-s', 'workspace-write'])
  expect(seen[2]?.slice(0, 4)).toEqual(['agy', '--mode', 'plan', '--sandbox'])
  expect(seen[3]?.slice(0, 4)).toEqual(['agy', '--mode', 'accept-edits', '--sandbox'])
  // Agy's saved settings may let it leave the sandbox; every run overrides them, saved grants included.
  for (const argv of seen.slice(2)) {
    const settings = JSON.parse(argv[argv.indexOf('--settings') + 1] ?? '{}')
    expect(settings.toolPermission).toBe('proceed-in-sandbox')
    expect(settings.enableTerminalSandbox).toBe(true)
    expect(settings.allowNonWorkspaceAccess).toBe(false)
    expect((settings.permissions.allow as string[]).every(rule => rule.startsWith('read_file('))).toBe(true)
  }
  // Only Windows has the MXC sandbox.
  expect(seen[0]?.join(' ')).not.toContain('windows.sandbox')
})

// A Windows host whose Store pwsh sits in WindowsApps, and a repository at D:/r/app opened in its sub folder.
const windowsRepo = (on: Parameters<Parameters<typeof test>[1]>[1], gitCalls: string[][], addFails = false, pwsh = '') => {
  const vars: Record<string, string> = {
    OS: 'Windows_NT',
    USERPROFILE: 'C:/u',
    PATH: 'C:\\bin;C:\\Users\\u\\AppData\\Local\\Microsoft\\WindowsApps;C:\\x',
  }
  on('env.get', (_, e) => ({ value: vars[(e as { name: string }).name] }))
  on('process.run', (_, e) => {
    const argv = (e as { argv: string[] }).argv
    const ok = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '' } })
    if (argv[0] === 'where.exe' && argv[1] === 'codex') return ok('C:\\bin\\codex.exe\r\n')
    if (argv[0] === 'where.exe') return pwsh ? ok(pwsh) : { value: { exitCode: 1, stdout: '', stderr: '' } }
    if (argv[0] === 'agy') return { value: { exitCode: 1, stdout: '', stderr: '' } }
    gitCalls.push(argv)
    if (argv.includes('--git-common-dir')) {
      const cwd = (e as { init?: { cwd?: string } }).init?.cwd ?? ''
      return ok(`${cwd.includes('/worktrees/') ? cwd.replace(/\/sub$/, '') : 'D:/r/app'}\nD:/r/app/.git\n`)
    }
    if (argv.includes('--show-toplevel')) return ok('D:/r/app\n')
    if (argv.includes('--show-prefix')) return ok('sub/\n')
    if (argv[1] === 'worktree') return addFails ? { value: { exitCode: 128, stdout: '', stderr: 'fatal: HEAD is not a commit' } } : ok('')
    return { value: { exitCode: 1, stdout: '', stderr: '' } }
  })
}

type Spawned = { argv: string[]; cwd?: string; env?: Record<string, string>; input?: string }

test('a write run gets its own worktree, and Codex a PATH without WindowsApps', async ($, on) => {
  stubEngine(on)
  const gitCalls: string[][] = []
  // Only the Store's pwsh is on PATH, so Codex falls back to Windows PowerShell.
  windowsRepo(on, gitCalls, false, 'C:\\Users\\u\\AppData\\Local\\Microsoft\\WindowsApps\\pwsh.exe\r\n')
  // The main checkout has a git-ignored AGENTS.md, so the new worktree lacks it.
  on('fs.exists', (_, e) => ({ value: /^D:.r.app.AGENTS\.md$/.test((e as { path: string }).path) }))
  const seen: Spawned[] = []
  on('process.spawn', async function* (_, e) {
    seen.push(e as unknown as Spawned)
    throw new Error('stop')
  })
  on('prompt.submit', (_, e) => ({ text: (e as { text: string }).text }))
  on('ui.toast', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ran = await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'build', access: 'write', cwd: 'D:/r/app/sub' })
  for (let i = 0; i < 40 && seen.length < 1; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  const started = JSON.parse(String(ran.result)) as { id: string; worktree: string; branch: string }
  expect(started.worktree).toBe(`C:/u/.claude/harness-seer/worktrees/app-${started.id}`)
  expect(started.branch).toBe(`harness/${started.id}`)
  expect(gitCalls.find(argv => argv[1] === 'worktree')).toEqual(['git', 'worktree', 'add', '-b', started.branch, started.worktree, 'HEAD'])
  const child = seen[0]
  expect(child?.argv.slice(0, 5)).toEqual(['C:\\bin\\codex.exe', 'exec', '-s', 'workspace-write', '--skip-git-repo-check'])
  expect(child?.argv).toContain('windows.sandbox="mxc"')
  expect(child?.input).toContain('read D:/r/app/AGENTS.md first')
  expect(child?.cwd).toBe(`${started.worktree}/sub`)
  expect(child?.env?.PATH).toBe('C:\\bin;C:\\x')
  expect(child?.env?.Path).toBe('C:\\bin;C:\\x')
  expect(child?.input).toContain('Your shell is Windows PowerShell 5.1')
  expect(child?.input).toContain('do not run git add or git commit')
  expect(child?.input?.endsWith('build')).toBe(true)
})

test('Codex gets PowerShell 7 when a folder it keeps on PATH has pwsh', async ($, on) => {
  stubEngine(on)
  const gitCalls: string[][] = []
  windowsRepo(on, gitCalls, false, 'C:\\Users\\u\\AppData\\Local\\Microsoft\\WindowsApps\\pwsh.exe\r\nC:\\Program Files\\PowerShell\\7\\pwsh.exe\r\n')
  const seen: Spawned[] = []
  on('process.spawn', async function* (_, e) {
    seen.push(e as unknown as Spawned)
    throw new Error('stop')
  })
  on('prompt.submit', (_, e) => ({ text: (e as { text: string }).text }))
  on('ui.toast', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'build', access: 'write', cwd: 'D:/r/app/sub' })
  for (let i = 0; i < 40 && seen.length < 1; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  expect(seen[0]?.input).toContain('Your shell is PowerShell 7 (pwsh).')
  expect(seen[0]?.input).not.toContain('Windows PowerShell 5.1')
})

test('Agy starts without the profile folders that hold a pwsh its sandbox cannot read', async ($, on) => {
  stubEngine(on)
  const system = 'C:\\Program Files\\PowerShell\\7'
  const vars: Record<string, string> = { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\u', PATH: `C:\\bin;C:\\Users\\U\\tools\\pwsh\;${system};C:\\Users\\u\\agy\\bin;C:\\Users\\u2\\x` }
  let pwsh = ''
  on('env.get', (_, e) => ({ value: vars[(e as { name: string }).name] }))
  on('process.run', (_, e) => {
    const argv = (e as { argv: string[] }).argv
    const stdout = argv[1] === 'pwsh' ? pwsh : argv[0] === 'where.exe' && argv[1] === 'agy' ? 'C:\\Users\\u\\agy\\bin\\agy.exe\r\n' : ''
    return { value: { exitCode: stdout ? 0 : 1, stdout, stderr: '' } }
  })
  const seen: Spawned[] = []
  on('process.spawn', async function* (_, e) {
    seen.push(e as unknown as Spawned)
    throw new Error('stop')
  })
  on('prompt.submit', (_, e) => ({ text: (e as { text: string }).text }))
  on('ui.toast', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const call = { tool: 'mcp__harness-seer__run', harness: 'agy', prompt: 'x', cwd: 'D:/x' } as const
  // Only a pwsh in this user's own profile is hidden: not one in Program Files, nor in a folder that merely starts alike.
  pwsh = `C:\\Users\\u\\tools\\pwsh\\pwsh.exe\r\n${system}\\pwsh.exe\r\nC:\\Users\\u2\\x\\pwsh.exe\r\n`
  await $.tool.call(call)
  // With none in the profile, Agy keeps the environment it had.
  pwsh = `${system}\\pwsh.exe\r\n`
  await $.tool.call(call)
  for (let i = 0; i < 40 && seen.length < 2; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  expect(seen[0]?.argv.slice(0, 4)).toEqual(['C:\\Users\\u\\agy\\bin\\agy.exe', '--mode', 'plan', '--sandbox'])
  expect(seen[0]?.env?.PATH).toBe(`C:\\bin;${system};C:\\Users\\u\\agy\\bin;C:\\Users\\u2\\x`)
  expect(seen[0]?.env?.Path).toBe(seen[0]?.env?.PATH)
  expect([seen[1]?.argv[0], seen[1]?.env]).toEqual(['agy', undefined])
})

test('a persistent run is told to state the definition of done it assumes', async ($, on) => {
  stubEngine(on)
  windowsRepo(on, [])
  const seen: Spawned[] = []
  on('process.spawn', async function* (_, e) {
    seen.push(e as unknown as Spawned)
    throw new Error('stop')
  })
  on('prompt.submit', (_, e) => ({ text: (e as { text: string }).text }))
  on('ui.toast', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'build it', effort: 'persistent', cwd: 'D:/r/app' })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'review', effort: 'xhigh', cwd: 'D:/r/app' })
  for (let i = 0; i < 40 && seen.length < 2; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  const [persistent, other] = seen.map(one => one.input ?? '')
  expect(persistent).toContain('A persistent run needs an explicit definition of done and a way to verify it')
  expect(persistent).toContain("Work to this brief's finish line")
  expect(other).not.toContain('A persistent run needs')
  expect(other).toContain("Work to this brief's finish line")
})

test('a write run can stay in place, and a read run never gets a worktree', async ($, on) => {
  stubEngine(on)
  const gitCalls: string[][] = []
  windowsRepo(on, gitCalls)
  const seen: Spawned[] = []
  on('process.spawn', async function* (_, e) {
    seen.push(e as unknown as Spawned)
    throw new Error('stop')
  })
  on('prompt.submit', (_, e) => ({ text: (e as { text: string }).text }))
  on('ui.toast', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'agy', prompt: 'fix', access: 'write', worktree: false, cwd: 'D:/r/app' })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'review', cwd: 'D:/r/app' })
  const bad = await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'x', access: 'write', worktree: 'yes' })
  for (let i = 0; i < 40 && seen.length < 2; i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  expect(bad.deny).toContain('worktree must be true or false')
  expect(gitCalls.some(argv => argv[1] === 'worktree')).toBe(false)
  expect(seen.map(one => one.cwd)).toEqual(['D:/r/app', 'D:/r/app'])
  expect(seen[0]?.env).toBeUndefined()
  expect(seen[0]?.argv.at(-1)?.endsWith('fix')).toBe(true)
  expect(seen[0]?.argv.at(-1)).toContain('Never set BypassSandbox')
  expect(seen[0]?.argv.at(-1)).toContain('read line ranges, not whole files')
  expect(seen[0]?.argv.at(-1)).not.toContain('yield_time_ms')
  expect(seen[1]?.input).toContain('in one exec cell whose own yield_time_ms is 180000')
  expect(seen[1]?.input).not.toContain('read line ranges')
  for (const brief of [seen[0]?.argv.at(-1), seen[1]?.input]) {
    expect(brief).toContain("Work to this brief's finish line")
    expect(brief).toContain('do not edit that check')
    expect(brief).not.toContain('A persistent run needs an explicit definition of done')
  }
  const settings = JSON.parse(seen[0]?.argv[seen[0].argv.indexOf('--settings') + 1] ?? '{}')
  expect(settings.permissions.allow).toEqual(['read_file(D:/r/app)', 'read_file(C:/u/.agents/skills)', 'read_file(C:/u/.gemini/skills)', 'read_file(C:/u/.gemini/config/skills)', 'read_file(C:/u/.gemini/config/plugins)'])
  expect(seen[1]?.argv).toContain('windows.sandbox="mxc"')
  expect(seen[1]?.input).not.toContain('git commit')
})

test('a worktree git refuses stops the run before it starts', async ($, on) => {
  stubEngine(on)
  windowsRepo(on, [], true)
  let spawned = 0
  on('process.spawn', async function* () {
    spawned += 1
    throw new Error('stop')
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ran = await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'build', access: 'write', cwd: 'D:/r/app' })
  expect(ran.deny).toContain('HEAD is not a commit')
  expect(ran.deny).toContain('worktree: false')
  expect(spawned).toBe(0)
  const list = await $.tool.call({ tool: 'mcp__harness-seer__result' })
  expect(String(list.result)).toBe('[]')
})

test('a subagent shows with its model and ends with its turn', async ($, on) => {
  stubEngine(on)
  on('agent.spawn', () => ({ agentId: 'ag1', model: 'claude-haiku-5-5' }))
  on('turn.complete', () => ({}))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn({ prompt: 'p', description: 'Find things', subagentType: 'Explore' } as never)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /claude-haiku-5-5/ }))?.text).toContain('claude')
  await ui.unmount()
})

test('a subagent row shows the effort its requests carry', async ($, on) => {
  stubEngine(on)
  on('agent.spawn', () => ({ agentId: 'ag1', model: 'claude-haiku-5-5' }))
  // No usage: the effort comes from the request, not from its answer.
  on('turn.step', async function* (_, e) {
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'end_turn', usage: null } as never
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn({ prompt: 'p', description: 'Find things', subagentType: 'Explore' } as never)
  const rowAfter = async (agentId: string | undefined, effort: 'low' | 'high' | undefined) => {
    for await (const _ of $.turn.step({ turnId: 't', index: 0, model: 'claude-haiku-5-5', messageCount: 1, agentId, effort } as never)) void _
    const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
    const row = (await ui.find({ type: 'Text', text: /claude-haiku-5-5/ }))?.text
    await ui.unmount()
    return row
  }
  expect(await rowAfter('ag1', 'high')).toContain('claude-haiku-5-5 high')
  // The main loop's effort is not the subagent's.
  expect(await rowAfter(undefined, 'low')).toContain('claude-haiku-5-5 high')
  // A model that takes no effort sends none.
  const none = await rowAfter('ag1', undefined)
  expect(none).toContain('claude-haiku-5-5')
  expect(none).not.toMatch(/high|low|default/)
})

test('the result tool refuses an unknown id', async ($, on) => {
  stubEngine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ran = await $.tool.call({ tool: 'mcp__harness-seer__result', id: 'nope' })
  expect(ran.deny).toContain('No run has id nope')
})

test('Clear ended hides an ended run from the pane, not from the result tool or a resume', async ($, on) => {
  const host = resumeHost(on)
  on('agent.spawn', () => ({ agentId: 'ag1', model: 'claude-haiku-5-5' }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const call = { tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'vote', title: 'Name vote', cwd: 'D:/r/app' } as const
  const { id } = JSON.parse(String((await $.tool.call(call)).result)) as { id: string }
  await settle(() => host.notices.length === 1)
  await $.agent.spawn({ prompt: 'p', description: 'Still busy', subagentType: 'Explore' } as never)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /Name vote/ })).toBeDefined()
  await ui.press({ key: 'clear' })
  expect(await ui.find({ type: 'Text', text: /Name vote/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /Still busy/ })).toBeDefined()
  expect(await ui.find({ key: 'clear' })).toBeUndefined()
  await ui.unmount()

  const listed = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
  expect(listed.map(run => run.id)).toEqual([id, 'ag1'])
  const read = await $.tool.call({ tool: 'mcp__harness-seer__result', id })
  expect(read.deny).toBeUndefined()
  expect((JSON.parse(String(read.result)) as Run).state).toBe('done')
  expect((await $.tool.call({ ...call, resume: id, cwd: undefined })).deny).toBeUndefined()
})

test('a cleared run is not shared with other sessions', () => {
  const ended: Run = { ...running, state: 'done', endedAt: 2 }
  const shared = share('s', '/p', 3, [{ ...ended, id: 'old', cleared: true }, { ...ended, id: 'new' }])
  expect(shared.runs.map(run => run.id)).toEqual(['new'])
})

test('the result tool names the saved output of a run from before a restart', async ($, on) => {
  stubEngine(on)
  on('env.get', (_, e) => ({ value: e.name === 'USERPROFILE' ? 'C:/u' : e.name === 'OS' ? 'Windows_NT' : undefined }))
  const asked: string[] = []
  on('fs.exists', (_, e) => {
    const path = e.path.replace(/\\/g, '/')
    asked.push(path)
    return { value: path.endsWith('/codex-abc123-7.txt') }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ran = await $.tool.call({ tool: 'mcp__harness-seer__result', id: 'codex-abc123-7' })
  expect(ran.deny).toBeUndefined()
  expect(String(ran.result)).toContain('/.claude/harness-seer/output/')
  expect(String(ran.result)).toContain('codex-abc123-7.txt')
  expect((await $.tool.call({ tool: 'mcp__harness-seer__result', id: 'codex-abc123-8' })).deny).toContain('No run has id')
  // An id is never used as a path unless it has the form of one.
  expect((await $.tool.call({ tool: 'mcp__harness-seer__result', id: '../x/codex-abc123-7' })).deny).toContain('No run has id')
  expect(asked.some(path => path.includes('..'))).toBe(false)
})

// a project's launch of 2026-11-08: Agy typed into a Terminal panel tab, not run through Bash.
const AGY_IN_TAB = 'agy --mode accept-edits -i "Read AGENTS.md and follow data/brief.md exactly."'

test('terminal tabs are read from the run and list results', () => {
  expect(harnessOf(AGY_IN_TAB)).toBe('agy')
  expect(tabIdOf('{"tab_id":"c2","cwd":"D:\\Dev\\demo-app"}\nStarted in new terminal tab "c2"')).toBe('c2')
  expect(tabIdOf('no tab here')).toBeUndefined()
  const tabs = terminalTabs('[{"tab_id":"0","is_running_command":false},{"tab_id":"c2","is_running_command":true},{"tab_id":"c3","is_running_command":null}]')
  expect(tabs?.get('c2')).toBe(true)
  expect(tabs?.get('c3')).toBe(null)
  expect(terminalTabs('not json')).toBeUndefined()
})

test('a terminal run ends when its tab closes or returns to the prompt, not before', () => {
  const base: Run = { ...running, kind: 'agy', source: 'terminal', taskId: undefined, startedAt: 0 }
  const list: Run[] = [
    { ...base, id: 'busy', tabId: 'c1' },
    { ...base, id: 'idle', tabId: 'c2' },
    { ...base, id: 'gone', tabId: 'c3' },
    { ...base, id: 'unsure', tabId: 'c4' },
  ]
  const tabs = new Map<string, boolean | null>([['c1', true], ['c2', false], ['c4', null]])
  expect(applyTabs(list, tabs, 5_000).every(run => run.state === 'running')).toBe(true)
  const later = applyTabs(list, tabs, 60_000)
  expect(later.map(run => run.state)).toEqual(['running', 'done', 'done', 'running'])
  expect(later[2]?.summary).toContain('closed')
})

test('agy typed into a terminal tab shows, and stopping the tab ends it', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({
    result: { content: [{ type: 'text', text: '{"tab_id":"c2","cwd":"D:\\Dev\\demo-app"}\nStarted in new terminal tab "c2".' }], isError: false },
  }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__terminal__run_in_terminal', command: 'npm run dev', title: 'dev server' })
  await $.tool.call({ tool: 'mcp__terminal__run_in_terminal', command: AGY_IN_TAB, title: 'Agy collect batch' })

  const listed = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
  expect(listed.map(run => [run.kind, run.state, run.title])).toEqual([['agy', 'running', 'Agy collect batch']])
  const one = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id: listed[0]?.id })).result)) as Run
  expect([one.source, one.tabId]).toEqual(['terminal', 'c2'])

  await $.tool.call({ tool: 'mcp__terminal__stop_terminal_tab', tab_id: 'c2' })
  const after = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
  expect(after[0]?.state).toBe('cancelled')
})

test('the band keeps what another mod draws above the prompt', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({ result: { stdout: '', stderr: '', backgroundTaskId: 'bg11' } }))
  on('ui.render', { component: 'AbovePrompt' }, () => ({ type: 'Text', props: {}, children: ['cache warm 4m'] }) as never)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'codex exec "review"', run_in_background: true })
  const ui = await $.ui.mount({ plugin: 'harness-seer', component: 'AbovePrompt', surface: 'terminal', props: {} } as never)
  expect(await ui.find({ type: 'Text', text: /Running: codex 1/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /cache warm 4m/ })).toBeDefined()
  await ui.unmount()
})

test('each run of a kind gets its own look, and every look draws differently', () => {
  const list: Run[] = []
  for (let i = 0; i < 4; i++) {
    const look = nextLook(list, 'codex')
    list.push({ ...running, id: `c${i}`, kind: 'codex', startedAt: i, look })
  }
  expect(list.map(run => run.look)).toEqual([0, 1, 2, 3])
  const drawn = new Set(Array.from({ length: LOOKS }, (_, look) => critterSvg('codex', 'running', look).source))
  expect(drawn.size).toBe(LOOKS)
  expect(lookParts(1).hat).not.toBe(lookParts(0).hat)
  for (const kind of ['codex', 'agy', 'claude', 'shell'] as const) {
    expect(critterSvg(kind, 'running', 3).source).toContain('@keyframes')
    expect(critterSvg(kind, 'done', 3).source).not.toContain('@keyframes')
  }
})

test('progress is an estimate that never reaches 100% while running', () => {
  const expected = 60_000
  expect(progressOf({ state: 'running', startedAt: 0 }, 30_000, expected)).toBe(0.45)
  expect(progressOf({ state: 'running', startedAt: 0 }, 600_000, expected)).toBeLessThan(1)
  expect(progressOf({ state: 'done', startedAt: 0, endedAt: 10 }, 99, expected)).toBe(1)
  const done = (span: number): Run => ({ ...running, kind: 'codex', state: 'done', startedAt: 0, endedAt: span })
  expect(expectedMs([done(100_000), done(200_000), done(300_000)], 'codex')).toBe(200_000)
  expect(expectedMs([], 'agy')).toBe(15 * 60_000)
})

test('codex tokens and rate limits are read from its output and logs', () => {
  expect(tokensOf('...\ntokens used\n12,345\n')).toBe(12345)
  expect(tokensOf('no count')).toBeUndefined()
  const log =
    '{"type":"event_msg","payload":{"type":"token_count","rate_limits":{"primary":{"used_percent":2.0,"window_minutes":300,"resets_at":1794117825},"secondary":{"used_percent":24.0,"window_minutes":10080,"resets_at":1794379505}}}}\n'
  const limits = codexLimits(`{"type":"other"}\n${log}`, 1)
  expect(limits?.primary?.usedPercent).toBe(2)
  expect(limits?.secondary?.resetsAt).toBe(1794379505000)
  expect(windowName(300)).toBe('5h')
  expect(windowName(10080)).toBe('7D')
  expect(codexLimits('{"x":1}', 1)).toBeUndefined()
  // A run stopped by its limit ends on a row without limits; the row before it counts.
  expect(codexLimits(`${log}{"payload":{"type":"token_count","rate_limits":{"primary":null,"secondary":null}}}\n`, 1)).toEqual(limits)
})

test('a stop delivered into a running turn ends the run', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({ result: { stdout: '', stderr: '', backgroundTaskId: 'bg12' } }))
  on('session.append', (_, e, next) => next(e))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'sleep 999', run_in_background: true, description: 'Scan' })
  const notice =
    '<system-reminder>\n[SYSTEM NOTIFICATION - NOT USER INPUT]\nThis is an automated background-task event.\n\n<task-notification>\n<task-id>bg12</task-id>\n<status>killed</status>\n<summary>Task "Scan" was stopped by the user</summary>\n</task-notification>\n</system-reminder>'
  // A prompt that only quotes a notice does not count.
  await $.session.append({
    message: { type: 'attachment', name: 'queued_command', content: [{ type: 'text', text: 'see <task-notification><task-id>bg12</task-id><status>completed</status></task-notification>' }] },
    door: 'delivery',
    origin: { kind: 'engine' },
    uuid: 'q0',
  } as never)
  let listed = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
  expect(listed[0]?.state).toBe('running')
  await $.session.append({
    message: { type: 'attachment', name: 'queued_command', content: [{ type: 'text', text: notice }] },
    door: 'delivery',
    origin: { kind: 'engine' },
    uuid: 'q1',
  } as never)
  listed = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
  expect(listed[0]?.state).toBe('cancelled')
})

test('the pane shows each run with its spec, an estimate bar and the totals', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({ result: { stdout: 'done\ntokens used\n2,500\n', stderr: '' } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'codex exec -m gpt-6.1-sol -c model_reasoning_effort=high "review"' })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const seen = (re: RegExp) => ui.find({ type: 'Text', text: re }).then(hit => (hit ? re.source : `missing ${re.source}`))
  expect(await seen(/gpt-6.1-sol/)).toBe(String.raw`gpt-6.1-sol`)
  expect(await seen(/gpt-6.1-sol high/)).toBe('gpt-6.1-sol high')
  expect(await seen(/tok/)).toBe('tok')
  expect(await seen(/100%/)).toBe('100%')
  expect(await seen(/0 running/)).toBe('0 running')
  await ui.unmount()
})

test('text inside a heredoc is data, not a command', () => {
  const edit = "cat >> t.ts <<'EOF'\nawait run('codex exec -m gpt \"x\"')\ncodex exec hi\nEOF\nclaude plugin test ."
  expect(withoutHeredocs(edit)).toBe("cat >> t.ts <<'EOF'\nclaude plugin test .")
  expect(harnessOf(withoutHeredocs(edit))).toBeUndefined()
  expect(harnessOf(withoutHeredocs('codex exec <<EOF\nreview\nEOF'))).toBe('codex')
})

test('a heredoc edit is not a codex run, and python -m is not a model', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({ result: { stdout: '', stderr: '', backgroundTaskId: 'bg20' } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: "cat >> t.ts <<'EOF'\ncodex exec -m gpt hi\nEOF" })
  await $.tool.call({ tool: 'Bash', command: 'python -m http.server 8000', run_in_background: true, description: 'Serve' })
  const listed = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
  // The stub hands every call a task id, so both show, as shell tasks and never as codex.
  expect(listed.map(run => run.kind)).toEqual(['shell', 'shell'])
  const serve = listed.find(run => run.title === 'Serve')
  const one = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id: serve?.id })).result)) as Run
  expect(one.model).toBe('default')
})

test('TaskStop ends the run it stops', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({ result: { stdout: '', stderr: '', backgroundTaskId: 'bg21' } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'sleep 999', run_in_background: true, description: 'Sleeper' })
  await $.tool.call({ tool: 'TaskStop', task_id: 'bg21' })
  const listed = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
  expect(listed[0]?.state).toBe('cancelled')
})

// The shape `agy --print /usage --output-format json` printed on 2026-12-02, fractions changed and descriptions cut.
const AGY_SUMMARY = JSON.stringify({
  conversation_id: '',
  status: 'SUCCESS',
  usage: { total_tokens: 0 },
  command: {
    name: 'usage',
    data: {
      groups: [
        { name: 'Gemini Models', buckets: [
          { id: 'gemini-weekly', window: 'weekly', remaining_fraction: 0.82, reset_time: '2026-12-08T08:32:47Z' },
          { id: 'gemini-5h', window: '5h', remaining_fraction: 1, reset_time: '2026-12-02T09:47:41Z' },
        ] },
        { name: 'Claude and GPT models', buckets: [
          { id: '3p-weekly', window: 'weekly', remaining_fraction: 1, reset_time: '1970-01-01T00:00:00Z' },
          { id: '3p-5h', window: '5h', reset_time: '2026-12-02T09:47:41Z' },
        ] },
      ],
    },
  },
})

test('agy quota groups are read, the tightest window per group first', () => {
  expect(agyGroupName('Gemini Models')).toBe('gemini')
  expect(agyGroupName('Claude and GPT models')).toBe('claude/gpt')
  const limits = agyLimits(AGY_SUMMARY, 1)
  expect(limits?.groups.map(group => group.name)).toEqual(['gemini', 'claude/gpt'])
  expect(limits?.groups[0]?.windows.map(one => [one.windowMinutes, Math.round(one.usedPercent)])).toEqual([[300, 0], [10080, 18]])
  // No fraction but a reset time: used up until it resets.
  expect(limits?.groups[1]?.windows[0]?.usedPercent).toBe(100)
  // An epoch reset is an unused window, with no reset pending.
  expect(limits?.groups[1]?.windows[1]?.resetsAt).toBeUndefined()
  expect(agyLimits('not json', 1)).toBeUndefined()
  expect(agyLimits('{"status":"SUCCESS"}', 1)).toBeUndefined()
})

test('agy limits come from the agy CLI, never from its login or Google directly', async ($, on) => {
  stubEngine(on)
  const ran: string[][] = []
  const read: string[] = []
  let fetched = 0
  on('env.get', (_, e) => ({ value: (e as { name: string }).name === 'USERPROFILE' ? 'C:/u' : undefined }))
  on('fs.exists', () => ({ value: false }))
  on('fs.read', (_, e) => {
    read.push(String((e as { path: string }).path))
    throw new Error('missing')
  })
  on('fs.list', () => ({ value: [] }))
  on('http.fetch', () => {
    fetched++
    return { value: { status: 500, ok: false, headers: {}, text: '' } }
  })
  on('process.run', (_, e) => {
    const argv = (e as { argv: string[] }).argv
    ran.push(argv)
    return { value: { exitCode: 0, stdout: argv[0] === 'agy' ? AGY_SUMMARY : '', stderr: '' } }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (let i = 0; i < 50 && !ran.some(argv => argv[0] === 'agy'); i++) await new Promise<void>(done => setTimeout(done, 10))
  expect(ran.find(argv => argv[0] === 'agy')).toEqual(['agy', '--print', '/usage', '--output-format', 'json', '--print-timeout', '60s'])
  expect(fetched).toBe(0)
  expect(read.some(path => path.includes('acp_token'))).toBe(false)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  // Only Gemini's windows show, 5h then 7D as Codex's do; the Claude and GPT group is left out.
  expect(await ui.find({ type: 'Text', text: /^5h 0%$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^7D 18%$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /claude|gpt|100%/ })).toBeUndefined()
  await ui.unmount()
})

test('paths, file names, emails and secrets are hidden from what is shown and shared', () => {
  expect(redact('S="C:/Users/me/AppData/Local/Temp/x"; uv run python $S/review.py')).not.toContain('Users')
  expect(redact('cd /d/Dev/harness-seer; sed -i x')).toBe('cd …; sed -i x')
  expect(redact('python maintenance/summary_full.py summarize')).toBe('python … summarize')
  expect(redact('cwd=D:\\Dev\\harness-seer | cmd=x')).toBe('cwd=… | cmd=x')
  expect(redact('mail me@example.com now')).toBe('mail … now')
  expect(redact('OPENAI_API_KEY=sk-123 codex exec')).toBe('OPENAI_API_KEY=… codex exec')
  expect(redact('Review the claude/gpt split, 2 issues found')).toBe('Review the claude/gpt split, 2 issues found')
  // The review's cases: bare and quoted secrets, quoted paths with spaces, other roots, more file kinds.
  expect(redact('TOKEN=abc KEY=x API_KEY="alpha beta" run')).toBe('TOKEN=… KEY=… API_KEY=… run')
  expect(redact('codex --api-key sk-1 -m gpt')).toBe('codex --api-key … -m gpt')
  expect(redact('Authorization: Bearer ya29.abc-def')).toBe('Authorization: Bearer …')
  expect(redact('open "C:\\Users\\Jane Doe\\Private Project\\notes.md" now')).toBe('open … now')
  expect(redact('cd /srv/private/project && ls')).toBe('cd … && ls')
  expect(redact('see credentials.pem and .env.local')).toBe('see … and …')
  expect(redact('fetched https://example.com/a/b')).toContain('example.com')
  expect(projectName('C:\\Users\\Alice')).toBe('home')
  expect(projectName('/home/alice/')).toBe('home')
  expect(projectName('D:\\Dev\\demo-app')).toBe('demo-app')
  const leaky: Run = { ...running, model: 'C:/Users/me/model.bin', logId: '2026/11/08/rollout-x.jsonl', tabId: 'c9', summary: 'x' }
  const out = JSON.stringify(share('s', '/x', 1, [leaky]))
  expect(out).not.toContain('Users')
  expect(out).not.toContain('rollout-x')
  const shared = share('s', '/x', 1, [{ ...running, title: 'python C:/Users/me/a.py', summary: 'failed in /home/me/x', source: 'shell' }])
  expect(JSON.stringify(shared)).not.toContain('me/')
})

test('codex and agy logs give a run its tokens, cached share and model', () => {
  const codex = [
    '{"timestamp":"2026-11-08T01:45:27.997Z","type":"session_meta","payload":{"id":"x"}}',
    '{"timestamp":"2026-11-08T01:45:28.100Z","type":"turn_context","payload":{"model":"gpt-6.1-sol","effort":"high"}}',
    '{"timestamp":"2026-11-08T01:46:00.000Z","type":"event_msg","payload":{"type":"token_count","info":{"total_token_usage":{"total_tokens":1000,"cached_input_tokens":100}}}}',
    '{"timestamp":"2026-11-08T01:47:00.000Z","type":"event_msg","payload":{"type":"token_count","info":{"total_token_usage":{"total_tokens":30543,"cached_input_tokens":7296}}}}',
  ].join('\n')
  expect(codexLogUsage(codex)).toEqual({ startedAt: Date.parse('2026-11-08T01:45:27.997Z'), lastAt: Date.parse('2026-11-08T01:47:00.000Z'), tokens: 30543, cached: 7296, model: 'gpt-6.1-sol', effort: 'high' })
  const agy = [
    '{"step_index":0,"type":"USER_INPUT","created_at":"2026-11-08T00:41:11Z"}',
    '{"step_index":1,"type":"PLANNER_RESPONSE","created_at":"2026-11-08T00:41:11Z","input_tokens":9678,"cache_read_tokens":0,"output_tokens":49}',
    '{"step_index":2,"type":"PLANNER_RESPONSE","created_at":"2026-11-08T00:41:20Z","input_tokens":3755,"cache_read_tokens":7418,"output_tokens":99}',
  ].join('\n')
  expect(agyLogUsage(agy)).toEqual({ startedAt: Date.parse('2026-11-08T00:41:11Z'), lastAt: Date.parse('2026-11-08T00:41:20Z'), tokens: 9678 + 49 + 3755 + 7418 + 99, cached: 7418 })
})

test('a background codex run claims the log that appeared after it, not an older one', async ($, on) => {
  const START = Date.parse('2026-11-08T01:45:00.000Z')
  on('command.register', () => ({ value: { command: 'runs' } }))
  on('tool.register', (_, e) => ({ value: { tool: `mcp__harness-seer__${(e as { name: string }).name}` } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  const clock = mock.clock(on, { now: START })
  mock.env(on, { USERPROFILE: 'C:/u' })
  let appeared = false
  const rollout = (at: number, total: number) =>
    `{"timestamp":"${new Date(at).toISOString()}","type":"session_meta","payload":{}}\n` +
    '{"type":"turn_context","payload":{"model":"gpt-6.1-sol","effort":"high"}}\n' +
    `{"type":"event_msg","payload":{"info":{"total_token_usage":{"total_tokens":${total},"cached_input_tokens":${total / 4}}}}}\n`
  on('fs.exists', (_, e) => ({ value: !String((e as { path: string }).path).endsWith('acp_token.json') }))
  on('fs.list', (_, e) => {
    const path = String((e as { path?: string }).path ?? '').replace(/\\/g, '/')
    if (!path.includes('/.codex/sessions/')) return { value: [] }
    const old = { name: 'rollout-old.jsonl', kind: 'file', size: 100, mtimeMs: START - 60_000, isLink: false }
    const mine = { name: 'rollout-mine.jsonl', kind: 'file', size: 100, mtimeMs: START + 5_000, isLink: false }
    return { value: appeared ? [old, mine] : [old] }
  })
  on('fs.read', (_, e) => {
    const path = String((e as { path: string }).path).replace(/\\/g, '/')
    // The older log also started near the run, so only the note of what was there tells them apart.
    if (path.endsWith('rollout-old.jsonl')) return { value: rollout(START + 1_000, 999_996) }
    if (path.endsWith('rollout-mine.jsonl')) return { value: rollout(START + 2_000, 40_000) }
    throw new Error('missing')
  })
  on('tool.call', () => {
    appeared = true
    return { result: { stdout: '', stderr: '', backgroundTaskId: 'bg30' } }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'codex exec -c model_reasoning_effort=ultra "review"', run_in_background: true, description: 'Review the lookup' })
  await clock.advance(10_000)
  let one: Run | undefined
  for (let i = 0; i < 50; i++) {
    const listed = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
    one = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id: listed[0]?.id })).result)) as Run
    if (one.tokens) break
    await new Promise<void>(done => setTimeout(done, 10))
  }
  expect(one?.logId?.endsWith('/rollout-mine.jsonl')).toBe(true)
  expect([one?.title, one?.tokens, one?.cached, one?.model, one?.effort]).toEqual(['Review the lookup', 40_000, 10_000, 'gpt-6.1-sol', 'high'])
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /40k tok \(25% cached\)/ })).toBeDefined()
  await ui.unmount()
})

test('a tab id is found in every shape the terminal result comes in', () => {
  expect(tabIdOf('{"tab_id":"c3","cwd":"D:/x"}')).toBe('c3')
  expect(tabIdOf(JSON.stringify([{ type: 'text', text: '{"tab_id":"c3"}\nStarted' }]))).toBe('c3')
  expect(tabIdOf('Started in new terminal tab "c4" (cwd x).')).toBe('c4')
})

test('a terminal run with no tab id claims its tab by title, one tab a run', () => {
  const base: Run = { ...running, kind: 'agy', source: 'terminal', taskId: undefined, title: 'Agy collect resume' }
  const list = [{ ...base, id: 'a' }, { ...base, id: 'b', tabId: 'c2', title: 'Agy collect batch' }]
  const claimed = claimTabsByTitle(list, [
    { id: 'c2', title: 'Agy collect batch' },
    { id: 'c3', title: 'Agy collect resume' },
  ])
  expect(claimed.map(run => run.tabId)).toEqual(['c3', 'c2'])
})

test('agy in a terminal tab stays running when the result is a bare block array', async ($, on) => {
  stubEngine(on)
  // The shape a project's run_in_terminal answered with on 2026-11-08.
  on('tool.call', () => ({ result: [{ type: 'text', text: '{"tab_id":"c3","cwd":"D:\\Dev\\demo-app"}\nStarted in new terminal tab "c3".' }] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__terminal__run_in_terminal', command: AGY_IN_TAB, title: 'Agy collect resume' })
  const listed = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
  const one = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id: listed[0]?.id })).result)) as Run
  expect([one.state, one.tabId]).toEqual(['running', 'c3'])
})

test('usage reads as used by default or left, coloured by what is left', () => {
  expect(usageFigure(4, 'used')).toBe(4)
  expect(usageFigure(4, 'left')).toBe(96)
  expect([toneOf(96), toneOf(40), toneOf(20), toneOf(5)]).toEqual(['ok', 'watch', 'high', 'critical'])
})

test('a heredoc fed to a shell or interpreter is still read as commands', () => {
  expect(harnessOf(withoutHeredocs("bash <<'EOF'\ncodex exec review\nEOF"))).toBe('codex')
  expect(harnessOf(withoutHeredocs('python3 - <<EOF\nimport os\nEOF\nagy --print hi'))).toBe('agy')
  expect(harnessOf(withoutHeredocs("cat > a.ts <<'EOF'\ncodex exec review\nEOF"))).toBeUndefined()
})

test('a terminal run outlives a reload; the tab list ends it', async ($, on) => {
  stubEngine(on)
  on('tool.call', () => ({ result: [{ type: 'text', text: '{"tab_id":"c7"}' }] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__terminal__run_in_terminal', command: AGY_IN_TAB, title: 'Agy tab' })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const listed = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)) as Run[]
  expect(listed.find(run => run.title === 'Agy tab')?.state).toBe('running')
})

test('a reload ends orphaned runs with an end time and stops clocks left running', () => {
  const at = 1_760_000_000_000
  const base = { kind: 'codex', source: 'tool', model: 'm', effort: 'e', summary: '', startedAt: at - 60_000 } as const
  const list: Run[] = [
    { ...base, id: 'orphan', title: 'a', state: 'running' },
    { ...base, id: 'alive', title: 'b', state: 'running' },
    { ...base, id: 'task', title: 'c', state: 'running', taskId: 't1' },
    { ...base, id: 'old-lost', title: 'd', state: 'lost' },
    { ...base, id: 'ended', title: 'e', state: 'done', endedAt: at - 1_000 },
  ]
  const out = markReloaded(list, id => id === 'alive', at)
  const by = (id: string) => out.find(run => run.id === id)
  expect(by('orphan')?.state).toBe('lost')
  expect(by('orphan')?.endedAt).toBe(at)
  expect(by('alive')?.state).toBe('running')
  expect(by('task')?.endedAt).toBe(undefined)
  expect(by('old-lost')?.endedAt).toBe(at)
  expect(by('ended')?.endedAt).toBe(at - 1_000)
})

const UUID_A = '01a26f86-6205-7f22-824e-a5bc44647a93'
const ROLLOUT = `2025/10/09/rollout-2025-10-09T08-53-20-${UUID_A}.jsonl`
const userRow = (text: string, at = '2025-10-09T08:53:21.000Z') =>
  JSON.stringify({ timestamp: at, type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] } })
const totalRow = (total: number, cached: number) =>
  JSON.stringify({ timestamp: '2025-10-09T08:54:00.000Z', type: 'event_msg', payload: { info: { total_token_usage: { total_tokens: total, cached_input_tokens: cached } } } })

test('a log belongs to the run whose brief it holds, and each run of a conversation counts its own share', () => {
  const codex = [
    '{"timestamp":"2025-10-09T08:53:20.000Z","type":"session_meta","payload":{}}',
    userRow('# AGENTS.md instructions'),
    userRow(`${runMark('codex-1')} Your shell is x.\n\nreview`),
    totalRow(1000, 100),
    totalRow(3000, 900),
    // A brief that only quotes another run's note is not that run's.
    userRow(`${runMark('codex-2')} See "${runMark('codex-9')}"`),
    totalRow(3500, 1300),
  ].join('\n')
  expect([runLogUsage('codex', codex, 'codex-1')?.tokens, runLogUsage('codex', codex, 'codex-1')?.cached]).toEqual([3000, 900])
  expect([runLogUsage('codex', codex, 'codex-2')?.tokens, runLogUsage('codex', codex, 'codex-2')?.cached]).toEqual([500, 400])
  // Resumed at another effort: each run shows its own, though the next run's is logged before its brief.
  const turn = (effort: string) => `{"type":"turn_context","payload":{"model":"gpt-6-luna","effort":"${effort}"}}`
  const at = codex.split('\n').findIndex(line => line.includes('codex-2'))
  const mixed = ['{"timestamp":"2026-12-14T01:00:00Z"}', turn('high'), ...codex.split('\n').slice(0, at), turn('medium'), ...codex.split('\n').slice(at)].join('\n')
  expect([runLogUsage('codex', mixed, 'codex-1')?.effort, runLogUsage('codex', mixed, 'codex-2')?.effort]).toEqual(['high', 'medium'])
  expect(runLogUsage('codex', codex, 'codex-9')).toBeUndefined()
  expect(runLogUsage('codex', codex, 'codex')).toBeUndefined()
  const step = (input: number, read: number) =>
    JSON.stringify({ type: 'PLANNER_RESPONSE', created_at: '2025-10-09T08:54:00Z', input_tokens: input, cache_read_tokens: read, output_tokens: 1 })
  const asked = (text: string) => JSON.stringify({ type: 'USER_INPUT', created_at: '2025-10-09T08:53:21Z', content: `<USER_REQUEST>\n${text}` })
  const agy = [asked(`/plan ${runMark('agy-1')} x`), step(100, 0), asked(`${runMark('agy-2')} y`), step(10, 90)].join('\n')
  expect([runLogUsage('agy', agy, 'agy-1')?.tokens, runLogUsage('agy', agy, 'agy-2')?.tokens, runLogUsage('agy', agy, 'agy-2')?.cached]).toEqual([101, 101, 90])
  expect(runLogUsage('agy', agy, 'agy-3')).toBeUndefined()
})

for (const tail of [true, false])
test(`a run whose log grows too large ${tail ? 'gets its total from the end of the log' : 'and cannot be read keeps its last counts'}`, async ($, on) => {
  const START = Date.parse('2026-12-31T04:40:00.000Z')
  const clock = mock.clock(on, { now: START })
  on('command.register', () => ({ value: { command: 'runs' } }))
  on('tool.register', (_, e) => ({ value: { tool: `mcp__harness-seer__${(e as { name: string }).name}` } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  mock.env(on, { USERPROFILE: 'C:/u', OS: 'Windows_NT' })
  const asked: string[] = []
  on('process.run', (_, e) => {
    const env = (e as { init?: { env?: Record<string, string> } }).init?.env
    if (!env?.HS_LOG) return { value: { exitCode: 1, stdout: '', stderr: '' } }
    asked.push(env.HS_LOG)
    return { value: tail ? { exitCode: 0, stdout: totalRow(15_052_745, 14_748_259), stderr: '' } : { exitCode: 1, stdout: '', stderr: '' } }
  })
  const files = new Map<string, string>()
  on('fs.write', (_, e) => {
    files.set(e.path.replace(/\\/g, '/'), e.text)
    return { value: undefined }
  })
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('ui.toast', () => ({ value: undefined }))
  let log = ''
  let tooLarge = false
  on('fs.exists', () => ({ value: true }))
  on('fs.list', (_, e) => ({
    value: String((e as { path?: string }).path).replace(/\\/g, '/').includes('/.codex/sessions/') && log
      ? [{ name: 'rollout-big.jsonl', kind: 'file', size: tooLarge ? 7_368_061 : 100, mtimeMs: START, isLink: false }]
      : [],
  }))
  on('fs.read', (_, e) => {
    if (tooLarge || !String((e as { path: string }).path).endsWith('rollout-big.jsonl')) throw new Error('cannot read')
    return { value: log }
  })
  let finish = () => {}
  const held = new Promise<void>(resolve => (finish = resolve))
  on('process.spawn', async function* (_, e) {
    log = [`{"timestamp":"${new Date(START).toISOString()}","type":"session_meta","payload":{}}`, userRow(String((e as { input?: string }).input)), totalRow(8_900_000, 8_640_000)].join('\n')
    yield { stream: 'stdout', text: 'working' } as never
    await held
    yield { stream: 'stderr', text: '\ntokens used\n304,486\n' } as never
    return { value: { code: 1 } } as never
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: 's1' }))
  on('session.root', () => ({ value: 'D:/r/app' }))
  const shared = () => [...files].filter(([path]) => path.includes('/sessions/')).map(([, text]) => JSON.parse(text).runs?.[0]).at(-1)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'build' })
  await clock.advance(20_000)
  expect([shared()?.tokens, shared()?.cached, shared()?.usageCut]).toEqual([8_900_000, 8_640_000, undefined])
  tooLarge = true
  finish()
  await settle(() => shared()?.state === 'failed')
  await clock.advance(20_000)
  expect([shared()?.tokens, shared()?.cached, shared()?.usageCut]).toEqual(tail ? [15_052_745, 14_748_259, undefined] : [8_900_000, 8_640_000, true])
  expect(tokenText(shared())).toBe(tail ? '15.1M tok (98% cached)' : '8.9M+ tok (97% cached)')
  expect(asked.at(-1)).toContain('rollout-big.jsonl')
})

test('a cached share is never shown above 100%, and a closing figure counts only without a log', () => {
  // Rows an earlier version saved.
  expect(tokenText({ tokens: 304_486, cached: 8_640_000 })).toBe('304k tok')
  expect(tokenText({ tokens: 1000, cached: 1000 })).toBe('1k tok (100% cached)')
  expect(tokenText({})).toBe('')
  expect(closingTokens({ tokens: 5000, cached: 0 }, 'tokens used 900')).toEqual({})
  expect(closingTokens({}, 'tokens used 900')).toEqual({ tokens: 900 })
  expect(closingTokens({ tokens: 5000 }, 'no figure')).toEqual({})
})

test('Codex limits come from the newest log, however large it is', async ($, on) => {
  const NOW = Date.parse('2026-12-31T05:20:00.000Z')
  mock.clock(on, { now: NOW })
  mock.env(on, { USERPROFILE: 'C:/u', OS: 'Windows_NT' })
  const row = (used: number) => `{"type":"event_msg","payload":{"type":"token_count","rate_limits":{"primary":{"used_percent":${used},"window_minutes":300,"resets_at":1798707000}}}}`
  on('fs.exists', () => ({ value: true }))
  on('fs.list', () => ({
    value: [
      { name: 'rollout-older.jsonl', kind: 'file', size: 100, mtimeMs: NOW - 3_000_000, isLink: false },
      { name: 'rollout-big.jsonl', kind: 'file', size: 7_368_061, mtimeMs: NOW, isLink: false },
    ],
  }))
  on('fs.read', () => ({ value: row(42) }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: row(99), stderr: '' } }))
  on('command.register', () => ({ value: { command: 'runs' } }))
  on('tool.register', (_, e) => ({ value: { tool: `mcp__harness-seer__${(e as { name: string }).name}` } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ plugin: 'harness-seer', component: 'Pane', requestId: 'harness-seer', surface: 'desktop', props: {} } as never)
  const shows = async (figure: RegExp) => Boolean(await ui.find({ type: 'Text', text: figure }).catch(() => undefined))
  for (let i = 0; i < 100 && !(await shows(/99%/)); i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
  expect([await shows(/99%/), await shows(/42%/)]).toEqual([true, false])
  await ui.unmount()
})

test('a conversation id is read only from a log name that has one', () => {
  expect(conversationOf('codex', ROLLOUT)).toBe(UUID_A)
  expect(conversationOf('agy', UUID_A)).toBe(UUID_A)
  expect(conversationOf('agy', '--continue')).toBeUndefined()
  expect(conversationOf('codex', '2025/10/09/rollout-mine.jsonl')).toBeUndefined()
  expect(conversationOf('codex', undefined)).toBeUndefined()
})

test('a run that cannot be continued says why', () => {
  const ended: Run = { ...running, id: 'r', kind: 'codex', source: 'tool', state: 'done', taskId: undefined, access: 'read', cwd: 'D:/r', logId: ROLLOUT }
  expect(resumeRefusal([ended], 'r', 'codex')).toBeUndefined()
  expect(resumeRefusal([{ ...ended, state: 'lost' }], 'r', 'codex')).toBeUndefined()
  expect(resumeRefusal([ended], 'nope', 'codex')).toContain('No run')
  expect(resumeRefusal([ended], 'r', 'agy')).toContain('is a codex run')
  expect(resumeRefusal([{ ...ended, state: 'running' }], 'r', 'codex')).toContain('still running')
  expect(resumeRefusal([ended, { ...ended, id: 'r2', state: 'running' }], 'r', 'codex')).toContain('already being continued by run r2')
  for (const source of ['agent', 'shell', 'terminal'] as const) expect(resumeRefusal([{ ...ended, source }], 'r', 'codex')).toContain('not started by the run tool')
  expect(resumeRefusal([{ ...ended, access: undefined }], 'r', 'codex')).toContain('before runs could be resumed')
  expect(resumeRefusal([{ ...ended, cwd: undefined }], 'r', 'codex')).toContain('before runs could be resumed')
  expect(resumeRefusal([{ ...ended, logId: undefined }], 'r', 'codex')).toContain('not known')
})

// A host where each run's brief lands in a log of its own CLI, as both CLIs write it, and runs end when told to.
const resumeHost = (on: Parameters<Parameters<typeof test>[1]>[1]) => {
  const seen: Spawned[] = []
  const notices: string[] = []
  // `now` is the clock.
  const host = { seen, notices, hold: false, gone: new Set<string>(), gitCalls: [] as string[][], now: 1_760_000_000_000 }
  stubEngine(on, () => host.now)
  windowsRepo(on, host.gitCalls)
  const logs = new Map<string, string>()
  const at = new Date(1_760_000_001_000).toISOString()
  const day = new Date(1_760_000_000_000)
  const folder = `${day.getFullYear()}/${String(day.getMonth() + 1).padStart(2, '0')}/${String(day.getDate()).padStart(2, '0')}`
  const norm = (path: string) => path.replace(/\\/g, '/')
  on('fs.exists', (_, e) => ({ value: !host.gone.has(norm((e as { path: string }).path)) && !/AGENTS|CLAUDE/.test((e as { path: string }).path) }))
  on('fs.list', (_, e) => {
    const path = norm(String((e as { path?: string }).path ?? ''))
    // An Agy conversation folder holds its transcript.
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
    const codex = one.input !== undefined
    const n = String(seen.length).padStart(12, '0')
    const brief = one.input ?? one.argv.at(-1) ?? ''
    if (!one.argv.includes('resume') && !one.argv.includes('--conversation')) {
      const uuid = `01a26f86-6205-7f22-824e-${n}`
      if (codex) logs.set(`rollout-x-${uuid}.jsonl`, `{"timestamp":"${at}","type":"session_meta","payload":{}}\n${userRow(brief, at)}\n${totalRow(50, 5)}`)
      else logs.set(uuid, JSON.stringify({ type: 'USER_INPUT', created_at: at, content: `<USER_REQUEST>\n${brief}` }))
    }
    yield { stream: 'stdout', text: 'ok' } as never
    while (host.hold) await new Promise<void>(resolve => setTimeout(resolve, 2))
    return { value: { code: 0 } } as never
  })
  on('prompt.submit', (_, e) => {
    notices.push((e as { text: string }).text)
    return { text: (e as { text: string }).text }
  })
  on('ui.toast', () => ({ value: undefined }))
  return host
}
const settle = async (done: () => boolean) => {
  for (let i = 0; i < 100 && !done(); i += 1) await new Promise<void>(resolve => setTimeout(resolve, 5))
}

test('a follow-up continues the conversation with the same folder, access and limits', async ($, on) => {
  const host = resumeHost(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (const harness of ['codex', 'agy'] as const) {
    for (const access of ['read', 'write'] as const) {
      const call = { tool: 'mcp__harness-seer__run', harness } as const
      const first = JSON.parse(String((await $.tool.call({ ...call, prompt: 'go', access, cwd: 'D:/r/app', model: 'm1', effort: 'low' })).result))
      const ends = host.notices.length + 1
      await settle(() => host.notices.length >= ends)
      const trees = host.gitCalls.filter(argv => argv[1] === 'worktree').length
      const again = await $.tool.call({ ...call, prompt: 'fix it', resume: first.id, effort: 'high' })
      const second = JSON.parse(String(again.result))
      await settle(() => host.notices.length > ends)
      const [before, after] = host.seen.slice(-2) as [Spawned, Spawned]
      // The same arguments as the first launch, but for the effort asked for, the conversation and the brief.
      const plain = (one: Spawned) => one.argv.map(word => word.replace('"low"', '"high"').replace(/^low$/, 'high'))
      if (harness === 'codex') {
        const id = after.argv.at(-2)
        expect(after.argv).toEqual([...plain(before).slice(0, -1), 'resume', id ?? '', '-'])
        expect(after.argv.slice(1, 4)).toEqual(['exec', '-s', access === 'write' ? 'workspace-write' : 'read-only'])
        expect(after.argv).toContain('windows.sandbox="mxc"')
      } else {
        const id = after.argv.at(-3)
        expect(after.argv.slice(0, -1)).toEqual([...plain(before).slice(0, -2), '--conversation', id ?? '', '--print'])
        expect(after.argv.slice(1, 4)).toEqual(['--mode', access === 'write' ? 'accept-edits' : 'plan', '--sandbox'])
      }
      expect(after.cwd).toBe(before.cwd)
      expect(after.env).toEqual(before.env)
      expect(host.gitCalls.filter(argv => argv[1] === 'worktree').length).toBe(trees)
      const brief = after.input ?? after.argv.at(-1) ?? ''
      expect(brief.startsWith(runMark(second.id))).toBe(true)
      expect(brief).toContain(`continues your run ${first.id}`)
      expect(brief).not.toContain('new git worktree')
      expect(brief).toContain(harness === 'agy' ? 'Never set BypassSandbox' : 'Your shell is')
      expect(brief).toContain(harness === 'agy' ? 'read line ranges' : 'in one exec cell whose own yield_time_ms is 180000')
      const row = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id: second.id })).result)) as Run
      const old = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id: first.id })).result)) as Run
      expect([row.resumes, row.access, row.worktree, row.cwd, row.logId, row.model, row.effort]).toEqual([first.id, access, old.worktree, old.cwd, old.logId, 'm1', 'high'])
      expect(host.notices.at(-1)).toContain(`resume: "${second.id}"`)
    }
  }
})

test('a prompt cache is likely warm for 30 min on Codex, 15 on Agy Gemini and 5 on Agy Claude', () => {
  const at = 1_760_000_000_000
  const ended = { state: 'done', endedAt: at } as const
  const idle = (kind: Run['kind'], model: string, minutes: number, last?: number) =>
    cacheStateOf({ ...ended, kind, model, lastRequestAt: last }, at + minutes * 60_000)
  expect([idle('codex', 'default', 29)?.likelyWarm, idle('codex', 'default', 30)?.likelyWarm]).toEqual([true, false])
  expect([idle('agy', 'gemini-4-neon-high', 14)?.likelyWarm, idle('agy', 'default', 15)?.likelyWarm]).toEqual([true, false])
  expect([idle('agy', 'claude-opus-5-5-high', 4)?.likelyWarm, idle('agy', 'Claude Opus', 5)?.likelyWarm]).toEqual([true, false])
  // The log's last write wins over the process end: a later resume or a hand-run CLI may have gone on.
  expect(idle('codex', 'm', 40, at + 20 * 60_000)).toMatchObject({ likelyWarm: true, idleMinutes: 20, lastRequestAt: at + 20 * 60_000 })
  // A request logged before a failed end: the cache ages from the request, not the end.
  expect(idle('codex', 'm', 25, at - 20 * 60_000)).toMatchObject({ likelyWarm: false, idleMinutes: 45 })
  expect(idle('codex', 'm', 10)?.advice).toContain('about 20 more min')
  expect(idle('codex', 'm', 45)?.advice).toContain('45 min ago, past the about 30 min')
  expect(idle('claude', 'opus', 1)).toBeUndefined()
  expect(cacheStateOf({ kind: 'codex', model: 'm', state: 'running' }, at)).toBeUndefined()
  expect(cacheStateOf({ kind: 'codex', model: 'm', state: 'done' }, at)).toBeUndefined()
})

test('a follow-up is told whether the earlier run\'s prompt cache is likely still warm', async ($, on) => {
  const host = resumeHost(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (const [harness, model, window] of [['codex', 'm1', 30], ['agy', 'claude-opus-5-5', 5]] as const) {
    host.now = 1_760_000_000_000
    const call = { tool: 'mcp__harness-seer__run', harness } as const
    const ends = host.notices.length + 1
    const first = JSON.parse(String((await $.tool.call({ ...call, prompt: 'go', cwd: 'D:/r/app', model })).result))
    await settle(() => host.notices.length >= ends)
    expect(host.notices.at(-1)).toContain(`within about ${window} min, while its prompt cache is likely warm`)
    const result = async () => JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id: first.id })).result)) as Run & { cache: CacheState }
    const warm = await result()
    // The last time the log records (the token total for Codex, the brief for Agy), not its modified time.
    const logged = harness === 'codex' ? Date.parse('2025-10-09T08:54:00.000Z') : 1_760_000_001_000
    expect([warm.lastRequestAt, warm.cache.likelyWarm, warm.cache.windowMinutes]).toEqual([logged, true, window])
    // Warm: a new effort re-reads the conversation uncached on Agy, while on Codex it has done both, so only a caution.
    const louder = JSON.parse(String((await $.tool.call({ ...call, prompt: 'why', resume: first.id, effort: 'xhigh' })).result))
    expect(louder.cache.likelyWarm).toBe(harness === 'codex')
    expect(louder.note).toContain('The effort differs from run')
    expect(louder.note).toContain(harness === 'codex' ? 'keep the effort the same to be sure' : 'uncached whatever its age')
    await settle(() => host.notices.length > ends)
    // "default" keeps the earlier model rather than reaching the CLI as a name, so the cache stays likely warm.
    const same = JSON.parse(String((await $.tool.call({ ...call, prompt: 'and', resume: first.id, model: 'default' })).result))
    expect(same.cache.likelyWarm).toBe(true)
    expect(host.seen.at(-1)?.argv).not.toContain('default')
    await settle(() => host.notices.length > ends + 1)
    // The log was written once, then left idle past the window.
    host.now = logged + (window + 10) * 60_000
    const cold = await result()
    expect([cold.cache.likelyWarm, cold.cache.idleMinutes]).toEqual([false, window + 10])
    expect(cold.cache.advice).toContain('uncached')
    const second = JSON.parse(String((await $.tool.call({ ...call, prompt: 'more', resume: first.id })).result))
    expect(second.cache).toEqual({ likelyWarm: false, idleMinutes: window + 10, windowMinutes: window })
    expect(second.note).toContain('send the whole conversation again uncached')
    await settle(() => host.notices.length > ends + 2)
  }
})

test('a follow-up can take other access, with the limits of that access', async ($, on) => {
  const host = resumeHost(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (const harness of ['codex', 'agy'] as const) {
    for (const [from, to] of [['read', 'write'], ['write', 'read']] as const) {
      const call = { tool: 'mcp__harness-seer__run', harness } as const
      const ends = host.notices.length + 1
      const first = JSON.parse(String((await $.tool.call({ ...call, prompt: 'go', access: from, cwd: 'D:/r/app' })).result))
      await settle(() => host.notices.length >= ends)
      const trees = host.gitCalls.filter(argv => argv[1] === 'worktree').length
      const second = JSON.parse(String((await $.tool.call({ ...call, prompt: 'fix it', resume: first.id, access: to })).result))
      await settle(() => host.notices.length > ends)
      const [before, after] = host.seen.slice(-2) as [Spawned, Spawned]
      const limit = harness === 'codex' ? (to === 'write' ? 'workspace-write' : 'read-only') : to === 'write' ? 'accept-edits' : 'plan'
      expect(after.argv[3 - Number(harness === 'agy')]).toBe(limit)
      expect(after.argv).toContain(harness === 'codex' ? 'windows.sandbox="mxc"' : '--sandbox')
      expect(after.argv).toContain(harness === 'codex' ? 'resume' : '--conversation')
      // In place: the folder the first run had, and no worktree of its own.
      expect(after.cwd).toBe(before.cwd)
      expect(host.gitCalls.filter(argv => argv[1] === 'worktree').length).toBe(trees)
      const brief = after.input ?? after.argv.at(-1) ?? ''
      expect(brief).toContain(to === 'write' ? 'you may now edit files' : 'you may no longer edit files')
      const row = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id: second.id })).result)) as Run
      expect([row.access, row.task, row.resumes]).toEqual([to, to === 'write' ? 'code' : 'review', first.id])
    }
  }
})

test('persistent mode reaches Codex and a follow-up keeps it, but Agy is refused before anything starts', async ($, on) => {
  const host = resumeHost(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const call = { tool: 'mcp__harness-seer__run', prompt: 'go', model: 'gpt-6.3-astra', effort: 'persistent' } as const
  const first = JSON.parse(String((await $.tool.call({ ...call, harness: 'codex', cwd: 'D:/r/app' })).result))
  await settle(() => host.notices.length > 0)
  expect(host.seen[0]?.argv).toContain('model_reasoning_effort="persistent"')
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'more', resume: first.id })
  await settle(() => host.notices.length > 1)
  expect(host.seen[1]?.argv).toContain('model_reasoning_effort="persistent"')
  const trees = host.gitCalls.filter(argv => argv[1] === 'worktree').length
  const runs = String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)
  const agy = await $.tool.call({ ...call, harness: 'agy', access: 'write', cwd: 'D:/r/app' })
  expect(agy.deny).toContain('Codex with gpt-6.3-astra only')
  // An Agy model that names its effort refuses another one, and a matching one is not passed twice.
  const clash = await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'agy', prompt: 'go', model: 'gemini-4-hydrogen-high', effort: 'medium', cwd: 'D:/r/app' })
  expect(clash.deny).toContain('pass model "gemini-4-hydrogen-medium" with no effort')
  expect(host.seen.length).toBe(2)
  expect(host.gitCalls.filter(argv => argv[1] === 'worktree').length).toBe(trees)
  expect(String((await $.tool.call({ tool: 'mcp__harness-seer__result' })).result)).toBe(runs)
  await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'agy', prompt: 'go', model: 'gemini-4-hydrogen-high', effort: 'high', cwd: 'D:/r/app' })
  await settle(() => host.notices.length > 2)
  expect(host.seen[2]?.argv).toContain('gemini-4-hydrogen-high')
  expect(host.seen[2]?.argv).not.toContain('--effort')
})

test('a follow-up that would change the folder or the conversation is refused', async ($, on) => {
  const host = resumeHost(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const call = { tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'x' } as const
  const { id } = JSON.parse(String((await $.tool.call({ ...call, cwd: 'D:/r/app' })).result))
  await settle(() => host.notices.length > 0)
  expect((await $.tool.call({ ...call, resume: id, cwd: 'D:/r/app' })).deny).toContain('leave out cwd')
  expect((await $.tool.call({ ...call, resume: id, worktree: false })).deny).toContain('leave out cwd')
  expect((await $.tool.call({ ...call, resume: id, access: 'all' })).deny).toContain('must be "read" or "write"')
  expect((await $.tool.call({ ...call, resume: '' })).deny).toContain('must be the id')
  expect((await $.tool.call({ ...call, resume: 'nope' })).deny).toContain('No run')
  host.gone.add('D:/r/app')
  expect((await $.tool.call({ ...call, resume: id })).deny).toContain('is gone')
  host.gone.clear()
  expect(host.seen.length).toBe(1)
  // Two at once: one goes on, the other is told so.
  host.hold = true
  const both = await Promise.all([$.tool.call({ ...call, resume: id }), $.tool.call({ ...call, resume: id })])
  expect(both.filter(one => one.deny !== undefined).length).toBe(1)
  expect(both.find(one => one.deny !== undefined)?.deny).toContain('already being continued')
  host.hold = false
  await settle(() => host.notices.length > 1)
  // Once it has ended, the conversation is free again.
  expect((await $.tool.call({ ...call, resume: id })).deny).toBeUndefined()
})

test('only Codex writes may request review and write follow-ups keep it before resume', async ($, on) => {
  const host = resumeHost(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const call = { tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'build', access: 'write', cwd: 'D:/r/app' } as const
  for (const change of [{ access: 'read' }, { harness: 'agy' }]) {
    expect((await $.tool.call({ ...call, ...change, approvals: 'review' })).deny).toContain('Codex write')
  }
  expect(host.seen.length).toBe(0)
  const first = JSON.parse(String((await $.tool.call({ ...call, approvals: 'review' })).result))
  await settle(() => host.notices.length === 1)
  const follow = { tool: call.tool, harness: call.harness, prompt: 'continue', resume: first.id }
  await $.tool.call(follow)
  await settle(() => host.notices.length === 2)
  expect(host.seen.length).toBe(2)
  for (const child of host.seen) {
    expect(child.argv.slice(1, 6)).toEqual(['exec', '--approve-for-me', '--skip-git-repo-check', '-c', 'windows.sandbox="mxc"'])
    expect(child.argv).not.toContain('-s')
    expect(child.input).toContain('localhost')
    expect(child.input).toContain('view_image')
  }
  expect(host.seen[1]?.argv[6]).toBe('resume')
  await $.tool.call({ ...follow, access: 'read' })
  await settle(() => host.notices.length === 3)
  await $.tool.call(call)
  await settle(() => host.notices.length === 4)
  expect(host.seen.length).toBe(4)
  for (const child of host.seen.slice(2)) {
    expect(child.argv).not.toContain('--approve-for-me')
    expect(child.input).not.toContain('escalation')
  }
  // The conversation keeps automatic review, so the read follow-up must turn it off; a new run has none to turn off.
  expect(host.seen[2]?.argv.slice(1, 9)).toEqual(['exec', '-s', 'read-only', '--skip-git-repo-check', '-c', 'windows.sandbox="mxc"', '-c', 'approval_policy="never"'])
  expect(host.seen[3]?.argv).not.toContain('approval_policy="never"')
})

test('once reviewed, a conversation has review turned off in every later run that does not ask for it', async ($, on) => {
  const host = resumeHost(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const go = async (more: Record<string, unknown>) => {
    const ends = host.notices.length + 1
    const out = await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'go on', ...more } as never)
    expect(out.deny).toBeUndefined()
    await settle(() => host.notices.length >= ends)
    const argv = host.seen.at(-1)?.argv ?? []
    const sandbox = argv.includes('--approve-for-me') ? 'reviewed' : argv[argv.indexOf('-s') + 1]
    return { id: (JSON.parse(String(out.result)) as { id: string }).id, limits: [sandbox, argv.includes('approval_policy="never"')] }
  }
  const first = await go({ access: 'write', approvals: 'review', cwd: 'D:/r/app' })
  expect(first.limits).toEqual(['reviewed', false])
  const read1 = await go({ resume: first.id, access: 'read' })
  expect(read1.limits).toEqual(['read-only', true])
  const read2 = await go({ resume: read1.id })
  expect(read2.limits).toEqual(['read-only', true])
  // Write access alone does not bring the review back.
  const write = await go({ resume: read2.id, access: 'write' })
  expect(write.limits).toEqual(['workspace-write', true])
  const write2 = await go({ resume: write.id })
  expect(write2.limits).toEqual(['workspace-write', true])
  // Asked for again, it is on again.
  expect((await go({ resume: write2.id, approvals: 'review' })).limits).toEqual(['reviewed', false])

  // The reviewed run need not be the one resumed: both continue one conversation.
  const plain = await go({ access: 'write', cwd: 'D:/r/app' })
  expect(plain.limits).toEqual(['workspace-write', false])
  expect((await go({ resume: plain.id })).limits).toEqual(['workspace-write', false])
  expect((await go({ resume: plain.id, approvals: 'review' })).limits).toEqual(['reviewed', false])
  expect((await go({ resume: plain.id })).limits).toEqual(['workspace-write', true])
})

test('result keeps short answers and the UTF-8 head of long ones, with both streams on disk', async ($, on) => {
  stubEngine(on)
  windowsRepo(on, [])
  const files = new Map<string, string>()
  on('fs.write', (_, e) => {
    files.set(e.path.replace(/\\/g, '/'), e.text)
    return { value: undefined }
  })
  const notices: string[] = []
  on('prompt.submit', (_, e) => {
    notices.push(e.text)
    return { text: e.text }
  })
  on('ui.toast', () => ({ value: undefined }))
  const trace = 'progress'.repeat(3000)
  let answer = ''
  on('process.spawn', async function* () {
    yield { stream: 'stderr', text: trace } as never
    yield { stream: 'stdout', text: answer.slice(0, 10) } as never
    yield { stream: 'stdout', text: answer.slice(10) } as never
    yield { stream: 'stderr', text: 'tokens used 5' } as never
    return { value: { code: 0 } } as never
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (const harness of ['codex', 'agy']) {
    for (answer of ['Verdict: pass\n', 'A'.repeat(5120), 'Findings: ' + '界'.repeat(18000) + 'end']) {
      const n = notices.length
      const start = await $.tool.call({ tool: 'mcp__harness-seer__run', harness, prompt: 'review' })
      const { id } = JSON.parse(String(start.result))
      await settle(() => notices.length > n)
      const row = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id })).result))
      expect(row.output.length <= 5120).toBe(true)
      expect(row.output).toBe(answer.length > 5120 ? answer.slice(0, 10 + Math.floor(5110 / 3)) : answer)
      expect(!!row.outputTruncated).toBe(answer.length > 5120)
      expect(notices[n]).toContain(row.outputPath)
      expect(row.outputError).toBeUndefined()
      expect([...files.keys()]).toContain(row.outputPath)
      expect(files.get(row.outputPath) === trace + answer + 'tokens used 5').toBe(true)
    }
  }
})

test('output beyond a single engine write is appended verbatim and append failures are visible', async ($, on) => {
  stubEngine(on)
  on('env.get', (_, e) => ({ value: e.name === 'USERPROFILE' ? 'C:/u' : e.name === 'OS' ? 'Windows_NT' : undefined }))
  let saved = ''
  let fail = false
  on('fs.write', (_, e) => {
    saved = e.text
    return { value: undefined }
  })
  on('process.run', (_, e) => {
    if (e.init?.env?.HS_OUTPUT && !fail) saved += e.init.stdin
    return { value: { exitCode: fail ? 1 : 0, stdout: '', stderr: '' } as never }
  })
  const chunk = 'x'.repeat(1024 * 1024 - 1) + '𐐀'
  on('process.spawn', async function* () {
    for (let i = 0; i < 4; i++) yield { stream: 'stdout', text: chunk } as never
    return { value: { code: 0 } } as never
  })
  const notices: string[] = []
  on('prompt.submit', (_, e) => {
    notices.push(e.text)
    return { text: e.text }
  })
  on('ui.toast', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (fail of [false, true]) {
    const n = notices.length
    const start = await $.tool.call({ tool: 'mcp__harness-seer__run', harness: 'codex', prompt: 'review' })
    const { id } = JSON.parse(String(start.result))
    await settle(() => notices.length > n)
    const row = JSON.parse(String((await $.tool.call({ tool: 'mcp__harness-seer__result', id })).result))
    if (fail) {
      expect(row.outputError).toContain('Could not save')
      expect(notices[n]).toContain(row.outputError)
    } else {
      expect(row.outputError).toBeUndefined()
      expect(saved === chunk.repeat(4)).toBe(true)
    }
  }
})
