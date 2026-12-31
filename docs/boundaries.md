# What a run can touch

These hold only for runs the `run` tool starts, as arguments of that one launch.
The CLIs' saved settings are never changed, so the desktop apps, a terminal, or a `codex` or `agy` command typed in a shell keep whatever access you gave them.

By default, a new write run starts from `HEAD` in a worktree under `~/.claude/harness-seer/worktrees/` on branch `harness/<run id>`.
The start result and end notice name both.
With `worktree: false`, outside a repository or if Git discovery fails or times out, the run edits `cwd` in place.
If Git finds the repository but cannot create the worktree, the tool refuses the run.

| | Codex | Agy |
| --- | --- | --- |
| Set by | `-s read-only` or `workspace-write` (a reviewed write run: `--approve-for-me`, which sets `workspace-write` itself), and on Windows `windows.sandbox="mxc"` | `--sandbox` and a `--settings` object for the session |
| Writes and deletes | Read runs: none. Write runs: the working folder and temp folders | Read runs: not the working folder. Write runs: the working folder and temp folders |
| Reads | The whole disk | The working folder, temp folders, the repository's main checkout, and its skills and plugins in `~/.agents/skills`, `~/.gemini/skills`, `~/.gemini/config/skills` and `~/.gemini/config/plugins`; its sandboxed commands may also read other folders outside your user profile, but do not count on it: on Agy 1.6.6 one could not see a project on another drive |
| Commands outside the sandbox | Refused by default. On write runs, `approvals: "review"` lets Codex approve commands outside the sandbox without asking you. Approved commands can write beyond the worktree and use the network. | Refused, including ones your saved Agy grants allow |
| Network in sandboxed commands | Off; its web search works | Off; its web search works, but it has no tool to open a given page |

On Windows, a write run can look at a page without leaving its sandbox, and its launcher note says how.
Chromium's own sandbox cannot start inside the CLI's, so the browser runs with `--no-sandbox` and only the CLI's sandbox holds it; the note limits it to the project's own files or localhost.
It needs Playwright's headless Chromium (`chromium_headless_shell`) already in `%LOCALAPPDATA%\ms-playwright`: in both sandboxes the installed Edge ends about a second after it starts, and Chrome opens no DevTools port.
A read run cannot start a browser, so give a visual review write access.

If that is not enough, let Codex ask to leave its sandbox: `run({ harness: "codex", access: "write", approvals: "review", prompt: "Check the layout at desktop and mobile widths and fix any overflow." })`.
This passes `--approve-for-me` in place of `-s`, since Codex refuses the two together and the flag sets the `workspace-write` sandbox itself, and tells the worker it may request escalation for a local headless browser on project files or localhost, inspect screenshots with `view_image` and fix what it sees.
Codex's reviewer decides each request and may approve other commands too.
Read runs and Agy reject the option.

- The MXC sandbox needs a Windows 11 build that has it. It is named outright because the older fallback let a read-only run delete files in the home folder; on a PC without it, Codex's commands fail instead of running less protected.
- `effort` takes `low` to `xhigh`, plus `max` and `ultra` for Codex models that list them. Codex quietly runs another level when the model lacks the one asked for (`gpt-6-luna` ran `ultra` as `medium`), so the row shows the level from its log; Agy refuses the run.
- Codex passes `persistent` through as `-c model_reasoning_effort="persistent"` without checking the model.
  This mode is intended for `gpt-6.3-astra` and can keep a task running for up to a day.
  This CLI option is undocumented and has not been tried in a live run.
  The tool refuses `persistent` for Agy and Copilot.
  The Codex usage line skips logs of 4,000,000 bytes or more.

Platform problems and their workarounds are in [Known issues](known-issues.md).
