# Git: core model + reading history
Env: F:\git-lab\my-work (orders-api, Express + TS)

## 1. Big picture
- **Problem:** many files + many people + time
- Need:
  - save checkpoints → go back to any
  - work in parallel → combine later
  - know who changed what, and why
- **Version control** = tracking changes in a repo over time, by many people
- Commits = checkpoints for saved changes
- Commits cannot be edited. An edit = new commit
  - explains rebase, reset, amend later

Git = database of snapshots:

```
42c527b ◀── 8dda2c2 ◀── 4750707 ◀── ... ◀── e8d7e27
scaffold                                     latest
arrow = "my parent is"
box = full snapshot + author + message + parent
```

- Hash (like `e8d7e27`) = ID calculated from commit content
- All of it lives in hidden `.git`
- Delete `.git` → history gone, files stay

Three places a change lives:

```
 WORKING TREE        STAGING AREA         REPOSITORY (.git)
 files I edit        draft of next        permanent
                     commit               snapshots
      │ ──git add──▶      │ ──git commit──▶     │
      └──── git diff ─────┘                     │
                          └─ git diff --staged ─┘
```

- Why staging exists:
  - several changes at once (bug fix + debug log)
  - stage only the fix
  - without it, every commit = "everything I touched"

Branch + HEAD = just pointers:

```
HEAD ──▶ main ──▶ 28c0728
```

- Branch = name stuck on latest commit. New commit moves it
- HEAD = "you are here". Points at current branch
- A commit moves the branch HEAD is on, not HEAD itself
- Proof: `(HEAD -> main)` on a commit

## 2. Key terms
| Term | Meaning |
|---|---|
| **Working area** | files as I edit them |
| **Staging area** | pre-draft of the next commit |
| **Repository** | saved changes (commits) |
| **Commit** | snapshot + author + message + parent |
| **Hash** | commit ID, from its content |
| **Branch** | pointer to latest commit |
| **HEAD** | pointer to current branch |
| **Tracked** | in last commit or in staging |
| **Untracked** | new file. Git sees it, not tracking |
| **HEAD~1** | one parent back from HEAD |

- `git add` on an untracked file = starts tracking it
- Status: `??` = untracked

## 3. How it works (end to end)

```
edit file → git status          (what changed, where?)
          → git diff            (what exactly?)
          → git add             (into the draft)
          → git diff --staged   (check the draft)
          → git commit          (make snapshot)
          → git log / git show  (look at history)
```

| Question | Command |
|---|---|
| Where is each change now? | `git status` |
| What did I edit, unstaged? | `git diff` |
| What will the commit hold? | `git diff --staged` |
| What happened before? | `git log`, `git show <id>` |

Basic commands:
| Command | Purpose |
|---|---|
| `git status` | what changed, and where |
| `git add` | move to staging |
| `git diff` | working area vs staging |
| `git diff --staged` | staging vs repo |
| `git log` | commit history |
| `git show` | detail of one commit |
| `git show main` | same as `git show HEAD` |

- `git show main` = `git show HEAD`
  - I tried `main` because branch = latest commit
  - HEAD points at main

Every commit has 3 names:

```
e8d7e27 ◀── 28c0728 ◀── 75f94b1 ◀── 5e729ea ◀── main, HEAD
by hash:      5e729ea
by position:  HEAD   = 5e729ea
              HEAD~1 = 75f94b1
              HEAD~2 = 28c0728
```

- `log`, `show`, `diff` accept all 3 names

History reading (my notes):
| Command | Purpose |
|---|---|
| `git --no-pager log` | all commits |
| `git --no-pager log --oneline` | one line each, short hash (daily) |
| `git --no-pager log --pretty=oneline` | one line each, full 40-char hash |
| `git --no-pager log -p` | what changed in each commit |
| `git --no-pager log --stat` | how many + which files changed |
| `git --no-pager log --grep=".."` | find by commit message |
| `git --no-pager log -- .\filepath` | commits done on the file |
| `git --no-pager log -S string` | commits where string added/removed |
| `git --no-pager diff commit commit` | diff of 2 commits (long output) |
| `git --no-pager diff commit commit --name-status` | changed file names only |
| `git --no-pager show --stat <id>` | one commit only |

