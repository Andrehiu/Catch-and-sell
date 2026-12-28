// PreToolUse hook (Bash). Exit 2 blocks the call. It catches mistakes, not a determined bypass: host branch protection and CI are the real gate.
//  - git commit: scans the command itself (so the message too), the identity the commit would carry, then the whole repo.
//  - git push: blocks force pushes, and pushes to the live branch unless that command starts with SHIP_OK=1 (planner, after the ship rules are met).
// Only commands that really run git count; text that mentions one (a commit message, a search, a heredoc) does not.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { problem, terms } from './privacy.mjs';

const block = (why) => { console.error(`Blocked: ${why}`); process.exit(2); };

/** Splits a shell line into simple commands, each a list of words. Quotes, escapes, comments and heredoc bodies are respected. */
export function commands(src) {
  const out = [], docs = [];
  let words = [], word = null;
  const endWord = () => { if (word !== null) words.push(word); word = null; };
  const endCommand = () => { endWord(); if (words.length) out.push(words); words = []; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') { i++; if (src[i] !== '\n') word = (word ?? '') + (src[i] ?? ''); }
    else if (c === "'") { const e = src.indexOf("'", i + 1); const end = e < 0 ? src.length : e; word = (word ?? '') + src.slice(i + 1, end); i = end; }
    else if (c === '"') {
      word ??= '';
      for (i++; i < src.length && src[i] !== '"'; i++) { if (src[i] === '\\') i++; word += src[i] ?? ''; }
    }
    else if (c === '#' && word === null) { while (i + 1 < src.length && src[i + 1] !== '\n') i++; }
    else if (c === '<' && src[i + 1] === '<' && src[i + 2] !== '<') {
      const m = /^<<-?\s*(["']?)([\w.-]+)\1/.exec(src.slice(i));
      endWord();
      if (m) { docs.push(m[2]); i += m[0].length - 1; } else i++;
    }
    else if (c === '\n') {
      endCommand();
      for (const tag of docs.splice(0)) {
        const m = new RegExp(`(^|\\n)[\\t]*${tag.replace(/[.-]/g, '\\$&')}(?=\\n|$)`).exec(src.slice(i + 1));
        i = m ? i + m.index + m[0].length : src.length;
      }
    }
    else if (';&|()'.includes(c)) endCommand();
    else if (/\s/.test(c)) endWord();
    else word = (word ?? '') + c;
  }
  endCommand();
  return out;
}

/** The git calls in a command: { verb, args, dir, shipOk }. Looks inside bash -c too. */
export function gitCalls(src) {
  return commands(src).flatMap((w) => {
    let shipOk = false;
    while (w.length && (/^\w+=/.test(w[0]) || /^(\{|!|if|then|else|elif|do|while|until|time|sudo|env|command|exec|nohup)$/.test(w[0]))) {
      if (w[0] === 'SHIP_OK=1') shipOk = true;
      w = w.slice(1);
    }
    const name = w[0]?.split('/').pop();
    if (/^(ba|z|da)?sh$/.test(name ?? '')) { const at = w.findIndex((a) => /^-[a-z]*c$/.test(a)); return at > 0 ? gitCalls(w[at + 1] ?? '') : []; }
    if (name !== 'git') return [];
    let i = 1, dir = '.';
    while (w[i]?.startsWith('-')) {
      if (w[i] === '-C') dir = w[i + 1] ?? '.';
      i += /^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(w[i]) ? 2 : 1;
    }
    return [{ verb: w[i], args: w.slice(i + 1), dir, shipOk }];
  });
}

async function main() {
  let input = '';
  for await (const d of process.stdin) input += d;
  let cmd = '';
  try { cmd = JSON.parse(input).tool_input?.command ?? ''; } catch { /* not a Bash call */ }
  const calls = gitCalls(cmd);
  const run = (dir, ...a) => spawnSync('git', ['-C', dir, ...a], { encoding: 'utf8' }).stdout?.trim() ?? '';

  const commit = calls.find((c) => c.verb === 'commit');
  if (commit) {
    const list = terms();
    const bad = cmd.split('\n').map((l) => problem(l, list)).find(Boolean);
    if (bad) block(`the commit command contains a ${bad}.`);
    if (problem(run(commit.dir, 'var', 'GIT_AUTHOR_IDENT')) || problem(run(commit.dir, 'var', 'GIT_COMMITTER_IDENT')))
      block('this commit would publish a personal email. Set git user.email to your GitHub noreply address.');
    const r = spawnSync(process.execPath, [fileURLToPath(new URL('./privacy.mjs', import.meta.url))], { encoding: 'utf8' });
    if (r.status !== 0) block(`privacy scan.\n${(r.stderr || r.stdout).trim()}`);
  }

  let live = 'main';
  try { live = JSON.parse(readFileSync('security.json', 'utf8')).liveBranch || live; } catch { /* default */ }
  for (const { args, dir, shipOk } of calls.filter((c) => c.verb === 'push')) {
    const plain = args.filter((a) => !a.startsWith('-'));
    if (args.some((a) => /^(--force|--mirror|-[a-zA-Z]*f)/.test(a) && !a.startsWith('--follow')) || plain.some((a) => a.startsWith('+')))
      block('force push. It can erase work; push to a new branch name instead, or ask the owner.');
    const refs = plain.slice(1).map((r) => r.split(':').pop().replace(/^refs\/heads\//, ''));
    const here = run(dir, 'symbolic-ref', '--short', 'HEAD');
    const toLive = args.includes('--all') || (refs.length ? refs.some((r) => r === live || (r === 'HEAD' && here === live)) : here === live);
    if (toLive && !shipOk) block(`push to the live branch (${live}). Coders and testers never do this. A planner starts the command with SHIP_OK=1 once the ship rules are met.`);
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
