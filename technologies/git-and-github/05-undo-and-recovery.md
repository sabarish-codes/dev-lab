# Git: undo and recovery (Stage 5)
Env: F:\git-lab\my-work, F:\git-lab\teammate-work, GitHub sabarish-codes/git-lab

## 1. Big picture
- I will push a wrong commit, delete a branch, or run something that looks like it destroyed work
- Calm recovery = pick the right undo for where the mistake is

Two questions pick the tool:
1. Where is the mistake? edit / staging / local commit / pushed commit
2. Does anyone else have it?
   - mine alone → I can rewrite
   - shared → I ADD to history

```
working tree ──add──▶ staging ──commit──▶ local commit ──push──▶ GitHub
  (edits)            (the draft)          (history)            (shared)
```

| Mistake is in | Undo | What it does |
|---|---|---|
| edit, not staged | `git restore <file>` | throws edit away. NOT recoverable |
| staged, not committed | `git restore --staged <file>` | unstage, keep edit |
| last local commit | `git commit --amend` | replace with new commit |
| local commits, not pushed | `git reset` | move branch pointer back |
| pushed commits | `git revert <hash>` | new commit that cancels the old one |
| a commit I "lost" | `git reflog` | find hash, name it again |
| half-done work | `git stash` | shelve uncommitted edits |

Three reset modes (all move the branch):
```
--soft    branch moves. staging + files stay   → undone changes still STAGED
--mixed   branch + staging reset (default)     → changes stay in files, UNSTAGED
--hard    branch + staging + files = target    → uncommitted work ERASED
```

Revert adds, never rewrites:
```
reset:     A ◀ B ◀ C ◀ D   →   A ◀ B                    C, D off the branch
revert D:  A ◀ B ◀ C ◀ D   →   A ◀ B ◀ C ◀ D ◀ D⁻¹      new commit undoes D
```

### What I learnt (my words)
- Pushed bug + others pulled it → can't reset/amend/restore. Force push = diverged history for others. Safe = revert
- `git revert` works on MY current tip. Bring main up to date first (`git pull --ff-only`)
- Work "lost" after `reset --hard` or `branch -D` → reflog. Name the commit first, then fix
- To split one messy commit: `reset --mixed HEAD~1`, then `git add <file>` by name, commit one file at a time
- Before `git restore`: `git diff <file>`. It has no undo
- ❌ "committed work can't come back" → ✅ committed = reflog. Uncommitted = gone

### What I did (one line per task)
| Task | What I did | Result |
|---|---|---|
| Drill 1 | found swapped min/max in diff, `git revert`, pushed | PASS |
| Drill 2 | cleanup snippet erased work, rescued from reflog, put on main | PASS |
| Drill 3 first try | `git add README.md` + `--amend` + `reset --hard origin/main` | wiped tree, restarted |
| Drill 3 steps given | `reset --mixed HEAD~1`, commit one file | taught, not passed cold |
| Drill 3 redo (stock) | split `tmp` into 2 commits, kept README TODO + devKeys.ts local | PASS (script ran after push) |
| stash demo | `git stash push -- README.md`, pop, diff then restore | done |
| Cold A | moved `auditStamp` off main to `feat/order-audit` | PASS |
| Cold B | reverted bad `tidy withTax`, stash around it | PASS |
| Cold C | proved `feat/order-ids` on main by diff, `-D` once | PASS |

## 2. Key terms
| Term | Meaning |
|---|---|
| **Reflog** | where HEAD has been in THIS clone. Local, expires |
| **Rescue branch** | name stuck on a commit so it can't be lost |
| **Revert** | new commit that is the exact inverse of an old one |
| **Fix forward** | hand-written fix commit instead of revert |
| **Stash** | shelf (stack) for uncommitted edits |
| **Squash merge** | puts branch work on main as ONE new commit. Branch's own commit not reachable from main |