- `A` = added, `M` = modified (`--name-status`)
- `git log --stat <id>` starts at id, walks all parents
- `git show --stat <id>` = that commit only
- My note typed `git -no-pager diff ...` (one dash). ? unclear if typo

## 4. Task log

### Flow drill: one change, end to end
- **Task given:** take edit in `src/config.ts` through whole flow
- **What I did:**

      git add src/config.ts
      git diff
      git --no-pager diff
      git --no-pager diff --staged
      git commit -m 'feat: add servicename to config'
      git --no-pager show --stat

- **What happened:**
  - after add: `warning: in the working copy of 'src/config.ts', CRLF will be replaced by LF the next time Git touches it`
  - `git diff` after add = empty
  - `diff --staged` showed `+export const serviceName = "orders-api";`
  - commit: `[main 28c0728] feat: add servicename to config`
  - show --stat: `src/config.ts | 1 +`, `1 file changed, 1 insertion(+)`
- **Why diff was empty:** staging = working tree after add
- **Model after:** `e8d7e27 ◀── 28c0728`. main moved forward. Old commits untouched
- **Did well:** my own definitions of `diff` and `diff --staged` were right
- **Gap:** message says `servicename`, code says `serviceName`
  - message must use exact identifier, so log search finds it
  - fix by reword in Stage 3
- **Spot it fast:** empty `git diff` after add = all staged

### Task 1: two changes, two commits
- **Task given:** two unrelated changes pending. Commit as 2 commits
  - create `.env.example` with `PORT=3000`
  - append `## Endpoints` list to `README.md`
  - no `git add .`, no `git commit -a`
  - style `type: summary`, exact names
- **Reference:** Pro Git 2.2. Time box 10 min. Time taken ? unclear
- **Commands I ran:** ? unclear (only checks pasted)
- **Result:** PASS. Hints used: none mentioned

      git status
      On branch main
      Your branch is ahead of 'origin/main' by 3 commits.
      nothing to commit, working tree clean

      git --no-pager log --oneline -3
      5e729ea (HEAD -> main) docs: add endpoints in README.md
      75f94b1 chore: add .env.example
      28c0728 feat: add servicename to config

- `show --stat HEAD` = `README.md | 6 ++++++`
- `show --stat HEAD~1` = `.env.example | 1 +`
- 6 insertions = heading + 4 endpoint lines + blank
- **Did well:**
  - each commit = exactly one file
  - messages: prefix + verb + exact name
  - worked out tracked vs untracked myself
  - `.env.example` untracked, needed first add
  - `README.md` tracked, showed as modified
- **Why it matters:** either change can be reverted alone
- **Ahead by 3** = `28c0728`, `75f94b1`, `5e729ea`. Local only. Not pushed
- **Spot it fast:** new file = `??`. Edited file = modified

### Task 2: find things in history
- **Task given:** teammate asks 5 questions about orders-api history
  - answer using only Git commands
  - no GitHub web UI, no scrolling through files
  - paste the command + answer for each
- **Constraints:** 1 or 2 commands per question. Use `--no-pager`
- **Reference:** Pro Git 2.3. Time box 15 min. Time taken ? unclear
- **Done when:** every answer has the command and its real output

**The 5 questions**
1. Which commit first added the `POST /orders` route? (hash and message)
2. Which files did the commit `add logger middleware` touch, and how many lines each?
3. What exactly did the commit `more stuff` change? Paste the diff, then say what it did in one line
4. How many commits have touched `src/routes/orders.ts`?
5. Between scaffold commit `42c527b` and HEAD, which files were added in total?

