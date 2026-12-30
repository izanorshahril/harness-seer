# Known issues

Each entry says when it was last seen and on which versions.
Add a date and version when you retest one, and remove it when it no longer happens.

## Agy: Rust builds fail with "linker `link.exe` not found"

| | |
| --- | --- |
| Status | Open, workaround found |
| Last checked | 2026-12-27, Windows 11 build 26300, Agy 1.6.4, MSVC 14.51.36231 (Build Tools 18) |
| Recorded | 2026-12-13 in commit `faba4e7` (checks of that commit used Agy 1.5.30; its error output was not saved) |

In a run's sandbox, `rustc` does not find the MSVC tools by itself, although the same crate builds outside it.

| Tried in the sandbox | Result |
| --- | --- |
| `cargo build --offline` | `error: linker \`link.exe\` not found` |
| Full `link.exe` path in `CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_LINKER` | `LNK1181: cannot open input file 'kernel32.lib'` |
| `vcvars64.bat` first, then `cargo build --offline` | Exit 0 |
| `cargo check --offline` on a crate with no dependencies | Exit 0 |

Workaround, with the folder of your Visual Studio edition:

```powershell
cmd /c '"C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\VC\Auxiliary\Build\vcvars64.bat" && cargo build --offline'
```

`vcvars64.bat` prints that `vswhere.exe` is not recognized; the build still succeeded.

The likely cause is that the automatic Visual Studio lookup `rustc` relies on does not work in the sandbox, so neither the linker nor the `LIB` paths are set.
This is inferred from the table and was not traced further.

Not tested: `cargo test`, a crate with dependencies or build scripts, and a read run.
`cargo check` also failed with exit 1 in two Agy fix runs on real projects on 2026-12-27; their cause was not examined.

Older logs on the same computer show `link.exe` not found from 2026-11-17 to 2026-12-27, and a second failure, `link.exe` exiting with `0xc0000142`, on 2026-12-07 and 2026-12-13.
The second one did not appear in the 2026-12-27 probe.

## Agy: a refused action ends the run

Recorded 2026-12-13 (commit `faba4e7`); not retested since.

An Agy action that would need approval is refused, and that ends its run with no answer. Keep its briefs in a folder it can read.

## Agy: PowerShell 7 in the user profile

Recorded 2026-12-13 (commit `918f7d7`); not retested since.

Agy's Windows sandbox cannot read your user profile, so with a `pwsh.exe` there (a portable one, or the Microsoft Store alias) every command it runs fails with `Failed to resolve full path of the current executable`. The `run` tool therefore starts Agy with the profile folders that hold a `pwsh.exe` taken off its `PATH`. Agy then uses a PowerShell 7 outside the profile, such as in Program Files, and otherwise Windows PowerShell 5.1. Other programs in those folders are unavailable to it too.

## Codex: PowerShell from the Microsoft Store

Recorded 2026-11-27 (commit `6de5f03`); not retested since.

On Windows, Codex's sandbox cannot start an app execution alias such as the Microsoft Store `pwsh.exe`, so every shell command it tries fails with `CreateProcessAsUserW` error 5. The `run` tool therefore starts Codex with the `Microsoft\WindowsApps` folders taken off its `PATH`. Codex then uses PowerShell 7 if a folder still on its `PATH` has `pwsh.exe`, and otherwise falls back to Windows PowerShell 5.1. Tools that exist only as such aliases are unavailable to it. A `codex exec` you start yourself from a shell still hits the error, unless you remove those folders from its `PATH` the same way.

## Limits

These are how the mod works rather than faults.

