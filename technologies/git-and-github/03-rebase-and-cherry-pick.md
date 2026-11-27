# Git: rebase, interactive rebase, cherry-pick
Env: F:\git-lab\my-work (orders-api, Express + TS)

## 1. Big picture
- Rewrite local history so it reads cleanly
- Commit hashes change on every rewrite
- Rule: only rewrite commits nobody else has

```
rebase = replay my commits on top of a new base
before:  A ◀ B ◀ C ◀ M            main
              ╲ D ◀ E             feat
after:   A ◀ B ◀ C ◀ M ◀ D' ◀ E'  D', E' = copies, new hashes
```

### Rebase vs merge
Not "which is better". Different trade-off. Team convention decides.

```
merge workflow:                 rebase workflow:
*  Merge branch 'main' into f   * feat: add DELETE route
|\                              * feat: cap order total
| * feat: cap order total       * feat: add PATCH route
* | feat: add PATCH route       (one straight line)
|/
```

| Rebase gives | Why it matters |
|---|---|
| Straight line | `git log` reads like a story |
| Easier bug hunt | `git bisect` (Stage 7) walks a line cleanly |
| Easier undo | each commit is self-contained |

| Rebase costs | Detail |
|---|---|
| New hashes | if someone has the old ones, histories no longer match. Dangerous one |
| Repeated conflicts | can ask once per commit touching same lines |
| Less true | merge records the join, rebase pretends I started from latest main |
| Mid-rebase states | a step that compiles can hide a bad combo. Run `tsc` after the rebase |

| Branch | Do |
|---|---|
| Mine only (even if pushed, nobody pulled) | rebase onto main freely |
| Others have pulled or built on it | merge only |
| `main` itself | never rebase |

- Pushed solo branch + rebase → push needs `--force-with-lease` (Stage 4)
- Rebase = how I update my branch. Getting work into main = merge (fast-forward or PR)

## 2. Key terms
| Term | Meaning |
|---|---|
| **Rebase** | replay my commits on top of another base |
| **Interactive rebase** | rebase where I edit the replay plan first |
| **Plan** | list of commits, OLDEST on top (reverse of `git log`) |
| **Cherry-pick** | copy one chosen commit onto the branch I'm on |
| **Backport** | cherry-pick a fix onto a release branch |
| **HEAD^@** | all parents of HEAD |
| **Reflog** | where HEAD pointed before. Old commits live there |

## 3. How it works

### Rebase flow
1. `git switch feat/x`
2. `git rebase main` (replaces `git merge main`)
3. conflict? fix → `git add` → `git rebase --continue` (or `git rebase --abort`)
4. `npx tsc --noEmit`, run the app
5. `git switch main`
6. `git merge feat/x` → fast-forward
7. `git branch -d feat/x`

Reflog proves how rebase works (read bottom to top):

```
HEAD@{6} rebase (start): checkout main     HEAD jumps to main tip
HEAD@{5} rebase (pick): matchesQuery       copy of commit 1
HEAD@{4} rebase (pick): sortByTotal        copy of commit 2
HEAD@{3} rebase (pick): README             copy of commit 3
HEAD@{2} rebase (finish)                   branch moves to last copy
HEAD@{7} checkout: moving to feat          old tip 0ee89d3 sits here
```

- Hash = computed from content + parent
- Same file changes, new parent → new hash → every commit after changes too
- Old commits aren't deleted. Nothing points at them. Reflog can bring them back
- Proof command: `git --no-pager log --oneline <old tip> -3`

### Interactive rebase
- `git rebase -i HEAD~3` = replay last 3, let me edit the plan
- `git rebase -i main` = all commits since main
- Edit first word of each line, save, close. Git replays top to bottom
- Cancel: `git rebase --abort`. Empty plan also cancels
- `git config core.editor "code --wait"` = VS Code as editor, this repo only

| Word | Effect |
|---|---|
| `pick` | replay as is (default) |
| `reword` | replay, change the message |
| `squash` | merge into line above, combine messages |
| `fixup` | same as squash, throw this message away |
| `drop` | remove commit and its change |
| (move a line) | reorder commits |

```
before:  base ◀ add search ◀ wip ◀ fix ◀ asdf
plan:    pick add search / fixup wip / fixup fix / fixup asdf
after:   base ◀ add search'     (one commit)
```

- `squash` / `fixup` act on the line DIRECTLY ABOVE
- Fix commit far below its target → move line up under target, then `fixup`
- Moving a line = commit replayed in new position
- Catch: if commit 3 uses code from commit 1, moving it above 1 breaks. Run `tsc` after reorder
- Commits after a moved line get new hashes

