# How runs are shown and reported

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

- A log over 4 MB is not read whole, so a run's checks are unknown past that size. Codex's token total and plan limits are then read from the log's end. A `+` after a token count means the count stopped there: an Agy run, or a conversation shared by several runs.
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

## Sharing between sessions

Each session writes a small JSON file to `~/.claude/harness-seer/sessions/`, holding titles, states, models and summaries of up to 200 characters.
Only a subagent's type and a background task's notice are shared as summaries; summaries drawn from output are left out, so output and its excerpts stay in the session that ran it.
Titles of shell runs can hold command text, so treat that folder as private.
Files that do not parse as a session are skipped, and a run with an unknown kind or state is dropped.
