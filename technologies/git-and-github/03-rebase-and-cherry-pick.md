# Git: rebase, interactive rebase, cherry-pick, conflicts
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

### What I learnt (my words)
- `git rebase -i` = I give Git instructions for how to replay each commit
  - default `pick` = replay as is
  - Git replays one by one, does what the first word says
- I can rewrite history only when it's on my machine or nobody has it
  - ❌ "single branch → rebase, 2+ people → merge"
  - ✅ test = has anyone else got these commits?
- Cherry-pick = find the hash → switch to target → `git cherry-pick -x <hash>`
  - conflict: fix → `git add` → `--continue`, or `--abort`
  - rare tool, but one command under pressure beats copy-paste
- On a conflict, first read the history of that file
  - `git log --oneline -5 main -- <file>` + `git show <hash>`
  - then act. Keep both intents
- ❌ "`tsc` passed so it's fine" → ✅ `tsc` only checks `src/`. Run the check script
- ❌ "I shouldn't change what's on main" → ✅ renames are fine. Never silently undo someone's change
- Before landing, main may have moved
  - rebase onto `origin/main`, not local main
  - `git log feat/x..origin/main` must print nothing
  - land with `git merge --ff-only`. Then push

### What I did (one line per task)
| Task | What I did | Result |
|---|---|---|
| 7 | rebased `feat/order-search` onto main, fast-forward merge | PASS |
| 8 | cleaned 5 messy commits to 3 with `rebase -i` | PASS |
| 9 | cherry-picked the port fix with `-x` onto main | PASS |
| Drill 1 | sorting conflict, landed on main | ? unclear |
| Cold A | kept `totalRevenue`, reverted teammate's rename | FAIL |
| Cold B | cherry-picked the fix onto `release/1.0` | PASS |
| Repair | rebuilt main with `revenue` kept | PASS on 2nd try |
| Fresh cold | discounts, fixed a silent break in the `feat:` commit | PASS |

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
| **`A..B`** | commits in B that are not in A |
| **`--onto`** | rebase option: put commits on a new base |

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
HEAD@{7} checkout: moving to feat          old tip 0ee89d3 sits here
HEAD@{6} rebase (start): checkout main     HEAD jumps to main tip
HEAD@{5} rebase (pick): matchesQuery       copy of commit 1
HEAD@{4} rebase (pick): sortByTotal        copy of commit 2
HEAD@{3} rebase (pick): README             copy of commit 3
HEAD@{2} rebase (finish)                   branch moves to last copy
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
- Words I actually used in my plans: `reword`, `fixup`, `drop`, `pick`
- `reword` = message only. Not content
- Word to change a commit's content: in the plan's comment block. ? unclear, not confirmed in session
- `git rebase -i main` → `error: nothing to do`. Cause ? unclear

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
- `git cherry-pick` of a commit the branch already has → add/add error. Abort, find the right commit

Why not copy-paste (my doubt):
| Case | Copy-paste | Cherry-pick |
|---|---|---|
| Many files, adds, deletes, renames | easy to miss one | copies exact change |
| Target file drifted | overwrites lines | 3-way merge, conflicts only on overlap |
| Hotfix to 3 release branches | manual x3 | one command each |
| Origin | no trace | `-x` + original author kept |
| Fine when | one file, few lines, no drift | |

- Rare tool. Needed under pressure: prod bug, fix stuck in unfinished branch

## 3b. Resolving conflicts: keep BOTH intents
- Conflict = two intents on the same lines
- Resolved file must keep both
- Keeping one side silently reverts the other person's work

```
main (teammate):  rename totalRevenue → revenue   body unchanged
my commit:        paid orders only                body changed
right:            revenue + paid-only body
wrong:            totalRevenue + paid-only body   ← rename undone
```

Before I choose, ask what the other side did and why:

    git log --oneline -5 main -- src/utils/summary.ts
    git show d33168e
    git show 36c7721

- 1st = recent commits on that file. Messages = intent
- 2nd = exact change of teammate's commit
- 3rd = what MY commit was meant to do

After resolving, mid-rebase:

    git add <file>
    git status --short
    git diff --staged

| Check | Meaning |
|---|---|
| `status` shows `M  <file>` | commit will exist |
| only `?? notes.tmp` left | commit will vanish (empty) |
| `diff --staged` | exactly what the commit will contain |
| every `-` line | must be MY change. Teammate's line = stop |