#### First submit: FIX AND RESUBMIT
| Q | What I did | Verdict |
|---|---|---|
| 1 | `git --no-pager log .\src\routes\order.ts` → `4750707 orders route` | ❌ |
| 2 | `git log --pretty=oneline`, then `git log --stat commitid` → `logger.ts`, 6 insertions | ✅ |
| 3 | "i dont know" | not tried |
| 4 | "i dont know" | not tried |
| 5 | "i dont know" | not tried |

- Q1 ❌: that is when the file was created, not when the POST route was added
- Q1 path typo: `order.ts` vs `orders.ts`
- Q2 flaw: `log --stat <id>` walks all parents. Use `git show --stat <id>`
- Q3-5: had the tools, did not try. Read docs first, then attempt
- **Hint used:** 1 nudge. Pro Git 2.3 "Limiting Log Output"
- **Gap:** first commit touching a file ≠ commit that introduced a piece of code

#### Resubmit: PASS
| Q | Command | Answer | Verdict |
|---|---|---|---|
| 1 | `git log -S ordersRouter.post` | `c69df81 fix` | ✅ |
| 2 | `git --no-pager log --stat --grep="add logger middleware"` | `a8cc124`, `src/middleware/logger.ts`, 6 insertions | ✅ |
| 3 | `git --no-pager log -p --grep="more stuff"` | `891cfa0`, 2 added lines | ✅ |
| 4 | `git --no-pager log --pretty=oneline -- .\src\routes\orders.ts` | 3 commits | ✅ |
| 5 | `git --no-pager diff 42c527b HEAD --name-status` | 7 `A`, `src/server.ts` is `M` | ✅ |

- Q1 path: first tried `git --no-pager log -p -- .\src\routes\orders.ts`
  - saw the `fix` diff with the POST route
  - then found `-S` in docs
- Q3 diff:
  - `+import { logger } from "./middleware/logger";`
  - `+app.use(logger);`
  - my line: "Add logger middleware to log the requests hitting the app"
- Q4 commits:
  - `81bbbb5 filter orders by status`
  - `c69df81 fix`
  - `4750707 orders route`
- Q5 files added:
  - `.env.example`, `README.md`, `src/config.ts`
  - `src/data/orders.ts`, `src/middleware/logger.ts`
  - `src/routes/orders.ts`, `src/utils/validate.ts`
- **Did well:**
  - went back to docs after the nudge, found `-S`
  - Q5: `server.ts` already existed, so `M` not `A`
- **Gaps:**
  - Q1 needed a nudge. `-S` not cold yet
  - Q3: that commit only switched logger on
    - file created earlier in `a8cc124`
    - `a8cc124` alone changes nothing at runtime
    - undo `a8cc124` alone → import breaks
  - Q4: `--pretty=oneline` = 40-char hash. Use `--oneline`
- **Spot it fast:**
  - vague message (`fix`) → `-S string`
  - read the diff, not the message

## 4b. Keeping files out of Git (.gitignore)
- Why: secrets, logs, build output, `node_modules` must never enter history
- Once a secret is committed, it stays in history even after deleting the file
- Cleanup is Stage 6. Cheaper to never commit it

```
new file ──▶ untracked ──▶ git status lists it ──▶ git add . stages it
                 │
                 └─ matches .gitignore pattern ──▶ Git acts as if it isn't there
```

| Pattern | Matches |
|---|---|
| `.env` | that exact file |
| `logs/` | the whole logs folder |
| `*.log` | any file ending in `.log`, any folder |

- `.gitignore` lives at repo root. It is committed, so the team shares the rules
- It only affects **untracked** files
- `git check-ignore -v <path>` = prints the exact rule + line that matches
- No output = no rule matches

### Task 3: ignore logs and secrets
- **Task given:** app will write logs and read `.env`. Make sure none can be committed by accident. Commit the rule
- **Spec:**
  - create `logs/app.log` containing `started`
  - create `debug.log` in repo root
  - create `.env` containing `API_KEY=fake-123`
  - edit `.gitignore` so none of the three shows in `git status`
  - commit the rule
- **Constraints:**
  - edit only `.gitignore`
  - no `git add .` to test. Use `status` and `check-ignore`
  - key is fake. Never a real secret in a lab