### Cherry-pick

```
main:  A ◀ B ◀ C            feat: B ◀ X ◀ Y    (X = fix, Y = unfinished)
git switch main
git cherry-pick -x X
main:  A ◀ B ◀ C ◀ X'       X' = copy, new hash. X stays on feat
```

| Need | Command |
|---|---|
| Copy one commit here | `git cherry-pick <hash>` |
| Keep a trace of the source | `git cherry-pick -x <hash>` → adds `(cherry picked from commit ...)` |
| Conflict, finish | fix, `git add`, `git cherry-pick --continue` |
| Conflict, cancel | `git cherry-pick --abort` |
| Several, in order | `git cherry-pick A B C` |

- Switch to the target branch first. Start with clean status
- Use `-x` when the source branch lives on
- Run `tsc` after. Can compile on its branch and break where it lands
- Catch: copy has no link to original. Later merge of feat may show the change twice
- Use for one needed commit, not to move a whole branch

Why not copy-paste (my doubt):
| Case | Copy-paste | Cherry-pick |
|---|---|---|
| Many files, adds, deletes, renames | easy to miss one | copies exact change |
| Target file drifted | overwrites lines | 3-way merge, conflicts only on overlap |
| Hotfix to 3 release branches | manual x3 | one command each |
| Origin | no trace | `-x` + original author kept |
| Fine when | one file, few lines, no drift | |

- Rare tool. Needed under pressure: prod bug, fix stuck in unfinished branch

## 4. Scenarios

### Task 7: rebase feature branch onto moved main
- **Task given:** teammate's `errorHandler` landed on main while I worked. Update feature branch with rebase, land it so main stays a straight line
- **Spec:**
  - record hashes of 3 feature commits: `git --no-pager log --oneline main..feat/order-search`
  - rebase `feat/order-search` onto main
  - run same log again, write one line on what changed in the hashes and why
  - `npx tsc --noEmit`, merge into main, delete the branch
- **Constraints:** no `git merge main`, no merge commit. `-d` only, no force. Stage nothing by hand
- **Reference:** Pro Git 3.6 Rebasing, up to "The Perils of Rebasing" (20 min). Time box 15 min
- **Done when:**
  - before and after hashes pasted + one-line reason
  - `git --no-pager log --oneline --graph -6` is one straight line
  - `git rev-parse HEAD^@` prints exactly one hash
  - `npx tsc --noEmit` no errors
  - `git branch -d feat/order-search` works, `git branch` lists only main
  - `git reflog -8` pasted, point to old commits before the rebase
- **What I did:**

      git switch feat/order-search
      git --no-pager log --oneline main..feat/order-search
      npx tsc --noEmit
      git rebase main
      git --no-pager log --oneline main..feat/order-search
      npx tsc --noEmit
      git switch main
      git merge feat/order-search
      git branch -d feat/order-search

- **Hashes:**

      before                          after
      c1826e7 add matchesQuery        1e951c1
      7d5e3cd add sortByTotal         c5bcbb3
      0ee89d3 README (old tip)        2a65111

- **What happened:**
  - `Successfully rebased and updated refs/heads/feat/order-search.`
  - merge: `Updating 5e80558..2a65111`, `Fast-forward`, 2 files, 10 insertions
  - `Deleted branch feat/order-search (was 2a65111).`
  - log: straight line. `HEAD^@` → `c5bcbb3334d9d4c0ffacb3f1faf905d1dedb6c04` (one parent)
- **My reason:** rebase rewrites commits, copies get new hashes
- **Reason, precision:** hash = content + parent. First commit now sits on `5e80558`, not `c152387`. Every commit after changes too
- **Did well:** ran `tsc` after rebase, before merging, unasked
- **Gap:**
  - old tip `0ee89d3` is at `HEAD@{7}`. Not proven the old commits still exist
  - run `git --no-pager log --oneline 0ee89d3 -3` → prints 3 original commits. Done? ? unclear
  - typed `npx tsc --noemit` once, reran as `npx tsc --noEmit`
- **Result:** PASS. Time / hints: ? unclear
- **Spot it fast next time:** `rebase (pick)` lines in reflog = copies being made