After the rebase, BEFORE merging:

    git grep -n totalRevenue
    git diff <teammate tip> HEAD -- <files>

- Read the `-` lines. Did I delete something the teammate wrote?
- Diff after merge proves nothing. `main` and `HEAD` are the same commit by then

### Why `tsc` passed but code was wrong
- `tsc` only checks files in `tsconfig.json` `"include": ["src"]`
- Check script lives in `%TEMP%`, outside `src`. `tsc` never read it
- `tsc` proves my files agree with each other. Not that I kept someone's decision
- Real callers `tsc` can't see: teammate's open branch, other service, scripts
- Check script = stand-in for those callers

### Renames on main: allowed, with a plan
- main can change. Renames are normal
- Rule 1: never silently undo someone's deliberate change
- Rule 2: shared name = promise to unseen people
  - rename + every caller in ONE commit, tell the team
  - public code: add new name, keep old for a while, remove later

### No conflict, still broken
- Git applied my commit cleanly, but it called a function the teammate renamed
- Git doesn't warn. `tsc` + check script + `git grep -n <old name>` do
- Fix inside the commit it belongs to, not in a new commit

### `git commit --amend` mid-rebase
- Case: commit applied with NO conflict but calls a renamed function
- I fixed the file while stopped mid-rebase
- `git rebase --continue` refused: "you have staged changes"
- Fix: `git commit --amend`, then continue (`--continue` ? not shown in paste)
- Result: fix lives inside the `feat:` commit, not in a new one
- Error text named the way out. Read it

### `rebase -i --onto`

```
before:  ae9765f ◀ d33168e ◀ e5fddaa        main
              ╲ 36c7721 ◀ ... ◀ 586fb7d     old tip
after:   e5fddaa ◀ 36c7721' ◀ ... ◀ 586fb7d'
```

    git switch -c repair/summary <old tip>
    git rebase -i --onto e5fddaa ae9765f

- 1st hash = where to put them. 2nd = where they used to start
- Replays only commits AFTER `ae9765f` onto `e5fddaa`
- Only moves the base. Doesn't clean. All `pick` = wip + debug come along

### Find a lost branch tip in reflog
- `git reflog -60`
- Line `checkout: moving from main to feat/x` just before the rebase = old tip
- Line when branch was created = the base, no commits yet
- Verify: `git --no-pager log --oneline <base>..<old tip>`
- Reflog keeps old commits about 90 days

## 3c. Landing routine (main may have moved)
1. `git fetch`
2. `git switch feat/x`
3. `git rebase origin/main`   ← not local main
4. `tsc`, run check script, resolve conflicts
5. `git fetch` again
6. `git log --oneline feat/x..origin/main`   ← must print NOTHING
7. `git switch main`
8. `git merge --ff-only feat/x`
9. `git push`

| Command | Question |
|---|---|
| `git log main..feat/x` | what does my branch add on main? |
| `git log feat/x..origin/main` | what did main gain that I'm missing? |

- `git fetch` does NOT update local `main`. Only `origin/main`
- Update local main: `git switch main`, `git pull --ff-only`

| Fails at | Message | Meaning | Do |
|---|---|---|---|
| step 8 | `Not possible to fast-forward, aborting.` | main has a commit my branch lacks | nothing changed. `git rebase origin/main` on feat, test, retry. Never plain `git merge` |
| step 9 | `rejected ... (fetch first)` / non-fast-forward | someone pushed after my fetch | `git fetch`, `git rebase origin/main`, test, `git push` |

- Never force-push to fix a rejected push. Stage 4 covers `--force-with-lease`
- `--ff-only` = loud error instead of a surprise merge commit
- In this lab: origin/main far behind local main. Rebase onto local main, land with `--ff-only`. Don't push yet

