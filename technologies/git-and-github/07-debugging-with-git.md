# Git: debugging with history (Stage 7)
Env: F:\git-lab\bisect-lab (separate repo, no GitHub remote, 30 commits)

## 1. Big picture
- Bug appears, 200 commits in between. Reading current code shows what it does NOW, not WHEN it changed
- History tools answer: when, who, why

```
symptom ─▶ reproduce with a command ─▶ find a GOOD commit ─▶ bisect ─▶ first bad commit
                                                                          │
                          fix forward or revert ◀── blame / show: who, why
```

| Question | Tool |
|---|---|
| When did it break? | `git bisect` |
| Who last touched this line? | `git blame` |
| When did this text first appear? | `git log -S` |
| What happened to this function? | `git log -L` |
| Why was it changed? | `git show <hash>`: message + diff |

Bisect = binary search over history:

```
good                                   bad
 c1 ─ c2 ─ c3 ─ c4 ─ c5 ─ c6 ─ c7 ─ c8
                   ▲  test c4: works → bug in c5..c8
                          ▲ test c6: broken → c5..c6
                      ▲ test c5: broken → c5 = first bad commit
```
| Commits | Tests |
|---|---|
| 8 | about 3 |
| 200 | about 8 |
| 1000 | about 10 |

### What I learnt (my words)
- Bisect reported a commit that added an unused constant → it couldn't explain the bug. I noticed and kept digging
- ❌ trust the tool's answer → ✅ ask "does this commit explain the symptom?"
- A commit that crashes (`SyntaxError`) is UNTESTABLE → `git bisect skip`. I marked it `bad`
- Plain `git blame` can name a formatter commit. `-w` finds who changed the meaning
- Pass a commit to `blame`/`show`/`log` instead of switching, if Git can answer from the commit alone

### What I did
| Task | What I did | Result |
|---|---|---|
| Drill 1 | found culprit by reading, wrote fix | culprit + fix right. Bisect wrong, not passed |
| Blame follow-up | ran blame and `blame -w` | shown, not cold |
| Drill 2 (`bisect run`) | dropped | not done |

## 2. Key terms
| Term | Meaning |
|---|---|
| **Bisect** | binary search for the first bad commit |
| **Good / bad commit** | worked / broken |
| **Detached HEAD** | HEAD on a commit, no branch. New commits belong to no branch |
| **Regression** | worked before, broken now |
| **Skip** | commit that can't be tested (won't build/crash) |
| **Pickaxe** | `log -S`: commits where text count changed |
| **`.git-blame-ignore-revs`** | file listing formatter commits for blame to skip |

## 3. Commands
Bisect:

    git bisect start
    git bisect bad
    git bisect good <hash>
    git bisect good   OR   git bisect bad
    git bisect skip
    git bisect log
    git bisect reset

- Shortcut I used: `git bisect start 792121d v1.0` (bad first, then good)
- `git bisect log` BEFORE `reset`. Reset ends the session
- Always `git bisect reset`. Finish on main with `git status -sb` = `## main`
- Need: repeatable test + known good commit (tag/date)
- Detached HEAD during bisect: don't commit
- Clean tree first. Dirty tree blocks checkout → stash
- Output kinds, one mark each:
  - runs, prints OK → `good`
  - runs, prints FAIL → `bad`
  - crash / can't run → `skip`
- `git bisect run <script>`: exit 0 = good, 1-127 (not 125) = bad, 125 = skip. Not used (drill 2 dropped)
- Why Stage 3 matters: small commits that each build → bisect finishes fast

Blame + log:
| Command | Purpose |
|---|---|
| `git blame <file>` | per line: last commit, author, date |
| `git blame -L 10,20 <file>` | lines 10-20 |
| `git blame -L '/toLowerCase/,+1' -- <file>` | line chosen by text |
| `git blame -w ...` | ignore whitespace-only changes |
| `git blame <commit> -- <file>` | blame as of that commit, no switching |
| `git blame --ignore-revs-file .git-blame-ignore-revs <file>` | skip listed commits |
| `git log -S"text"` | commits that added/removed exact text |
| `git log -G"regex"` | commits that changed a line matching |
| `git log -L :funcName:path` | history of one function |
| `git show -s --format="%h %an %ad %s" --date=short <hash>` | one-line who/when/what |

- Blame shows the LAST change to a line, not the CAUSE
- Formatter / rename / revert on top hides the real commit
- Message says `style`, `format`, `refactor` → read its diff before believing it
- GitHub blame view honours `.git-blame-ignore-revs`

Switch vs pass the commit:
| Want | Use |
|---|---|
| read history, blame, show old file | pass the commit as argument |
| run code as it was (script, tests) | `git switch --detach <hash>`, then `git switch main` |