- A foreground script that reaches Codex through an imported helper is not recognised, because only the named script is read.
- A script is read only when a runner such as `python`, `uv`, `node`, `bun` or `pwsh` runs it, or when it is the command itself; `cat review.py` does not count.
- A heredoc fed to a program that only stores it (`cat > x <<EOF`) is not read for harness calls; one fed to a shell or interpreter is. A command substitution inside an unquoted heredoc is not looked at.
- Inside a quoted wrapper such as `pwsh -c "cd x; codex exec ..."`, only the first statement is checked, because a `;` inside quotes is treated as text.
- Runs are only seen in sessions where the mod is loaded. Programs started outside Claude Code do not appear.
- Other sessions' rows refresh every 10 seconds and are read-only. A session silent for 90 seconds is marked quiet. Other sessions are hidden after a day, but their small files stay.
- The history keeps every running run, plus the newest ended ones up to 80 runs in all; other sessions see every running run, plus ended ones up to 30 in all.
- The `run` tool spawns `codex`, `agy` and `copilot` without a shell, so on Windows each must resolve to an `.exe` on `PATH`; a `.cmd`-only install fails to start and shows as failed.
- A write run's worktree starts from the last commit: uncommitted and git-ignored files, such as a brief under `.agents/`, are not in it, so give briefs by absolute path. Codex cannot write `.git` from its sandbox, so it cannot commit, even in a worktree: the caller reviews and commits its changes. For a later round on the same work, start a new run with that worktree as `cwd` and `worktree: false`, since a new worktree would not have those uncommitted changes. A new worktree also lacks ignored dependencies and build output such as `node_modules` or `target`. Worktrees are kept after the run; remove one with `git worktree remove <path>` and `git branch -D harness/<run id>`.
- Each run's brief starts with a short launcher note on where it runs: the worktree, the main checkout's `AGENTS.md` or `CLAUDE.md` when the worktree lacks it, the Windows shell, what not to do (commit, leave Agy's sandbox), how to spend fewer model calls and less context (Codex gives long commands a long yield instead of polling every second; Agy searches first, reads line ranges and skips generated, minified, vendored and build-output files), to work to the brief's finish line (the result, what must not change, a check it may not edit, the evidence to print, and any time or plan-percent budget), for a `persistent` run to state the definition of done it assumes when the brief gives none, and to name builds or browser checks it could not start. The agent then does not spend turns finding out.
- A run's task is never inferred from its prompt. A harness run has the task its caller names, else `review` for read and `code` for write. A subagent's task comes from its type name: one with `review`, `audit`, `critic` or `verif` in it reviews, one with `explor`, `research`, `search` or `investigat` explores, and one with `implement`, `engineer`, `coder`, `coding`, `develop` or `build` codes. Other types, and every shell and terminal run, draw no prop.
- Progress is an estimate: nothing reports real progress, so the bar moves with elapsed time against the median length of this session's finished runs of that kind (or a default), reaching 90% at that length and never 100% until the run ends.
- No cost is estimated; only Copilot reports one.
  Tokens show for Codex, Agy and subagent runs, with the share served from cache, so heavy tasks stand out; shell tasks show none.
  A subagent's row shows the effort its latest request asked for, and none for a model that takes no effort.
  Codex runs read theirs (and the real model and effort) from their own session log in `~/.codex/sessions`, Agy runs from their conversation transcript in `~/.gemini/antigravity-cli/brain`.
  A run claims only a log that appeared after it started and began within 3 minutes of it.
  A run of the `run` tool must also find its own run id there, in the launcher note its brief starts with, so it never takes another's.
  Codex and Agy commands run from a shell or terminal have no such note: two started within moments of each other can swap usage, since neither CLI reports which log a launch wrote, and one that resumes a session (`codex exec resume`) writes to its old log, so its usage is not shown.
  Discovery skips Codex log files of 4,000,000 bytes or more, and the plugin skips checks in logs that size.
  For a known log, token updates continue only while the engine can read it.
- Bash and PowerShell titles use the description or, if blank, the command, shortened to 80 characters after whitespace is collapsed.
  The tracker stores no separate copy of the full command.
  Before display and sharing, the plugin masks recognised paths, file names, emails, bearer tokens and secret arguments in titles, summaries, models and efforts.
  Patterns can miss secrets, so command text can reach other sessions.
  A session rooted at a recognised home directory appears as `home`.
- Codex limits come from the newest log in `~/.codex/sessions/<today or yesterday>`, read every minute; Codex writes them only while it runs, so older figures say how old they are.
- Agy limits are asked of the agy CLI every 5 minutes with `agy --print /usage --output-format json`, which answers each model group's 5-hour and weekly windows without running a model turn or writing a conversation.
  Only the Gemini group's windows show, 5h then 7D in the same columns as Codex's; the Claude and GPT group is left out.
  Either line names a reset only for a window at least half used.
  The mod never reads the Antigravity login or calls Google itself: Antigravity's terms forbid using its login outside the official runtime, and allow the unmodified CLI in headless mode. If agy is missing, signed out or fails, the line says so.
- A task stop or end delivered into a running turn is read from the engine's notification attachment; TaskStop ends its run directly; if an end is still missed, **Mark ended** closes the row by hand (it does not stop the process).
