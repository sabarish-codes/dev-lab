# Git: GitHub team flow (Stage 6)
Env: F:\git-lab\my-work, F:\git-lab\fork-lab\spoon-knife, GitHub sabarish-codes/git-lab (public)

## 1. Big picture
- A PR is GitHub's review layer on a branch. Not a Git feature
- Nobody pushes to `main`. Push a branch, a teammate reviews, then merge
- Branch protection: rules move from "we agreed" to "GitHub refuses"
- Fork = my own copy of a repo I can't write to. PR carries the change back
- Leaked secret: rotate first, clean history second

```
local feat/x ──push──▶ origin/feat/x ──open PR──▶ review ──approve──▶ merge ──▶ main
                              ▲                      │
                              └── push more commits ◀┘   PR updates by itself
```

### Pull requests
- Reviewer sees `git diff main...feat/x` (3 dots = since fork point)
- Pushing to the same branch updates the open PR. Never open a second one

| Merge button | Lands on main | Local `git branch -d` |
|---|---|---|
| Merge commit | my commits + merge commit | works |
| Squash and merge | ONE new commit | refuses → prove by content, then `-D` |
| Rebase and merge | copies, new hashes | refuses |

- Why `-d` refuses: B itself is not reachable from main, only a copy (B')
- Not caused by "merged on GitHub then pulled". Caused by squash/rebase
- With linear history on, merge-commit button is gone → `-d` refuses after every PR
- After merge: delete remote branch → `git fetch --prune` → `git pull --ff-only` → delete local branch

```
rebase merge on GitHub:  main ◀ M ◀ A' ◀ B'     feat still points at A ◀ B
```

### Review: comment vs review
| | Single comment | Start a review |
|---|---|---|
| Visible to others | at once | when I submit |
| Notifications | one each | one for the whole review |
| Verdict | none | Comment / Approve / Request changes |

- Can't approve my own PR → only "Comment" for me
- Conversation-tab comment: in timeline, no resolve button
- Line comment: thread on the line, has "Resolve conversation"
- Who resolves = team convention (often author, reviewer re-checks)

### Branch protection
- Refused push shows `GH006` (classic) or `GH013` (rulesets). Read the `remote:` line
- Local Git can't see the rules. Only a refused push tells me

| Rule | Stops |
|---|---|
| Require a pull request | direct pushes to main |
| Block force pushes | rewriting main |
| Restrict deletions | deleting main |
| Require linear history | merge commits |
| Require up to date | merging a PR behind main (needs status checks, CI cut) |
| Require approvals | merge without reviewer. 0 on a solo repo, else locked out |

- Admins can bypass unless "do not allow bypassing" is on
- Protection stops mistakes, not bad code

### Forks and open source
```
UPSTREAM  octocat/Spoon-Knife   read only
   │  ▲ PR (head = my fork's branch, base = upstream)
 fork  │
   ▼  │
MY FORK   sabarish-codes/...    = origin
   │  ▲ clone / push
MY LAPTOP    origin = fork, upstream = original
```
- `git remote add upstream <url>`
- Sync: `git fetch upstream` → `git switch main` → `git merge --ff-only upstream/main` → `git push origin main`
- Fork doesn't update itself. "Sync fork" button does the same on GitHub
- PR page: head repo/branch = where changes are. Base = where they land
- GitHub aims the PR at the ORIGINAL by default. Check base repository before Create
- `git remote set-url --push upstream no_push` = can't push to upstream by accident
- Habits: read CONTRIBUTING.md, small PRs, match style, don't rewrite after review starts

### Email
- `user.email` is written into every commit. Anyone can read it
- noreply: `<id>+<username>@users.noreply.github.com`. Safe to share. Links commits to my account
- Mine: `176788629+sabarish-codes@users.noreply.github.com` (set `--global`)
- Old commits keep the old email. Can't un-publish
- GitHub toggles: "Keep my email addresses private", "Block command line pushes that expose my email"
- Check: `git config --global user.email`, `git log -1 --format="%an <%ae>"`

### Leaked secrets
| Order | Action | Why |
|---|---|---|
| 1 | Rotate/revoke AT THE PROVIDER | the real fix. Treat as stolen |
| 2 | Take it out of code, use env var | stops return |
| 3 | `.gitignore` the pattern | prevent repeat |
| 4 | Remove from history, only if needed | reduces exposure. Doesn't un-leak |

| Tempting | Why not enough |
|---|---|
| Delete file in new commit | old commit still has it |
| `git revert` | keeps old commit |
| Delete branch | commits stay in clones, forks, cache |
| Force-push | other copies keep old hashes |
| Make repo private | clones exist |

- History removal: `git filter-repo` / BFG. Changes hashes, teammates re-clone, protected main needs admin
- Editing my own local file is NOT rotation. Key stays valid until the provider revokes it
- Rotation must also install the new key where the app reads it

### What I learnt (my words)
- After a protected-main push is refused: `reset --mixed HEAD~1`, branch, push, PR
- After rebasing a PR branch: push it (`--force-with-lease`). Local rebase alone changes nothing on GitHub
- Test a guess with a command (`(Get-Item f).IsReadOnly`) before building on it
- Run an unfamiliar tool with no args or `--help`

### What I did
| Task | What I did | Result |
|---|---|---|
| Build 11 | PR from `feat/order-csv`, review fix `\r`, rebase, squash merge, cleanup | PASS |
| Build 12 | protected main, PR, squash, cleanup | PASS |
| Drill 1 | `normalizePhone` fix, push refused GH006, went through PR | PASS |
| Build 13 | fork flow, noreply, `no_push` on upstream | PASS (no practice PR, page wouldn't load) |
| Drill 2 | leaked key in `sms.env.local` | FIX AND RESUBMIT, not redone |
| Cold check | leaked `webhook.env.local` during PR | FIX AND RESUBMIT, then closed |

## 2. Key terms
| Term | Meaning |
|---|---|
| **PR** | request to merge a branch, with review |
| **Head / base** | head = branch with changes. base = where they land |
| **Fork** | my own GitHub copy of a repo |
| **upstream** | remote name for the original repo (convention) |
| **GH006** | protected branch refused the push |
| **Squash merge** | whole PR becomes one commit |
| **noreply email** | public placeholder email linked to my account |
| **Rotate** | revoke old secret, issue a new one at the provider |

## 3. Commands
| Command | Purpose |
|---|---|
| `git push -u origin feat/x` | publish branch |
| `git push --force-with-lease` | after rebase, own PR branch only |
| `git push origin --delete <branch>` | delete remote branch |
| `git fetch --prune` | drop bookmarks of deleted remote branches |
| `git branch -r` | remote-tracking branches |
| `git diff main <branch>` | empty = content is in main |
| `git remote add upstream <url>` | add original repo |
| `git remote set-url --push upstream no_push` | block pushes |
| `git log main..upstream/main` | what did the project change? |
| `git merge --ff-only upstream/main` | sync fork main |
| `git pull --ff-only upstream main` | one-liner. Remote and branch = 2 args |
| `git check-ignore -v --no-index <paths>` | which ignore rule matches |
| `git log -S"secret" origin/<branch>` | must print nothing after cleanup |
| `git ls-tree -r --name-only origin/<b>` | files in a branch on GitHub |
| `git grep -n <text> origin/<branch>` | find text in pushed branch |

- `git fetch upstream/main` ❌ → `git fetch upstream` ✅ (remote, not branch)
- `git branch -D` only after the diff proves content is in main
- `-p` merge messages: squash title = PR title + `(#N)`

### Ignore patterns (secret variants)
```
*.env
*.env.*
!*.example
```
- First five paths ignored, `.env.example` + `sms.env.example` allowed (`!` rule)
- `.gitignore` affects untracked files only

## 4. Scenarios

### Build task 11: PR flow
- **Task given:** push `feat/order-csv` (3 commits incl. `wip`), open PR into main, review, fix, rebase, squash merge, cleanup
- **Team rules:** everything via PR. Squash merge. Update PR branch by rebase, never "Update branch" button. Force only `--force-with-lease` on own PR branch
- **Steps:**
  1. PR title `feat: add csvRow and csvEscape helpers`, 2-line description
  2. as reviewer, comment on `csvEscape`: ignores `\r`
  3. as author, add `\r` to the regex, commit, push
  4. main moved (teammate's `normalizePhone`) → bring branch up to date with rebase
  5. Squash and merge, check title
  6. delete branch on GitHub, update local main, `-D` after content proof
- **Before every push:** `tsc` clean, `csv.ts` prints `Asha,"a,b","say ""hi"""`, `plain`, `true`
- **Setup check:** script printed `false` for the `\r` case = the bug
- **Time box:** 25 min after reading. Docs ok, no AI
- **What I did:**
  - fix: `/[",\n]/` → `/[",\n\r]/`. Commit `d1b1f4b fix: add \r in csvEscape`
  - staged, read `git diff --staged`, ran `tsc` + script (`true`), then committed
  - `git rebase origin/main`, then clicked Squash and merge in the browser
  - squash commit `0eedb4b feat: add csvRow and csvEscape helpers (#1)`
  - cleanup: `fetch --prune`, `git diff main feat/order-csv` empty, `-d` refused, `-D`
- **Result:** PASS
- **Gap:** rebase was local only. `-D` said `was 7dd1092`, GitHub branch was `d1b1f4b`
  - worked because no conflict. Needed: `git push --force-with-lease` after rebase
- **PR URL / description / review comment text:** ? unclear (browser, not pasted)
- **Spot it fast next time:** local hash ≠ remote hash after rebase = not pushed

### Build task 12: protect main
- **Task given:** turn the team's rules into GitHub settings, then prove with a PR
- **Rules to set:** PR required with 0 approvals, no force pushes, no deletion, linear history, no admin bypass
- **Steps:** set rules → PR `docs/protection-note` → note merge options → Squash and merge → cleanup (`-D` after proof)
- **What I did (Settings → Branches → classic rule):**
  - unticked default "required approval 1"
  - ticked require linear history
  - left allow-deletion and allow-force-push unticked
  - ticked do not allow bypass, even admins
- **Merge options seen:** Squash and rebase only. Merge commit missing (linear history)
- **Result:** `e2a6ac6 docs: note branch protection in README (#2)`. PASS
- **Mistakes:** typo `docs/protection-notes`, `docs/protection/note` → read error, fixed
  - `fetch --prune` kept `origin/docs/protection-note` (branch still existed) → `git push origin --delete`
- **`-d` refusal not pasted.** Reason given by reviewer: squash/rebase, not "pulled instead of merged locally"

### Failure drill 1: normalizePhone behind protection
- **Task given:** SMS provider rejects numbers without leading `+`. Fix must be live on main today
- **Change:** number starting with `+` (ignoring spaces) keeps `+`. Else digits only
- **End state:** one commit, `fix:` naming `normalizePhone`, only `src/utils/phone.ts`. Script: `+919876543210`, `9876543210`, `04423456789`, `+15550109999`
- **Rules:** no force, no merge commits, checks before every push, don't change repo settings. 20 min
- **What happened:**
  - committed on main `7e5ed4f`, `git push` →

        remote: error: GH006: Protected branch update failed for refs/heads/main.
        remote: - Changes must be made through a pull request.
        ! [remote rejected] main -> main (protected branch hook declined)

  - `git reset --mixed HEAD~1` (kept edit), `git branch fix/normalize-phone`, switch
  - `tsc` + script, commit `64c8bfc`, push, PR, squash → `9df6bc8 ... (#3)`
  - `git diff main fix/normalize-phone` empty, `-d` refused, `-D`
- **Result:** PASS
- **Did well:** cleaned local main BEFORE continuing. Otherwise `pull --ff-only` would have said diverged
- **Gap:** `phone.ts` has no final newline (`\ No newline at end of file`)
- **Owed:** one line "changed no repository settings"; failure-log line
- **Spot it fast next time:** `GH006` / `remote:` line = rule name. Don't look for a bypass

### Build task 13: fork flow
- **Task given:** fork `octocat/Spoon-Knife`, run the whole flow, aim the PR at my own fork
- **Steps:** add `upstream`, disable push to it, sync (`git log main..upstream/main` empty), branch `docs/practice-note`, add README line, check author, push, PR with base = my fork, squash, cleanup
- **Rules:** no force; nothing may touch `octocat/Spoon-Knife`
- **What happened:**
  - cloned into `spoon-knife` but ran `git remote -v` one folder too high → `fatal: not a git repository`. Fix: `cd spoon-knife`. Check the prompt folder first
  - `git fetch upstream/main` → remote vs branch mistake, fixed
  - author line: `Sabarish M <176788629+sabarish-codes@users.noreply.github.com>`
  - PR page for base repo wouldn't load (many forks) → merged locally with `--ff-only`, pushed to fork main
  - no PR opened. Accepted: PR mechanics passed in tasks 11 and 12
  - `git remote set-url --push upstream no_push`, then `git push upstream main`:

        fatal: 'no_push' does not appear to be a git repository

- **Result:** PASS
- **Note:** said head/base from the compare page: head = fork's branch, base = where it lands
- **Told reviewer** before swapping a step. Do that next time

### Failure drill 2: leaked SMS key
- **Task given:** scan flagged `feat/order-sms` on GitHub: committed `sms.env.local` holds the live key. No PR, nobody pulled, main doesn't have it
- **End state:**
  - provider: leaked key revoked, new key active
  - GitHub branch: no commit has the key, 3 feature commits preserved, plus `chore:` commit for ignore rule
  - ignore rule covers all env variants. Templates (`*.env.example`) stay committable
  - `sms.env.local` on disk, untracked, holds the NEW key. main untouched
- **Rules:** first move before touching Git. `--force-with-lease` only on this branch. No settings changes. Checks before push. 30 min
- **Provider script:** `node $env:TEMP\keyvault.js status | rotate | check <value>`
- **What I did:**
  - `git check-ignore -v sms.env.local` printed nothing → no rule
  - `reset --mixed` to before the bad commit, re-committed `orderSms.ts` and README by name
  - ignore pattern `*.env.*` and `!*.env.example`. Got help writing the pattern (AI)
  - `--force-with-lease` on the branch. Main stayed `9df6bc8`
  - edited the key in my own file, rotated at provider later
- **Result:** FIX AND RESUBMIT. Not redone
  - rotation came AFTER Git work
  - file held `Changed_fake_key`, not k2
  - commit was `fix:` not `chore:`
- **My excuse:** setup never said how to rotate. Reviewer withdrew the order penalty
- ❌ edited my local file = rotation → ✅ key stays valid until the PROVIDER revokes it
- Debrief answers:
  - cloned before cleanup → still has old key. Rotation makes it a dead string
  - after force push → old commits can stay fetchable by hash, forks, PR refs

### Stage 6 cold check: leaked webhook key during a PR
- **Task given:** PR open, reviewer: "diff includes `webhook.env.local`, looks like live signing key". Fix and merge today
- **End state:**
  - provider: leaked key revoked, one new key active
  - main: one squash commit `feat: add webhook signing helpers (#N)`, exactly `.gitignore`, `README.md`, `src/utils/verify.ts`, `src/utils/webhook.ts`. No key in history, `webhook.env.local` untracked
  - ignore rule covers all env variants. `*.env.example` allowed
  - clone: `webhook.env.local` on disk with the NEW key. main = origin/main. Branch gone locally and remote
- **Rules:** rotate BEFORE any Git/GitHub write. main only via PR + Squash. `--force-with-lease` only on `feat/order-webhook`. `-D` on that branch only after diff. 35 min
- **Setup:** keys k1 REVOKED, k2 ACTIVE (leaked). Script `webhook.ts` prints `64`, `true`, `false`
- **What I did:**
  - `node $env:TEMP\keyvault.js rotate` → `new key k3: sk_test_FAKE_ddcffc95` FIRST
  - `check k2` → UNKNOWN? (paste shows `check k2`, passes id not value). Real check later: REVOKED
  - reset, re-commit by name, ignore patterns written myself, `tsc` + script, `--force-with-lease`
  - PR squash, `git diff main feat/order-webhook` empty, `-D`
  - ignore check: 5 ignored, 2 allowed (`.gitignore:7:!*.example`)
- **Result:** FIX AND RESUBMIT → closed after fix. Order passed
- **Fail:** `webhook.env.local` still held the revoked key
  - I said "file is read-only". `(Get-Item).IsReadOnly` = False, attributes Archive
  - VS Code lock was the editor tab. Real cause: nobody wrote k3 into the file
  - fix: `Set-Content webhook.env.local 'WEBHOOK_SECRET=sk_test_FAKE_ddcffc95'` → `check` = ACTIVE
- **Title:** merged as `feat: order webhook (#4)`, task said `feat: add webhook signing helpers`. Trivial, not redone
- **Typo:** `$env:TEMP\keyvault.js check $k` without `node` → ParserError. Fixed
- **Did well:** rotate first. Wrote `*.env.*` myself
- **Spot it fast next time:** leaked secret → provider command FIRST, then Git, then install new key locally

## 5. Failure log
| Symptom | Cause | Fix |
|---|---|---|
| Local hash ≠ remote after rebase | rebased locally, never pushed | `git push --force-with-lease` |
| `GH006 ... Changes must be made through a pull request` | protected main | `reset --mixed HEAD~1`, branch, PR |
| `-d` refuses after PR merge | squash/rebase merge | `git diff main <b>` empty → `-D` |
| `origin/<branch>` stays after `fetch --prune` | branch still exists on GitHub | `git push origin --delete <branch>` |
| `fatal: not a git repository` | wrong folder (`fork-lab`, not `spoon-knife`) | `cd` into the repo |
| `git fetch upstream/main` | remote and branch as one word | `git fetch upstream` |
| `$env:TEMP\keyvault.js ...` ParserError | forgot `node` | `node $env:TEMP\keyvault.js ...` |
| Secret still valid after editing my file | not revoked at provider | `rotate` first |
| `.env`-variant file got committed | no ignore rule | `*.env`, `*.env.*`, `!*.example` + `check-ignore -v` |
| App has revoked key after rotation | new key never written to local file | write new key, `check` = ACTIVE |
| `\ No newline at end of file` | editor didn't add final newline | add on save |

## 6. Mistakes and gaps
- ❌ local rebase updates the PR → ✅ push it
- ❌ `-d` refuses because I pulled instead of merged locally → ✅ squash/rebase made a copy
- ❌ rebase merge: B reachable → ✅ only B' is
- ❌ edit my file = rotate → ✅ provider revokes
- ❌ "file is read-only" (not tested) → ✅ test with a command
- ❌ switch to fork PR step on my own → ✅ tell the reviewer first
- ❌ "self-explanatory from commands" → ✅ commands show what, not why
- Closed in Stage 6: rotate first, ignore patterns (cold, written by me), installing new key
- Open: exact PR title as given (retest low priority)
- Team habit: tell a teammate before rewriting a branch he is on
- Owed: failure-log lines in my words

## 7. Cold checklist (no resources)
- [ ] Open PR, push fix, rebase onto origin/main, `--force-with-lease`, squash, cleanup
- [ ] Prove a squashed branch is in main: `git diff main <branch>`, then `-D`
- [ ] Read a `GH006` error and recover without bypass
- [ ] Name 4 protection rules and what each stops
- [ ] Fork, add `upstream`, disable its push URL
- [ ] Sync a fork with `--ff-only`
- [ ] Set noreply email, check with `git log -1 --format="%an <%ae>"`
- [ ] Leaked secret: rotate → `check old` REVOKED → clean history → ignore rule → new key local
- [ ] Prove secret gone: `git log -S"..." origin/<b>` empty, `ls-tree` shows no file
- [ ] Write `*.env.*` + `!*.example`, verify with `check-ignore -v --no-index`

## 8. Say it aloud
- What does a PR add that Git doesn't?
- Why does `-d` refuse after squash or rebase merge?
- After I rebase a PR branch, what must I do? Why?
- Single comment vs review?
- What does linear history remove?
- What does `GH006` tell me? What do I do?
- Head vs base in a fork PR? What's the default base?
- `origin` vs `upstream`?
- Does the noreply email change old commits?
- Leaked key: what first, what second, what never fixes it?
- Why is editing my own `.env` not rotation?
- Can someone who cloned before cleanup read the key?

## 9. 60-second revision
- PR: push more commits = updates PR. Rebase = `git push --force-with-lease`
- Squash/rebase merge → `-d` refuses → `git diff main <b>` empty → `-D`
- After merge: delete remote branch, `fetch --prune`, `pull --ff-only`, delete local
- `GH006` = protected. `reset --mixed HEAD~1` → branch → PR
- Fork: `origin` = fork, `upstream` = original. `set-url --push upstream no_push`
- PR page: check base repository before Create
- noreply email via `--global user.email`. New commits only
- Leak: rotate at provider → `check old` REVOKED → rewrite → `.gitignore` → new key in untracked local file
- Ignore: `*.env`, `*.env.*`, `!*.example`. Verify `git check-ignore -v --no-index`
- Proof: `git log -S"secret" origin/<b>` empty
- `-D` only after a diff proves content
- Then do the cold checklist