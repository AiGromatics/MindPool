# Using MindPool

How to get your team's AI skills with MindPool and keep them up to date.

The examples use the AiGromatics team repository, `https://github.com/AiGromatics/Skills.git`,
which shares the [superpowers](https://github.com/obra/superpowers) skills.

## 1. Install

1. In VS Code, open the Extensions view, click **⋯**, choose **Install from VSIX…** and pick
   `mindpool-1.0.0.vsix`. From a terminal, you can instead run
   `code --install-extension mindpool-1.0.0.vsix`.
2. Make sure **Git** is installed and that you can access the team repository with your usual Git
   login (credential helper or SSH key). MindPool never asks for passwords itself.

The MindPool icon appears in the activity bar.

## 2. Connect to the team repository (once)

1. Click the MindPool icon, then **Choose pool folder**. Pick an empty folder, for example
   `~/MindPool`.
2. Fill in **Connect your skills repository**:

   | Field              | Value                                        |
   |--------------------|----------------------------------------------|
   | **Repository URL** | `https://github.com/AiGromatics/Skills.git`  |
   | **Branch**         | `main`                                       |
   | **Release tag**    | leave empty to always follow `main`          |
   | **Folder name**    | leave empty (the default is `Skills`)        |
   | **Link skills into** | `~/.claude/skills` if you use Claude Code, otherwise leave empty |

   **Check repository** confirms you have access and suggests branches and tags.
3. Click **Save & clone**.

MindPool saves your answers in your VS Code settings, clones the repository and downloads every
skill:

```
~/MindPool/
└── Skills/                      ← the team repository
    ├── skill.json               ← the list of shared skills
    └── mindSkills/              ← downloaded skills (never committed)
        └── superpowers/
            └── skills/          ← brainstorming, systematic-debugging, writing-plans, …
```

> The answers are ordinary settings (`mindpool.repository`, `mindpool.branch`, …). To change them
> later, click ⚙ on the **Repository** card, or run **MindPool: Open Settings**. If a teammate
> sends you their settings, paste them into your `settings.json`: MindPool skips the form and
> starts cloning as soon as a pool folder is chosen.

## 3. Use the skills

Your AI tool has to find the skill folders inside `mindSkills/`. For superpowers, the individual
skills are in `mindSkills/superpowers/skills/`. The folder icon in the **Skills** card opens
`mindSkills/` for you.

**Claude Code** only looks in `~/.claude/skills/<name>/`, one level deep. Let MindPool link the
skills there:

1. Click ⚙ on the **Repository** card.
2. Set **Link skills into** to `~/.claude/skills` and click **Save & sync**.

MindPool saves `~/.claude/skills` in the `mindpool.linkSkillsTo` setting. Every skill now has a
link in that folder, so superpowers shows up as `brainstorming`, `writing-plans` and its other
skills.
The links are updated on every sync. The **Skills** card shows how many are in place, and warns
if a folder with the same name is already there. MindPool never replaces such a folder.

> If your pool folder is `~/.claude/skills` itself, set **Link skills into** to `.`.

Don't edit files in `mindSkills/` (see [Troubleshooting](#7-troubleshooting)).

## 4. Stay up to date

You don't have to do anything. MindPool syncs when VS Code starts, every 15 minutes, and whenever
the MindPool settings or `skill.json` change. Click **Sync** at any time to sync right away.

Each sync pulls the team's new commits and installs newer skill versions. superpowers is listed as
`^7.0.2`, so every new 7.x release installs automatically. A v8 is only *reported* until someone
changes the range in `skill.json`.

The status bar shows how things stand, for example **All synced**, **Updates available**,
**Offline** or **Needs attention**. Click it to open the dashboard.

## 5. Add or remove a skill

**To add a skill:**

1. In the **Skills** card, click **＋**.
2. Paste the skill's **Git repository** URL and click **Check**. MindPool suggests a name and lists
   the repository's branches and tags.
3. Choose which version to follow:
   - **Latest:** the newest commit of the default branch.
   - **Branch:** the newest commit of a branch.
   - **Tag:** exactly one release. You're told about newer releases, but they aren't installed.
   - **Version:** a range such as `^1.0.0` that upgrades by itself. This is the best choice when
     the repository publishes release tags.
4. Click **Add skill**. It's installed on your machine right away.
5. `skill.json` now appears in the **Changes** card. Write a message and click **Commit & Push**.
   Teammates get the skill on their next sync.

**To add a skill that has no repository of its own** (a skill your team writes for itself):

1. In the **Skills** card, click **＋**, then choose **This repository**.
2. Type a **name**. The **folder** fills in as `skills/<name>`. Change it if you keep skills
   somewhere else in the team repository.
3. Click **Add skill**. If the folder doesn't exist yet, MindPool creates it with a starter
   `SKILL.md` and opens it, ready for you to write.
4. Commit and push `skill.json` and the new folder. Teammates get the skill on their next sync.

You edit a local skill like any other file of the team repository. Your edits appear in the
**Changes** card, and the skill shows **uncommitted changes** until you commit and push them.

**To remove a skill:** click the trash icon on the skill, then commit and push. A downloaded skill
is deleted from everyone's `mindSkills/` on their next sync. A local skill's folder stays in the
team repository: delete it yourself if you no longer need it.

## 6. Commit, pull and push

| Where | What it does |
|---|---|
| **Repository** card | **Sync**, **Pull** (rebases your commits on top of the team's), **Push**, and **Open**, which opens the repository in a new VS Code window. Use **Open** for anything more advanced: branches, history, merge conflicts. |
| **Changes** card | Tick the files to include, write a message, then **Commit** or **Commit & Push**. Shortcuts: **⌘/Ctrl+Enter** commits, and **⌘/Ctrl+Shift+Enter** commits and pushes. |
| **Activity** card | What MindPool did and when. The full Git output is in **Output → MindPool**. |

## 7. Troubleshooting

| You see | What to do |
|---|---|
| A skill shows **local changes** | Someone edited files in `mindSkills/<skill>`, so MindPool stops updating that skill. Click **Reinstall** to drop the edits. To change a skill, change its own repository. |
| A skill shows **update ready** or **not installed** | Click the rocket icon on the skill to install it now. This happens when `mindpool.autoUpdateSkills` is off. |
| A skill shows **error** | The skill repository can't be reached, or no release matches the version. Check the message and your access, then click **Retry**. For a local skill, the folder is missing, has no `SKILL.md`, or leads outside the team repository. Fix it, and MindPool picks it up on its own. |
| **Offline** or **Repository not reachable** | Check your network or Git login. The skills you already have keep working, and MindPool tries again on the next sync. |
| *"Pull first, then push again"* | A teammate pushed first. Click **Pull**, then **Push**. |
| *"Local and remote both moved"* | Click **Pull** to put your commits on top of the team's, then **Push**. |
| **Pinned release: read-only** | The `mindpool.tag` setting holds a release tag, so you can't commit. To upgrade, click **Use v…** when a newer release is offered. To edit, remove the tag in the repository settings (⚙). |
| **skill.json has a problem** | Click **Open**. The message tells you which entry is wrong. |
| **Skill links need attention** | A folder or link with that name already exists in the link folder, and MindPool won't replace it. Rename or delete it, and the next sync creates the link. If the message says a skill *has no SKILL.md*, that skill's repository isn't laid out as a skill. |
| Claude Code doesn't see the skills | Set **Link skills into** to `~/.claude/skills` (see [Use the skills](#3-use-the-skills)). |

All settings (`mindpool.repository`, `mindpool.poolFolder`, `mindpool.syncIntervalMinutes`,
`mindpool.autoUpdateSkills` and more) are described in the
[README](../README.md#repository-settings).