- **Reference:** Pro Git 2.2 "Ignoring Files" (5 min). Time box 10 min
- **Done when:**
  - `git status --short` prints nothing
  - `git check-ignore -v .env logs/app.log debug.log` shows a rule for each of the 3
  - `git --no-pager show --stat HEAD` lists only `.gitignore`
- **What I did / output / result / time:** ? unclear (not pasted)
- **Spot it fast next time:** file in `git status` as `??` that should be hidden → `git check-ignore -v <path>`

## 5. Failure log
| Symptom | Cause | Fix |
|---|---|---|
| Wrong commit for "who added POST route" | used file history, not code search | `git log -S ordersRouter.post` |
| Commit message `fix` hides meaning | vague message | `-S string`, read diff |
| Wrong path `order.ts` | typo in file name | `orders.ts`, paste what I ran |
| `git log --stat <id>` too long | walks all parents | `git show --stat <id>` |
| `--pretty=oneline` too long | full 40-char hash | `--oneline` |
| Message `servicename`, code `serviceName` | not exact identifier | use exact name. Reword in Stage 3 |
| CRLF warning on add | ? unclear (not explained in session) | ? unclear |
| Secret/log shows as `??` in status | no ignore rule | add pattern to `.gitignore`, check with `git check-ignore -v` |
| Deleted a committed secret, still in history | commits never change | history cleanup (Stage 6) |

## 6. Mistakes and gaps
- ❌ first commit on file = commit that added the code → ✅ `-S string` finds it
- ❌ trust commit message → ✅ read the diff
- ❌ `--pretty=oneline` daily → ✅ `--oneline`
- ❌ `git log --stat <id>` for one commit → ✅ `git show --stat <id>`
- ❌ message `servicename` → ✅ `serviceName`
- ❌ gave up on Q3-5 → ✅ read docs first, then try
- Open gaps to retest cold:
  - [ ] `-S` without hint
  - [ ] `--name-status` between 2 commits
  - [ ] count commits touching a file
  - [ ] `git show --stat` vs `log --stat`
  - [ ] reword `servicename` commit (Stage 3)

## 7. Cold checklist (no resources)
- [ ] Take one edit: status → diff → add → diff --staged → commit
- [ ] Commit 2 unrelated changes as 2 commits, no `add .`
- [ ] Explain tracked vs untracked
- [ ] Find commit that first added a code string
- [ ] Show files + lines changed in one commit
- [ ] Show diff of one commit
- [ ] Count commits touching one file
- [ ] List files added between 2 commits
- [ ] Find commits by message text
- [ ] Name a commit by hash, `HEAD`, `HEAD~2`
- [ ] Ignore a file, a folder, and `*.log`. Prove each with `git check-ignore -v`

## 8. Say it aloud
- What problem does Git solve?
- Why can't a commit be edited? What happens instead?
- 3 places a change lives. Which command moves between each?
- Why does staging exist?
- `git diff` vs `git diff --staged`?
- What do branch and HEAD point at? What moves on commit?
- Why is `git show main` = `git show HEAD`?
- Message says `fix`. How do I find the commit that added a function?
- Why is "first commit on a file" the wrong answer?
- What does `ahead of 'origin/main' by 3 commits` mean?

## 9. 60-second revision
- Flow: work → `git add` → staging → `git commit` → repo
- Commit = snapshot + parent. Never edited
- HEAD → branch → latest commit. Commit moves the branch
- `git diff` = work vs staged | `--staged` = staged vs repo
- Names: hash | `HEAD` | `HEAD~1`
- `git --no-pager log --oneline | -p | --stat | --grep=".." | -S str | -- .\file`
- `git --no-pager show --stat <id>` | `diff c1 c2 --name-status`
- Vague message → `-S`. Read diff, not message
- `??` = untracked. `A` = added, `M` = modified
- Commit message: `type: summary`, exact identifier
- `.gitignore` = untracked files only. `git check-ignore -v <path>` shows the rule
- Then do the cold checklist