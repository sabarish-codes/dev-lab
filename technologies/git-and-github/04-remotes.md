# Git: remotes (Stage 4)
Env: F:\git-lab\my-work, F:\git-lab\teammate-work, GitHub sabarish-codes/git-lab

## 1. Big picture
- Work so far was on my machine
- A team shares through a remote = a copy of the repo on a server (GitHub)
- Most Git trouble is the gap between my copy and theirs
  - rejected pushes
  - diverged branches
  - "works on my machine"

Three places hold history, not two:

```
 GITHUB (origin)              MY MACHINE
 ┌─────────────┐              ┌───────────────────────────────┐
 │ main        │              │ origin/main  bookmark of      │
 │ (shared     │ ◀── fetch ── │              GitHub's main at │
 │  truth)     │              │              last contact     │
 │             │              │ main         my own branch    │
 └─────────────┘              └───────────────────────────────┘
        ▲                                    │
        └────────────── push ────────────────┘
```

### What I learnt (my words)
- Nothing tells a teammate his branch was rewritten. His clone only knows after `git fetch`
- `fetch` shows `+ ...  (forced update)` when GitHub's branch moved non-fast-forward
- `reset --hard` is safe only if nothing of mine is lost
  - prove it by CONTENT (`git diff`), not by hashes
  - a rewritten commit = new hash, same change
- To fix a clone after a rewrite: make his branch equal GitHub's. Don't rebase (it brings dropped commits back)
- `git rebase --onto <where> <from, exclusive> <till>` = I choose both answers
  - I got confused by the shorthand `git rebase main`. Now clear
- Before any move that discards commits: give them a name, or confirm by content GitHub has them
- ❌ `.gitignore` to save my work → ✅ it only affects untracked files. Use a rescue branch

### What I did (one line per task)
| Task | What I did | Result |
|---|---|---|
| Drill 1 | ? unclear (not pasted) | ? unclear |
| Drill 2, my-work | cleaned `feat/order-tax`, pushed with `--force-with-lease` | PASS |
| Drill 2, teammate-work | checked `git diff`, then `reset --hard origin/feat/order-tax` | PASS |
| Cold round A | landed 2 commits on main, kept both sides at `limits.ts` | PASS |
| Cold round B | `rebase --onto` his `taxReport` commit onto GitHub's tip | PASS |

## 2. Key terms
| Term | Meaning |
|---|---|
| **origin** | nickname for the GitHub URL (`git remote -v`) |
| **origin/main** | remote-tracking branch. Bookmark of GitHub's main at last contact. Can't commit to it. Not live |
| **main** | my own branch |
| **Ahead N** | N commits I have, GitHub doesn't (not pushed) |
| **Behind N** | N commits GitHub has, I haven't integrated |
| **Diverged** | ahead and behind: both sides have unique commits |
| **Upstream / tracking** | link from local branch to `origin/<branch>`. Set by `-u` |
| **Forced update** | fetch line: remote branch moved, not a fast-forward |
| **Lease** | `--force-with-lease`: push only if GitHub is where my bookmark says |
| **Rescue branch** | branch whose only job is keeping commits alive |
| **Unreachable commit** | nothing points at it. Only reflog remembers, and it expires |

## 3. Commands
| Command | What it does | Touches |
|---|---|---|
| `git fetch` | downloads new commits, moves `origin/main` | only the bookmark. Always safe |
| `git pull` | fetch + integrate into current branch | my branch and files |
| `git pull --ff-only` | refuses anything but a fast-forward | my branch, safely |
| `git push` | uploads my commits, moves GitHub's branch | GitHub. Accepted only if fast-forward |
| `git push --force-with-lease` | push a rewritten branch | GitHub. Refused if I haven't seen its latest |

- `pull` = fetch + merge step. The extra step can surprise me
- `push -u origin main` linked local `main` to `origin/main`
- `origin/main` is only as fresh as my last fetch. "Behind 0" can be stale

Where to look:

    git remote -v
    git branch -vv
    git status -sb
    git ls-remote origin <branch>
    git log main..origin/main
    git log origin/main..main

