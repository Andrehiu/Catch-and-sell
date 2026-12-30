# Security (Catch & Sell)

Read before any feature brief, and by anyone whose change hits a trigger below. The level is set in `security.json`; `npm run check` fails when the code and this file disagree.

## Levels: rules follow what the project touches
| Level | The project | Adds |
|---|---|---|
| `offline` | Loads only its own files; data stays on the device | Privacy scan, guard hook (where it runs), read-only CI, pinned Actions, lock file, no `eval` |
| `connected` | Talks to anything else: an API, shared scores, analytics, fonts or scripts from another site | All above, plus: every host listed in `security.json` with a row in Accepted risks; keys never in the app, because anyone can read it; what comes back is untrusted, so it is checked and never inserted as HTML; the project still works when the host is down; `/security-review` before each Owner-ship release |
| `accounts` | Has sign-in, a server, payments, or stores other people's data | All above, plus: the threat note below filled in before building; every permission rule has a test that tries to break it; the server re-checks all input and limits request rates; keys only in the host's secret store; users can export and delete their data; the law on personal data is checked (Singapore: PDPA); an independent review before the first launch |

- Unsure between two levels: take the higher.
- Set the level by what the project does, not by what the scan finds: the scan can't see an address built at run time or a connection a platform makes for you.
- Only the owner moves a project to another level.

## Warn the owner before a decision that opens a door
Triggers: a new host, script, package or connector; making a repo or page public; collecting or storing anything about a person; showing one user's text to another; sign-in or payments; a new key; wider permissions, or fewer approval prompts for an AI session; adding a third-party skill or plugin; skipping or loosening a check.

The owner's request is not yet their yes to the risk. Before building, send this, then wait for the answer:

> ⚠️ **This opens a door:** <what becomes possible, in plain words>
> **Worst case:** <who could do what, and who gets hurt>
> **How likely:** <low / medium / high, and why>
> **Safer way:** <the closest option, and what it costs>
> **My pick:** <one>

- One warning per decision, not per release: once a row exists below, don't ask again unless the risk grows.
- No real risk: say nothing. Warnings about everything get ignored.

## Accepted risks
Only what the owner said yes to. A host in `security.json` needs its name here, or the check fails.

| Date | Decision (host, if any) | What it opens | How it is limited | Undo |
|---|---|---|---|---|

## Threat note
Needed at level `accounts`, before building.

- Worth stealing or breaking: <...>
- Who would try, and how: <...>
- What stops them, and the test that proves it: <...>
- What we would notice, and where: <...>

## If something leaks
1. Revoke or replace the key first. Deleting the commit doesn't help, because copies may exist.
2. Take the live page down or roll back if users are at risk.
3. Tell the owner at once: what leaked, since when, who is affected.
4. Clean up, then add a check that would have caught it, and a row in `docs/retro.md`.
