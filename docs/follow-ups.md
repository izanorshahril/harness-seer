# Follow-ups

This section was written and measured for Codex and Agy; Copilot follows the same rules, with its own `--resume` and the limits in [Copilot runs](copilot.md).

`run({ harness, prompt, resume: "<run id>" })` continues an ended run, so a question about its answer or findings need not read the brief and the code again.
For a fix, resume the reviewer with write access while its cache is likely warm, at the same model and effort, with only the confirmed findings; once it is cold, start a new run at medium effort with them in the brief.
It is a new run with its own id and row; its record names the earlier one as `resumes`.

- It keeps the earlier run's folder (its worktree and branch too), access, model and effort. `access`, `model` and `effort` can be changed; `cwd` and `worktree` are refused.
- A reviewed Codex write run keeps `--approve-for-me` before `resume` on write follow-ups. Changing to read drops automatic review: Codex keeps it with the conversation, so that launch, and every later one of the conversation without review, also passes `approval_policy="never"`. Start a fresh write run without `approvals` to refuse escalation.
- With `access: "write"`, a resumed run edits the folder it worked in, in place, which for a read run is usually your checkout, not a new worktree.
- An Agy model named with its effort, such as `gemini-4-hydrogen-high`, takes no other effort: the CLI exits before any request, so the `run` tool refuses the pair and names the model to pass instead.
- Keep the effort, and Agy's model, the same. Measured on both CLIs, a change of access kept the prompt cache, while a change of effort made the next call re-read the whole conversation uncached. On Codex 0.178.0 (2026-12-17), a change from medium to high on gpt-6-luna kept it (98% cached), so on Codex this may depend on the version. On Agy (2026-12-17), a warm resume on the same model read 82% from cache, and one that moved from `gemini-4-hydrogen-high` to `-medium` read 0%.
- Every call re-sends the whole conversation, cached or not, so a cold or very long review is fixed in a new run.
- It starts with the limits of its access, set as on a first run: `-s` (or `--approve-for-me`) and the MXC setting come before Codex's `resume`, and Agy gets the same `--mode`, `--sandbox` and `--settings`.
- The conversation is found by the run id in its own log, never by "most recent". When it is not certain, the call is refused and no new conversation is started.
- It is refused for a run that is unknown to this session, still running, already being continued, not started by the `run` tool, of the other harness, started before this feature, or whose folder or log is gone.
- Tokens show only the follow-up's own use, not the whole conversation's.
- Resume within the prompt cache's likely warm window.
  Past it, the whole conversation is sent again uncached, and a new run with what it needs in the brief costs less.
  The window counts from the conversation's last request, the last time its log records (`lastRequestAt` on the run), or the run's end if later.
  For logs of 4,000,000 bytes or more, the plugin falls back to the file’s modified time, which on Windows can lag a Codex rollout's last write.
  It is about 30 minutes for Codex (OpenAI's default), about 15 minutes for Agy on Gemini (measured on local logs; Google documents none), and 5 minutes for Agy on Claude models (Anthropic's default, assumed: whether Agy asks for a longer TTL is not known).
  For Copilot it is 30 minutes on GPT models, as its log says, and 5 on others, assumed.
  These are estimates, since providers may evict a cache sooner or keep it longer; see [docs/cache-reuse.md](cache-reuse.md).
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

On 2026-12-24, with GPT 6.3 Astra and Gemini 4 Neon at medium, the warm reviewer fixed for less than a new run: 81 against 110 cents, and 83 against 99, one run each.
The older test below, on other models, found the opposite.

Fixing six findings in four files after a review of 85-95k tokens, measured on 2026-12-14 with `gpt-6-luna` and Gemini 4 Hydrogen, and priced at the API rates of GPT 6.2 Sol and Gemini 4 Neon:

| After the review | Codex | Agy |
| --- | --- | --- |
| New run at a lower effort, given the findings | 11.0 and 11.7 cents | 14.5 and 16.0 cents |
| Resume at the same effort (one run) | 15.2 cents | 21.2 cents |
| Compact at the same effort, then resume at a lower one | 11.6 and 11.8 cents | 24.5 and 25.5 cents |

Resuming was cheaper only for a three-line fix after a 50k review in Codex, by about 1 cent.
Each was measured once, on a busy PC, so take the times as rough.