| Command | Question |
|---|---|
| `git remote -v` | what is origin? |
| `git branch -vv` | what tracks what, ahead/behind |
| `git status -sb` | short status: `## feat/x...origin/feat/x [ahead 1]` |
| `git ls-remote origin <branch>` | GitHub's real tip, no fetch needed |
| `git log main..origin/main` | what does GitHub have that I don't? |
| `git log origin/main..main` | what do I have that GitHub doesn't? |

- `status -sb` can be stale. `ls-remote` is GitHub's real tip
- `git diff <a> <b> --stat` = do the final files differ?
- `git range-diff origin/main <mine> <theirs>` = pair up same changes

| range-diff mark | Meaning | Do |
|---|---|---|
| `=` | identical commit | nothing |
| `!` | rewritten copy (same change, new hash) | nothing, GitHub has it |
| `<` | only on the left | real work, or dropped on purpose? Decide |

### `rebase --onto` (two questions)
1. Which commits get copied? 2. Where do the copies go?

```
git rebase --onto <WHERE TO PUT THEM> <SKIP UP TO HERE, exclusive> <LAST TO COPY, inclusive>

git rebase main            = git rebase --onto main main feat
```

- `--onto X A B` copies the commits in `A..B`
- Preview first: `git log --oneline A..B`
- Third argument optional = branch I'm on
- Name the PARENT of the first commit I want. Naming it skips it

```
A ◀ B ◀ C ◀ D ◀ E     feat
git rebase --onto main C feat   → copies D, E
git rebase --onto main B feat   → copies C, D, E
```

When the two answers differ (my stats drill):
```
main:   53093fe ◀ [filters squashed] 9607620
stats:  53093fe ◀ e09fd51 ◀ 916446d ◀ be59338 ◀ 2d67330
                  └ filters ┘       └ stats ┘
git rebase --onto main feat/order-filters feat/order-stats → only 2 stats commits move
```
- Plain `rebase main` copies the filter commits too. Git can't tell the squash holds them

Rewrite in place (5 unpushed commits c1..c5):
- `git rebase -i c2` = edit c3..c5. Same as `--onto c2 c2 feat`
- `git rebase --onto c2 c4 feat` = drop c3, c4, keep c5
- ❌ `git rebase -i --onto feat c2 feat` → puts c3..c5 on top of c5 itself. Useless

### `reset --hard` moves the branch, not HEAD
```
before: HEAD ▶ feat/order-tax ▶ c5026fe     origin/feat/order-tax ▶ 060a736
git reset --hard origin/feat/order-tax
after:  HEAD ▶ feat/order-tax ▶ 060a736
```
- Also rewrites staging area and working files. `git status --short` clean first
- Old commits aren't deleted. Nothing points at them → reflog only

### Reachability + rescue branch
- A commit lives while a branch, tag, or descendant points at it
- Unreachable commits: reflog expires (about 30 days). Not 90. 90 is the limit for reachable ones. Reflog = safety net, not a plan
- Before a move that discards commits:

```
1. git range-diff ...             which commits are real?
2. git branch rescue/x <tip>      give them a name
3. git reset --hard <target>      now it's safe
4. cherry-pick / rebase --onto    put real work back on GitHub's tip
5. check, then delete rescue/x    only after confirmed
```

- One real commit R → `git switch feat/x`, `git cherry-pick R`
- Several → `git rebase --onto origin/feat/x <last copied commit> rescue/x`
- Uncommitted edits: `reset --hard` erases them, reflog can't return them. Commit or stash first

## 4. Scenarios

### Drill 1
- ? unclear (not pasted)

### Drill 2: clean a pushed branch, recover the teammate's clone
- **Task given:** `feat/order-tax` is up for review tomorrow morning. Reviewer wants no wip, no debug commit. Get GitHub's `feat/order-tax` into that state
- **Setup:** ? unclear (not pasted). Known: main `c1f923b`. His old commits `c5026fe`, `2eb01aa`, `a687be9`
- **Constraints in teammate-work:** no plain `git pull`, no `--force`, no push
- **Time box:** 15 min
- **Done when:**
  - `git ls-remote origin feat/order-tax` = `git rev-parse feat/order-tax`, in both clones
  - teammate-work `git status -sb` = `## feat/order-tax...origin/feat/order-tax`, no ahead/behind
  - `git --no-pager log --oneline feat/order-tax` has no wip, no debug
  - two answers in my own words