## 3d. Commands found in Stage 3
| Command | What it does | When |
|---|---|---|
| `git rebase -i --onto <new> <old>` | replay commits after `<old>` onto `<new>` | move to a new base |
| `git switch -c <name> <hash>` | new branch at any commit | rebuild from an old tip |
| `git reflog -60` | find old tip | lost branch |
| `git commit --amend` | fix the commit I'm stopped on | mid-rebase fix |
| `git rebase --abort` | cancel, branch back as it was | restart cleanly |
| `git reset --hard <hash>` | move current branch to that hash | needs clean `git status` |
| `git merge --ff-only feat/x` | refuse if merge commit needed | last step of landing |
| `git show <ref>:<path>` | file as it was in that commit | prove old code is gone |
| `git grep -n <name>` | find every use of a name | after a clean rebase |
| `git ls-files <path>` | prints path only if tracked | prove debug file is gone |
| `git rev-parse HEAD^@` | all parents of HEAD | one hash = no merge commit |
| `git log -S <text>` | commits where text appeared/disappeared | search what the change adds |
| `git log --grep="<msg>"` | find commit by message | |
| `git cherry-pick --abort` | cancel a wrong pick | add/add error |
| `git config core.editor "code --wait"` | VS Code for the plan, this repo only | before `rebase -i` |

Marker check (leftover conflict markers):

    Get-ChildItem src -Recurse -Filter *.ts | Select-String '<<<<<<<|>>>>>>>'

- `git branch -d` refusing on unmerged branch = correct, not a bug
- `git reset --hard` erases uncommitted tracked changes. Status clean first
- Wrong commit from `-S <function name>` = first appearance. Search the change itself, e.g. `-S toFixed`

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

### Stage 3 Drill 1: sorting conflict
- **Task given:** my sorting work on `feat/order-sorting` (3 commits) + teammate's work on main (2 commits), both edited `src/utils/search.ts`. Land on main, straight history, no merge commits, both people's work intact
- **Rules:** docs, Google, Stack Overflow allowed. No AI. No hints until time box ends
- **Debug loop:** read full error, reproduce, isolate, guess cause, fix, verify, log
- **Branch commits:**

      refactor: extract compareByTotal comparator
      feat: break ties by id when sorting by total
      feat: add sortByCustomer

- **Main commits:**

      feat: support ascending order in sortByTotal
      feat: add topOrders and cheapestOrder     (also adds src/utils/report.ts)

- **Final code spec:**
  - `sortByTotal(list)` = descending, ties by ascending id
  - `sortByTotal(list, "asc")` = ascending, ties still by ascending id
  - `topOrders`, `cheapestOrder`, `sortByCustomer` work
- **Constraints:** keep my 3 commits separate. Don't edit `report.ts` (teammate's)
- **Time box:** 25 min
- **Done when:**
  - `git --no-pager log --oneline --graph -7` straight, `git rev-parse HEAD^@` = one hash
  - `git --no-pager log --oneline d71d551..HEAD` = exactly 5 commits
  - `npx tsc --noEmit` no errors
  - `npx tsx $env:TEMP\sort.ts` prints `2,1,3,4` / `4,1,3,2` / `2,1` / `4` / `Asha,Dev,Meena,Ravi`
  - marker check prints nothing
  - `git branch -d feat/order-sorting` works
  - `git status --short` only `?? notes.tmp`
- **Result / commands / output / time:** ? unclear (not pasted)
- Owed: failure-log line for this drill

### Stage 3 Cold round, Task A: summary conflict
- **Task given:** ? unclear (text not pasted). Inferred from review: land `feat/order-summary` on main under straight-history policy
- **Setup:**

      ae9765f  feat: add totalRevenue                 (base)
      d33168e  refactor: rename totalRevenue to revenue   (teammate)
      e5fddaa  docs: mention revenue in README            (teammate)

      my branch, tip 586fb7d (oldest first):
      36c7721  fix: only count paid orders in totalRevenue
      751deae  wip
      94d96f6  debug: log summary
      5b670f8  docs: mention summary helpers in README
      586fb7d  fix: averagePaidOrder returns 0 for an empty list

- **Checks:**
  - straight line, `HEAD^@` one hash
  - 3 commits, no wip/debug
  - fix message names `revenue`
  - `summary.ts` prints `600`, `300`, `0`
  - no `totalRevenue` anywhere
  - README tail shows both lines
- **Final main (bad):** `7a21a87`
- **What happened:**
  - I kept `totalRevenue` at the conflict
  - script: `TypeError: revenue is not a function`
  - README lost the teammate's `Revenue helper: revenue ...` line
  - fix commit message said `totalRevenue`
  - merged and deleted branch BEFORE running the check script
  - I guessed "name mismatch in test" ❌. Test was right. Main has `revenue`
- **Verdict:** FAIL
- **What I got wrong:**
  - kept one side, silently reverted the teammate
  - `HEAD^` shows only first parent. Check is `HEAD^@`
  - checks after merge, not before
  - `tsc` clean ≠ correct

