# New Project Guide
## How to build, commit, and ship a sub-project — step by step

This guide assumes you are using **Claude Code** as your AI coding assistant and that the repo is already cloned on your machine. No prior coding experience required.

---

## Part 1 — Before you start a new project

### Step 1 — Open a terminal in the repo folder

In VS Code: press **Ctrl + `** (backtick) to open the terminal.
You should see the folder path ending in `decisionengine`.

---

### Step 2 — Make sure you are up to date

Always start from the latest `develop` branch. Run these commands one at a time:

```bash
git checkout develop
git pull
```

This switches you to the `develop` branch and downloads any work your teammates have pushed since you last worked on the repo.

---

### Step 3 — Create a feature branch

Give your branch a short, descriptive name using the format `feature/<what-it-does>`.

```bash
git checkout -b feature/my-new-project
```

Replace `my-new-project` with something meaningful, e.g. `feature/pump-monitoring` or `feature/work-order-tracker`.

You are now on a safe, isolated branch. Nothing you do here affects anyone else's work until you deliberately merge it.

---

## Part 2 — Build the project with Claude Code

### Step 4 — Start Claude Code

In the terminal:

```bash
claude
```

This opens the Claude Code interactive session.

---

### Step 5 — Describe the project to Claude

Tell Claude what you want to build. Be as specific as you can about:
- What the project is called
- What problem it solves
- What screens or pages it should have
- Any data or workflows it needs

**Example prompt:**
> "Build a new sub-project called Pump Monitoring. It should have a dashboard showing pump health, a list of alerts, and a settings page. Follow the same ProjectManifest pattern the other projects use."

Claude will scaffold the new folder under `src/projects/<id>/`, create all the files, and register it in `src/projects/registry.ts` automatically.

---

### Step 6 — Review the running app

In a second terminal, start the dev server:

```bash
npm run dev
```

Open your browser to **http://localhost:5173** and click through the new project to make sure everything looks right. Tell Claude about anything that needs fixing.

---

### Step 7 — Run the type-check

Before committing, make sure the code has no errors:

```bash
npm run typecheck
```

If errors appear, paste them into Claude and ask it to fix them. Repeat until the command finishes with no errors.

---

## Part 3 — Commit your work

### Step 8 — Stage your changes

Once you are happy with the project, stage all the new and modified files:

```bash
git add -A
```

> **Note:** If you have `.env.local` or any file with API keys, do **not** stage those. Check `git status` first and use `git add <specific-file>` if needed.

---

### Step 9 — Commit with a clear message

Write a short message that describes what you built:

```bash
git commit -m "feat(pump-monitoring): add Pump Monitoring sub-project"
```

Good commit message format:
- `feat(<project-name>): <what you added>`
- `fix(<project-name>): <what you fixed>`
- `chore: <housekeeping task>`

---

### Step 10 — Push to the remote

Send your branch up to Azure DevOps:

```bash
git push -u origin feature/my-new-project
```

(Replace `feature/my-new-project` with your actual branch name.)

---

## Part 4 — Merge into develop (Pull Request)

### Step 11 — Open a Pull Request to `develop`

1. Go to **Azure DevOps** → your repo → **Pull Requests** → **New Pull Request**.
2. Set:
   - **Source branch:** `feature/my-new-project`
   - **Target branch:** `develop`
3. Write a title and a short description of what the project does.
4. Assign a reviewer if your team requires one.
5. Click **Create**.

---

### Step 12 — Get the PR approved and complete it

Once a reviewer approves (or if you are working solo), click **Complete** to merge into `develop`.

You can now delete the feature branch — it is no longer needed.

---

## Part 5 — Ship to main

`main` is the production branch. Only merge to `main` when the feature is fully tested and ready.

### Step 13 — Open a Pull Request from `develop` to `main`

1. In Azure DevOps, create another Pull Request:
   - **Source branch:** `develop`
   - **Target branch:** `main`
2. Title it with what has changed, e.g. `"Release: Pump Monitoring sub-project"`.
3. Complete the PR when approved.

> **Rule of thumb:** Only merge `develop → main` when everything in `develop` is working and tested. If a feature is still in progress, wait until it is finished before doing this step.

---

## Part 6 — Start the next project

### Step 14 — Pull the latest and repeat

Go back to your terminal and run:

```bash
git checkout develop
git pull
```

Then go back to **Step 3** and create a new feature branch for your next project.

Each project gets its own branch and its own Pull Request. They never interfere with each other.

---

## Quick Reference Cheat Sheet

| What you want to do | Command |
|---|---|
| Switch to develop | `git checkout develop` |
| Get the latest code | `git pull` |
| Create a new branch | `git checkout -b feature/<name>` |
| Start the dev server | `npm run dev` |
| Check for errors | `npm run typecheck` |
| Stage all changes | `git add -A` |
| Commit your work | `git commit -m "feat(<name>): <description>"` |
| Push your branch | `git push -u origin feature/<name>` |
| Start Claude Code | `claude` |

---

## Common mistakes to avoid

| Mistake | How to avoid it |
|---|---|
| Working directly on `develop` or `main` | Always create a `feature/` branch first (Step 3) |
| Committing broken code | Run `npm run typecheck` before every commit (Step 7) |
| Forgetting to pull before starting | Always run `git checkout develop && git pull` first (Step 2) |
| Merging to `main` too early | Only merge `develop → main` when the feature is done and tested |
| Staging secrets or API keys | Check `git status` before `git add -A`; never commit `.env.local` |
