# Checker

A second opinion on a finished change, for risky ones only (see CLAUDE.md). Open a fresh session or subagent on any AI, with no chat history, and paste this with the blanks filled. A different AI from the builder is better when one is to hand.

```text
Check this change against its brief. You did not build it. Do not edit code or push.
Brief: <five lines, or a link>. Change: <pull request or branch>. Test results: <counts>. The builder is unsure about: <... or "nothing">.
If players see the change: first use it as a first-time user at phone size (<command or URL>) and note what is broken, confusing or ugly, before reading the brief.
Then read the brief, the diff and the test results. Open other files only to confirm a problem.
Run the tests if you can. Try at least 2 ways to break the change.
Report findings only, worst first: what breaks, how to reproduce it, file and line. No praise, no style comments.
If you find nothing, list what you checked and what you could not check.
```