### Stage 3 Cold round, Task B: cherry-pick fix to release branch
- **Task given:** ? unclear (text not pasted). Inferred: get only the formatMoney fix from `feat/order-notify` onto `release/1.0`, with trace
- **Branches:**

      feat/order-notify:   240fc4a feat: add formatMoney
                           f0c2c26 feat: add notifyMessage
                           695aed6 fix: show two decimals in formatMoney   ← the fix
                           9849cbf wip: sendNotification
      release/1.0:         240fc4a, then 37807ca feat: allow a currency in formatMoney

- **What I did:**
  - `git log -S formatMoney` → found `240fc4a` (first appearance)
  - `git cherry-pick` of it failed: add/add (release already had the file)
  - read the error, `git cherry-pick --abort`, tree clean
  - went back to diff, `--grep` + `show`, found `695aed6`
  - cherry-picked it with `-x`
  - 2nd conflict: kept release's currency parameter + fix's `toFixed(2)`
  - `git status` after add showed `M`, no commit lost
- **Result on release:** `a18d573 fix: show two decimals in formatMoney`
- **Checks:**
  - `617a18c..release/1.0` = 3 commits, `HEAD^@` = one hash
  - message has `(cherry picked from commit 695aed6...)`
  - script prints `INR 5.00`, `USD 5.00`
  - `notify.ts` not tracked, `feat/order-notify` still 4 commits, status clean
  - typed `--noEmut`, reran
- **Verdict:** PASS
- **Did well:** caught the wrong commit, aborted, re-found it. Kept both sides
- **Gap:** `-S` finds text appearing/disappearing. Fix added `toFixed` → `-S toFixed` finds it. Search for what the change adds, not the function name
- **Round verdict:** FAIL → repeat Stage 3 (small repair + fresh cold task), then Stage 4

### Repair task: rebuild main without the silent revert
- **Task given:** rebuild summary work on top of teammate's 2 commits, make main point at it
- **Spec:**
  - 3 commits, newest first: `docs:`, `feat:` naming `averagePaidOrder`, `fix:` naming `revenue`
  - no wip, no debug
  - final code = teammate's `revenue` + my paid-only filter + empty-list fix
  - README ends with teammate's line and mine
- **Constraints:** at each conflict: `git add`, `git status --short`, `git diff --staged`. Checks BEFORE `reset --hard`
- **Time box:** 25 min. No AI
- **First attempt: FIX AND RESUBMIT**
  - plan was all `pick` → 5 commits, wip + debug still on main
  - `git ls-files src/utils/debugSummary.ts` still printed it
  - README: merged teammate's line into mine, stray blank line
  - ran `reset --hard` + `branch -d` before checks
  - code half passed: `revenue` kept, script `600, 300, 0`
- **Restart:**

      git reset --hard e5fddaa
      git switch -c feat/order-summary 586fb7d
      git switch main

  - `git rebase -i main` → `error: nothing to do`. Cause ? unclear
  - used `git rebase --abort` to restart cleanly
- **Second attempt: PASS**
  - plan (from mid-rebase status): reword, fixup, drop, pick. Full plan ? unclear
  - before choosing at conflicts: `git log -- <file>`, `git show` on teammate's commits
  - 3 messages right, each commit changes a file, `debugSummary.ts` untracked
  - script `600, 300, 0`, `git grep totalRevenue` empty, `tsc` clean
  - teammate's `revenue` + README line survive. Mine on a separate line
- **Gaps:**
  - ran `git merge` before `npx tsx $env:TEMP\summary.ts`
  - `git diff --staged` per conflict not pasted
  - one line "what I checked at each conflict": ? unclear
- **Spot it fast next time:**
  - 5 commits when I expected 3 → plan was all `pick`
  - `M` after `git add` = commit survives. `??` only = vanishes

### Stage 3 fresh cold task: discounts (PASS)
- **Task given:** `feat/order-discounts` goes up for review today. Land on main, straight history, no merge commits. Reader can read it, nothing extra ships, code works on top of teammate's changes
- **Rules:** no docs, no Google, no AI, no scrolling back. 25 min. No hints
- **Setup:**

      main base:      feat: add applyDiscount
      my branch (4 commits + docs, oldest first):
        fix: clamp percent between 0 and 100 in applyDiscount
        wip                                  (adds bulkDiscount)
        debug: log discounts
        docs: mention discount helpers in README
      teammate on main (2 commits):
        refactor: rename applyDiscount to discountedTotal   (also adds invoice.ts)
        docs: mention discountedTotal in README

