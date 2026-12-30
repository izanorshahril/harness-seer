# Development

```bash
claude plugin validate .
claude plugin test .
```

The automated tests use stubbed engine responses.
To check a live session before installing for all sessions, follow these steps.

1. From the parent of the clone, run `claude --plugin-dir ./harness-seer`.
2. Ask for a background shell task, a subagent and a Codex review through `mcp__harness-seer__run`.
3. Open `/runs` and check that all three appear, animate if motion is enabled and end in the right state.
   Check especially that the background task leaves `running`.
4. Check for a session file under `~/.claude/harness-seer/sessions/`.
   Open another session with the same plugin and find the runs under **All sessions**.

All motion is CSS, so the system's reduced-motion setting stops it.
Only running characters move, and only the newest four of them; the rest hold still.
A run's character dims once it ends, and its state badge stays at full strength.
Text in the band uses Outfit, embedded as a subset under the SIL Open Font License ([assets/OFL.txt](../assets/OFL.txt)).
`hooks/art.ts` draws every character, and `assets/capture.ts` rebuilds the preview and the icon with Bun and headless Edge.

## Adding a harness

Everything true of one harness only is in its own file in `hooks/harness/`: how it starts and resumes, its read and write limits, launcher notes, settings, abilities, run log, prompt cache window, plan limits, how it is recognised in a shell command, what its log says it did (for the checks), and its character.
`hooks/harness/types.ts` lists those parts; the shared code asks the entry and names no harness.
To add one, write its file, add it to `hooks/harness/index.ts` and add its id to `types/index.d.ts`.

An entry is data and pure functions, because the engine follows `$` across files only into function declarations, never into an object's method.
The one part that needs `$` for itself, reading plan limits, is a function the file exports and `index.ts` picks.

`tests/launches.test.tsx` compares every Codex and Agy launch (command line, folder, environment and input), the drawings, the pane and the tool text with values captured before the harnesses had files of their own.
Change `tests/golden/` only when a launch is meant to change.