### Task 8: clean a messy branch with interactive rebase
- **Task given:** branch goes up for review tomorrow. Clean history so a reviewer can read it. Final code unchanged (bug stays fixed)
- **Start state** (oldest first, `feat/order-pagination`, tip `8b33442`):

      690fc23  add pagination            paginate.ts has bug (page * size)
      f4f5877  docs: pagination in readme
      eaa6c57  wip                       fixes the bug
      9431e1a  asdf                      adds clampPageSize
      8b33442  debug: log pagination     debug code

- **Spec:** exactly 3 commits on top of main:
  1. paginate helper, one commit, correct code in it
  2. the README line
  3. clamp helper, message says what it does and names the function exactly
  - debug commit gone
- **Constraints:**
  - `git rebase -i` only. No hand commits, no new files
  - write down tip first: `git rev-parse HEAD`
  - `git rebase --abort` puts it back
- **Reference:** Pro Git 7.6 Rewriting History (20 min). Time box 20 min
- **Done when:**
  - `git --no-pager log --oneline main..feat/order-pagination` = 3 commits, right order, no wip/asdf/debug
  - `git show HEAD~2:src/utils/paginate.ts` shows `(page - 1) * size`
  - `git ls-files src/utils/debug.ts` prints nothing
  - `npx tsc --noEmit` no errors
  - `npx tsx $env:TEMP\pag.ts` prints `[ 1, 2 ] [ 3, 4 ]`
  - `git --no-pager log --oneline 8b33442 -5` still prints the 5 original commits
  - merge as fast-forward, `git branch -d` works, graph is one straight line
- **Setup check I questioned:** runtime check printed `[ 1, 2 ] [ 3, 4 ]` before touching anything
  - I was right. Setup's expected line was wrong. Bug is only in commit 1
  - so the runtime check can't prove the rewrite
  - proof = `git show HEAD~2:src/utils/paginate.ts`
- **Confusion:** thought I had to fix the bug
  - ✅ I edit no code. Only the plan in `git rebase -i main`
- **Plan logic** (inferred from my result; my plan ? unclear, not pasted):
  - `wip` was below the README line → move it up under `add pagination`, set `fixup`
  - `debug` → `drop`
  - `asdf` → `reword` (or `--amend`)
- **What I did:** `git rebase -i main`, then `git commit --amend` for last message
  - amend: `8a5b581` → `48dddc3`. New hash, same as reword
- **Final commits:**

      add pagination
      0cfccc3 docs: pagination in readme
      48dddc3 feat: add clampPageSize helper function

- **Result:** PASS. Merged fast-forward, `-d` worked, straight line
- **Did well:** `HEAD~2` shows correct code → bug never exists in history
- **Gaps:**
  - `add pagination` has no `feat:` prefix, doesn't name `paginate`. Odd one out
  - used `--amend` after merging. Reword before merge, so main is never what I rewrite
  - `main..feat/order-pagination` failed with `unknown revision`: branch was already deleted
  - use `git --no-pager log --oneline 2a65111..HEAD` after deletion
- **Spot it fast next time:**
  - bug + fix in separate commits → move fix under bug, `fixup`
  - `fixup` acts on the line directly above. Check what sits above

### Task 9: cherry-pick a hotfix
- **Task given:** service fails to start when `APP_PORT` is invalid. Fix exists as middle commit of `feat/order-export`. That branch can't merge today (tip doesn't compile). Get only the fix onto main
- **Branch:**

      4f1fe75 feat: start order export
      319eff7 fix: fall back to port 8080 when APP_PORT is invalid   ← the fix
      ec98a71 wip: add totals column to export

- **Spec:**
  - find the fix hash on `feat/order-export`, write it down
  - from main, bring in only that commit, with a record of origin
  - prove fix works, unfinished work didn't come along
- **Constraints:** no merge, no rebase, no copy-paste. Main ends up with exactly one new commit
- **Reference:** `git cherry-pick --help` (description + `-x`). Pro Git 5.3 "Rebasing and Cherry-Picking Workflows". Time box 10 min
- **Done when:**
  - `git --no-pager log --oneline 48dddc3..HEAD` = exactly 1 commit
  - `git show -s --format=%B HEAD` contains `(cherry picked from commit` + original hash
  - `$env:APP_PORT = "abc"; npm run dev` prints `orders-api listening on 8080`
  - then `Remove-Item Env:APP_PORT`
  - `npx tsc --noEmit` no errors
  - `git ls-files src/utils/export.ts` prints nothing
  - `git --no-pager log --oneline main..feat/order-export` still lists 3
  - say in one line why the two hashes differ
