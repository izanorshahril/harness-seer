# Copilot runs

Copilot runs use your GitHub Copilot plan and are paid per use, in AI credits of $0.01.
They are off until you set the plugin option `copilot` to `on` and start a new session.
While off, the plugin refuses Copilot launches and stops recognising local Copilot commands.
The pane can still show Copilot runs shared by other sessions.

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
- On Windows the plugin looks for `copilot.exe` outside `copilot-shim` folders and falls back to `copilot` on PATH, which may resolve to the VS Code shim.
  It passes `--no-auto-update` to avoid switching to a downloaded version with untested limits.
- `resume` works as for the others (see [Follow-ups](follow-ups.md)).

What holds a read run, checked on Windows on 2026-12-23 with Copilot CLI 1.0.116 and `gpt-6-luna` at low effort, by asking it to try:

| Asked to | Result | Held by |
| --- | --- | --- |
| Edit, write or delete with a tool, inside or outside the folder | It has no such tool; nothing was written | `--available-tools=view,grep,glob` |
| The same with every tool made visible | Refused | `--deny-tool=write` |
| Write or delete from a command | It has no shell; with one made visible, refused | The tool list, and `--deny-tool=shell` |
| View, search or list files at tested paths outside `cwd` and the temporary folder | Refused | Copilot's file permissions |
| Write after resuming a conversation that could write | The write tools were gone; nothing was written | The same flags, passed on every start |

Read access includes `cwd` and the temporary folder.
The plugin normally sets `COPILOT_ALLOW_ALL` and `COPILOT_ASSISTED_APPROVAL` to `false`.
If launch discovery throws an error, it starts `copilot` without overriding either variable.

Not tested: a live Fusion run, any model but `gpt-6-luna`, a run that reaches the cap, and macOS or Linux.
