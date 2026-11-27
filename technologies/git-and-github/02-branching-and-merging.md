# Git: branching and merging
Env: F:\git-lab\my-work (orders-api, Express + TS)

## 1. Big picture
- Branch = separate line of work: feature, fix, anything
- Merge it back when finished
- Gives parallel work on many things at once
- Git's best feature. Simple + light-weight: only pointers
- Other VCS copy the whole code → heavy

```
main:   A ◀ B ◀ C
feat:        ╲ D ◀ E          branch = pointer on a commit
```

Two kinds of merge:

```
1. Fast-forward                    2. Merge commit
main ─▶ C   feat ─▶ E             main moved on: G, feat: E'
main moves to E                   neither contains the other
(just a pointer move)             new commit with 2 parents
```

| | Fast-forward | Merge commit |
|---|---|---|
| When | main did not move during my work | main moved, new commit exists |
| What happens | pointer moves to the other | new commit with **2 parents** |
| History | linear | diamond / fork in graph |

## 2. Key terms
| Term | Meaning |
|---|---|
| **Branch** | pointer to a commit, moves on commit |
| **Fast-forward** | merge by moving one pointer, no new commit |
| **Merge commit** | commit with 2 parents, joins two lines |
| **Conflict** | both sides changed the same lines, Git can't pick |
| **Reflog** | log of where HEAD/branches pointed. Undo safety net |

## 3. Commands
| Command | Purpose |
|---|---|
| `git branch` | list all branches |
| `git branch <name>` | create branch, don't switch |
| `git switch <name>` | switch to a branch |
| `git switch -c <name>` | create and switch |
| `git merge <name>` | merge that branch into current |
| `git branch -d <name>` | delete a branch |
| `git --no-pager log --oneline --graph --all` | history of all branches |
| `git merge --abort` | cancel merge mid-conflict |
| `git reflog -4` | find where main was before |
| `git reset --hard <hash>` | move branch back (local only) |

- Merge goes INTO the branch I'm on. Switch to target first
- `git branch -d` works when branch is merged
  - refusing on an unmerged branch is correct. Not a bug

## 4. How it works: safe merge flow
1. `git status` must be clean
2. `git switch main`
3. `git merge <branch>`
4. `npx tsc --noEmit`
5. `git branch -d <branch>`

## 4b. Undo cases (from Q&A)
**Conflict during merge → `git merge --abort`**
- Restores main exactly as before the merge
- New commits from feat are NOT in main. feat untouched
- Safe if `git status` was clean when merge started
- Conflict after a rebase is unusual. After rebase, merge = fast-forward
- Only when main moved after the rebase (teammate's work landed)
  - fix: abort → `git switch feat/x` → `git rebase main` → test → merge

**Merge finished, then `tsc` fails (not pushed)**

    git status --short
    git reflog -4
    git reset --hard <hash before "merge feat/x">

- Merge only moved the main pointer. Reset moves it back
- Line after `merge feat/x: Fast-forward` in reflog = where main was
- `feat/x` and its work stay. Fix there, test, merge again
- 3 rules: status clean, note the hash I'm leaving, nothing pushed
- Already pushed → don't reset. Use `git revert` (Stage 5)
- `tsc` error after a fast-forward means:
  - I skipped the `tsc` check before merging, or
  - main moved → real merge, not a fast-forward. `git log --graph` shows a diamond

## 5. Failure log
| Symptom | Cause | Fix |
|---|---|---|
| Conflict in merge | same lines changed on both sides | fix file, `git add`, `git commit` or `git merge --abort` |
| `-d` refuses to delete | branch not merged | correct refusal. Merge first |
| `tsc` fails after merge | merged untested code or real merge | reflog + reset (if not pushed) |
| Stage 2 failures from drills | ? unclear (not pasted) | ? unclear |

## 6. Mistakes and gaps
- ❌ rebase/merge: "rebase for single branch" → ✅ test is: has anyone else got these commits?
- Owed, still open:
  - [ ] Stage 2 failure-log lines
  - [ ] Stage 2 gap-list lines
  - [ ] one line on cold-round conflict: which kind, what `git status` showed, what I chose, why
- Stage 2 tasks, commands and outputs ? unclear (not pasted)

## 7. Cold checklist (no resources)
- [ ] Create branch, commit, merge as fast-forward
- [ ] Make main move, merge, get a merge commit
- [ ] Read `git log --oneline --graph --all`
- [ ] Cause a conflict, resolve it
- [ ] Abort a merge mid-conflict
- [ ] Undo a finished merge via reflog
- [ ] Delete a merged branch with `-d`

## 8. Say it aloud
- Why is Git branching light compared with other VCS?
- When is a merge a fast-forward? When a merge commit?
- How many parents does a merge commit have?
- What does `git merge --abort` restore?
- Finished merge, tests fail, not pushed. What do I do?
- Why does `-d` refuse sometimes?
- Pushed already. Why not reset?

## 9. 60-second revision
- Branch = pointer. Light. `git switch -c <name>` = create + switch
- Merge into the branch I'm on
- Fast-forward = pointer move. Merge commit = 2 parents
- `git --no-pager log --oneline --graph --all`
- Conflict: fix → `git add` → commit, or `git merge --abort`
- Undo finished merge: `git reflog -4` → `git reset --hard <hash>` (local only)
- Pushed → revert, never reset
- Run `tsc` before merging
- Then do the cold checklist