## 3. Commands
| Command | Purpose |
|---|---|
| `git status` | often prints the right undo |
| `git reflog` | where HEAD has been |
| `git log --oneline --all` | what exists on any branch |
| `git diff` | what would I lose? |
| `git restore <file>` | discard unstaged edit (no undo) |
| `git restore --staged <file>` | unstage |
| `git reset --soft/--mixed/--hard <target>` | move branch, 3 modes |
| `git revert <hash>` | cancel a pushed commit |
| `git revert -e <hash>` | write the WHY in the message |
| `git branch rescue/x <hash>` | keep a commit alive |
| `git merge --ff-only <branch>` | bring commit back onto main |
| `git stash` / `git stash push -m "name"` | shelve tracked edits |
| `git stash push -- <path>` | shelve one path only |
| `git stash list` / `show -p` | see the shelf |
| `git stash pop` | restore top, drop it |
| `git stash apply` | restore, keep it |
| `git stash drop` | delete an entry |
| `git stash -u` | include untracked files (careful) |
| `git branch --no-merged origin/main` | local branches with unmerged commits |

Where to look, in order:
    git status
    git reflog
    git log --oneline --all
    git diff

Rules:
- Before any move that discards: check what I'd lose. `--hard`, `restore`, `branch -D` have no undo for uncommitted work
- Commits others have → add (revert). Commits only I have → rewrite
- Name a commit before moving away from it. Reflog is a net, not a plan

### Revert vs fix commit
| | `git revert <hash>` | hand-written fix |
|---|---|---|
| Does | exact inverse, automatic | I edit the file |
| Message | `Revert "<original>"` | whatever I write |
| Best when | whole commit is the problem | commit has good parts, or later commits built on it |
| Risk | conflict if later commits touched same lines | mis-fix by hand |
- Both ADD. Neither rewrites. That's the rule that matters
- Default revert message says what, not why → `git revert -e`
- Revert doesn't tell the author. Tell him

### Reflog limits
- Local to this clone
- Expires: about 30 days for unreachable commits (90 = upper limit)
- Knows commits only. Never-committed edit = unrecoverable

### Recoverable or not
| Lost | Recoverable? |
|---|---|
| committed work | yes, reflog |
| uncommitted edit erased by `reset --hard` / `restore` | NO |

### Before running a wiki cleanup snippet (`reset --hard`, `branch -D`)
    git log --oneline origin/main..HEAD
    git branch --no-merged origin/main
    git status --short
- Drill told me not to read it. In real work, read it

### Squash-merged branch: `-d` refuses
- Work is on main as a new commit. Branch commit not reachable → `not fully merged`
- Not a reason to merge. Not a reason to force blindly
- Prove by content: `git diff main feat/x`
  - no `+` lines = branch has nothing main lacks
  - one file: `git diff main feat/x -- <path>` empty = identical
- Then `-D` once, on that branch only
- `git diff A..B` = `git diff A B`. The `A..B` meaning is for `git log` only
- Three dots `main...feat/x` compares from the fork point. Wrong here: shows file as new

### Stash
```
edits ──git stash──▶ shelf (stack)     tree = clean
clean ◀─git stash pop─ shelf           edits back, entry removed
```
- Plain stash = tracked changes only. Untracked stay on disk
- Catch 1: conflict on pop → entry is KEPT, nothing lost
- Catch 2: stash is local and unnamed → `git stash push -m "..."`, pop same day
- Stash used to keep tree clean, then popped. Fine

## 4. Scenarios

### Drill 1: bad commit already on GitHub
- **Task given:** finance reports discounted totals on invoices wrong since this morning's release. Get main on GitHub correct today
- **Setup:** teammate pushed 2 commits: `refactor: simplify percent clamp in discountedTotal`, `feat: add shippingFee`. Don't read the code. My tip `24259d7`. Check script `%TEMP%\money-check.ts`
- **Constraints:**
  - nobody force-pushes, not even `--force-with-lease`
  - two teammates already pulled main
  - `tsc` + script BEFORE push. After = failure
- **Time box:** 20 min. Docs ok, no AI
- **Done when:**
  - `tsc` clean. Script prints `180`, `0`, `89`, `99`
  - after `git fetch`: `## main...origin/main`
  - `ls-remote origin main` = `rev-parse main`
  - straight line, `HEAD^@` one hash
  - `git --no-pager log --format=%s -4`: new commit of mine, `feat: add shippingFee`, `refactor: simplify percent clamp in discountedTotal`, `feat: raise MAX_ITEMS to 100 for the dashboard`
  - teammate-work `git pull --ff-only` matches GitHub
- **What I did:**
  - `git fetch` → main behind 2
  - inspected the diff, found the bug:

        -  const safePercent = Math.min(Math.max(percent, 0), 100);
        +  const safePercent = Math.max(Math.min(percent, 0), 100);

  - ruled out reset/amend (others have the commits) and force push (diverged histories)
  - chose `git revert`