- **Spec:**
  - exactly 3 commits on top of teammate's two, newest first:
    - `docs:`
    - `feat:` naming `bulkDiscount`
    - `fix:` naming `discountedTotal`
  - debug commit gone
  - final code works on top of teammate's changes
  - README keeps teammate's line + mine as a separate line
- **Constraints:** don't edit `invoice.ts`. Rebase onto local main, land with `git merge --ff-only`
- **Checks on the branch, BEFORE merge:**
  - straight line, `HEAD^@` one hash
  - `git --no-pager log --format=%s -3` matches spec
  - `git show --stat --format=%s HEAD HEAD~1 HEAD~2` each changes a file
  - `git ls-files src/utils/debugDiscount.ts` prints nothing
  - `npx tsc --noEmit` no errors
  - `npx tsx $env:TEMP\discount.ts` prints `180`, `0`, `80,40`, `89`
  - `git grep -n applyDiscount` prints nothing
  - `Get-Content README.md -Tail 3` shows summary line, teammate's line, mine
  - `git diff main HEAD -- src/utils/discount.ts README.md` no `-` line deleting teammate's work
  - marker check prints nothing
- **What happened:**
  - `bulkDiscount` commit applied with NO conflict but called `applyDiscount`, renamed by teammate
  - mid-rebase `--continue` refused: "you have staged changes"
  - used `git commit --amend` → fixed the call inside the `feat:` commit
  - ran `git log --oneline feat/order-discounts..main` before landing → empty
  - landed with `--ff-only`
- **Result:** PASS. All outcome checks met
- **Did well:**
  - fixed the silent break in the right commit
  - read the error, used the command it named
  - kept both sides at conflicts
  - used `--ff-only`
