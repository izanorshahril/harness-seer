// Captured from fe002a4, before each harness had a file of its own. Do not edit to make a change pass.
export const LAUNCHES = {
  "windows": {
    "codex read": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "-"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex read, resumed": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "resume",
        "01a26f86-6205-7f22-824e-000000000001",
        "-"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex write": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "-s",
        "workspace-write",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "-m",
        "m1",
        "-c",
        "model_reasoning_effort=\"low\"",
        "-"
      ],
      "cwd": "C:/Users/u/.claude/harness-seer/worktrees/app-codex-ID/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. You are in a new git worktree, C:/Users/u/.claude/harness-seer/worktrees/app-codex-ID, on branch harness/codex-ID, made from the caller's HEAD. Uncommitted and git-ignored files of the caller's checkout are not here: read any brief by the absolute path you were given. This project's instructions are not in your folder: read D:/r/app/AGENTS.md first. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. View its screenshots with view_image and fix what you see, and close the browser after. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex write, resumed": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "-s",
        "workspace-write",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "-m",
        "m1",
        "-c",
        "model_reasoning_effort=\"high\"",
        "resume",
        "01a26f86-6205-7f22-824e-000000000003",
        "-"
      ],
      "cwd": "C:/Users/u/.claude/harness-seer/worktrees/app-codex-ID/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, the git worktree C:/Users/u/.claude/harness-seer/worktrees/app-codex-ID on branch harness/codex-ID, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. View its screenshots with view_image and fix what you see, and close the browser after. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex read to write": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "-m",
        "m1",
        "-"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex read to write, resumed": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "-s",
        "workspace-write",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "-m",
        "m1",
        "resume",
        "01a26f86-6205-7f22-824e-000000000005",
        "-"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, but you may now edit files in it, which you could not before. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. View its screenshots with view_image and fix what you see, and close the browser after. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex write to read, in place": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "-s",
        "workspace-write",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "-"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. View its screenshots with view_image and fix what you see, and close the browser after. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex write to read, in place, resumed": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "-m",
        "m2",
        "resume",
        "01a26f86-6205-7f22-824e-000000000007",
        "-"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, but you may no longer edit files. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex reviewed write": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "--approve-for-me",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "-"
      ],
      "cwd": "C:/Users/u/.claude/harness-seer/worktrees/app-codex-ID/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. You are in a new git worktree, C:/Users/u/.claude/harness-seer/worktrees/app-codex-ID, on branch harness/codex-ID, made from the caller's HEAD. Uncommitted and git-ignored files of the caller's checkout are not here: read any brief by the absolute path you were given. This project's instructions are not in your folder: read D:/r/app/AGENTS.md first. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. View its screenshots with view_image and fix what you see, and close the browser after. You may request escalation through Codex automatic review to start a local headless browser on the project's own files or localhost. View its screenshots with view_image and fix what you see. If refused, report the command for the caller. Do not retry other blocked builds or apps.\n\nDo the \"thing\"\nover two lines"
    },
    "codex reviewed write, resumed": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "--approve-for-me",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "resume",
        "01a26f86-6205-7f22-824e-000000000009",
        "-"
      ],
      "cwd": "C:/Users/u/.claude/harness-seer/worktrees/app-codex-ID/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, the git worktree C:/Users/u/.claude/harness-seer/worktrees/app-codex-ID on branch harness/codex-ID, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. View its screenshots with view_image and fix what you see, and close the browser after. You may request escalation through Codex automatic review to start a local headless browser on the project's own files or localhost. View its screenshots with view_image and fix what you see. If refused, report the command for the caller. Do not retry other blocked builds or apps.\n\nDo the \"thing\"\nover two lines"
    },
    "codex persistent": {
      "argv": [
        "C:\\bin\\codex.exe",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-c",
        "windows.sandbox=\"mxc\"",
        "-m",
        "gpt-6.3-astra",
        "-c",
        "model_reasoning_effort=\"persistent\"",
        "-"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Users\\u\\pwsh;C:\\Program Files\\PowerShell\\7"
      },
      "input": "Launcher note: this is run codex-ID. Your shell is PowerShell 7 (pwsh). Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. A persistent run needs an explicit definition of done and a way to verify it: if this brief lacks either, state the one you assume at the start. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "agy read": {
      "argv": [
        "C:\\bin\\agy.exe",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(D:/r/app)\",\"read_file(C:/Users/u/.agents/skills)\",\"read_file(C:/Users/u/.gemini/skills)\",\"read_file(C:/Users/u/.gemini/config/skills)\",\"read_file(C:/Users/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--print",
        "Launcher note: this is run agy-ID. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, D:/r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Program Files\\PowerShell\\7"
      }
    },
    "agy read, resumed": {
      "argv": [
        "C:\\bin\\agy.exe",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(D:/r/app)\",\"read_file(C:/Users/u/.agents/skills)\",\"read_file(C:/Users/u/.gemini/skills)\",\"read_file(C:/Users/u/.gemini/config/skills)\",\"read_file(C:/Users/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--conversation",
        "01a26f86-6205-7f22-824e-000000000012",
        "--print",
        "Launcher note: this is run agy-ID. It continues your run agy-ID in the same folder, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, D:/r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Program Files\\PowerShell\\7"
      }
    },
    "agy write": {
      "argv": [
        "C:\\bin\\agy.exe",
        "--mode",
        "accept-edits",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(D:/r/app)\",\"read_file(C:/Users/u/.agents/skills)\",\"read_file(C:/Users/u/.gemini/skills)\",\"read_file(C:/Users/u/.gemini/config/skills)\",\"read_file(C:/Users/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m1",
        "--effort",
        "low",
        "--print",
        "Launcher note: this is run agy-ID. You are in a new git worktree, C:/Users/u/.claude/harness-seer/worktrees/app-agy-ID, on branch harness/agy-ID, made from the caller's HEAD. Uncommitted and git-ignored files of the caller's checkout are not here: read any brief by the absolute path you were given. This project's instructions are not in your folder: read D:/r/app/AGENTS.md first. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, D:/r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Do not commit: leave your changes in the working tree for the caller. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. Open its screenshots with your file reader and fix what you see, and close the browser after. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "C:/Users/u/.claude/harness-seer/worktrees/app-agy-ID/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Program Files\\PowerShell\\7"
      }
    },
    "agy write, resumed": {
      "argv": [
        "C:\\bin\\agy.exe",
        "--mode",
        "accept-edits",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(D:/r/app)\",\"read_file(C:/Users/u/.agents/skills)\",\"read_file(C:/Users/u/.gemini/skills)\",\"read_file(C:/Users/u/.gemini/config/skills)\",\"read_file(C:/Users/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m1",
        "--effort",
        "high",
        "--conversation",
        "01a26f86-6205-7f22-824e-000000000014",
        "--print",
        "Launcher note: this is run agy-ID. It continues your run agy-ID in the same folder, the git worktree C:/Users/u/.claude/harness-seer/worktrees/app-agy-ID on branch harness/agy-ID, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, D:/r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Do not commit: leave your changes in the working tree for the caller. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. Open its screenshots with your file reader and fix what you see, and close the browser after. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "C:/Users/u/.claude/harness-seer/worktrees/app-agy-ID/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Program Files\\PowerShell\\7"
      }
    },
    "agy read to write": {
      "argv": [
        "C:\\bin\\agy.exe",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(D:/r/app)\",\"read_file(C:/Users/u/.agents/skills)\",\"read_file(C:/Users/u/.gemini/skills)\",\"read_file(C:/Users/u/.gemini/config/skills)\",\"read_file(C:/Users/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m1",
        "--print",
        "Launcher note: this is run agy-ID. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, D:/r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Program Files\\PowerShell\\7"
      }
    },
    "agy read to write, resumed": {
      "argv": [
        "C:\\bin\\agy.exe",
        "--mode",
        "accept-edits",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(D:/r/app)\",\"read_file(C:/Users/u/.agents/skills)\",\"read_file(C:/Users/u/.gemini/skills)\",\"read_file(C:/Users/u/.gemini/config/skills)\",\"read_file(C:/Users/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m1",
        "--conversation",
        "01a26f86-6205-7f22-824e-000000000016",
        "--print",
        "Launcher note: this is run agy-ID. It continues your run agy-ID in the same folder, but you may now edit files in it, which you could not before. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, D:/r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Do not commit: leave your changes in the working tree for the caller. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. Open its screenshots with your file reader and fix what you see, and close the browser after. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Program Files\\PowerShell\\7"
      }
    },
    "agy write to read, in place": {
      "argv": [
        "C:\\bin\\agy.exe",
        "--mode",
        "accept-edits",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(D:/r/app)\",\"read_file(C:/Users/u/.agents/skills)\",\"read_file(C:/Users/u/.gemini/skills)\",\"read_file(C:/Users/u/.gemini/config/skills)\",\"read_file(C:/Users/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--print",
        "Launcher note: this is run agy-ID. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, D:/r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Do not commit: leave your changes in the working tree for the caller. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. To see a page you made, run Playwright's headless Chromium inside your sandbox (installed Edge and Chrome fail there): $env:LOCALAPPDATA\\ms-playwright\\chromium_headless_shell-*\\chrome-headless-shell-win64\\chrome-headless-shell.exe with --headless=new --no-sandbox --disable-gpu, a fresh --user-data-dir in the temp folder and, to drive it over DevTools, --remote-debugging-port=0. Use --no-sandbox only inside your sandbox and only for this project's own files or localhost. If a project script starts another browser or leaves out that flag, run a copy that changes it. Open its screenshots with your file reader and fix what you see, and close the browser after. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Program Files\\PowerShell\\7"
      }
    },
    "agy write to read, in place, resumed": {
      "argv": [
        "C:\\bin\\agy.exe",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(D:/r/app)\",\"read_file(C:/Users/u/.agents/skills)\",\"read_file(C:/Users/u/.gemini/skills)\",\"read_file(C:/Users/u/.gemini/config/skills)\",\"read_file(C:/Users/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m2",
        "--conversation",
        "01a26f86-6205-7f22-824e-000000000018",
        "--print",
        "Launcher note: this is run agy-ID. It continues your run agy-ID in the same folder, but you may no longer edit files. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, D:/r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Program Files\\PowerShell\\7"
      }
    },
    "agy model with its effort": {
      "argv": [
        "C:\\bin\\agy.exe",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(D:/r/app)\",\"read_file(C:/Users/u/.agents/skills)\",\"read_file(C:/Users/u/.gemini/skills)\",\"read_file(C:/Users/u/.gemini/config/skills)\",\"read_file(C:/Users/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "gemini-4-hydrogen-high",
        "--print",
        "Launcher note: this is run agy-ID. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, D:/r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "D:/r/app/sub",
      "env": {
        "PATH": "C:\\bin;C:\\Program Files\\PowerShell\\7",
        "Path": "C:\\bin;C:\\Program Files\\PowerShell\\7"
      }
    }
  },
  "unix": {
    "codex read": {
      "argv": [
        "codex",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-"
      ],
      "cwd": "/r/app/sub",
      "input": "Launcher note: this is run codex-ID. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex read, resumed": {
      "argv": [
        "codex",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "resume",
        "01a26f86-6205-7f22-824e-000000000001",
        "-"
      ],
      "cwd": "/r/app/sub",
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex write": {
      "argv": [
        "codex",
        "exec",
        "-s",
        "workspace-write",
        "--skip-git-repo-check",
        "-m",
        "m1",
        "-c",
        "model_reasoning_effort=\"low\"",
        "-"
      ],
      "cwd": "/home/u/.claude/harness-seer/worktrees/app-codex-ID/sub",
      "input": "Launcher note: this is run codex-ID. You are in a new git worktree, /home/u/.claude/harness-seer/worktrees/app-codex-ID, on branch harness/codex-ID, made from the caller's HEAD. Uncommitted and git-ignored files of the caller's checkout are not here: read any brief by the absolute path you were given. This project's instructions are not in your folder: read /r/app/AGENTS.md first. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex write, resumed": {
      "argv": [
        "codex",
        "exec",
        "-s",
        "workspace-write",
        "--skip-git-repo-check",
        "-m",
        "m1",
        "-c",
        "model_reasoning_effort=\"high\"",
        "resume",
        "01a26f86-6205-7f22-824e-000000000003",
        "-"
      ],
      "cwd": "/home/u/.claude/harness-seer/worktrees/app-codex-ID/sub",
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, the git worktree /home/u/.claude/harness-seer/worktrees/app-codex-ID on branch harness/codex-ID, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex read to write": {
      "argv": [
        "codex",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-m",
        "m1",
        "-"
      ],
      "cwd": "/r/app/sub",
      "input": "Launcher note: this is run codex-ID. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex read to write, resumed": {
      "argv": [
        "codex",
        "exec",
        "-s",
        "workspace-write",
        "--skip-git-repo-check",
        "-m",
        "m1",
        "resume",
        "01a26f86-6205-7f22-824e-000000000005",
        "-"
      ],
      "cwd": "/r/app/sub",
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, but you may now edit files in it, which you could not before. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex write to read, in place": {
      "argv": [
        "codex",
        "exec",
        "-s",
        "workspace-write",
        "--skip-git-repo-check",
        "-"
      ],
      "cwd": "/r/app/sub",
      "input": "Launcher note: this is run codex-ID. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex write to read, in place, resumed": {
      "argv": [
        "codex",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-m",
        "m2",
        "resume",
        "01a26f86-6205-7f22-824e-000000000007",
        "-"
      ],
      "cwd": "/r/app/sub",
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, but you may no longer edit files. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "codex reviewed write": {
      "argv": [
        "codex",
        "exec",
        "--approve-for-me",
        "--skip-git-repo-check",
        "-"
      ],
      "cwd": "/home/u/.claude/harness-seer/worktrees/app-codex-ID/sub",
      "input": "Launcher note: this is run codex-ID. You are in a new git worktree, /home/u/.claude/harness-seer/worktrees/app-codex-ID, on branch harness/codex-ID, made from the caller's HEAD. Uncommitted and git-ignored files of the caller's checkout are not here: read any brief by the absolute path you were given. This project's instructions are not in your folder: read /r/app/AGENTS.md first. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. You may request escalation through Codex automatic review to start a local headless browser on the project's own files or localhost. View its screenshots with view_image and fix what you see. If refused, report the command for the caller. Do not retry other blocked builds or apps.\n\nDo the \"thing\"\nover two lines"
    },
    "codex reviewed write, resumed": {
      "argv": [
        "codex",
        "exec",
        "--approve-for-me",
        "--skip-git-repo-check",
        "resume",
        "01a26f86-6205-7f22-824e-000000000009",
        "-"
      ],
      "cwd": "/home/u/.claude/harness-seer/worktrees/app-codex-ID/sub",
      "input": "Launcher note: this is run codex-ID. It continues your run codex-ID in the same folder, the git worktree /home/u/.claude/harness-seer/worktrees/app-codex-ID on branch harness/codex-ID, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Git metadata is read-only in your sandbox, so do not run git add or git commit: leave your changes in the working tree for the caller to commit. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. You may request escalation through Codex automatic review to start a local headless browser on the project's own files or localhost. View its screenshots with view_image and fix what you see. If refused, report the command for the caller. Do not retry other blocked builds or apps.\n\nDo the \"thing\"\nover two lines"
    },
    "codex persistent": {
      "argv": [
        "codex",
        "exec",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-m",
        "gpt-6.3-astra",
        "-c",
        "model_reasoning_effort=\"persistent\"",
        "-"
      ],
      "cwd": "/r/app/sub",
      "input": "Launcher note: this is run codex-ID. Run builds, tests and any command that takes more than a few seconds in one exec cell whose own yield_time_ms is 180000: start the command there with yield_time_ms 30000, and while its result still has a session id, wait in that same cell with an empty write_stdin of 180000. Every yield ends as soon as the command does, so a long one costs nothing, while each extra wait call re-reads this whole conversation. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. A persistent run needs an explicit definition of done and a way to verify it: if this brief lacks either, state the one you assume at the start. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
    },
    "agy read": {
      "argv": [
        "agy",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(/r/app)\",\"read_file(/home/u/.agents/skills)\",\"read_file(/home/u/.gemini/skills)\",\"read_file(/home/u/.gemini/config/skills)\",\"read_file(/home/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--print",
        "Launcher note: this is run agy-ID. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, /r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "/r/app/sub"
    },
    "agy read, resumed": {
      "argv": [
        "agy",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(/r/app)\",\"read_file(/home/u/.agents/skills)\",\"read_file(/home/u/.gemini/skills)\",\"read_file(/home/u/.gemini/config/skills)\",\"read_file(/home/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--conversation",
        "01a26f86-6205-7f22-824e-000000000012",
        "--print",
        "Launcher note: this is run agy-ID. It continues your run agy-ID in the same folder, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, /r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "/r/app/sub"
    },
    "agy write": {
      "argv": [
        "agy",
        "--mode",
        "accept-edits",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(/r/app)\",\"read_file(/home/u/.agents/skills)\",\"read_file(/home/u/.gemini/skills)\",\"read_file(/home/u/.gemini/config/skills)\",\"read_file(/home/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m1",
        "--effort",
        "low",
        "--print",
        "Launcher note: this is run agy-ID. You are in a new git worktree, /home/u/.claude/harness-seer/worktrees/app-agy-ID, on branch harness/agy-ID, made from the caller's HEAD. Uncommitted and git-ignored files of the caller's checkout are not here: read any brief by the absolute path you were given. This project's instructions are not in your folder: read /r/app/AGENTS.md first. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, /r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Do not commit: leave your changes in the working tree for the caller. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "/home/u/.claude/harness-seer/worktrees/app-agy-ID/sub"
    },
    "agy write, resumed": {
      "argv": [
        "agy",
        "--mode",
        "accept-edits",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(/r/app)\",\"read_file(/home/u/.agents/skills)\",\"read_file(/home/u/.gemini/skills)\",\"read_file(/home/u/.gemini/config/skills)\",\"read_file(/home/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m1",
        "--effort",
        "high",
        "--conversation",
        "01a26f86-6205-7f22-824e-000000000014",
        "--print",
        "Launcher note: this is run agy-ID. It continues your run agy-ID in the same folder, the git worktree /home/u/.claude/harness-seer/worktrees/app-agy-ID on branch harness/agy-ID, with the same limits. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, /r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Do not commit: leave your changes in the working tree for the caller. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "/home/u/.claude/harness-seer/worktrees/app-agy-ID/sub"
    },
    "agy read to write": {
      "argv": [
        "agy",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(/r/app)\",\"read_file(/home/u/.agents/skills)\",\"read_file(/home/u/.gemini/skills)\",\"read_file(/home/u/.gemini/config/skills)\",\"read_file(/home/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m1",
        "--print",
        "Launcher note: this is run agy-ID. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, /r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "/r/app/sub"
    },
    "agy read to write, resumed": {
      "argv": [
        "agy",
        "--mode",
        "accept-edits",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(/r/app)\",\"read_file(/home/u/.agents/skills)\",\"read_file(/home/u/.gemini/skills)\",\"read_file(/home/u/.gemini/config/skills)\",\"read_file(/home/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m1",
        "--conversation",
        "01a26f86-6205-7f22-824e-000000000016",
        "--print",
        "Launcher note: this is run agy-ID. It continues your run agy-ID in the same folder, but you may now edit files in it, which you could not before. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, /r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Do not commit: leave your changes in the working tree for the caller. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "/r/app/sub"
    },
    "agy write to read, in place": {
      "argv": [
        "agy",
        "--mode",
        "accept-edits",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(/r/app)\",\"read_file(/home/u/.agents/skills)\",\"read_file(/home/u/.gemini/skills)\",\"read_file(/home/u/.gemini/config/skills)\",\"read_file(/home/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--print",
        "Launcher note: this is run agy-ID. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, /r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Do not commit: leave your changes in the working tree for the caller. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "/r/app/sub"
    },
    "agy write to read, in place, resumed": {
      "argv": [
        "agy",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(/r/app)\",\"read_file(/home/u/.agents/skills)\",\"read_file(/home/u/.gemini/skills)\",\"read_file(/home/u/.gemini/config/skills)\",\"read_file(/home/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "m2",
        "--conversation",
        "01a26f86-6205-7f22-824e-000000000018",
        "--print",
        "Launcher note: this is run agy-ID. It continues your run agy-ID in the same folder, but you may no longer edit files. What you read and did there still counts, so do not start over; only read a file again before you edit it, since it may have changed. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, /r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "/r/app/sub"
    },
    "agy model with its effort": {
      "argv": [
        "agy",
        "--mode",
        "plan",
        "--sandbox",
        "--settings",
        "{\"agentMode\":\"\",\"enableTerminalSandbox\":true,\"toolPermission\":\"proceed-in-sandbox\",\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[\"read_file(/r/app)\",\"read_file(/home/u/.agents/skills)\",\"read_file(/home/u/.gemini/skills)\",\"read_file(/home/u/.gemini/config/skills)\",\"read_file(/home/u/.gemini/config/plugins)\"]}}",
        "--output-format",
        "text",
        "--model",
        "gemini-4-hydrogen-high",
        "--print",
        "Launcher note: this is run agy-ID. Never set BypassSandbox, and do not open files outside your folder, the temp folder, your skill folders, /r/app (read only) or the paths in this brief: one refused action ends this run with no answer. Search before you read and read line ranges, not whole files, and skip generated, minified, vendored and build-output files unless this brief names them. Work to this brief's finish line: the result, what must not change, the check that proves it is done and the evidence to print; do not edit that check, and if the brief gives a time or plan-percent budget, plan within it and stop to report before you exceed it. If a build, browser or app cannot start in your sandbox, do not retry it: name the command at the end for the caller to run.\n\nDo the \"thing\"\nover two lines"
      ],
      "cwd": "/r/app/sub"
    }
  }
} as const
