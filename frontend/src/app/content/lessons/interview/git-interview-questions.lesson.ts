import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'git-interview-questions',
  title: 'Git Interview Questions',
  level: 'beginner',
  minutes: 75,
  summary: 'Git interview question bank: commits, branches and HEAD, merge versus rebase, resolving conflicts, undoing changes with revert, reset and restore, stash, cherry-pick, reflog recovery, pull requests and branching strategies used by teams.',

  definition: [
    'This bank covers the Git questions asked in fresher and experienced interviews: what Git stores, how branches really work, how to fix mistakes safely and how teams use branches and pull requests to ship code.',
  ],
  why: [
    'Every development team uses Git daily, and interviewers ask about it to see whether you can collaborate without losing work: resolving a conflict calmly, undoing a bad commit on a shared branch and choosing between merge and rebase are everyday tasks.',
  ],
  internals: [
    'Model: a commit is a snapshot with a parent pointer, author and message, identified by a hash; a branch is a movable pointer to a commit; HEAD points to the branch or commit you have checked out; the staging area (index) holds what the next commit will contain.',
    'Combining work: merge joins histories with a merge commit (or fast-forward), rebase replays commits on a new base and rewrites their hashes, cherry-pick copies one commit; conflicts appear when both sides changed the same lines.',
    'Undoing: git restore discards working-tree changes, git revert creates an inverse commit that is safe on shared branches, git reset moves a branch pointer and is for local history only, and git reflog finds commits that no branch points to.',
  ],
  syntax: [
    {
      title: 'Everyday commands and what they change',
      level: 'beginner',
      language: 'bash',
      code: `git status                      # what changed, what is staged
git add -p                      # stage selected hunks, not whole files
git commit -m "fix: correct GST rounding on invoices"
git switch -c feature/invoice   # create and move to a new branch
git pull --rebase origin main   # update your branch without a merge commit
git push -u origin feature/invoice
git restore fee.ts              # discard unstaged changes to one file
git restore --staged fee.ts     # unstage, keep the changes
git log --oneline --graph --all # see branches and history`,
    },
  ],
  examples: [
    {
      title: 'Resolving a merge conflict',
      level: 'beginner',
      language: 'bash',
      filename: 'merge-conflict.sh',
      code: `# Git 2.56 (any Git 2.23+ supports git switch). Two branches changed the same line of fee.ts.
git switch main
git merge feature/discount
git status --short
cat fee.ts
# Resolve: edit fee.ts to the agreed value, then
#   git add fee.ts && git commit
# or give up and return to the pre-merge state:
git merge --abort
git log --oneline --graph --all`,
      output: `Auto-merging fee.ts
CONFLICT (content): Merge conflict in fee.ts
Automatic merge failed; fix conflicts and then commit the result.
UU fee.ts
<<<<<<< HEAD
export const fee = 120;
=======
export const fee = 90;
>>>>>>> feature/discount
* acd4256 feat: 10% discount
| * b2e169d fix: fee rises to 120
|/
* d7e1fcd feat: add fee`,
      steps: [
        'Output captured from Git 2.56 in a scratch repository where main changed the fee to 120 and feature/discount changed it to 90; your hashes will differ.',
        'UU in git status means both sides modified the file; the markers show your branch (HEAD) above the line of equals signs and the incoming branch below it.',
        'Resolve by editing the file to the correct final content, deleting the markers, then git add and git commit; git merge --abort returns to the state before the merge, as the final log shows.',
      ],
    },
    {
      title: 'Undoing safely: revert, reflog and stash',
      level: 'intermediate',
      language: 'bash',
      filename: 'undo.sh',
      code: `# Undo a commit that is already pushed: revert adds a new commit, history is not rewritten
git revert --no-edit HEAD
git log --oneline
# The reflog records every position HEAD has had, including ones no branch points to any more
git reflog -n 4
# Park unfinished work without committing it
echo "wip" >> fee.ts
git stash push -m "wip fee"
git stash list
git status --short`,
      output: `[main 09d827a] Revert "fix: fee rises to 120"
 Date: Mon Jan 5 10:00:00 2026 +0530
 1 file changed, 1 insertion(+), 1 deletion(-)
09d827a Revert "fix: fee rises to 120"
b2e169d fix: fee rises to 120
d7e1fcd feat: add fee
09d827a HEAD@{0}: revert: Revert "fix: fee rises to 120"
b2e169d HEAD@{1}: reset: moving to HEAD
b2e169d HEAD@{2}: commit: fix: fee rises to 120
d7e1fcd HEAD@{3}: checkout: moving from feature/discount to main
Saved working directory and index state On main: wip fee
stash@{0}: On main: wip fee`,
      steps: [
        'Output captured from Git 2.56 in the same scratch repository; the reset entry in the reflog was written by git merge --abort.',
        'git revert adds a new commit that reverses an earlier one, so teammates who already pulled are not affected, unlike git reset followed by a force push.',
        'git reflog lists where HEAD has been, which is how you recover after a bad reset or a deleted branch; git stash saves uncommitted work so the working tree is clean for switching branches.',
      ],
    },
    {
      title: 'Rebasing a feature branch and cherry-picking a fix',
      level: 'advanced',
      language: 'bash',
      filename: 'rebase.sh',
      code: `# feature/search was branched before main received a fix
git log --oneline --graph main feature/search
# Replay the feature commits on top of the latest main (only on a branch nobody else uses)
git switch feature/search
git rebase main
git log --oneline --graph main feature/search
# Ship only the header fix to an older release branch
git switch release/1.1
git cherry-pick 7668f4b
git log --oneline`,
      output: `* 7668f4b fix: header overlap
| * 7805dee test: search box
| * 7b1189d feat: search box
|/
* 035f96a chore: init
Successfully rebased and updated refs/heads/feature/search.
* 5aa9f6f test: search box
* 44d16ab feat: search box
* 7668f4b fix: header overlap
* 035f96a chore: init
[release/1.1 cddbe8a] fix: header overlap
 Date: Mon Jan 5 10:00:00 2026 +0530
 1 file changed, 1 insertion(+)
 create mode 100644 header.ts
cddbe8a fix: header overlap
26eca46 chore: version 1.1.0
035f96a chore: init`,
      steps: [
        'Output captured from Git 2.56 in a scratch repository; the progress lines that rebase prints and overwrites in the terminal are left out.',
        'After the rebase the feature commits have new hashes (7b1189d became 44d16ab) because their parent changed, which is why rebasing a branch others use forces them to repair their copies.',
        'cherry-pick copied the header fix to release/1.1 as a new commit with a new hash, the usual way to back-port a fix to a maintained release branch.',
      ],
    },
  ],
  lineByLine: [
    { code: 'git commit --amend --no-edit', note: 'add staged changes to the last commit, only before it is pushed' },
    { code: 'git push --force-with-lease', note: 'force push that refuses if the remote changed since you last fetched' },
    { code: 'git bisect start; git bisect bad; git bisect good v1.4.0', note: 'binary search through history to find the commit that introduced a bug' },
  ],
  realWorld: [
    'At TUC every project in the platform\'s Projects domain is built in Git with feature branches and pull requests; these questions match the version control round in fresher, MEAN and Java Full Stack interviews.',
  ],
  mistakes: [
    { mistake: 'Running git reset --hard or force-pushing on a shared branch', fix: 'Use git revert on shared branches and keep history rewriting to your own unpushed or unshared branches.' },
    { mistake: 'Committing secrets such as .env files', fix: 'Add them to .gitignore before the first commit; if one was pushed, rotate the secret immediately because it stays in history.' },
    { mistake: 'Long-lived feature branches that drift for weeks', fix: 'Merge small pieces often, behind feature flags if needed, so conflicts stay small.' },
  ],
  bestPractices: [
    'Commit small, focused changes with messages that say why.',
    'Never rewrite history that others have already pulled.',
    'Pull or rebase on the latest main before opening a pull request.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between Git and GitHub?', answer: 'Git is the distributed version control tool that records history on your machine; GitHub is a hosting service for Git repositories that adds pull requests, reviews, issues and CI.' },
    { level: 'beginner', question: 'What is the staging area?', answer: 'The index between your working tree and the next commit; git add puts selected changes there so one commit contains exactly the related changes you choose.' },
    { level: 'intermediate', question: 'What is the difference between git fetch and git pull?', answer: 'fetch downloads new commits and updates remote-tracking branches without touching your work; pull runs fetch and then merges or rebases those commits into your current branch.' },
    { level: 'intermediate', question: 'What is the difference between merge and rebase?', answer: 'Merge keeps both histories and joins them with a merge commit; rebase replays your commits on top of another branch for a linear history but gives them new hashes.' },
    { level: 'advanced', question: 'How do you resolve a merge conflict?', answer: 'Open each conflicted file, decide the correct combined content, remove the conflict markers, run the tests, then git add the files and complete the merge or rebase.' },
    { level: 'scenario', question: 'What is the difference between git revert and git reset?', answer: 'revert creates a new commit that undoes an earlier one and is safe on shared branches; reset moves the branch pointer backwards and rewrites local history.' },
    { level: 'production', question: 'You pushed a commit with a bug to main and teammates already pulled it. What do you do?', answer: 'Run git revert on that commit and push the revert, which fixes main without rewriting history, then fix the bug properly in a new pull request.' },
    { level: 'advanced', question: 'How do you recover a commit after an accidental git reset --hard?', answer: 'Find the lost commit hash in git reflog, then create a branch at it or reset back to it; commits stay recoverable until garbage collection removes unreachable objects.' },
    { level: 'advanced', question: 'What does git cherry-pick do and when is it useful?', answer: 'It applies the changes of a chosen commit on top of the current branch as a new commit, typically to back-port a hotfix to a release branch without merging everything else.' },
    { level: 'production', question: 'Which branching strategy would you choose for a team deploying daily?', answer: 'Trunk-based development with short-lived feature branches, pull requests with CI checks and feature flags, because small frequent merges keep conflicts and releases small.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Conflict practice', task: 'Create a repository, make conflicting changes on two branches and resolve them once with merge and once with rebase.', expected: 'Both histories are correct, the logs differ as expected and the explanation describes why.' },
    { level: 'intermediate', title: 'Recovery drill', task: 'Delete a branch and run git reset --hard on purpose, then recover both using git reflog.', expected: 'All commits are restored and the commands used are documented step by step.' },
    { level: 'advanced', title: 'Team workflow', task: 'Set up a GitHub repository with branch protection, a pull request template and a CI check that must pass before merging.', expected: 'A pull request with a failing check cannot be merged and one with passing checks can.' },
  ],
  quiz: [
    { question: 'Which command undoes a pushed commit without rewriting history?', options: ['git reset --hard HEAD~1', 'git revert <commit>', 'git commit --amend', 'git rebase -i'], answer: 1, explanation: 'revert adds a new commit that reverses the old one, so shared history stays intact.' },
    { question: 'What does git fetch change?', options: ['Your working files', 'Your current branch', 'Remote-tracking branches such as origin/main', 'The staging area'], answer: 2, explanation: 'fetch only downloads objects and updates remote-tracking references; merging is a separate step.' },
    { question: 'What happens to commit hashes when you rebase a branch?', options: ['They stay the same', 'The rebased commits get new hashes', 'Only the first commit changes', 'Git deletes the old branch'], answer: 1, explanation: 'A commit hash covers its parent, so replaying commits on a new parent produces new commits.' },
  ],
  diagrams: [],
};