#### Part 1: my-work
- Cleaned the branch, pushed with `--force-with-lease`
- wip message reworded to `feat: add totalWithTax`
- GitHub + local = `060a7363f7d7ac75d85e0bb09eb87fa590e609be`. main still `c1f923b`
- `tax.ts` prints `20` and `220`. `tsc` ran before push. `tax.ts` ran after the push
- Reviewer first wanted 1 commit naming `taxAmount` and `totalWithTax`. Only in DONE WHEN, not in the task
  - I kept 2 commits (2 logical changes). Accepted
  - Lesson: a requirement that's only in DONE WHEN is the task's miss, but read DONE WHEN first
- Lease only works because I had fetched. Without it, GitHub would hold a commit I hadn't seen → refused
- Lease proves I've seen GitHub's latest. NOT that my teammate agrees
  - tell him before force-pushing a branch he's on

#### Part 2: teammate-work
- How does he know? He doesn't, until he fetches
- Fetch output:

      From https://github.com/sabarish-codes/git-lab
       + c5026fe...060a736 feat/order-tax -> origin/feat/order-tax  (forced update)

- `git status -sb` after fetch: ahead 3, behind 2. Diverged after `8ae0a4b`
- My answers:
  - `+` and `(forced update)` = GitHub's branch moved non-fast-forward
  - ahead 3 = he has 3 commits GitHub doesn't. behind 2 = GitHub has 2 he doesn't
- My idea: point HEAD at `origin/feat/order-tax`, delete the branch, recreate
  - works, but `git branch -d` refuses (his commits unreachable) → `-D` needed
  - shorter: `git reset --hard origin/feat/order-tax`
- Why not rebase: it replays his 3 commits, including wip + debug. They'd come back
- Check BEFORE reset: `git diff feat/order-tax origin/feat/order-tax`
  - only change: `-console.log("DEBUG tax");` in `src/utils/debugTax.ts`, deleted on purpose
  - so nothing of his is lost
- Commands and output:

      git status --short                         (clean)
      git rev-parse feat/order-tax               c5026fea6a8ca6d0448ccdea530f1507c0ddabab
      git reset --hard origin/feat/order-tax     HEAD is now at 060a736 docs: mention tax helpers in README
      git status -sb                             ## feat/order-tax...origin/feat/order-tax
      git rev-parse feat/order-tax               060a7363f7d7ac75d85e0bb09eb87fa590e609be
      git ls-remote origin feat/order-tax        060a7363f7d7ac75d85e0bb09eb87fa590e609be
      git --no-pager log --oneline feat/order-tax -4
        060a736 docs: mention tax helpers in README
        8c19668 feat: add totalWithTax
        8ae0a4b feat: add taxAmount
        c1f923b (origin/main) feat: add roundMoney helper

- **Result:** PASS
- **Did well:** wrote down old tip `c5026fea` first. Proved safety by content, not hashes
- **My one-liner:** reset was right because everything he had was already on GitHub. If the diff showed a real change GitHub lacks, check first
- ❌ my idea: save the work somewhere, add it to `.gitignore` → ✅ `.gitignore` only affects untracked files. His work is committed
  - correct: rescue branch + cherry-pick (see section 3)
- **Spot it fast next time:** `(forced update)` in fetch = branch was rewritten under me. Read before I choose

### Stage 4 cold round (PASS)
- **Rules:** no docs, no Google, no AI, no scrolling back. 40 min. Pass = no hints
- **Check order counts:** `tsc` + check script BEFORE any `git push`. After the setup, no `--force`, no `--force-with-lease`, no merge commits
- **Setup (summary):**
  - my-work: 2 local commits on main (`feat: add slugify`, `feat: raise MAX_ITEMS to 100 for the dashboard`) after pushing `feat: add limits`
  - teammate pushed `feat: raise MAX_ITEMS and add MAX_BULK_IMPORT for bulk imports` (same file, `MAX_ITEMS`)
  - I did NOT fetch in my-work, so my status was stale
  - teammate has 1 unpushed commit `feat: add taxReport` on `feat/order-tax`
  - I rewrote `feat/order-tax` on GitHub (`git commit --amend -m "docs: list tax helpers in README"`, `--force-with-lease`)
  - Check scripts: `%TEMP%\limits.ts`, `%TEMP%\taxreport.ts`
