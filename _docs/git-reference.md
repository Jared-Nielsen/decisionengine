# Git Reference

## Setup

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global core.editor "code --wait"   # VS Code as default editor
```

---

## Repository Initialization

```bash
git init                    # Initialize a new local repo
git clone <url>             # Clone a remote repo
git clone <url> <dir>       # Clone into a specific folder
```

---

## Staging & Committing

```bash
git status                  # Show working tree status
git add <file>              # Stage a specific file
git add .                   # Stage all changes
git add -p                  # Interactively stage hunks
git commit -m "message"     # Commit with inline message
git commit --amend          # Amend the last commit (message or content)
```

---

## Branching

```bash
git branch                  # List local branches
git branch -a               # List all branches (local + remote)
git branch <name>           # Create a new branch
git switch <name>           # Switch to a branch
git switch -c <name>        # Create and switch to a new branch
git branch -d <name>        # Delete a merged branch
git branch -D <name>        # Force-delete a branch
git branch -m <old> <new>   # Rename a branch
```

---

## Merging & Rebasing

```bash
git merge <branch>          # Merge a branch into the current branch
git merge --no-ff <branch>  # Merge with a merge commit (no fast-forward)
git merge --abort           # Abort an in-progress merge

git rebase <branch>         # Rebase current branch onto another
git rebase -i HEAD~<n>      # Interactive rebase for last n commits
git rebase --abort          # Abort an in-progress rebase
git rebase --continue       # Continue after resolving conflicts
```

---

## Remote Repositories

```bash
git remote -v               # List remotes
git remote add origin <url> # Add a remote named origin
git remote set-url origin <url>  # Change remote URL

git fetch                   # Fetch all remotes
git fetch <remote>          # Fetch a specific remote
git pull                    # Fetch + merge current branch
git pull --rebase           # Fetch + rebase current branch

git push origin <branch>    # Push a branch to remote
git push -u origin <branch> # Push and set upstream tracking
git push --force-with-lease # Safer force push (checks for upstream changes)
git push origin --delete <branch>  # Delete a remote branch
```

---

## Stashing

```bash
git stash                   # Stash uncommitted changes
git stash push -m "label"   # Stash with a label
git stash list              # List stashes
git stash pop               # Apply and remove the latest stash
git stash apply stash@{n}   # Apply a specific stash (keep it)
git stash drop stash@{n}    # Delete a specific stash
git stash clear             # Delete all stashes
```

---

## Inspecting & Diffing

```bash
git log                     # Show commit history
git log --oneline --graph   # Compact, visual branch graph
git log --author="name"     # Filter commits by author
git log -p <file>           # Show patch history for a file

git diff                    # Unstaged changes
git diff --staged           # Staged changes vs last commit
git diff <branch1>..<branch2>  # Diff between branches

git show <commit>           # Show a specific commit
git blame <file>            # Show who changed each line
```

---

## Undoing Changes

```bash
git restore <file>          # Discard unstaged changes in a file
git restore --staged <file> # Unstage a file (keep changes)
git clean -fd               # Remove untracked files and directories

git revert <commit>         # Create a new commit that undoes a commit
git reset --soft HEAD~1     # Undo last commit, keep changes staged
git reset --mixed HEAD~1    # Undo last commit, keep changes unstaged
git reset --hard HEAD~1     # Undo last commit, discard changes (destructive)
```

---

## Tags

```bash
git tag                     # List tags
git tag <name>              # Create a lightweight tag
git tag -a <name> -m "msg"  # Create an annotated tag
git push origin <tag>       # Push a specific tag
git push origin --tags      # Push all tags
git tag -d <name>           # Delete a local tag
git push origin --delete <tag>  # Delete a remote tag
```

---

## Submodules

```bash
git submodule add <url>         # Add a submodule
git submodule update --init     # Initialize and fetch submodules
git submodule update --remote   # Update submodules to latest remote
```

---

## Useful Shortcuts

| Task | Command |
|---|---|
| Undo last commit (keep work) | `git reset --soft HEAD~1` |
| See what's staged | `git diff --staged` |
| Find which commit broke something | `git bisect start` / `git bisect good` / `git bisect bad` |
| Copy a commit to another branch | `git cherry-pick <commit>` |
| Save credentials temporarily | `git config credential.helper cache` |
| Check tracked remote | `git branch -vv` |

---

## .gitignore Patterns

```
# Ignore a file
secrets.env

# Ignore a folder
node_modules/

# Ignore all .log files
*.log

# Keep a specific file inside an ignored folder
!important.log

# Ignore files only at root level
/dist
```