- **Gaps:**
  - merged and deleted branch BEFORE running checks. 3rd time
  - `git diff main HEAD` after merge = empty, proves nothing
  - correct: `git diff e19b3ab HEAD -- src/utils/discount.ts README.md` (teammate's tip)
  - plan, `git diff --staged`, and "one line per conflict" not pasted
- **Spot it fast next time:**
  - clean rebase step but code calls a renamed name → `git grep -n <old name>`
  - from Stage 4 on, a check after the irreversible step counts as a miss

## 5. Failure log
| Symptom | Cause | Fix |
|---|---|---|
| Hashes changed after rebase | rebase replays commits as copies | expected. Rewrite only unshared commits |
| `unknown revision` on `main..feat/x` | branch already deleted with `-d` | `git --no-pager log --oneline <hash>..HEAD` |
| Runtime check passes before rewrite | bug only in commit 1, fixed at tip | check history: `git show HEAD~2:<file>` |
| `git: 'cheery-pick' is not a git command` | typo | `git cherry-pick` |
| `fatal: ambiguous argument 'contains'` | pasted description words | copy only the command |
| `--noEmit` typed `--noemit` / `--noEmut` | case/typo, 4+ times | copy the command |
| Fix commit sits below its target in plan | wrong order | move line up, then `fixup` |
| `TypeError: revenue is not a function` | conflict resolution renamed it back | keep teammate's `revenue` + my body |
| `tsc` clean but script fails | script outside `include: ["src"]` | run check script, not only `tsc` |
| 5 commits after `rebase -i --onto` | plan all `pick` | `fixup`, `drop`, `reword`, move line |
| Debug file tracked on main | `drop` missing | `git ls-files <file>` before landing |
| `cherry-pick` add/add | picked first-appearance commit, branch already had it | `git cherry-pick --abort`, find fix with `--grep` + `show` |
| `--continue` says "you have staged changes" | fix made mid-rebase, not committed | `git commit --amend`, then `--continue` |
| Clean rebase, code calls old name | teammate renamed, Git doesn't warn | `git grep -n <old name>`, fix in the same commit |
| `error: nothing to do` on `rebase -i main` | ? unclear | ? unclear |
| `Not possible to fast-forward, aborting.` | main moved | rebase onto `origin/main`, retry `--ff-only` |
| Push rejected, fetch first | someone pushed | `git fetch`, rebase, `git push`. Never force |

## 6. Mistakes and gaps
- ❌ "single branch → rebase, 2+ people → merge" → ✅ test = has anyone else got these commits?
- ❌ thought Task 8 needs a code fix → ✅ only the plan changes
- ❌ `--amend` after merge → ✅ reword before merge
- ❌ copy-paste a commit → ✅ cherry-pick `-x`: 3-way merge, trace, author kept
- ❌ test was wrong (name mismatch) → ✅ main has `revenue`. My resolution was wrong
- ❌ `tsc` clean = safe → ✅ it only checks `src/`
- ❌ "never change what's on main" → ✅ renames OK. Never silently undo, rename with callers
- ❌ `git fetch` updates main → ✅ only `origin/main`
- ❌ `HEAD^` proves one parent → ✅ `HEAD^@`
- ❌ rebase `-i --onto` cleans history → ✅ only moves base
- Closed in Stage 3:
  - empty commit silently dropped
  - keep one side, revert the other (passed cold)
  - no conflict, still broken (passed twice)
  - message names identifier exactly
- Open gaps to retest cold:
  - [ ] prove old commits exist after rebase (`git log <old tip>`)
  - [ ] write a rebase `-i` plan alone: fixup + move + drop + reword
  - [ ] one line: why cherry-pick makes a new hash
  - [ ] message prefix and exact function name on every commit
  - [ ] Task 8 plan I wrote ? not recorded
  - [ ] checks run AFTER merge/delete (3 times). Counts as a miss from Stage 4
  - [ ] `merge --quit` vs `--abort` (not tested on a merge)
  - [ ] reading "not fully merged" as "merge it"
  - [ ] ignore patterns that miss secret-file variants
  - [ ] `git diff --staged` at every conflict
  - [ ] `-S` with what the change adds, not the function name
- Owed:
  - [ ] failure-log + gap-list lines for Stages 2 and 3
  - [ ] one line: why `319eff7` and `d71d551` differ
  - [ ] one line on what I checked at each conflict
  - [ ] Stage 2 cold-round conflict line

## 7. Cold checklist (no resources)
- [ ] Rebase a feature branch onto moved main, fast-forward merge
- [ ] Show before/after hashes, explain why they differ
- [ ] Prove the old commits still exist (`log <old tip>`, reflog)
- [ ] `rebase -i`: fixup, reorder, drop, reword in one go
- [ ] Verify a commit's content: `git show <ref>:<path>`
- [ ] Cherry-pick one commit with `-x` onto main
- [ ] Cherry-pick to a release branch, abort a wrong pick, find the right commit
- [ ] Abort a rebase. Abort a cherry-pick
- [ ] Say when rebase is forbidden
- [ ] At a conflict: `git log -- <file>` + `git show` before choosing
- [ ] After `git add`: `status --short` (must show `M`) + `diff --staged`
- [ ] Recover an old branch tip from reflog, rebuild with `--onto`
- [ ] After a clean rebase: `git grep -n <old name>`
- [ ] Run tsc + check script + grep BEFORE merge
- [ ] Diff against the teammate's tip, not `main` after merge
- [ ] Land with `git fetch`, `feat..origin/main` empty, `merge --ff-only`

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
- What two intents does a conflict hold? What must the result keep?
- Why did `tsc` pass while the script failed?
- Can I rename something on main? How?
- What does `--onto` do and not do?
- How do I find a branch tip after a rebase?
- Rebase done, main moved. What can happen? What command checks it?
- What does `git log A..B` print?
- What does `git fetch` change? What does it not change?
- `--ff-only` fails. What do I do? Why not plain `merge`?
- Push rejected. Why must I not force?
- Clean rebase step, still broken. How do I catch it?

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
- Conflict: `git log -- <file>`, `git show` → keep BOTH intents
- After `git add`: `status --short` shows `M`. `diff --staged` = commit content. `-` lines must be mine
- Before merge: `tsc` + check script + `git grep -n <old name>` + `git ls-files <debug>`
- Clean rebase can still break: renamed callers
- Mid-rebase fix: edit → `git commit --amend` → continue
- `rebase -i --onto <new base> <old base>` = move base only. All `pick` = no cleaning
- Lost tip: `git reflog` → `git log <base>..<tip>`
- Land: `git fetch` → `git rebase origin/main` → checks → `git log feat..origin/main` empty → `git merge --ff-only` → push
- Never force-push to fix a rejection
- `A..B` = in B, not in A
- Then do the cold checklist