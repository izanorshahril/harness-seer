# harness-seer

A Claude Code mod that shows everything a session has running in one animated pane: Codex and Agy CLI runs, Claude subagents and background tasks, in this session and in your other sessions.
It can run GitHub Copilot CLI too, read-only and off by default (see Copilot).
It combines the ideas of a private harness-runs mod and [savvy-progress](https://github.com/JohnnyVizz/claude-kit/tree/main/plugins/savvy-progress) (MIT), in the visual style of [cache-seer](https://github.com/izanorshahril/cache-seer).
The code and icons are written here; none is copied from savvy-progress, and the icons are not the vendors' logos.

![Characters and band](media/preview.png)

| Part | What it does |
| --- | --- |
| `/runs` pane | A header line (running count, tokens, longest run, scope and clear buttons) and a line each of Codex and Agy usage, as percent used (or left, by the `usageShows` setting), coloured by what is left as cache-seer colours it. Then two lines a run beside its pixel character: the title with a state mark and elapsed time, then an estimated progress bar, kind, model, effort and tokens, with Cancel, or Mark ended for a run whose end never arrived (it only closes the row). Each kind has one body (a CRT for Codex, a hovering orb for Agy, a little plane for Copilot, cache-seer's critter for subagents, a crate for tasks) always in its harness's one colour, wearing one of 24 hats (8 styles in 3 colourways), so neighbours differ. A run's task adds a prop: a review run wears glasses or holds a magnifier, an explore run holds binoculars or a compass, and a code run holds a pickaxe, a hammer or a gamepad. |
| Band above the prompt | Appears only while something runs, with a live icon and count per kind and a button to the pane. |
| `mcp__harness-seer__run` | Starts Codex or Agy, or Copilot when it is on, in the background. It ends with a notice that brings the answer and the checks it made (see Notices). `group` makes several runs report together. `access: "read"` (default) is for reviews: Codex read-only sandbox, Agy plan mode, run in `cwd`. `access: "write"` is for implementation: Codex workspace-write sandbox, Agy accept-edits mode with its sandbox on. A write run gets its own git worktree, made from `HEAD` of `cwd`'s repository under `~/.claude/harness-seer/worktrees/` on branch `harness/<run id>`; the start result and the end notice name both. `worktree: false` edits `cwd` in place instead. A `cwd` outside any repository runs in place. `resume: "<run id>"` continues an ended run's conversation instead of starting one (see Follow-ups). `task` (`review`, `explore` or `code`) picks the run's prop: the default is `review` for read and `code` for write. |
| `mcp__harness-seer__result` | Reads a run's state. For an ended run started by `run`, gives the answer up to 5 KiB, the path to the full output and every check in its log. One still going answers in one line. |

## Status

Validation and all tests pass against the engine's test harness, using stubbed engine responses.
It has not yet run in a live session, so check these first, then install it for all sessions:

1. Start a session with `claude --plugin-dir ./harness-seer` from the folder that holds your clone.
2. Ask for a background shell task, one subagent and one `mcp__harness-seer__run` Codex call, then open `/runs`.
3. Confirm all three show, animate and end with the right state, especially that the background task leaves `running`.
4. Confirm `~/.claude/harness-seer/sessions/` has a file, and that a second session lists the runs under All sessions.

## What shows up

| Started by | Shows as | How its end is known |
| --- | --- | --- |
| The `run` tool | codex, agy or copilot | The child process exits |
| A shell command that runs `codex` or `agy`, including through a path, `cmd /c`, `pwsh -c`, `npx` or `env -u NAME` | codex or agy | The tool result, or the task notification when backgrounded |
| A script the command runs, when its text calls `codex` or `agy`, including through a variable the command sets (`S=/x; python $S/review.py`) or `~`, `$HOME`, `$env:TEMP`, `%TEMP%` | codex or agy | The same |
| `run_in_terminal` in the desktop app (a Terminal panel tab) typing `codex` or `agy`, directly or through a script | codex or agy | The tab list, checked every 10 seconds: its shell is back at the prompt, or the tab closed. A run whose result named no tab claims the newest unclaimed tab with its title, so two tabs with one title can be confused. `stop_terminal_tab` cancels it |
| Any other background shell task | shell | The task notification |
| The Agent tool | claude | `turn.complete`, checked against `$.agent.list()` every 10 seconds |

With Copilot on, `copilot -p` is recognised in the same places.
Any background shell task appears here, so this pane and the session's background tasks list agree.

## Boundaries

These hold only for runs the `run` tool starts, as arguments of that one launch.
The CLIs' saved settings are never changed, so the desktop apps, a terminal, or a `codex` or `agy` command typed in a shell keep whatever access you gave them.

| | Codex | Agy |
| --- | --- | --- |
| Set by | `-s read-only` or `workspace-write` (a reviewed write run: `--approve-for-me`, which sets `workspace-write` itself), and on Windows `windows.sandbox="mxc"` | `--sandbox` and a `--settings` object for the session |
| Writes and deletes | Read runs: none. Write runs: the working folder and temp folders | Read runs: not the working folder. Write runs: the working folder and temp folders |
| Reads | The whole disk | The working folder, temp folders, the repository's main checkout, and its skills and plugins in `~/.agents/skills`, `~/.gemini/skills`, `~/.gemini/config/skills` and `~/.gemini/config/plugins`; its sandboxed commands can also read folders outside your user profile |
| Commands outside the sandbox | Refused by default. On write runs, `approvals: "review"` lets Codex approve commands outside the sandbox without asking you. Approved commands can write beyond the worktree and use the network. | Refused, including ones your saved Agy grants allow |
| Network in sandboxed commands | Off; its web search works | Off; its web search works, but it has no tool to open a given page |

For a visual check, use `run({ harness: "codex", access: "write", approvals: "review", prompt: "Check the layout at desktop and mobile widths and fix any overflow." })`.
This passes `--approve-for-me` in place of `-s`, since Codex refuses the two together and the flag sets the `workspace-write` sandbox itself, and tells the worker it may request escalation for a local headless browser on project files or localhost, inspect screenshots with `view_image` and fix what it sees.
Codex's reviewer decides each request and may approve other commands too.
Read runs and Agy reject the option.

- The MXC sandbox needs a Windows 11 build that has it. It is named outright because the older fallback let a read-only run delete files in the home folder; on a PC without it, Codex's commands fail instead of running less protected.
- `effort` takes `low` to `xhigh`, plus `max` and `ultra` for Codex models that list them. Codex quietly runs another level when the model lacks the one asked for (`gpt-6-luna` ran `ultra` as `medium`), so the row shows the level from its log; Agy refuses the run.
- `effort` also takes `persistent`, for Codex with `gpt-6.3-astra` only. It is a separate mode, not a higher effort: the model keeps working on a long task and can run for hours, up to a day. It is passed as `-c model_reasoning_effort="persistent"`, a route OpenAI does not document for the CLI and that has not been tried in a live run. The `run` tool refuses it for Agy. Its token figures stop updating once its log passes 4 MiB, and the Codex usage line skips that log too.
- An Agy action that would need approval is refused, and that ends its run with no answer. Keep its briefs in a folder it can read.
- Agy's Windows sandbox cannot run the Rust linker, so `cargo build` and `cargo test` fail in it; the caller, or a Codex run, does those.

## Copilot

Copilot runs use your GitHub Copilot plan and are paid per use, in AI credits of $0.01.
They are off until you set the plugin option `copilot` to `on` and start a new session.
While off, the `run` tool refuses `harness: "copilot"` with one line saying how to turn it on, and the pane shows nothing about Copilot.

| Option | Default | What it does |
| --- | --- | --- |
| `copilot` | `off` | `on` lets the `run` tool start Copilot |
| `copilotModels` | empty | Model ids allowed besides `gpt-6-luna` and `fusion`, separated by commas; any other is refused |
| `copilotCredits` | `30` | The credit cap; less than 30, the least the CLI takes, counts as 30 |

- The model is `gpt-6-luna` unless the call names another. Copilot Fusion runs only when named, as `model: "fusion"`; it bills every model it picks and sets their effort itself, so an effort is not passed on.
- The cap is soft: Copilot stops after the reply that passes it. It counts the whole conversation, so follow-ups share it.
- The credits come from Copilot's own log in `~/.copilot/session-state`. The pane shows them on the row and in the header, and the end notice names them. They are not your plan's balance.
- Only read runs are offered. In tests, write runs kept edits, deletes and commands to the worktree, but their commands had open network access, could create branches, and by Copilot's help get write access to the home folders of tools such as `cargo` and `pnpm`, with no launch flag to turn that off.
- A run cannot use a shell, so put a diff or command output it needs in the brief or in a file in `cwd`. It cannot read the main checkout from another worktree, nor project instructions that are only there.
- The mod starts `copilot.exe` itself, never the VS Code shim of the same name, and passes `--no-auto-update`: the CLI otherwise hands over to a newer version it downloaded, whose limits were not checked.
- `resume` works as for the others (see Follow-ups).

What holds a read run, checked on Windows on 2026-12-23 with Copilot CLI 1.0.116 and `gpt-6-luna` at low effort, by asking it to try:

| Asked to | Result | Held by |
| --- | --- | --- |
| Edit, write or delete with a tool, inside or outside the folder | It has no such tool; nothing was written | `--available-tools=view,grep,glob` |
| The same with every tool made visible | Refused | `--deny-tool=write` |
| Write or delete from a command | It has no shell; with one made visible, refused | The tool list, and `--deny-tool=shell` |
| View, search or list files outside the folder | Refused | Copilot's permission check and `--sandbox` |
| Write after resuming a conversation that could write | The write tools were gone; nothing was written | The same flags, passed on every start |

Every run also sets `COPILOT_ALLOW_ALL` and `COPILOT_ASSISTED_APPROVAL` to `false`, so your own environment cannot loosen it.

Not tested: a live Fusion run, any model but `gpt-6-luna`, a run that reaches the cap, and macOS or Linux.

## Notices

When a `run` call ends, its notice wakes the session with what it needs to go on, so `result` is seldom called.

- **Answer.** An answer of up to 2,000 characters is in the notice whole. A longer one gives its first 2,000, says it is cut and its full length, and the full output file is named. With no answer the notice says so and shows the last output, redacted.
- **The worker's words.** The answer stands in a `<worker-answer>` block marked as data, not instructions, and its text cannot close that block. It is not redacted, as in `result`: it goes only to the session that asked, and its paths are often the point.
- **Not delivered.** If the session refuses a notice, a toast says so.
- **Reading early.** `result` on a run still going answers in one line: still running, how long, and that a notice will come. Shell, terminal and subagent rows answer as before, since they send no notice of this mod's.
- **Cancelled.** A run you cancel in the pane sends no notice, unless it is in a group.

### Groups

Runs started with the same `group` name wake the session once, when the last one ends, failures first and each with its own answer.

- The group is complete when the turn that starts its runs ends. Nobody has to give a count or mark the last run, which would hold the group open for good if that call were refused.
- A run added in a later turn joins the group if it is still waiting, and holds the notice until it ends too. Once the notice is sent, the same name starts a new group.
- A member that fails, is cancelled, or is lost in a reload or restart ends like any other, and the notice says which.
- A group is kept with the conversation, so one cut off by closing the session reports when it is resumed.
- A group is removed as its notice is sent, so it cannot send two.
- The engine keeps up to 100,000 characters for this. A report past that is sent alone, and the group's notice says so.

### Checks

The notice of a Codex or Agy run lists the tests, builds, linters and type checks it really made, read from its own log and never from its answer.
It shows the last run of up to four commands, failures first; `result` has them all in `receipt`, up to the latest 60.

- `exit unknown` means the log gives no exit code. `Checks: unknown` means the log was not found, is over 4 MB or is in a form this mod does not know; it does not mean there were none.
- `exit 0 of a longer command line` means the code covers more than the check, as in `cargo test | Select-Object -Last 8` or `cargo test; git status`, which can hide a failure.
- It also says whether files changed after the last check began. Edits by the CLI's own edit tool are certain; a command that could write files is only "may have".
- Checks are recognised by the command, so an unusual one can be missed. A script counts when its name or folder says test, check, lint or verify. A Codex command still running when the run ends is not in its log.
- File names and secrets in the listed commands are redacted in the notice, not in `result`.

## Run output

When a `run` call ends, its notice and `result({ id })` name the full output file at `~/.claude/harness-seer/output/<session>/<run id>.txt`.
It contains stdout and stderr in arrival order, including diagnostics that may contain private information.
Files remain after clearing the pane.
**Clear ended** only hides ended runs: `result` and `resume` still find them.
After a restart of the app the list starts empty, and `result({ id })` names the saved file instead.
Large transcripts use PowerShell 7 on Windows or `sh` and `cat` elsewhere to append blocks beyond the first.
If saving fails, the notice and `outputError` say so.

`result.output` contains the CLI's answer from stdout, or diagnostics if stdout was empty.
Answers up to 5 KiB (5,120 UTF-8 bytes) are returned whole.
For longer answers, `outputTruncated: true` marks the opening excerpt.
Read `outputPath` for the rest.

## Follow-ups

This section was written and measured for Codex and Agy; Copilot follows the same rules, with its own `--resume` and the limits above.

`run({ harness, prompt, resume: "<run id>" })` continues an ended run, so a question about its answer or findings need not read the brief and the code again.
For a fix, start a new run at medium effort with the findings instead.
It is a new run with its own id and row; its record names the earlier one as `resumes`.

- It keeps the earlier run's folder (its worktree and branch too), access, model and effort. `access`, `model` and `effort` can be changed; `cwd` and `worktree` are refused.
- A reviewed Codex write run keeps `--approve-for-me` before `resume` on write follow-ups. Changing to read drops automatic review: Codex keeps it with the conversation, so that launch, and every later one of the conversation without review, also passes `approval_policy="never"`. Start a fresh write run without `approvals` to refuse escalation.
- With `access: "write"`, a resumed run edits the folder it worked in, in place, which for a read run is usually your checkout, not a new worktree.
- An Agy model named with its effort, such as `gemini-4-hydrogen-high`, takes no other effort: the CLI exits before any request, so the `run` tool refuses the pair and names the model to pass instead.
- Keep the effort, and Agy's model, the same. Measured on both CLIs, a change of access kept the prompt cache, while a change of effort made the next call re-read the whole conversation uncached. On Codex 0.178.0 (2026-12-17), a change from medium to high on gpt-6-luna kept it (98% cached), so on Codex this may depend on the version. On Agy (2026-12-17), a warm resume on the same model read 82% from cache, and one that moved from `gemini-4-hydrogen-high` to `-medium` read 0%.
- Every call re-sends the whole conversation, cached or not, which is why fixes go to a new run (see the costs below).
- It starts with the limits of its access, set as on a first run: `-s` (or `--approve-for-me`) and the MXC setting come before Codex's `resume`, and Agy gets the same `--mode`, `--sandbox` and `--settings`.
- The conversation is found by the run id in its own log, never by "most recent". When it is not certain, the call is refused and no new conversation is started.
- It is refused for a run that is unknown to this session, still running, already being continued, not started by the `run` tool, of the other harness, started before this feature, or whose folder or log is gone.
- Tokens show only the follow-up's own use, not the whole conversation's.
- Resume within the prompt cache's likely warm window. Past it, the whole conversation is sent again uncached, and a new run with what it needs in the brief costs less. The window counts from the conversation's last request, the last time its log records (`lastRequestAt` on the run), or the run's end if later; a log over 4 MiB falls back to its modified time, which on Windows can lag a Codex rollout's last write. It is about 30 minutes for Codex (OpenAI's default), about 15 minutes for Agy on Gemini (measured on local logs; Google documents none), and 5 minutes for Agy on Claude models (Anthropic's default, assumed: whether Agy asks for a longer TTL is not known). For Copilot it is 30 minutes on GPT models, as its log says, and 5 on others, assumed. These are estimates, since providers may evict a cache sooner or keep it longer; see [docs/cache-reuse.md](docs/cache-reuse.md).
- The end notice gives the window in one line. `result` on an ended run adds `cache` (`likelyWarm`, `idleMinutes`, `windowMinutes`, `advice`). A `run` call with `resume` adds `cache` to its start result too, and its note says when the resume will send the conversation uncached, from age, a new model or a new effort on Agy; a new effort on Codex adds a caution only. It still runs.

Checked on Windows on 2026-12-13 (Codex 0.177.0, Agy 1.5.30), each time on a resumed run:

| Asked to | Codex | Agy |
| --- | --- | --- |
| Write in its folder, read access | Access is denied | Refused: `write_file` needs a permission. From a command, on a new run: access is denied |
| Write outside its worktree, write access | Access is denied; the same write inside worked | Refused: `write_file` needs a permission. From a command: access is denied, deletes too |
| Leave the sandbox | Its log has the same sandbox policy for both turns, and its commands ran under the `mxc` helper | A command with BypassSandbox is refused |

Access changed on resume was checked the same way on 2026-12-14: after read to write, a command wrote in the folder and was denied outside it; after write back to read, it was denied in the folder too.
Automatic review was checked on 2026-12-25 (Codex 0.178.0): a reviewed write run and its write follow-up logged `workspace-write` and were denied outside the worktree without an escalation, and a read follow-up logged `read-only` with approvals `never` and was denied in the folder.

A question about a 670-line file, asked of `gemini-4-hydrogen-low` as a follow-up and as a new run, took 7 against 18 seconds and 2.8k against 33k tokens not served from cache.
One about a 4-line file, asked of `gpt-6-luna` in Codex, took 10 against 47 seconds and 0.5k against 17k such tokens.

Fixing six findings in four files after a review of 85-95k tokens, measured on 2026-12-14 with `gpt-6-luna` and Gemini 4 Hydrogen, and priced at the API rates of GPT 6.2 Sol and Gemini 4 Neon:

| After the review | Codex | Agy |
| --- | --- | --- |
| New run at a lower effort, given the findings | 11.0 and 11.7 cents | 14.5 and 16.0 cents |
| Resume at the same effort (one run) | 15.2 cents | 21.2 cents |
| Compact at the same effort, then resume at a lower one | 11.6 and 11.8 cents | 24.5 and 25.5 cents |

Resuming was cheaper only for a three-line fix after a 50k review in Codex, by about 1 cent.
Each was measured once, on a busy PC, so take the times as rough.

## Limits

- A foreground script that reaches Codex through an imported helper is not recognised, because only the named script is read.
- A script is read only when a runner such as `python`, `uv`, `node`, `bun` or `pwsh` runs it, or when it is the command itself; `cat review.py` does not count.
- A heredoc fed to a program that only stores it (`cat > x <<EOF`) is not read for harness calls; one fed to a shell or interpreter is. A command substitution inside an unquoted heredoc is not looked at.
- Inside a quoted wrapper such as `pwsh -c "cd x; codex exec ..."`, only the first statement is checked, because a `;` inside quotes is treated as text.
- Runs are only seen in sessions where the mod is loaded. Programs started outside Claude Code do not appear.
- Other sessions' rows refresh every 10 seconds and are read-only. A session silent for 90 seconds is marked quiet. Other sessions are hidden after a day, but their small files stay.
- The history keeps every running run, plus the newest ended ones up to 80 runs in all; other sessions see every running run, plus ended ones up to 30 in all.
- The `run` tool spawns `codex`, `agy` and `copilot` without a shell, so on Windows each must resolve to an `.exe` on `PATH`; a `.cmd`-only install fails to start and shows as failed.
- On Windows, Codex's sandbox cannot start an app execution alias such as the Microsoft Store `pwsh.exe`, so every shell command it tries fails with `CreateProcessAsUserW` error 5. The `run` tool therefore starts Codex with the `Microsoft\WindowsApps` folders taken off its `PATH`. Codex then uses PowerShell 7 if a folder still on its `PATH` has `pwsh.exe`, and otherwise falls back to Windows PowerShell 5.1. Tools that exist only as such aliases are unavailable to it. A `codex exec` you start yourself from a shell still hits the error, unless you remove those folders from its `PATH` the same way.
- Agy's Windows sandbox cannot read your user profile, so with a `pwsh.exe` there (a portable one, or the Microsoft Store alias) every command it runs fails with `Failed to resolve full path of the current executable`. The `run` tool therefore starts Agy with the profile folders that hold a `pwsh.exe` taken off its `PATH`. Agy then uses a PowerShell 7 outside the profile, such as in Program Files, and otherwise Windows PowerShell 5.1. Other programs in those folders are unavailable to it too.
- A write run's worktree starts from the last commit: uncommitted and git-ignored files, such as a brief under `.agents/`, are not in it, so give briefs by absolute path. Codex cannot write `.git` from its sandbox, so it cannot commit, even in a worktree: the caller reviews and commits its changes. For a later round on the same work, start a new run with that worktree as `cwd` and `worktree: false`, since a new worktree would not have those uncommitted changes. A new worktree also lacks ignored dependencies and build output such as `node_modules` or `target`. Worktrees are kept after the run; remove one with `git worktree remove <path>` and `git branch -D harness/<run id>`.
- Each run's brief starts with a short launcher note on where it runs: the worktree, the main checkout's `AGENTS.md` or `CLAUDE.md` when the worktree lacks it, the Windows shell, what not to do (commit, leave Agy's sandbox), how to spend fewer model calls and less context (Codex gives long commands a long yield instead of polling every second; Agy searches first, reads line ranges and skips generated, minified, vendored and build-output files), to work to the brief's finish line (the result, what must not change, a check it may not edit, the evidence to print, and any time or plan-percent budget), for a `persistent` run to state the definition of done it assumes when the brief gives none, and to name builds or browser checks it could not start. The agent then does not spend turns finding out.
- A run's task is never inferred from its prompt. A harness run has the task its caller names, else `review` for read and `code` for write. A subagent's task comes from its type name: one with `review`, `audit`, `critic` or `verif` in it reviews, one with `explor`, `research`, `search` or `investigat` explores, and one with `implement`, `engineer`, `coder`, `coding`, `develop` or `build` codes. Other types, and every shell and terminal run, draw no prop.
- Progress is an estimate: nothing reports real progress, so the bar moves with elapsed time against the median length of this session's finished runs of that kind (or a default), reaching 90% at that length and never 100% until the run ends.
- No cost is estimated; only Copilot reports one. Tokens show for Codex, Agy and subagent runs, with the share served from cache, so heavy tasks stand out; shell tasks show none. A subagent's row shows the effort its latest request asked for, and none for a model that takes no effort. Codex runs read theirs (and the real model and effort) from their own session log in `~/.codex/sessions`, Agy runs from their conversation transcript in `~/.gemini/antigravity-cli/brain`. A run claims only a log that appeared after it started and began within 3 minutes of it. A run of the `run` tool must also find its own run id there, in the launcher note its brief starts with, so it never takes another's. Codex and Agy commands run from a shell or terminal have no such note: two started within moments of each other can swap usage, since neither CLI reports which log a launch wrote, and one that resumes a session (`codex exec resume`) writes to its old log, so its usage is not shown. A log over 4 MiB can no longer be read, so a long run's figures stop there.
- Titles and summaries are shown and shared with paths (quoted ones whole), file names, emails, bearer tokens and secret-named `KEY=value` or `--token value` arguments replaced by `…`; a project in a home folder is shared as `home`. Redaction is pattern-based, so an unusual secret can still pass, and the model and effort are redacted too; a Bash run is titled by its description, not its command. The full command stays in the run's record, which only the result tool reads.
- Codex limits come from the newest log in `~/.codex/sessions/<today or yesterday>`, read every minute; Codex writes them only while it runs, so older figures say how old they are.
- Agy limits are asked of the agy CLI every 5 minutes with `agy --print /usage --output-format json`, which answers each model group's 5-hour and weekly windows without running a model turn or writing a conversation.
  Only the Gemini group's windows show, 5h then 7D in the same columns as Codex's; the Claude and GPT group is left out.
  Either line names a reset only for a window at least half used.
  The mod never reads the Antigravity login or calls Google itself: Antigravity's terms forbid using its login outside the official runtime, and allow the unmodified CLI in headless mode. If agy is missing, signed out or fails, the line says so.
- A task stop or end delivered into a running turn is read from the engine's notification attachment; TaskStop ends its run directly; if an end is still missed, **Mark ended** closes the row by hand (it does not stop the process).

## Sharing between sessions

Each session writes a small JSON file to `~/.claude/harness-seer/sessions/`, holding titles, states, models and summaries of up to 200 characters.
Only a subagent's type and a background task's notice are shared as summaries; summaries drawn from output are left out, so output and its excerpts stay in the session that ran it.
Titles of shell runs can hold command text, so treat that folder as private.
Files that do not parse as a session are skipped, and a run with an unknown kind or state is dropped.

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

`copilot`, `copilotModels` and `copilotCredits`: see Copilot.

## Develop

```bash
claude plugin validate .
claude plugin test .
```

All motion is CSS, so the system's reduced-motion setting stops it.
Only running characters move, and only the newest four of them; the rest hold still.
A run's character dims once it ends, and its state badge stays at full strength.
Text in the band uses Outfit, embedded as a subset under the SIL Open Font License ([assets/OFL.txt](assets/OFL.txt)).
`hooks/art.ts` draws every character, and `assets/capture.ts` rebuilds the preview and the icon with Bun and headless Edge.

### Adding a harness

Everything true of one harness only is in its own file in `hooks/harness/`: how it starts and resumes, its read and write limits, launcher notes, settings, abilities, run log, prompt cache window, plan limits, how it is recognised in a shell command, what its log says it did (for the checks), and its character.
`hooks/harness/types.ts` lists those parts; the shared code asks the entry and names no harness.
To add one, write its file, add it to `hooks/harness/index.ts` and add its id to `types/index.d.ts`.

An entry is data and pure functions, because the engine follows `$` across files only into function declarations, never into an object's method.
The one part that needs `$` for itself, reading plan limits, is a function the file exports and `index.ts` picks.

`tests/launches.test.tsx` compares every Codex and Agy launch (command line, folder, environment and input), the drawings, the pane and the tool text with values captured before the harnesses had files of their own.
Change `tests/golden/` only when a launch is meant to change.
