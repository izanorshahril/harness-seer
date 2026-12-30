# Prompt cache reuse for Codex and Agy follow-ups

Researched 2026-12-17.
Goal: track runs well enough that a follow-up reuses its prompt cache instead of paying to send the whole context again.
Items 1 and 2 are built (see the README's Follow-ups section); the rest wait for the owner.

## Proposal

| # | Change | What it saves | Size | Risk |
|---|---|---|---|---|
| 1 | Record `lastRequestAt` on each run: the last time its log records, falling back to the log's mtime at 4,000,000 bytes or more. Built that way because on this machine Codex rollout mtimes lagged their last line by 75 s to 32 min in 12 recent logs, while Agy transcripts' mtimes sat 3 to 146 s after their last step. | Nothing on its own, but items 2 and 3 build on it | S | Low |
| 2 | Show a cache-warm estimate and resume-or-fresh advice in the finish note, the `result` tool and the `run` result when `resume` is passed. The window depends on harness and model: Codex 30 min (documented), Agy Gemini about 15 min (rough: 17 local gaps from 8 to 60 min, model mostly unlogged), Claude in Agy 5 min (UNVERIFIED). On a cold resume, say that the whole conversation will be sent again uncached. "Warm" means only that a resume is not a full re-send at API prices, not that it costs less plan quota than a fresh run. | Avoids cold resumes, which send 100K to 250K tokens again at full price (on Gemini 4 from 2027-01-12, at 1.25x for the cache write) | M | Medium: the estimates are best effort, since providers evict caches early or keep them longer |
| 3 | Only if item 4, or the Codex trial, shows the plan limits give cached reads the discount: reword the `run` description to "resume within the window to fix its findings; after it, start a fresh run". This undoes commit 58c8085 ("fix in a new run, not by resuming"). | Lets a warm review go on to the fix, rather than a fresh run rebuilding the context | S | High until measured: a resumed fix carries the whole review on every call, so if the plan counts cached reads near full price it costs more. On 2026-12-16 a Codex quota burned through on cached re-sends, and antigravity-cli#1072 says Agy quota tracks re-sent context. For Agy, going from review to fix also changes the mode from plan to accept-edits, which may break the cached prefix. |
| 4 | For Agy only, take a `/usage` reading when a run starts and when it ends, and append it to a readings file in harness-seer's shared folder. sessionlore's `quota add` is planned (Phase 3) but not built yet, so it needs that command, or an import of the file, to use the readings. Skip Codex: sessionlore already reads every Codex `rate_limits` reading from the logs and credits the rise to each run. | Measures how cached tokens count against the Gemini 5-hour and weekly limits, instead of guessing | M | Medium: an extra agy call per run (no model turn), and the percent is coarse; it rises in steps, and parallel runs share it |
| 5 | Not proposed: keep-alive pings | - | - | Google says keep-alive requests do not guarantee a prefix stays cached, and each ping costs quota |
| 6 | Later: a 12h TTL for Codex | Fewer cold resumes on review-then-fix cycles that run past 30 minutes | S once Codex exposes it | Blocked upstream (openai/codex#35300) |

## Facts

### Codex (from a Codex cache note of 2026-12-17)

- Astra and Sol: the cache lives at least 30 minutes by default, and every read renews it. Reads cost 0.05x and writes 1.25x (2.5x for the 12h TTL). [OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)
- Codex sends `prompt_cache_key` set to the session UUID, so `codex exec resume` can hit the cache and a fresh run cannot. It sends no TTL, and `codex exec` has no flag to set one. [openai/codex#35300](https://github.com/openai/codex/issues/35300)
- Unknown: whether the ChatGPT plan limits give cached reads the API discount.

### Agy: Gemini 4 (Neon, Carbon, Hydrogen)

These are the public Gemini API's docs. The Antigravity backend may behave differently: the 15-minute cliff measured below is much shorter than the documented "up to 24 hours".


- Implicit caching only: "All Gemini 4 models support implicit caching only", and explicit caching is "Not supported on Gemini 4 models". There is no cache key, session id or TTL parameter. [Gemini caching](https://aistudio.google.com/docs/caching), [explicit caching](https://aistudio.google.com/docs/caching?generate-content=true)
- The minimum prefix is 4,096 tokens. Entries are kept best effort for up to 24 hours in RAM, and evicted prefixes may be kept on SSD for up to 12 hours. Google offers no guaranteed retention, advises sending requests that share a prefix close together, and notes that changing `thinking_level` invalidates the whole cache. [Gemini caching](https://aistudio.google.com/docs/caching)
- Standard tier prices per 1M tokens (input / cached read): Neon $3.00 / $0.15, Carbon $4.00 / $0.20, Hydrogen $1.50 / $0.075. Writes carry no surcharge today. From 2027-01-12, writes cost 1.25x and a 5-minute minimum TTL applies. [Gemini pricing](https://aistudio.google.com/docs/pricing), [Gemini caching](https://aistudio.google.com/docs/caching)
- Plan limits: Google publishes no rule for how cached tokens count. The reports below are users' measurements, not checked here:
  - Gemini weekly quota is only about 1.4 to 1.6 times the 5-hour quota on 1.5.20+ at 82 to 94% cache hit rates. [google-antigravity/antigravity-cli#2086](https://github.com/google-antigravity/antigravity-cli/issues/2086)
  - Quota drain tracks re-sent context. In one user's logs, cold full-context resends were 1.3% of calls but 31% of uncached input, three of them on the first call after `agy -c`. [google-antigravity/antigravity-cli#1072](https://github.com/google-antigravity/antigravity-cli/issues/1072)
- UNVERIFIED: the brief cites Theo's tier-list video as blaming Google's cache TTL. The write-ups found of that video fault Gemini for token use and price, and none mentions the cache TTL.

### Agy: Claude models

- UNVERIFIED (from memory; the page was not opened this time): Anthropic's default cache lives 5 minutes and can be set to 1 hour. Writes cost 1.25x (2x for 1h) and reads 0.1x. [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- UNVERIFIED: which TTL Agy asks for. In local logs, Claude Opus 5.5 calls in Agy read 78 to 91% from cache, but there are too few idle gaps to measure a window.

### Agy CLI behaviour

- `agy --conversation <id>` resumes a conversation by id, and `agy -c` resumes the most recent one. harness-seer's `resume` passes `--conversation` with the brain folder's UUID (`hooks/register.tsx`, `argvFor`).
- `agy --print /usage --output-format json` returns `remaining_fraction` for each model group's 5-hour and weekly window, with no token or cache breakdown. Run it from PowerShell: Git Bash rewrites `/usage` into a path, and agy then spends a model turn on it.

### Local measurement (this machine, 423 Agy transcripts, 2026-09-27 to 2026-12-17)

A call counts as warm when at least 10% of its input is a cache read.
Most transcripts log no model name, so the gaps from 8 to 60 minutes (17 in all) cannot be split by model.
These are counts, not a controlled test, and the buckets from 10 minutes up are small.

| Idle gap before a call | Calls | Median cache-read share | Cold calls |
|---|---|---|---|
| under 5 min | 6,915 | 97% | 2% |
| 5 to 10 min | 33 | 98% | 3% |
| 10 to 16 min | 4 | 97% | 25% |
| 16 to 30 min | 7 | 0% | 100% |
| 30 to 60 min | 3 | 95% | 33% |
| over 1 h | 15 | 0% | 93% |

- On resumed conversations, gaps of 5, 7, 10, 13 and 15 minutes stayed warm, gaps of 17, 19, 23 and 25 minutes went cold, and one 50-minute gap stayed warm.
- A fresh Agy run's first call reads from cache in 2% of 400 runs (median context 14K tokens). Only resuming the same conversation reuses the cache, not the shared system prompt.
- Overall cache-read share is 92 to 97% on Neon and Hydrogen at high or xhigh effort, and 59 to 77% on Hydrogen at low or medium.

## What harness-seer records today

- Per run: `startedAt`, `endedAt`, `logId`, `tokens`, `cached`, `model` and `effort`, all from the run's own log, plus `resumes` on a follow-up. `elapsed` is computed from these.
- Since items 1 and 2: `lastRequestAt` and a cache-warm estimate. Still missing: usage percent when a run starts or ends.
- Plan quota is read only for the pane: Codex `rate_limits` from the newest session log, and Agy `/usage` every 5 minutes.

## sessionlore overlap

- sessionlore indexes every Codex quota reading and credits each rise in a window to the run that reported it, with parallel runs counted once. It also indexes per-call cache reads and writes, context per call and waste detectors for all three harnesses. (sessionlore `docs/AUDIT.md`; its `quota add` for supplied readings is planned in Phase 3, not built)
- Agy quota is missing from its logs, so sessionlore will need supplied readings, and it never runs harness CLIs itself.
- So harness-seer keeps to live, per-run advice (items 1 to 3) and supplies the Agy readings sessionlore cannot take (item 4). Measuring after the fact stays in sessionlore.
