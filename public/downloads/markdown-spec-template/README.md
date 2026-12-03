# Markdown spec template — sample folder

A small, plain-Markdown folder you can open in any editor, plus a real
before/after pair you can diff. Nothing here needs an account, a plugin, or a
network connection.

## What is in here

| File | What it is |
| --- | --- |
| `SPEC.md` | The current revision of a one-page product spec. |
| `TEMPLATE.md` | The same structure with prompts instead of sentences — copy this one to start your own. |
| `revisions/01-first-draft.md` | The first revision, exactly as it was written. |
| `revisions/02-review-ready.md` | The same document after a review pass. `SPEC.md` is a copy of this file. |
| `changes.diff` | The unified diff between those two revisions — real `git diff` output, not a mock-up. |

The dates in the spec belong to the example. Change them when you write your
own.

## Read the change without any tooling

`changes.diff` is a plain text diff. Lines starting with `-` were removed,
lines starting with `+` were added, and a line starting with `@@` says where in
the file the change sits. That is the whole format.

## Track your own changes with Git

Git is the version history that every Markdown folder can have, and you do not
need to keep a terminal open to use it. These are the four commands that do all
the work, if you want to see what the app is doing underneath:

```sh
cd path/to/markdown-spec-template
git init
git add SPEC.md
git commit -m "First draft: search filters spec"
```

Then edit `SPEC.md`, save it, and commit again:

```sh
git add SPEC.md
git commit -m "Tighten the problem, note the chip step, close a question"
```

Now you can read any change two ways:

```sh
git log --oneline              # the checkpoints, newest first
git diff HEAD~1 HEAD -- SPEC.md  # the last change, line by line
```

To get back to an earlier revision, commit your current work first, then:

```sh
git checkout HEAD~1 -- SPEC.md
```

That command writes the older content into `SPEC.md` without touching your
history. Commit the result if you want the rollback itself recorded.

## The same routine in Canonic

Canonic is a desktop Markdown editor that runs those steps for you, on the same
folder:

1. **Open the folder.** Choose *New Workspace* to let Canonic run `git init`
   and make the first commit, or open a folder that already has a `.git`
   directory — Canonic detects the repo and shows the current branch in the
   sidebar.
2. **Write and save.** `Cmd/Ctrl+S` writes the file to disk. Saving is not a
   commit; it only persists the text.
3. **Commit a checkpoint.** Click **Commit** (or press `Cmd+Shift+S`), write a
   short message, and click **Save checkpoint**. The dialog previews the
   changes you are about to snapshot.
4. **Read the history.** The **History** tab lists the commits for the open
   document, newest first. Click one to see the parent-versus-commit diff, with
   added lines in green and removed lines in red.
5. **Name a revision.** Click **Version** in the toolbar to tag a commit with a
   name such as "Approved by stakeholders". Named versions appear in the
   History panel next to the commits.

## How `changes.diff` was made

The two revisions were committed in a throwaway repository and diffed:

```sh
git diff HEAD~1 HEAD -- SPEC.md
```

`scripts/build-sample-template.sh` in the website repository rebuilds
`changes.diff` and this zip from the two files in `revisions/`, so the diff you
read on the site is the diff in this folder.