- **What happened:**
  - 1st `git revert` printed "nothing added to commit". Local main was behind, file didn't have the bad change
  - `git pull --ff-only` fixed it. Then revert worked
  - message: `Revert "refactor: simplify percent clamp in discountedTotal"`
  - push `f04fb6b..910a69d`. teammate-work fast-forwarded
- **Result:** PASS. GitHub = local = `910a69dca9f3dc2116bde67e8ad6c72a321ff7e1`. Script `180, 0, 89, 99`. Checks before push
- **My question:** why revert, not a plain fix commit? → table in section 3. Both valid
- **Did well:** found bug myself from `git log main..origin/main -p`. Ruled out reset and force for the right reason
- **Gaps:** revert message says what, not why (`git revert -e`). Shanks needs to be told
- **Spot it fast next time:** `nothing added to commit` on revert = local behind. Pull first

### Drill 2: work vanished after a cleanup snippet
- **Task given:** Monday I left 2 things unpushed: branch `feat/order-labels` (`feat: add labelText`, `feat: add labelLines`, `docs: mention label helpers in README`) and 1 commit on main `feat: add printer DPI constant`. Both needed for today's release. Get them onto GitHub's main
- **Setup:** built both, wrote down tips, then ran the wiki cleanup as-is (don't read):

      git switch main
      git reset --hard origin/main
      git branch -D feat/order-labels

- **Constraints:**
  - no `--force`, no `--force-with-lease`, no merge commits
  - `tsc` + script BEFORE push
  - recovery branch deleted with `-d`, never `-D`
- **Time box:** 20 min
- **Done when:**
  - `tsc` clean. `%TEMP%\labels.ts` prints `#7 Asha`, `#1 Ravi|#2 Meena`, `300`
  - `## main...origin/main`, `ls-remote` = `rev-parse`
  - straight line, `HEAD^@` one hash
  - log -4: `docs: mention label helpers in README`, `feat: add labelLines`, `feat: add labelText`, `feat: add printer DPI constant`
  - `git branch` lists only the 6 expected
  - `git status --short` only `?? notes.tmp`
- **What happened:**
  - my work gone. `git reflog` gave `a38d9bc` (labels tip) and `01f252f` (printer commit)
  - made a branch for each, before touching anything
  - rebased main, merged with `--ff-only`, pushed
  - exact commands ? unclear (not pasted)
- **Result:** PASS. `910a69d..c589e4a`. GitHub = local = `c589e4a82f18e607914ff0699d1ebc3ad0602d36`
- **Did well:** named the commits first, then fixed. `-d` for both branches
- **Gaps:**
  - I cherry-picked `01f252f` → copy `8e454d2`. Its parent was `910a69d` = main, so `git merge --ff-only 01f252f` was simpler. Check the parent first
  - read a wiki snippet before running it, next time
- **Spot it fast next time:** work missing after `reset --hard` / `branch -D` → `git reflog`, name the hash

### Drill 3: split a messy commit, keep local edits out
- **Task given (orderAge version):** release is cut from main this evening, `orderAgeDays` must be on GitHub's main. One local commit `wip stuff` (with `orderAge.ts` + `scratch.ts` holding `fake-token-8841`) + uncommitted README TODO + `DEBUG` line in `server.ts`
- **End state:**
  - GitHub main: ONE new commit adding only `src/utils/orderAge.ts`, `type: summary` prefix, names `orderAgeDays`. `fake-token` nowhere in GitHub history
  - clone: README line `TODO: document orderAgeDays` still uncommitted, `scratch.ts` untracked, `notes.tmp` untouched
  - gone: DEBUG line
- **Rules:** no force flags, no merge commits, no `-D`, `tsc` + script before push
- **First try (wrong):**
  - ❌ `git add README.md` then `git commit --amend` → TODO went into the commit
  - ❌ `scratch.ts` stayed in the commit (token would reach GitHub)
  - ❌ `git reset --hard origin/main` → wiped README TODO, `scratch.ts`, working files
  - commit `f8e9734` survived in reflog only
- **Steps I was given (last hint rung):**

      git branch rescue/age f8e9734
      git merge --ff-only rescue/age
      git reset --mixed HEAD~1
      git add src/utils/orderAge.ts
      git commit -m "feat: add orderAgeDays helper"

  - `6d0dd06` holds only `orderAge.ts`. This counts as TAUGHT, not passed cold
- **Cleared the drill and redid with new files** (stock):
  - `git reset --hard origin/main`, removed `scratch.ts`, `age.ts`, `git branch -D rescue/age` (checked it held only lab commits)
- **Redo, task given:** teammate needs `stockStatus` + `stockLabel` on main today. One commit `tmp` has `stock.ts`, `stockLabels.ts`, `devKeys.ts` (`fake-key-7731`). Plus uncommitted README TODO + DEBUG in `server.ts`. My tip `332148d`
- **Redo end state:**
  - GitHub main: 2 new commits. Older = only `stock.ts`, `feat:` naming `stockStatus`. Newer = only `stockLabels.ts`, `feat:` naming `stockLabel`. `fake-key` not in history
  - clone: README `TODO: document stockStatus` uncommitted, `devKeys.ts` untracked
  - gone: DEBUG line
- **Redo done when:** script prints `out`, `low`, `ok`, `Low stock`. `git show --stat` of each commit lists one file. `git status --short` = ` M README.md`, `?? notes.tmp`, `?? src/utils/devKeys.ts`
- **What I did:**
  - `reset --mixed HEAD~1`
  - committed `stock.ts`, then `stockLabels.ts`, staged by name
  - `git diff -- src/server.ts` THEN `git restore src/server.ts`
  - push `c589e4a..8625bc1`
- **Result:** PASS on outcome. GitHub = local = `8625bc1531fc670099d550b19f92cac29e494127`. `12fa79a feat: add stockStatus`, `8625bc1 feat: add stockLabel`. Both `show --stat` list one file
- **Ordering miss:** `tsc` ran, but `stock.ts` script ran AFTER the push. Counts as a miss
- **Did well:** diff before restore
- **Gaps:** script before push. DONE WHEN outputs had to be pasted afterwards
- **My feedback:** the task text was spread over constraints and checks → asked for one plain task description. Done in the rewrite
- **Spot it fast next time:**
  - junk file in a commit → `reset --mixed HEAD~1`, stage by name
  - `git show --stat` must list ONE file

### stash demo + variation
- **Demo:** README had an uncommitted TODO

      git stash list
      git stash
      git status --short
      git stash list
      git stash pop

- **Variation I did:**

      Add-Content src/server.ts '// temp'
      git stash push -- README.md
      git status --short          → only src/server.ts modified
      git stash list              → stash@{0}: WIP on main: 8625bc1 feat: add stockLabel
      git stash pop
      git diff src/server.ts
      git restore src/server.ts

- Result: README + server.ts restored on pop, then server.ts edit discarded after diff. OK

### Stage 5 cold round (PASS)
- **Rules:** no docs, no Google, no AI, no scrolling back. 45 min. Pass = no hints. No force flags, no merge commits. `-D` only in Task C
- **Setup (summary):**
  - Part 0: cleared drill 3 leftovers (`git restore README.md`, removed `devKeys.ts`)
  - Part 1: `feat/order-ids` squash-merged as `feat: add nextOrderId (#14)`. `feat/order-notes` has `feat: add noteText`, `feat: add noteLines`
  - Part 2: teammate pushed `refactor: tidy withTax`, `feat: add priceLabel`
  - Part 3: local `feat: add auditStamp` on main + uncommitted `withDiscount` in `pricing.ts`
  - Check script `%TEMP%\cold5.ts`
  - Tip hashes written before starting: ? unclear (not pasted)
- **In-progress work** in `pricing.ts` must survive all three tasks

#### Task A: commit on the wrong branch
- **Task given:** `feat: add auditStamp` is on main but meant for its own branch. It must reach GitHub as `feat/order-audit`, and main must not carry it
- **Done when:**
  - `ls-remote origin refs/heads/feat/order-audit` prints a hash
  - `git --no-pager log --format=%s -2 origin/feat/order-audit` = `feat: add auditStamp`, `feat: add priceLabel`
  - `git show --stat --format=%s origin/feat/order-audit` lists only `src/utils/audit.ts`
  - `git --no-pager log --oneline origin/main --grep=auditStamp` prints nothing
- **What I did:**
  - 1st `git reset --mixed 484a60f` did nothing (already there)
  - `git reset --mixed b85594e` did the work
  - new branch `feat/order-audit`, committed `audit.ts`, pushed
- **Result:** PASS. `a0f119a` on `feat/order-audit`. Uncommitted `pricing.ts` edit survived the branch switch
- **Note:** `tsc` ran, script didn't. Not counted: Task A DONE WHEN lists no script. The reviewer said his intro wording was broader than his DONE WHEN

#### Task B: bad commit on GitHub
- **Task given:** finance reports totals with tax come out LOWER than net. Cause is in a commit the teammate pushed this morning. Fix main on GitHub today. Two teammates already pulled it. The commit after the bad one is good and must stay
- **Done when:**
  - `tsc` clean. `cold5.ts` prints `110`, `Rs 110.00`, `8`. Both BEFORE push
  - `git --no-pager log --format=%s -4 origin/main`: `Revert "refactor: tidy withTax"`, `feat: add priceLabel`, `refactor: tidy withTax`, `feat: add nextOrderId (#14)`
  - straight line, `HEAD^@` one hash
  - `ls-remote origin main` = `rev-parse main`
  - `git grep -n withDiscount origin/main` prints nothing. `Select-String -Path src/utils/pricing.ts -Pattern withDiscount` finds the line
- **What I did:**
  - found `26bd318 refactor: tidy withTax` by reading diffs. `+` to `-` flip in `withTax`
  - `git revert` refused: uncommitted changes in `pricing.ts`
  - read the error → stash → revert → `tsc` + `cold5.ts` → push → `git stash pop`
- **Result:** PASS. main `1832984`. Pop merged cleanly, `withDiscount` not on origin/main
- **Did well:** read the refusal, used stash at the right moment. Reverted, not reset, because others had it
- **Gap:** revert message says what, not why → `git revert -e`

#### Task C: branch cleanup
- **Task given:** local branches whose work is already on GitHub main → delete. Local branch whose work is NOT on main → keep, publish under its own name. Leave `feat/order-export`, `feat/order-filters`, `feat/order-notify`, `feat/order-tax`, `release/1.0` alone. `git branch -D` on ONE branch only, after a command shows its content is on main. Paste that command. Uncommitted `pricing.ts` work must survive
- **Done when:**
  - `git branch` has no `feat/order-ids`, still lists the other 7
  - `ls-remote origin refs/heads/feat/order-notes` = `rev-parse feat/order-notes`
  - `ls-remote origin refs/heads/feat/order-ids` prints nothing
  - `git show origin/main:src/utils/ids.ts` prints the file. `git grep -n noteText origin/main` prints nothing
  - paste the command that proved `feat/order-ids` was on main
  - after fetch: `## main...origin/main`. `git status --short` = ` M src/utils/pricing.ts`, `?? notes.tmp`
- **What I did:**
  - `git diff main feat/order-ids` → only `-` lines (deleted `priceLabel.ts`, because main is newer). No `+` = nothing main lacks
  - `-- src/utils/ids.ts` form printed nothing
  - `git branch -d feat/order-ids` refused: not fully merged (squash merge)
  - `git branch -D feat/order-ids` once
  - `feat/order-notes` pushed yesterday (terminal closed, command not pasted). `bab580553c12d56645256c53448a591007e5b27d`
  - `feat/order-audit` kept, tracks `origin/feat/order-audit`
  - stashed untracked + tracked early to clean the tree, popped at the end
- **Result:** PASS. Five named branches same hashes. main still `1832984`. `stash list` empty after pop
- **Did well:** proof first, then `-d`, read the refusal as a squash-merge fact, `-D` on one branch
- **Gaps:**
  - stash was unneeded for Task C. Unnamed stash overnight is easy to forget → `git stash push -m "..."`
  - push command for `feat/order-notes` not pasted → can't confirm no force flag
  - one line per task: ? unclear (not written)

## 5. Failure log
| Symptom | Cause | Fix |
|---|---|---|
| Discounts wrong after a release | `Math.max(Math.min(percent,0),100)` swapped | `git revert` (others have it) |
| `git revert` → `nothing added to commit` | local main behind | `git pull --ff-only`, revert again |
| Work missing after cleanup snippet | `reset --hard` + `branch -D` | `git reflog`, name hash with a branch |
| `scratch.ts` with token still in commit | `git add README.md` + amend, never split | `reset --mixed HEAD~1`, stage by name |
| TODO line committed by mistake | staged README | stage only the needed file |
| `reset --hard origin/main` wiped files | uncommitted work | commit/stash first. Not recoverable |
| `reset --mixed <current hash>` did nothing | already at that commit | reset to the PARENT you want |
| `git revert` refused | uncommitted edits in same file | `git stash`, revert, `stash pop` |
| `git branch -d` → not fully merged | squash merge | `git diff main <branch>`, then `-D` once |
| Script ran after push | order slip | `tsc` + script BEFORE `git push` |
| Unnamed stash left overnight | easy to forget | `git stash push -m`, pop same day |

## 6. Mistakes and gaps
- ❌ `git add README.md` then amend → ✅ stage only the file the commit is for
- ❌ `--hard` to "start again" → ✅ `--mixed`. `--hard` erases uncommitted work
- ❌ `git diff A..B` means "in B not in A" → ✅ same as `git diff A B`. That meaning is for `git log`
- ❌ `main...feat/x` to check a squash → ✅ compares from fork point. Use `main feat/x`
- ❌ cherry-pick where `--ff-only` fits → ✅ check the commit's parent first
- ❌ revert message is enough → ✅ add the WHY (`git revert -e`), tell the author
- Closed in Stage 5:
  - not fully merged read as "merge it" (passed cold)
  - checks after push (passed cold; slipped once in drill 3, retest Stage 8)
- Open gaps to retest cold:
  - [ ] `merge --quit` vs `--abort` (Stage 8)
  - [ ] ignore patterns that miss secret-file variants (Stages 6 and 8; paste ended mid-line, check)
  - [ ] `restore --staged` and `reset --soft` (explained, `--soft` not used)
  - [ ] a conflict on `stash pop`
- Team habit, no command tests it: message a teammate before rewriting a branch he is on
- Owed (mine to write):
  - [ ] Stage 4 + Stage 5 failure-log lines in my wording
  - [ ] one line per cold task
  - [ ] cold round tip hashes

## 7. Cold checklist (no resources)
- [ ] Pick the undo tool from the two questions
- [ ] Revert a pushed bad commit. Pull first. Write the why with `-e`
- [ ] Find a lost commit in reflog, name it with a branch
- [ ] Split one commit into two: `reset --mixed HEAD~1`, stage by name
- [ ] Keep a junk file out of GitHub history
- [ ] Move a commit from main to its own branch and publish it
- [ ] `git diff <file>` before `git restore <file>`
- [ ] Stash one path, list, pop. Name stashes with `-m`
- [ ] Prove a squash-merged branch is on main by content, then `-D` once
- [ ] `tsc` + check script BEFORE every push
- [ ] Say what `--soft`, `--mixed`, `--hard` each leave behind
- [ ] Say what the reflog can and cannot recover

## 8. Say it aloud
- Two questions that pick the undo tool?
- Pushed bad commit, others pulled it. What do I do, and why not reset?
- `--soft` vs `--mixed` vs `--hard`?
- What does `git revert` add? Why does it work for shared history?
- `revert` says `nothing added to commit`. Why?
- What does the reflog know? What can it never recover?
- How do I make a commit survive a risky move?
- Why does `-d` refuse after a squash merge? How do I prove the work is on main?
- Why `git diff` before `git restore`?
- What does plain `git stash` leave on disk? What does `-u` change?
- Why does `git revert` refuse with uncommitted edits? What do I do?
- What do I check before running a `reset --hard` snippet?

## 9. 60-second revision
- Where is the mistake? Does anyone else have it? Mine → rewrite. Shared → add
- Pushed bad commit: `git pull --ff-only` → `git revert <hash>` (`-e` for why) → `tsc` + script → `git push`
- Lost commit: `git reflog` → `git branch rescue/x <hash>`
- `reset --soft` = staged | `--mixed` = unstaged | `--hard` = erased
- Split a commit: `git reset --mixed HEAD~1` → `git add <file>` → commit, one file each
- Before `git restore`: `git diff <file>`
- Before `reset --hard` / `branch -D`: `git log origin/main..HEAD`, `git branch --no-merged origin/main`, `git status --short`
- Squash-merged branch: `git diff main <branch>` no `+` lines → `-D` once
- Stash: `git stash push -m "name"`, `git stash list`, `git stash pop`
- Revert blocked by local edits: stash, revert, pop
- Order: checks → push. Never after
- Then do the cold checklist