- **What I did:**

      git cherry-pick -x 319eff7
      git --no-pager log --oneline 48dddc3..HEAD
      git show -s --format=%B HEAD
      npx tsc --noEmit
      $env:APP_PORT = "abc"; npm run dev
      Remove-Item Env:APP_PORT
      git ls-files src/utils/export.ts
      git --no-pager log --oneline main..feat/order-export

- **What happened:**
  - `[main d71d551] fix: fall back to port 8080 when APP_PORT is invalid`
  - message has `(cherry picked from commit 319eff7f7c507f1ed9fa0c656c824c989427d58d)`
  - `orders-api listening on 8080`
  - `export.ts` not tracked. `feat/order-export` still has 3 commits
- **Original `319eff7` → copy `d71d551`**
- **Result:** PASS
- **Mistakes:**
  - typed `git cheery-pick` → `git: 'cheery-pick' is not a git command`
  - pasted task words into a command: `git show -s --format=%B HEAD contains` → `fatal: ambiguous argument 'contains'`. Copy the command, not the words around it
  - typed `npx tsc --noemit` again, reran as `--noEmit`
- **Open:** one line on why `319eff7` and `d71d551` differ, in my own words ? not answered
- **Spot it fast next time:** `-x` line in `git show -s --format=%B HEAD` = proof of origin

## 5. Failure log
| Symptom | Cause | Fix |
|---|---|---|
| Hashes changed after rebase | rebase replays commits as copies | expected. Rewrite only unshared commits |
| `unknown revision` on `main..feat/x` | branch already deleted with `-d` | `git --no-pager log --oneline <hash>..HEAD` |
| Runtime check passes before rewrite | bug only in commit 1, fixed at tip | check history: `git show HEAD~2:<file>` |
| `git: 'cheery-pick' is not a git command` | typo | `git cherry-pick` |
| `fatal: ambiguous argument 'contains'` | pasted description words | copy only the command |
| `--noemit` typed | case typo | `--noEmit` |
| Fix commit sits below its target in plan | wrong order | move line up, then `fixup` |

## 6. Mistakes and gaps
- ❌ "single branch → rebase, 2+ people → merge" → ✅ test = has anyone else got these commits?
- ❌ thought Task 8 needs a code fix → ✅ only the plan changes
- ❌ `--amend` after merge → ✅ reword before merge
- ❌ copy-paste a commit → ✅ cherry-pick `-x`: 3-way merge, trace, author kept
- Open gaps to retest cold:
  - [ ] prove old commits exist after rebase (`git log <old tip>`)
  - [ ] write a rebase `-i` plan alone: fixup + move + drop + reword
  - [ ] one line: why cherry-pick makes a new hash
  - [ ] message prefix and exact function name on every commit
  - [ ] Task 8 plan I wrote ? not recorded

## 7. Cold checklist (no resources)
- [ ] Rebase a feature branch onto moved main, fast-forward merge
- [ ] Show before/after hashes, explain why they differ
- [ ] Prove the old commits still exist (`log <old tip>`, reflog)
- [ ] `rebase -i`: fixup, reorder, drop, reword in one go
- [ ] Verify a commit's content: `git show <ref>:<path>`
- [ ] Cherry-pick one commit with `-x` onto main
- [ ] Abort a rebase. Abort a cherry-pick
- [ ] Say when rebase is forbidden

## 8. Say it aloud
- Why do hashes change on rebase?
- Rebase vs merge: what does each cost?
- When must I never rebase?
- What does each word do: pick, reword, squash, fixup, drop?
- Why do `fixup` and `squash` need the line above?
- What breaks when I move a line in the plan?
- Why does the old commit still exist after a rebase?
- What does cherry-pick copy, and what does `-x` add?
- Why cherry-pick over copy-paste?
- Why run `tsc` after rebase and after cherry-pick?

## 9. 60-second revision
- Update my branch: `git rebase main` → `tsc` → switch main → `git merge` (fast-forward)
- Conflict: fix → `git add` → `--continue`, or `--abort`
- Rebase = copies, new hash (content + parent). Old ones live in reflog
- Never rewrite commits someone else has. Never rebase main
- Pushed solo branch → `--force-with-lease` (Stage 4)
- `git rebase -i main` → words: pick | reword | squash | fixup | drop | move line
- fixup/squash act on the line above. Oldest commit on top
- `git show <ref>:<path>` = file at that commit
- `git cherry-pick -x <hash>` from target branch. Conflict: `--continue` / `--abort`
- Straight line check: `git rev-parse HEAD^@` = one hash
- Then do the cold checklist