```
normal:    HEAD ──▶ main ──▶ f999b37
detached:  HEAD ──────────▶ 792121d      (no branch name: can be lost)
```

## 4. Scenarios

### Stage 7 failure drill 1: discount codes stopped working
- **Task given:** support: "Since end of November, discount codes stopped working. SAVE10 is charged full price." Last good release = tag `v1.0`. ~30 commits since, several authors
- **Setup (summary):**
  - repo `F:\git-lab\bisect-lab`, no remote, 30 commits Nov 2026, pasted blind (reading gives the answer away)
  - check scripts outside repo: `%TEMP%\invoice-check.js`, `%TEMP%\invoice-fix-check.js`
  - tip of main before I started: `792121d2a6c7ce1c353dda0eda926b7c4fbb5872`
- **What to do:**
  1. find first bad commit with `git bisect`, marking by hand
  2. say who, when, what it was meant to do
  3. `git blame` the code-lookup line in `discountPercent`. Explain why it isn't the bisect commit. Show a blame command that agrees
  4. fix with ONE new commit on top of main. Feature must keep working
- **End state:**
  - findings: first bad commit, author, date, one-line reason
  - main: 1 new commit, only `src/pricing.js`, `fix:` prefix, names `discountPercent`
  - behavior: uppercase codes work, lowercase works as author intended
  - repo: not in bisect, on main, clean tree
- **Rules:** bisect by hand. Don't rewrite commits. No remote. Time box 25 min. Docs ok, no AI
- **Done when:**
  - `git bisect log` pasted before reset. After reset `git status -sb` = `## main`
  - `git show -s --format="%h %an %ad %s" --date=short <first bad>` pasted
  - at `<hash>~1`: `node $env:TEMP\invoice-check.js` prints OK. At `<hash>`: three numbers + FAIL (not a crash)
  - blame output, the blame that agrees with bisect, one line why they differ
  - after fix: `invoice-check.js` → `212.4,188.8,236` OK. `invoice-fix-check.js` → `212.4,212.4,188.8,236` OK
  - `git show --stat --format=%s HEAD` lists only `src/pricing.js`
  - `git rev-list --count HEAD` = 31. `git status --short` empty
- **Checks at start:** main prints `236,236,236` FAIL. At `v1.0` prints `212.4,188.8,236` OK
- **What I did:**
  - bisect with `good f5d80ef` (v1.0), marked each step by hand
  - bisect named a commit that added `const REGION_TAX = { IN: 0.18 };` (unused). Commit hash ? unclear
  - noticed the constant is not used anywhere → not the cause
  - read the file in VS Code, found the real commit
  - fix: restored uppercase lookup, kept lowercase support
  - 1st `git commit` did nothing: file not staged (`no changes added to commit`)
  - `git add .`, `git commit -m 'fix: discountPercent to accept lowercase'` → `[main f999b37]`
- **Culprit:**

      commit 755803d29839e62d2d9c0a456a6d667d5bc790cb
      Author: Priya Raman <priya.raman@example.com>
      Date:   Sat Nov 21 2026
          feat: accept lowercase discount codes

      -  return table[code] || 0;
      +  return table[code.toLowerCase()] || 0;

  - Cause: table keys are `SAVE10`, `SAVE20`. Lowercasing the code → `save10` matches nothing
- **Result of checks:**

      node $env:TEMP\invoice-check.js       212.4,188.8,236   OK
      node $env:TEMP\invoice-fix-check.js   212.4,212.4,188.8,236   OK
      git show --stat --format=%s HEAD      src/pricing.js | 2 +-
      git rev-list --count HEAD             31
      git status --short                    (empty)

- **Verdict:** FIX AND RESUBMIT. Not redone. Recorded as NOT PASSED. Blocks nothing
- **Did well:**
  - saw bisect's answer couldn't explain the bug
  - found the real culprit by reading
  - fix = one commit, one file, both scripts pass
  - ran the script before committing
- **What I got wrong / gaps:**
  - SyntaxError commit (`wip: regional tax`, file cut off after `const REGION_TAX = {`) → I marked `bad`, should be `skip`
    - bisect then assumed every later commit bad, never tested commits up to the real culprit
  - blamed line 20 (`REGION_TAX`), not the lookup line in `discountPercent`
  - `git bisect log` before reset: not pasted
  - proof runs at `<hash>~1` and `<hash>`: not pasted
  - `npx tsc --noEmit` → `This is not the tsc command you are looking for`. Plain JS repo, tsc not installed. The check here is the script
  - commit message describes the feature, not the regression
    - better: `fix: restore uppercase discount codes in discountPercent`
- **Spot it fast next time:**
  - bisect names a commit that can't explain the symptom → suspect a wrongly marked commit
  - `SyntaxError` / crash at a commit → `skip`
  - blame names a `style:` commit → `blame -w`

