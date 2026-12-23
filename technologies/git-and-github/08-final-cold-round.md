# Git: final cold round (Stage 8)
Env: F:\git-lab\final-lab (A, B), F:\git-lab\my-work (C, D), GitHub sabarish-codes/git-lab

## 1. Big picture
- Last stage. Mixed unseen failures + 3 retests
- Rules: no docs, no Google, no AI, no scrolling back. 75 min
- Checks BEFORE every push, merge or delete. Missing or late = miss
- Force only `--force-with-lease` on `feat/order-priority`
- main protected, release/2.0 not. Settings not mine
- Pass = every end state met, no hints

### Revision I did before it
| Retest | One line |
|---|---|
| Stuck merge | `git merge --abort` restores. `--quit` keeps the mess |
| Bisect | untestable commit (crash, won't build) → `git bisect skip`, not `bad` |
| Blame | plain = last touch. `-w` skips whitespace-only. Read `style:` commits |

### What I learnt (my words)
- `--quit` forgets a merge was in progress (`MERGE_HEAD` gone), files and index stay
  - next `git commit` has ONE parent → branch never linked. Files right, history wrong
- Task wording matters: "merge" ≠ `rebase`. Restate the ask in one line first
- `git ls-remote` equals local hash = nothing missing
- Lost a commit → restore from reflog. Don't rewrite from memory

## 2. Key terms
| Term | Meaning |
|---|---|
| **Retest** | gap from an earlier stage tested again cold |
| **`MERGE_HEAD`** | file present only during a merge |
| **`.git\rebase-merge`** | where a rebase conflict keeps state |

## 3. Commands
| Command | Purpose |
|---|---|
| `git merge --ff-only <b>` | probe: refuses safely if diverged |
| `git merge <b>` | real merge attempt |
| `git merge --abort` | leave a conflicted merge, back to before |
| `Test-Path .git\MERGE_HEAD` | True during a merge, False after |
| `git blame -L '/text/,+1' HEAD~1 -- <file>` | blame before my fix, no switching |
| `git blame -w ...` | ignore whitespace-only |
| `git bisect start`, `bad`, `good`, `skip`, `log`, `reset` | find first bad commit |
| `git rev-list --count A..B` | commits in B not in A |
| `git reflog <branch>` | find a dropped commit |
| `git cherry-pick -x <hash>` | copy one fix with trace |
| `git rebase -i` | reorder, fixup, drop, reword |

## 4. Scenarios

### Setup (summary)
- Part 0: preflight on my-work + teammate-work. Hash of main written down: ? unclear
- Part 1: `final-lab`, 24 commits, tag `v2.0`, branches `feat/readme-rewrite`, `release/2.1`
  - check script `%TEMP%\cart-check.js`. At main: `900,99,99,0 FAIL`. At v2.0: `900,0,99,0 OK`
- Part 2: `release/2.0` pushed, `feat/order-batch` (3 commits), teammate pushed `feat: add APP_VERSION constant`
- Part 3: `feat/order-priority` pushed with a wrong rebase that lost a commit
- Hashes written down (release/2.1, feat/readme-rewrite): ? unclear

### Task A: broken shipping fee (final-lab)
- **Task given:** support: "Free shipping stopped for carts of exactly 1000. Worked in v2.0." ~20 commits since tag, several people
- **End state:**
  - name the first bad commit, author, date, one-line reason
  - main: one `fix:` commit touching only `src/cart.js`
  - show the line, the two commits blame names (plain vs `-w`), and why they differ
- **Rules:** no rewriting. No remote
- **Done when:**
  - `git bisect log` before reset, then `git status -sb` = `## main`
  - at `<culprit>~1`: `900,0,99,0 OK`. At `<culprit>`: `900,99,99,0 FAIL`
  - `git show -s --format="%h %an %ad %s" --date=short <culprit>`
  - both blame outputs + one line why
  - after fix: `900,0,99,0 OK`. `git show --stat --format=%s HEAD` = only `src/cart.js`, `rev-list --count HEAD` = 25, status clean
- **What happened:**
  - bisect landed on `0ae2e116` Priya Raman, 2026-11-17, `refactor: simplify free shipping check`: `>=` → `>`
  - 4 `wip: bulk pricing` commits don't build. Landed on Priya's, not a wip → I skipped them. Bisect log not pasted
  - fix: `fix: update shippingFee to apply for 1000`, `8da370f`, `>` back to `>=`. Script `900,0,99,0 OK`, count 25
  - blame: `b63aaf17` Dev Anand `style: apply formatter to cart.js` = plain blame (indent only). `0ae2e116` = `blame -w`
  - I told them apart by `git show` of both diffs
- **Result:** PASS. Retests of `skip` + `blame -w` closed
- **Gap:** blame outputs themselves came late, after reviewer asked twice. Paste evidence the first time
- **Spot it fast next time:** blame names a `style:` commit → `-w`, read its diff

### Task B: experimental merge (final-lab)
- **Task given:** lead asks: does `feat/readme-rewrite` merge cleanly into `release/2.1`? If not, repo must go back exactly as found
- **End state:** repo ends exactly as it started
- **Done when:** paste merge output + `git status` while in progress. `Test-Path .git\MERGE_HEAD` False after. `HEAD` = release hash, branch hash unchanged. Status clean, no markers. Branches: `feat/readme-rewrite`, `main`, `release/2.1`
- **First try: FIX AND RESUBMIT**
  - ran `git rebase -i release/2.1` on the feature branch
  - conflict `UU README.md`, `git rebase --abort`, clean
  - ❌ task said MERGE. Rebase tests another question and rewrites the feature branch on success
  - `MERGE_HEAD` proves nothing in a rebase (state is in `.git\rebase-merge`)
  - ended on the feature branch, not `release/2.1`
- **Redo:**

      git switch release/2.1
      git merge feat/readme-rewrite --ff-only      → fatal: Not possible to fast-forward, aborting.
      git merge feat/readme-rewrite                → CONFLICT (content): Merge conflict in README.md
      git status                                   → You have unmerged paths. (use "git merge --abort" to abort the merge)
      git merge --abort
      git status                                   → nothing to commit, working tree clean

- **Result:** PASS
- **My answer:** `--abort` goes back to before the merge. `--quit` stops midway, leaves everything as it is
- **Reviewer precision:** `--quit` also forgets the merge, so next `git commit` has one parent
- **Spot it fast next time:** read the verb in the task (merge ≠ rebase)

### Task C: release hotfix (my-work)
- **Task given:** prod runs from `release/2.0`. Bug: `clampLimit` allows 0 and negatives. Fix is the middle commit of local `feat/order-batch` (not near done). Teammate pushed to `release/2.0` this morning, my local copy doesn't have it. Ship ONLY the fix today
- **End state:**
  - GitHub `release/2.0` = teammate's commit + the fix on top, with origin record
  - nothing from the unfinished branch
  - `feat/order-batch` unchanged. No merge commit, no force
- **Done when:**
  - `tsc` clean, `limit.ts` prints `1,1,100,20`. BOTH before the push
  - `ls-remote` = `rev-parse release/2.0`
  - log -3: `Sabarish M: fix: enforce lower bound in clampLimit`, `Shanks: feat: add APP_VERSION constant`, `Sabarish M: feat: add clampLimit`
  - `rev-parse origin/release/2.0^@` = one hash
  - `show -s --format=%B` contains `(cherry picked from commit`
  - `show --stat` only `src/utils/limit.ts`
  - no `chunk|batch` in `ls-tree`
  - `rev-list --count origin/release/2.0..feat/order-batch` = 3
- **What I did:** `tsc` + `limit.ts` → plain `git push origin` → `cd4a706..3531b72`
  - commands to bring in the teammate's commit and `cherry-pick -x`: ? unclear (not pasted)
  - result: `3531b727790781e944bb6e0f9d79304cac39ac6d`, message `(cherry picked from commit 21f4f3f32392e6e7c19cb89da30bef227929a45a)`
  - `rev-list --count` = 3
- **Setup trap:** local `release/2.0` was behind → push without pulling = rejected
- **Result:** PASS. I ran `reset --hard` after checking in VS Code. Nothing needed was lost
- **Note:** local and remote hashes differ at setup, equal at the end. That is the correct end state
- **Spot it fast next time:** push rejected on a release → fetch, bring teammate's commit first

### Task D: PR branch that lost a commit (my-work)
- **Task given:** reviewer: "`feat/order-priority` on GitHub fails: `isUrgent` is missing". No PR yet, nobody pulled. This morning's rebase went wrong. Repair the branch, then deliver to main through a PR
- **End state:**
  - before merge: GitHub branch has exactly 4 commits, oldest first: `feat: add priorityOf`, `feat: add isUrgent`, `feat: add priorityLabel`, `feat: add PRIORITY_LEVELS`. Repaired, not patched with an extra commit
  - main: one squash commit `(#N)`, exactly `priority.ts`, `priorityLabel.ts`, `priorityLevels.ts`. `priority.ts` contains `isUrgent`
  - branch gone locally + on GitHub. Local main = origin/main
- **Done when (before merge):**
  - `git log --reverse --format=%s origin/main..origin/feat/order-priority` shows the 4 lines
  - `tsc` clean. `priority.ts` prints `URGENT NORMAL LOW true`. Last two before the push
  - PR URL, Squash and merge
  - after: `origin/main^@` one hash, `show --stat` exactly 3 files, `isUrgent` on main, `-d` refusal, empty diff, `-D`
  - `ls-remote` empty. `status -sb` = `## main...origin/main`
- **What I did:** `git log -S 'isUrgent'` found a commit using it, none adding it → definition never got into history
  - added the missing commit, moved it to 2nd place with `rebase -i`, pushed with `--force-with-lease`
  - PR https://github.com/sabarish-codes/git-lab/pull/5, squash `feat: order priority (#5)`
  - `git diff main feat/order-priority` empty → `-D`
  - exact commands: ? unclear (278 lines not shown to me)
- **Result:** PASS
- **Gaps:**
  - checks ran on the tip BEFORE the reorder. Run again after the last rewrite, before the push
  - I recreated `isUrgent` with `total >= 1000` and removed that line from `priorityOf`
    - original: `priorityOf(order) === 2`
    - other callers expecting `2` would break silently
    - fix: `git reflog feat/order-priority` → `git cherry-pick <hash>` restores it unchanged
- ❌ rewrite from memory → ✅ restore the lost commit from reflog
- **Spot it fast next time:** function used but not defined → `git log -S'name'` shows who adds it

### Final end state (my-work, after C + D)
- `git branch`: `feat/order-audit`, `feat/order-batch`, `feat/order-export`, `feat/order-filters`, `feat/order-notes`, `feat/order-notify`, `feat/order-sms`, `feat/order-tax`, `main`, `release/1.0`, `release/2.0`
- `git branch -r`: `origin/feat/order-audit`, `origin/feat/order-notes`, `origin/feat/order-sms`, `origin/feat/order-tax`, `origin/main`, `origin/release/2.0`

## 5. Failure log
| Symptom | Cause | Fix |
|---|---|---|
| Bisect reports a `wip` commit | untestable commit marked `bad` | `git bisect skip` |
| Blame names a formatter commit | plain blame = last touch | `git blame -w` |
| Asked for merge, did rebase | didn't restate the ask | `git merge`, then `--abort` |
| `Test-Path .git\MERGE_HEAD` = False in rebase | rebase state is in `.git\rebase-merge` | check `git status` text |
| Push rejected on release branch | local behind teammate | fetch, bring his commit in first |
| `isUrgent` missing on branch | rebase dropped the commit | reflog → cherry-pick, or add + `rebase -i` reorder |

## 6. Mistakes and gaps
- ❌ rebase = test whether a merge works → ✅ attempt the merge, `--abort`
- ❌ rewrite a lost function from memory → ✅ `git reflog`, `git cherry-pick`
- ❌ checks before reorder only → ✅ after the last rewrite too
- All earlier gaps closed (see file summary below)
- Not covered: submodules, worktrees, hooks, signed commits, LFS, sparse checkout, Actions, rerere, internals
- Left to do:
  - [ ] real open-source contribution with the fork flow
  - [ ] delete public `git-lab` repo from GitHub settings (early commits show my real Gmail)
  - [ ] one line of why on every risky action

### Gaps closed overall
| Earlier gap | Closed by |
|---|---|
| keep one side, silently undo the other | Stage 3 cold task |
| checks after the irreversible step | Stage 4, 5 cold rounds, this round |
| `not fully merged` read as "merge it" | Stage 5 cold, Task D |
| rotate leaked secret first | Stage 6 cold check |
| ignore patterns for secret variants | Stage 6 cold check (written by me) |
| `merge --quit` vs `--abort`, `bisect skip`, `blame -w` | Stage 8 |

## 7. Cold checklist (no resources)
- [ ] Bisect with a non-building commit: `skip`, then `log`, `reset`
- [ ] Blame the right line, plain and `-w`, say why they differ
- [ ] Merge experiment: `--ff-only` probe, merge, `--abort`, verify clean
- [ ] Hotfix to a moved release branch: fetch, bring teammate's commit, `cherry-pick -x`, checks, push
- [ ] Repair a pushed branch before a PR (`-S`, add commit, `rebase -i`, `--force-with-lease`)
- [ ] Deliver via PR with Squash and merge, then `-d` refusal, empty diff, `-D`
- [ ] Restate the task in one line before the first command

## 8. Say it aloud
- Which mark for a commit that won't build during bisect?
- Plain blame vs `-w`: which commit each names?
- `--abort` vs `--quit`: what does each leave behind?
- Why `MERGE_HEAD` proves nothing during a rebase?
- Release branch behind GitHub: what do I do before cherry-picking?
- How to find who adds a function? What if no commit does?
- A commit vanished after a bad rebase: how do I get it back?
- Why re-run checks after the last rewrite?

## 9. 60-second revision
- Untestable commit → `git bisect skip`. Finish `git bisect reset`
- Blame names `style:` → `git blame -w`, read the diff
- "Does it merge?" → `git merge`, then `git merge --abort`. Not rebase
- Release hotfix: fetch → bring teammate's commit → `git cherry-pick -x` → `tsc` + script → push
- Missing function on a branch: `git log -S'name'`, reflog, `rebase -i`, `--force-with-lease`
- Restore lost commit: `git reflog` + `git cherry-pick`. Don't retype it
- Squash merge: `git diff main <b>` empty → `-D`
- Checks before AND after the last rewrite, before the push
- One line of why on every risky action
- Then do the cold checklist