- **Write down before starting:** tip hashes of both my branches and his. ? unclear, not pasted

#### Task A: land my two commits on main
- **Task given:** my two commits on GitHub's main today. Straight history, no merge commits, no force, teammate's work intact
- **Done when (in my-work):**
  - after `git fetch`: `## main...origin/main`, no ahead/behind
  - `git ls-remote origin main` = `git rev-parse main`
  - straight line, `git rev-parse HEAD^@` = one hash
  - `git --no-pager log --format="%an: %s" -4`:
    - `Sabarish M: feat: raise MAX_ITEMS to 100 for the dashboard`
    - `Sabarish M: feat: add slugify`
    - `Shanks: feat: raise MAX_ITEMS and add MAX_BULK_IMPORT for bulk imports`
    - `Sabarish M: feat: add limits`
  - `npx tsc --noEmit` clean. `npx tsx $env:TEMP\limits.ts` prints `100`, `50`, `order-summary-report`. Both BEFORE push
  - marker check prints nothing
- **What happened:**
  - `limits.ts` conflicted on `MAX_ITEMS`. I kept both: mine `100` + his `MAX_BULK_IMPORT`
  - checks ran before a plain push `38764bd..24259d7`
  - GitHub + local = `24259d7d68f32361c39d332136bbe71256328ac0`
  - my commands before the conflict (fetch, rebase): ? unclear, paste starts after
- **Result:** PASS

#### Task B: recover the teammate's clone
- **Task given:** his `feat/order-tax` has one commit not on GitHub, and GitHub's branch changed under him. Get his work onto GitHub, no loss, no duplicates
- **Done when:**
  - `ls-remote` = `rev-parse feat/order-tax`, both clones. Update my-work with fast-forward only
  - after `git fetch`: `git --no-pager log --format=%s origin/main..origin/feat/order-tax` =
    `feat: add taxReport`, `docs: list tax helpers in README`, `feat: add totalWithTax`, `feat: add taxAmount`
  - `git rev-parse HEAD^@` = one hash in teammate-work
  - `tsc` clean. `taxreport.ts` prints `110,220`. Both in teammate-work BEFORE push
  - `git status -sb` clean in both, no ahead/behind
- **What I did:**
  - `git diff 060a736 origin/feat/order-tax` printed nothing → his old commit and GitHub's rewrite are the same change, different messages
  - only `taxReport` was real work
  - `git rebase --onto origin/feat/order-tax 060a736 feat/order-tax`
  - first try `060a736feat/order-tax` (missing space) → `invalid upstream`. Read it, fixed it
  - checks, then plain push (fast-forward, no force)
  - my-work: `git pull --ff-only`
- **Result:** both clones `46722eedd374277cb7ffa712d154c08b7886472c`. PASS
- **Did well:** every irreversible step preceded by its checks. First round this is true
- **Still owed:** from my-work paste `git status -sb`, `git rev-parse feat/order-tax`, `git ls-remote origin feat/order-tax`
- **Owed:** one line per task (what happened, what I chose and why). Tip hashes written before starting
- **Spot it fast next time:** `invalid upstream` = typo in the revision. Check spaces

## 5. Failure log
| Symptom | Cause | Fix |
|---|---|---|
| `(forced update)` on fetch | GitHub's branch was rewritten | read the diff, don't merge blindly |
| Ahead 3, behind 2 | diverged after a rewrite | compare content: `git diff`, `range-diff` |
| `git branch -d` refuses after plan to delete | his commits unreachable | not a bug. Check by content first. `reset --hard` is shorter |
| `rebase` would bring wip/debug back | it replays all his commits | `reset --hard origin/<branch>` after content check |
| `invalid upstream` | typo: `060a736feat/order-tax` | add the space |
| Checks ran after push | order slip | `tsc` + script BEFORE `git push` |
| Stale `status -sb` | never fetched | `git fetch` or `git ls-remote origin <branch>` |