### Blame follow-up
- **Task given:** blame the lookup line as it was before my fix, then find the option that names the real commit. One line: why different
- **Commands:**

      git blame -L '/toLowerCase/,+1' -- src/pricing.js            (at 792121d)
      git blame -w -L '/toLowerCase/,+1' -- src/pricing.js

- **Output:**

      fd410022 (Dev Anand 2026-11-26 10:00:00 +0530 9)     return table[code.toLowerCase()] || 0;
      755803d2 (Priya Raman 2026-11-21 10:00:00 +0530 9)     return table[code.toLowerCase()] || 0;

- Plain blame → `fd410022` Dev Anand, `style: apply formatter to pricing.js` (indent only)
- `blame -w` → `755803d2` Priya Raman = the cause
- **Why different:** plain blame = last commit to touch the line. `-w` skips whitespace-only changes, finds who changed the meaning
- Reviewer gave me `-w`. Counts as shown, NOT cold
- `git switch --detach 792121d` was not needed. `git blame -w -L '/toLowerCase/,+1' 792121d -- src/pricing.js` works from anywhere
- Mine to write: why the two outputs differ, in my words (above is the reviewer's)

## 5. Failure log
| Symptom | Cause | Fix |
|---|---|---|
| Discount codes ignored, full price | lookup lowercased against uppercase table keys (`755803d`) | match the table's case, keep lowercase support |
| Bisect names a commit with an unused constant | crash commit marked `bad` instead of `skip` | `git bisect skip` |
| `SyntaxError: Unexpected end of input` in bisect | commit leaves file cut off | `skip` |
| `git commit` → `no changes added to commit` | file edited, not staged | `git add <file>` first |
| `npx tsc` → "not the tsc command" | plain JS repo, no TypeScript | run the check script |
| blame names a formatter commit | plain blame = last touch | `git blame -w` |
| `git bisect` left running | forgot reset | `git bisect reset`, check `## main` |

## 6. Mistakes and gaps
- ❌ mark a crashing commit `bad` → ✅ `skip`
- ❌ blame the first suspicious line → ✅ blame the line the task names
- ❌ trust bisect's answer → ✅ does it explain the symptom?
- ❌ plain `blame` = cause → ✅ last touch only. Use `-w`, read the diff
- ❌ `git switch --detach` just to blame → ✅ pass the commit
- Open gaps (retest in Stage 8):
  - [ ] bisect with a range that has an untestable commit → `skip`
  - [ ] blame: find the commit that changed meaning, without being told `-w`
  - [ ] `git bisect log` before `reset`
  - [ ] `merge --quit` vs `--abort`
  - [ ] ignore patterns that miss secret-file variants
- Dropped: drill 2 (`bisect run`), separate Stage 7 cold round (folded into Stage 8)
- Owed:
  - [ ] failure-log line in my words
  - [ ] blame one-liner in my words

## 7. Cold checklist (no resources)
- [ ] Reproduce a bug with a script, find a good tag
- [ ] `git bisect start <bad> <good>`, mark by hand
- [ ] `skip` a commit that won't run
- [ ] `git bisect log`, then `git bisect reset`, check `## main`
- [ ] Prove: `<hash>~1` OK, `<hash>` FAIL (no crash)
- [ ] Check the answer explains the symptom
- [ ] `git blame -L '/text/,+1'` on the right line
- [ ] `blame -w` to see past a formatter commit
- [ ] `git log -S"text"` to find where text appeared
- [ ] Fix forward: one commit, one file, message names the regression
- [ ] Blame/show an old commit without switching

## 8. Say it aloud
- Why does bisect need a repeatable test and a good commit?
- Which mark for: prints OK / prints FAIL / crashes?
- What does bisect do when I mark a crash commit `bad`?
- Why `git bisect reset`? What state am I in during bisect?
- Why can't I commit during bisect?
- Bisect's answer looks unrelated. What do I do?
- Plain blame vs `blame -w`: which commit does each name?
- What is `.git-blame-ignore-revs` for?
- `log -S` vs `blame`: when each?
- When switch `--detach`, when pass the commit?

## 9. 60-second revision
- Bug since an old release → reproduce with script → find a good tag
- `git bisect start <bad> <good>` → run script each step
- OK → `good` | FAIL → `bad` | crash/won't build → `skip`
- `git bisect log` → `git bisect reset` → `git status -sb` = `## main`
- Answer must EXPLAIN the symptom. If not, suspect a wrong mark
- Prove: `<hash>~1` OK, `<hash>` FAIL
- `git blame -L '/text/,+1' <commit> -- <file>`. `-w` skips formatting commits
- Blame = last touch, not cause. `style:` commit → read the diff
- `git log -S"text"` = when text appeared
- `git switch --detach` only to run code. Never commit detached
- Fix: one commit, one file, name the regression
- Then do the cold checklist