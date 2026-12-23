// The drawings. Pure: each function returns an SVG string for Svg.
// Motion is CSS only, so a reduced-motion setting stops all of it.
// The characters are drawn here for this mod in the style of cache-seer's mascot; none is a vendor's mascot or logo.

import { ADVANCE, FONT } from './font'
import type { HarnessId, Kind, RunState, Task } from '../types'
import { HARNESSES, harnessFor } from './harness'
import type { Look, Palette } from './harness/types'

export const BG = '#24221c'
export const TEXT = '#e8e2d2'
export const MUTED = '#8d8775'
export const EMPTY = '#4a463b'

export const STATE_HUE: Readonly<Record<RunState, string>> = {
  running: '#f5b342',
  done: '#4eba65',
  failed: '#ff5f5f',
  cancelled: '#8d8775',
  lost: '#ff8a4c',
}

/** Usage tones, the same as cache-seer's, so the two mods colour a window alike. */
export const TONE: Readonly<Record<'ok' | 'watch' | 'high' | 'critical', string>> = {
  ok: '#6ea8ff',
  watch: '#f5b342',
  high: '#ff8a4c',
  critical: '#ff5f5f',
}

export type Drawing = { source: string; width: number; height: number }

const STILL = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'

const doc = (width: number, height: number, css: string, body: string, hasFont = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>` +
  (hasFont
    ? `@font-face{font-family:RK;font-weight:400 700;src:url(data:font/woff2;base64,${FONT}) format('woff2')}` +
      `text{font-family:RK,'Segoe UI',system-ui,sans-serif}`
    : '') +
  css +
  STILL +
  `</style>${body}</svg>`

// ---------- The crew ----------
// One pixel character a kind. Each run of a kind gets its own look (a hat and a coat),
// so two runs of one kind side by side are told apart at a glance.

// Bodies sit on a 20 by 18 grid; the hat takes the rows above each. A harness's look is in its own file.
// One coat a kind, so a kind is always the same colour; runs differ by what they wear.
const LOOKS_BY_KIND: Readonly<Record<Exclude<Kind, HarnessId>, Look>> = {
  // cache-seer's critter, so the two mods share a cast.
  claude: {
    hue: '#ff8a4c',
    label: 'AGENTS',
    coat: { H: '#f0a285', B: '#d97757', S: '#b95d3f', D: '#8c452e', E: '#22140e', C: '#ee9c84' },
    body: {
      x: 3,
      y: 4,
      eyes: [6, 13],
      eyeRow: 7,
      lid: 'B',
      rows: [
        '.HHHHHHHHHHHH.',
        'HHBBBBBBBBBBBS',
        'HBBBBBBBBBBBBS',
        'HBBEEBBBBBBEES',
        'HBBEEBBBBBBEES',
        'HBBBBBBBBBBBSS',
        'HBCCBBBBBBCCBS',
        'HBBBBBDDBBBBSS',
        'BBBBBBBBBBBSSS',
        '.SSSSSSSSSSSS.',
        '.SD.SD...SD.SD',
      ],
    },
    motion: '.fig{animation:walk .9s ease-in-out infinite}@keyframes walk{25%{transform:translate(.4px,-.7px)}75%{transform:translate(-.4px,-.7px)}}',
  },
  // A crate with a face, on two feet.
  shell: {
    hue: '#b9a7e8',
    label: 'TASKS',
    coat: { H: '#ddd3f7', B: '#b9a7e8', S: '#8b77c4', D: '#5e4e8f', E: '#1d1729' },
    body: {
      x: 3,
      y: 5,
      eyes: [6, 12],
      eyeRow: 8,
      lid: 'B',
      rows: [
        'HHHHHHHHHHHHHH',
        'HBDBBBBBBBBDBS',
        'HBBBBBBBBBBBBS',
        'HBBEEBBBBEEBBS',
        'HBBEEBBBBEEBBS',
        'HBBBBBBBBBBBBS',
        'HBBBBDDDDBBBBS',
        'SSSSSSSSSSSSSS',
        '..SD......SD..',
      ],
    },
    motion: '.fig{animation:hop 1.2s ease-in-out infinite}@keyframes hop{0%,60%,100%{transform:none}30%{transform:translateY(-1.4px)}}',
  },
}

const lookFor = (kind: Kind): Look => harnessFor(kind)?.look ?? LOOKS_BY_KIND[kind as Exclude<Kind, HarnessId>]

export const kindHue = (kind: Kind): string => lookFor(kind).hue

// Hats, 14 columns wide from column 3, sitting on the body's top row. Their inks are their own,
// in three sets, so the same hat comes in three colourways.
const HAT_INKS: readonly Palette[] = [
  { y: '#f5c542', Y: '#c99a1f', w: '#f2efe6', r: '#e8574b', R: '#a8392f', g: '#53c26b', b: '#4f8df5', k: '#2b2a26', p: '#ff8ac0', o: '#ffd27a', s: '#9a9488' },
  { y: '#ff9f43', Y: '#c46f1c', w: '#2b2a26', r: '#4f8df5', R: '#2f5fb0', g: '#e8574b', b: '#f5c542', k: '#f2efe6', p: '#9a86f0', o: '#f2efe6', s: '#c9c3b3' },
  { y: '#e8e2d2', Y: '#a8a290', w: '#e8574b', r: '#2b2a26', R: '#111111', g: '#f5c542', b: '#e8574b', k: '#4f8df5', p: '#53c26b', o: '#ff8ac0', s: '#6f6a5c' },
]
const HATS: readonly { rows: readonly string[]; cls?: string }[] = [
  // A small crown.
  { rows: ['....y..y..y...', '....yyyyyyy...', '....yYyyyYy...'] },
  // A hard hat.
  { rows: ['....yyyyyy....', '...yyyYyyyyy..', '.yyyyyyyyyyyyY'] },
  // A cap with its brim to the right.
  { rows: ['.....rrrrr....', '....rrrrrrr...', '....rRrrrrrwww'] },
  // A beanie with a bobble.
  { rows: ['......oo......', '....bbbbbb....', '...bbbbbbbb...', '...wwwwwwww...'] },
  // A propeller cap that spins while the run works.
  { rows: ['....kkskk.....', '......s.......', '....gggggg....', '...gggggggg...'], cls: 'prop' },
  // A little flag on a pole.
  { rows: ['..........rrr.', '..........rrR.', '..........s...', '..........s...'], cls: 'flag' },
  // A bow.
  { rows: ['....pp..pp....', '.....pppp.....', '....pp..pp....'] },
  // An antenna with a light.
  { rows: ['.......o......', '.......s......', '.......s......', '......sss.....'], cls: 'bulb' },
]

/** One path per colour: separate rects at fractional sizes leave seams. */
const pixels = (rows: readonly string[], palette: Palette, ox: number, oy: number): string => {
  const paths = new Map<string, string>()
  rows.forEach((row, y) => {
    ;[...row].forEach((ch, x) => {
      if (palette[ch]) paths.set(ch, `${paths.get(ch) ?? ''}M${ox + x} ${oy + y}h1v1h-1z`)
    })
  })
  return [...paths].map(([ch, d]) => `<path d="${d}" fill="${palette[ch]}"/>`).join('')
}

/** How many distinct looks a kind has: every hat in every colourway. */
export const LOOKS = HATS.length * 3

const CREW_CSS =
  '.fig,.hat,.prop,.flag,.flame,.cur,.bulb{transform-box:fill-box;transform-origin:center}' +
  '.lids{opacity:0;animation:blink 4.2s steps(1) infinite}@keyframes blink{0%,91%,100%{opacity:0}92%,96%{opacity:1}}' +
  '.prop{animation:prop .5s linear infinite}@keyframes prop{50%{transform:scaleX(.2)}}' +
  '.flag{transform-origin:left center;animation:flag 1s ease-in-out infinite}@keyframes flag{50%{transform:skewY(-8deg)}}' +
  '.bulb{animation:bulb 1.4s steps(2) infinite}@keyframes bulb{50%{opacity:.45}}'

const GRID = { width: 20, height: 18 }

const badge = (state: RunState) => {
  if (state === 'running') return ''
  const hue = STATE_HUE[state]
  const mark =
    state === 'done'
      ? '<path d="M15.5 15.2l1 1 1.8-1.9" fill="none" stroke="#17150f" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/>'
      : state === 'failed'
        ? '<path d="M15.8 14.4l1.9 1.9m0-1.9l-1.9 1.9" stroke="#17150f" stroke-width=".9" stroke-linecap="round"/>'
        : '<path d="M15.6 15.3h2.4" stroke="#17150f" stroke-width=".9" stroke-linecap="round"/>'
  return `<circle cx="16.8" cy="15.3" r="2.7" fill="${hue}" stroke="${BG}" stroke-width=".6"/>${mark}`
}

/** Which hat and colourway a look number picks: hats first, so neighbouring runs differ most. */
export const lookParts = (look: number) => {
  const n = ((Math.floor(look) % LOOKS) + LOOKS) % LOOKS
  return { hat: n % HATS.length, ink: Math.floor(n / HATS.length) % HAT_INKS.length }
}

// ---------- Task props ----------
// What a run is for picks its prop: a reviewer's glasses, an explorer's binoculars, a coder's tool.
// Glasses are worn across the eyes; a held tool is drawn in front of the body's lower-left.
// Every glasses grid is 12 by 4, drawn at (4, eyeRow - 1); every held tool is 6 by 9, drawn at (0, 9).

export type Gear = { name: string; worn: boolean; rows: readonly string[] }

const TOOL_INK: Palette = { W: '#a77b4f', w: '#7a5532', M: '#c9c3b3', m: '#8f8a7e', K: '#2b2a26', Y: '#f5c542', R: '#e8574b', B: '#4f8df5', G: '#53c26b', L: '#9fd0ff' }
const GLASS_INK: Palette = { F: '#f2efe6', L: '#9fd0ff', K: '#2b2a26' }

/** The props each task can call for, in the order a look picks them. */
export const PROPS: Readonly<Record<Task, readonly Gear[]>> = {
  review: [
    { name: 'glasses A', worn: true, rows: ['.FFFF..FFFF.', 'FLKKLFFLKKLF', 'FLKKL..LKKLF', '.FFFF..FFFF.'] },
    { name: 'glasses B', worn: true, rows: ['FFFFF..FFFFF', 'FLKKLFFLKKLF', 'FLKKL..LKKLF', 'FFFFF..FFFFF'] },
    {
      name: 'magnifier A',
      worn: false,
      rows: ['..MMM.', '.MLLLm', '.MLLBm', '.mLBBm', '..mmm.', '.Ww...', 'Ww....', 'Ww....', 'w.....'],
    },
    {
      name: 'magnifier B',
      worn: false,
      rows: ['......', '..KKK.', '.KMLLK', '.KLLLK', '.KLLBK', '.YKKK.', '.Ww...', 'Ww....', 'w.....'],
    },
  ],
  explore: [
    {
      name: 'binoculars A',
      worn: false,
      rows: ['......', 'LL..LL', 'mK..mK', 'mK..mK', 'mKMMmK', 'mK..mK', 'mK..mK', '.m..m.', '......'],
    },
    {
      name: 'binoculars B',
      worn: false,
      rows: ['......', '.m..m.', '.KmmK.', 'mKYYKm', 'mK..Km', 'mK..Km', 'mK..Km', 'LL..LL', '......'],
    },
    {
      name: 'compass A',
      worn: false,
      rows: ['......', '..YY..', '.YYYY.', 'YKKKRY', 'YKKRKY', 'YKMKKY', 'YMKKKY', '.YYYY.', '......'],
    },
    {
      name: 'compass B',
      worn: false,
      rows: ['..mm..', '..YY..', '.KKKK.', 'KYYYYK', 'KYKRYK', 'KYMKYK', 'KYYYYK', '.KKKK.', '......'],
    },
  ],
  code: [
    {
      name: 'pickaxe A',
      worn: false,
      rows: ['..MM..', '.MMMM.', 'MmYmmM', 'm..W.m', '..Ww..', '..Ww..', '.Ww...', '.Ww...', 'Ww....'],
    },
    {
      name: 'pickaxe B',
      worn: false,
      rows: ['...MM.', '.MMMMM', 'Mm..mm', 'm...Y.', '...Ww.', '..Ww..', '..Ww..', '.Ww...', 'Ww....'],
    },
    {
      name: 'hammer A',
      worn: false,
      rows: ['.MMMM.', 'MMMMMm', 'mmmmmm', '.mmmm.', '...Ww.', '...Ww.', '...Ww.', '...Ww.', '...ww.'],
    },
    {
      name: 'hammer B',
      worn: false,
      rows: ['......', 'M.MMM.', 'MMMMmM', 'm.mm.m', '..Yw..', '..Ww..', '..Ww..', '..Ww..', '.ww...'],
    },
    {
      // Redrawn by hand: the agent's dark body vanished against the pane's background.
      name: 'gamepad A',
      worn: false,
      rows: ['......', '......', '......', '.KKKK.', 'KBBBBK', 'KMMBRK', 'KBBBBK', '.KKKK.', '......'],
    },
    {
      name: 'gamepad B',
      worn: false,
      rows: ['......', '......', '......', '.KKKK.', 'KMMMMK', 'KKMKRK', 'KMMMYK', '.KKKK.', '......'],
    },
  ],
}

/** The prop a run's look wears or holds for its task; none when the run has no task. */
export const propFor = (task: Task | undefined, look: number): Gear | undefined => {
  if (!task) return undefined
  const list = PROPS[task]
  const n = ((Math.floor(look) % LOOKS) + LOOKS) % LOOKS
  return list.length > 0 ? list[n % list.length] : undefined
}

/** The body, hat, prop and extras of one look, and its motion while it runs. */
const crew = (kind: Kind, look: number, live: boolean, gear?: Gear) => {
  const parts = lookParts(look)
  const hat = HATS[parts.hat] ?? { rows: [] }
  const { coat, body, motion, extra = '', hatDrop = 0 } = lookFor(kind)
  const hatY = body.y - hat.rows.length + hatDrop
  const art = pixels(body.rows, coat, body.x, body.y) + extra
  // Eyelids that blink shut over the open eyes now and then.
  const [left, right] = body.eyes
  const lids = `<path class="lids" d="M${left} ${body.eyeRow}h2v1h-2zM${right} ${body.eyeRow}h2v1h-2z" fill="${coat[body.lid]}"/>`
  // A prop comes after the lids, so worn glasses stay in front of a blink.
  const propArt = gear ? (gear.worn ? pixels(gear.rows, GLASS_INK, 4, body.eyeRow - 1) : pixels(gear.rows, TOOL_INK, 0, 9)) : ''
  const hatArt = hat.rows.length > 0 ? `<g class="hat${hat.cls ? ` ${hat.cls}` : ''}">${pixels(hat.rows, HAT_INKS[parts.ink] ?? HAT_INKS[0] ?? {}, 3, hatY)}</g>` : ''
  return {
    css: live ? CREW_CSS + motion : '',
    body: `<g class="fig" shape-rendering="crispEdges">${art}${live ? lids : ''}${propArt ? `<g class="gear">${propArt}</g>` : ''}${hatArt}</g>`,
  }
}

/** A run's character: its kind's body in its own look and the prop its task calls for, moving while it runs (unless held still), dimmed and badged once it ends. */
export const critterSvg = (kind: Kind, state: RunState, look = 0, scale = 2, still = false, task?: Task): Drawing => {
  // `still` holds a running character's first frame, so a long list does not all move at once.
  const live = state === 'running' && !still
  const { css, body } = crew(kind, look, live, propFor(task, look))
  // Every ended run dims its body; the badge stays at full strength so the state still reads.
  const dim = state === 'running' ? '' : ' opacity=".55"'
  const shadow = `<ellipse cx="10" cy="17.3" rx="${lookFor(kind).shadow ?? 6.5}" ry=".6" fill="#000" opacity=".35"/>`
  const width = Math.round(GRID.width * scale)
  const height = Math.round(GRID.height * scale)
  return {
    source: doc(width, height, css, `<g transform="scale(${scale})">${shadow}<g${dim}>${body}</g>${badge(state)}</g>`),
    width,
    height,
  }
}

/** The pane's icon for a run: its character in its look. */
export const iconSvg = (kind: Kind, state: RunState, look = 0): Drawing => critterSvg(kind, state, look)

const widthOf = (text: string, size: number) => [...text].reduce((sum, ch) => sum + (ADVANCE[ch] ?? 0.6) * size, 0)

/** The band: each kind that is running, with its live character and count. */
export const bandSvg = (counts: Partial<Record<Kind, number>>): Drawing | null => {
  const height = 26
  let x = 2
  let css = ''
  let body = ''
  for (const kind of [...HARNESSES.map(one => one.id), 'claude', 'shell'] as const) {
    const count = counts[kind]
    if (!count) continue
    const art = crew(kind, 0, true)
    // The characters share class names, so each kind's motion is scoped to its own group.
    css += art.css.replace(/\.(fig|cur|flame|lids|hat|prop|flag|bulb)\b/g, `.${kind} .$1`)
    body += `<g class="${kind}" transform="translate(${x} 1.5) scale(1.25)">${art.body}</g>`
    x += 27
    const name = lookFor(kind).label
    body += `<text x="${x}" y="17" font-size="11" font-weight="600" letter-spacing=".4" fill="${MUTED}">${name}</text>`
    x += widthOf(name, 11) + name.length * 0.4 + 5
    body += `<text x="${x.toFixed(1)}" y="17.5" font-size="13" font-weight="700" fill="${kindHue(kind)}">${count}</text>`
    x += widthOf(String(count), 13) + 14
  }
  if (!body) return null
  const width = Math.ceil(x)
  return { source: doc(width, height, css, body, true), width, height }
}