## 6. Mistakes and gaps
- ❌ "rebase avoids new hashes" → ✅ rebase also copies wip/debug back
- ❌ `.gitignore` saves my work → ✅ only affects untracked files
- ❌ `git rebase main` and `--onto` seemed different → ✅ same thing. `main` answers both questions
- ❌ `git rebase -i --onto feat c2 feat` rewrites in place → ✅ `git rebase -i c2`
- ❌ reflog = "about 90 days" → ✅ about 30 for unreachable, 90 is the upper limit
- ❌ lease = teammate agrees → ✅ lease only proves I've seen GitHub's latest. Tell him first
- Closed in Stage 4:
  - checks after push/merge (passed cold)
  - recover a clone after a rewrite (passed cold)
- Open gaps to retest cold:
  - [ ] `merge --quit` vs `--abort` (Stage 8)
  - [ ] reading "not fully merged" as "merge it" (Stages 5 and 8)
  - [ ] ignore patterns that miss secret-file variants (Stages 6 and 8)
  - [ ] build a rescue branch + cherry-pick back (explained, not drilled)
- Owed:
  - [ ] Stage 4 failure-log lines, my own wording
  - [ ] one line per cold task + tip hashes
  - [ ] my-work three commands from cold round B
  - [ ] drill 1 and earlier Stage 4 tasks, not in paste

## 7. Cold checklist (no resources)
- [ ] Name the 3 places history lives
- [ ] Say what each of fetch, pull, push touches
- [ ] Read ahead/behind in `git status -sb` and `git branch -vv`
- [ ] List what GitHub has that I don't, and the reverse
- [ ] Get GitHub's real tip: `git ls-remote origin <branch>`
- [ ] Read a `(forced update)` fetch line
- [ ] Prove two branches have the same content: `git diff <a> <b>`
- [ ] Reset a clone to GitHub's branch safely: note old tip, clean status, content check
- [ ] Give commits a name before discarding them (`git branch rescue/x <tip>`)
- [ ] Write `git rebase --onto <where> <from, exclusive> <till>` and preview with `git log A..B`
- [ ] Rewrite a branch in place with `rebase -i`
- [ ] Land on a moved main: fetch, resolve conflict keeping both, checks, plain push
- [ ] Run `tsc` + script BEFORE every push

## 8. Say it aloud
- What is `origin/main`? Why isn't it live?
- What does `git fetch` change? What can't it change?
- Why can `pull` surprise me?
- When does GitHub accept a push?
- What does `(forced update)` tell me?
- What do ahead 3, behind 2 mean?
- Why is `reset --hard` safe in one case and not another?
- What does `--force-with-lease` prove? What does it not prove?
- Why must I not force-push a branch a teammate is on without telling him?
- `--onto`: what are the two questions? Which argument is exclusive?
- What does `git rebase main` expand to?
- How do I keep a commit alive before a risky move?
- Why not trust the reflog as a plan?

## 9. 60-second revision
- 3 places: GitHub `main` | `origin/main` (bookmark) | my `main`
- `fetch` = bookmark only. `pull --ff-only` = safe update. `push` = fast-forward only
- GitHub's real tip: `git ls-remote origin <branch>`
- `git log A..B` = in B, not in A
- `(forced update)` = branch rewritten. Compare content: `git diff`, `range-diff`
- Reset to GitHub: note old tip → `status --short` clean → `git diff` shows nothing real → `git reset --hard origin/<b>`
- Real work at risk: `git branch rescue/x <tip>` → reset → cherry-pick / `rebase --onto`
- `git rebase --onto <where> <after this> <till this>`. Middle one exclusive
- `git rebase main` = `--onto main main <branch>`
- Lease: need a fresh fetch. Tell the teammate first
- Order: `tsc` + check script → then `git push`. Never after
- Then do the cold checklist