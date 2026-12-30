# harness-seer

A Claude Code mod that shows everything a session has running in one animated pane: Codex and Agy CLI runs, Claude subagents and background tasks, in this session and in your other sessions.
It can run GitHub Copilot CLI too, read-only and off by default (see [Copilot runs](docs/copilot.md)).
It combines ideas from an earlier mod and [savvy-progress](https://github.com/JohnnyVizz/claude-kit/tree/main/plugins/savvy-progress) (MIT), in the visual style of [cache-seer](https://github.com/izanorshahril/cache-seer).
The code and icons are written here; none is copied from savvy-progress, and the icons are not the vendors' logos.

![Characters and band](media/preview.png)

| Part | What it does |
| --- | --- |
| `/runs` pane | A header line (running count, tokens, longest run, scope and clear buttons) and a line each of Codex and Agy usage, as percent used (or left, by the `usageShows` setting), coloured by what is left as cache-seer colours it. Then two lines a run beside its pixel character: the title with a state mark and elapsed time, then an estimated progress bar, kind, model, effort and tokens, with Cancel, or Mark ended for a run whose end never arrived (it only closes the row). Each kind has one body (a CRT for Codex, a hovering orb for Agy, a little plane for Copilot, cache-seer's critter for subagents, a crate for tasks) always in its harness's one colour, wearing one of 24 hats (8 styles in 3 colourways), so neighbours differ. A run's task adds a prop: a review run wears glasses or holds a magnifier, an explore run holds binoculars or a compass, and a code run holds a pickaxe, a hammer or a gamepad. |
| Band above the prompt | Appears only while something runs, with a live icon and count per kind and a button to the pane. |
| `mcp__harness-seer__run` | Starts Codex or Agy, or Copilot when it is on, in the background. It ends with a notice that brings the answer and the checks it made (see [Notices](docs/how-it-works.md#notices)). `group` makes several runs report together. `access: "read"` (default) is for reviews: Codex read-only sandbox, Agy plan mode, run in `cwd`. `access: "write"` is for implementation: Codex workspace-write sandbox, Agy accept-edits mode with its sandbox on. New write runs normally get a [worktree](docs/boundaries.md). They edit `cwd` in place with `worktree: false` or if Git cannot identify the repository. `resume: "<run id>"` continues an ended run's conversation instead of starting one (see [Follow-ups](docs/follow-ups.md)). `task` (`review`, `explore` or `code`) picks the run's prop: the default is `review` for read and `code` for write. |
| `mcp__harness-seer__result` | Reads a run's state. For an ended run started by `run`, gives the answer up to 5 KiB, the path to the full output and up to the latest 60 recognised checks for Codex and Agy. One still going answers in one line. |

## Install

In a shell:

```bash
claude plugin marketplace add izanorshahril/harness-seer
claude plugin install harness-seer@harness-seer
```

New sessions then load it. Open the pane with `/runs`.

For development, clone the repository and load the folder for one session with `claude --plugin-dir ./harness-seer`.

## Settings

`autoOpen`: `first-run` (default) opens the pane the first time a run starts in a session; `never` leaves it to `/runs` and the band.

`usageShows`: `used` (default) shows each Codex and Agy usage window as percent used, the way Claude does; `left` shows percent left, the way Codex does. The colour follows what is left either way: blue above 50%, amber above 25%, orange from 15%, red below.

`copilot`, `copilotModels` and `copilotCredits`: see [Copilot runs](docs/copilot.md).

## Docs

| Page | What it covers |
| --- | --- |
| [How runs are shown and reported](docs/how-it-works.md) | What appears in the pane, notices, checks, saved output |
| [What a run can touch](docs/boundaries.md) | Read and write limits for Codex and Agy |
| [Follow-ups](docs/follow-ups.md) | Resuming a run and what it costs |
| [Copilot runs](docs/copilot.md) | Turning Copilot on, its options and limits |
| [Known issues](docs/known-issues.md) | Platform problems, workarounds and limits |
| [Development](docs/development.md) | Validating, testing and adding a harness |

## License

See [LICENSE](LICENSE).
