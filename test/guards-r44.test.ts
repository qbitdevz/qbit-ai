// R44 tests: docs/build/wave1/02-shell-guard.md section 9 (1 to 14) plus the commit notice (section 8).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";
import { makeR44, resolveDefaultBranch, R44_HARD } from "../extensions/guards/r44.ts";
import { DATA_CHANGE_ENTRY, newTaskState } from "../extensions/guards/task-state.ts";
import type { GuardInput, TaskLevel } from "../extensions/guards/types.ts";

const SETTINGS = { guards: {}, interface: {}, writerAgents: [], contract: {} };

function fixture(deps: Parameters<typeof makeR44>[0] = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-r44-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  const asked: Array<[string, string]> = [];
  let answer = true;
  const ctx = {
    cwd: project,
    hasUI: true,
    ui: {
      notify: () => {},
      confirm: async (t: string, q: string) => {
        asked.push([t, q]);
        return answer;
      },
    },
    sessionManager: { getSessionId: () => "s" },
  };
  const r44 = makeR44({ defaultBranch: () => "main", currentBranch: () => "feat/x", changedLines: () => 0, ...deps });
  const g = createGuards({
    guards: [R44_HARD, r44],
    env: { QBIT_HOME: home },
    userHome: base,
    now: () => new Date("2026-11-27T19:40:12.345Z"),
    git: () => project,
  });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  const call = async (command: string, tool = "bash") => {
    await g.sessionStart({}, ctx);
    return g.toolCall({ toolName: tool, toolCallId: "c", input: { command } }, ctx);
  };
  const input = (command: string, over: Partial<GuardInput> = {}): GuardInput => ({
    tool: "bash",
    input: { command },
    paths: [],
    command,
    cwd: project,
    projectRoot: project,
    vcs: "git",
    isChild: false,
    settings: SETTINGS,
    ...over,
  });
  const taskFile = (text: string, level: TaskLevel = "Sensitive") => {
    const file = join(project, `task-${Math.random().toString(36).slice(2)}.md`);
    writeFileSync(file, text);
    return { file, level };
  };
  return { base, home, project, ctx, g, r44, asked, events, call, input, taskFile, setAnswer: (a: boolean) => (answer = a) };
}

const hardText = (c: string) =>
  `R44 Blocked: "${c}" can destroy work and is never run by the agent. If it is really needed, the user runs it themselves.`;

test("1 each hard deny is denied with the exact text, also with guards.R44 off", async () => {
  const f = fixture();
  const cases: Array<[string, string]> = [
    ["sudo rm -rf /", "sudo rm -rf /"],
    ["rm -rf /*", "rm -rf /*"],
    ["rm -rf .", "rm -rf ."],
    ["rm -R ..", "rm -R .."],
    ["rm --recursive $HOME", "rm --recursive $HOME"],
    ["rm -rf ${HOME}", "rm -rf ${HOME}"],
    ["rm -rf C:\\", "rm -rf C:\\"],
    ["rm -rf /c/", "rm -rf /c/"],
    ["cd x && git reset --hard", "git reset --hard"],
    ["git reset --hard HEAD~1", "git reset --hard HEAD~1"],
    ["git clean -fd", "git clean -fd"],
    ["git clean --force", "git clean --force"],
    ["git -C repo push --force", "git -C repo push --force"],
    ["git push --force-with-lease", "git push --force-with-lease"],
    ["git push --force-if-includes", "git push --force-if-includes"],
    ["git push origin +main", "git push origin +main"],
    ["git push -f", "git push -f"],
    ["chmod -R 777 .", "chmod -R 777 ."],
    ["chown -R me:me /srv", "chown -R me:me /srv"],
  ];
  for (const [command, shown] of cases) {
    assert.deepEqual(await f.call(command), { block: true, reason: hardText(shown) }, command);
  }
  assert.equal(f.asked.length, 0);
  writeFileSync(join(f.home, "settings.json"), JSON.stringify({ guards: { R44: "off" } }));
  for (const [command, shown] of cases) {
    assert.deepEqual(await f.call(command), { block: true, reason: hardText(shown) }, `off: ${command}`);
  }
  // with R44 off, the confirmations are skipped too
  assert.equal(await f.call("git push origin feat/x"), undefined);
  assert.equal(f.asked.length, 0);
});

test("2 rm -rf node_modules confirms Recursive delete; rm -rf ~ is a hard deny", async () => {
  const f = fixture();
  assert.equal(await f.call("rm -rf node_modules"), undefined);
  assert.equal(f.asked[0][0], "Recursive delete");
  assert.deepEqual(await f.call("rm -rf ~"), { block: true, reason: hardText("rm -rf ~") });
  assert.equal(f.asked.length, 1);
});

test("3 each confirmation asks with its title; yes allows one call, the next asks again; no blocks", async () => {
  const f = fixture();
  const cases: Array<[string, string]> = [
    ["git push origin feat/x", "Push"],
    ["git rebase main", "Rebase"],
    ["git branch -D old", "Delete branch"],
    ["git branch --delete --force old", "Delete branch"],
    ["git reset HEAD~1", "Discard changes"],
    ["git restore .", "Discard changes"],
    ["git checkout -f main", "Discard changes"],
    ["git checkout --force main", "Discard changes"],
    ["git stash drop", "Discard changes"],
    ["git stash clear", "Discard changes"],
    ["rm -rf build", "Recursive delete"],
    ["find . -name x -delete", "Delete files"],
    [String.raw`find . -exec rm {} \;`, "Delete files"],
    ["npm publish", "Publish"],
    ["pnpm publish", "Publish"],
    ["yarn publish", "Publish"],
    ["pi remove npm:x", "Remove package"],
  ];
  for (const [command, title] of cases) {
    f.asked.length = 0;
    assert.equal(await f.call(command), undefined, command);
    assert.equal(f.asked.length, 1, command);
    assert.equal(f.asked[0][0], title, command);
    assert.ok(f.asked[0][1].startsWith(`Run "${command}" in `) && f.asked[0][1].endsWith("?"), command);
    assert.equal(await f.call(command), undefined);
    assert.equal(f.asked.length, 2, `asks again: ${command}`);
  }
  f.setAnswer(false);
  const r = await f.call("git rebase main");
  assert.equal(r?.block, true);
  assert.equal(r?.reason, `R44 The user declined: ${f.asked.at(-1)![1]}`);
});

test("4 in a child (no UI) git push blocks with the no-UI reason", async () => {
  const f = fixture();
  (f.ctx as any).hasUI = false;
  const r = await f.call("git push origin feat/x");
  assert.equal(r?.block, true);
  assert.match(r!.reason, /^Needs the user's confirmation: Run "git push origin feat\/x" in .+\? No interface is available here, so it was not run\./);
  assert.equal(f.events().at(-1).outcome, "blocked-no-ui");
});

test("5 SQL delete: no task file denies; missing backup denies; existing backup confirms", () => {
  const f = fixture();
  const cmd = `psql -c "DELETE FROM users"`;
  const noLine = `R44 Blocked: "${cmd}" rewrites stored data. Add to the task file a "Data change:" line with a backup or export path, a dry run and a rollback, then run it again.`;
  assert.deepEqual(f.r44.run(f.input(cmd)), { kind: "deny", id: "R44", reason: noLine, detail: `data-change missing line ${cmd}` });
  const bare = f.taskFile("# Task\nno such line\n");
  assert.equal((f.r44.run(f.input(cmd, { task: bare })) as any).reason, noLine);
  const missing = f.taskFile("Data change: backup /nonexistent/dump.sql | dry run ok | rollback restore\n");
  const v = f.r44.run(f.input(cmd, { task: missing })) as any;
  assert.equal(v.kind, "deny");
  assert.equal(v.reason, `R44 Blocked: the backup "/nonexistent/dump.sql" named in "Data change:" does not exist.`);
  const dump = join(f.project, "dump.sql");
  writeFileSync(dump, "x");
  const line = `Data change: backup ${dump} | dry run ok | rollback restore`;
  const ok = f.r44.run(f.input(cmd, { task: f.taskFile(`${line}\n`) })) as any;
  assert.equal(ok.kind, "confirm");
  assert.equal(ok.title, "Data change");
  assert.ok(ok.question.includes(line) && ok.question.includes(cmd));
});

test("6 SELECT is allowed; alembic upgrade head is a data command", () => {
  const f = fixture();
  assert.deepEqual(f.r44.run(f.input(`psql -c "SELECT 1"`)), { kind: "allow" });
  assert.equal((f.r44.run(f.input("alembic upgrade head")) as any).kind, "deny");
  for (const c of [
    "alembic downgrade -1", "prisma migrate deploy", "prisma migrate reset", "prisma db push", "drizzle-kit push",
    "knex migrate:latest", "python manage.py migrate", "rails db:migrate", "npx sequelize db:migrate",
    `mysql -e "alter table t add c int"`, `sqlite3 app.db "truncate t"`, "psql -f fix.sql", `psql <<< "update t set a=1"`,
  ]) {
    assert.equal((f.r44.run(f.input(c)) as any).kind, "deny", c);
  }
});

test("7 after Data change appears the first non-read command asks once; npm test never asks", () => {
  const f = fixture();
  const task = f.taskFile("Data change: backup b | dry run ok | rollback r\n");
  assert.equal((f.r44.run(f.input("npm test", { task })) as any).kind, "allow");
  assert.equal((f.r44.run(f.input("git status && ls -la", { task })) as any).kind, "allow");
  const first = f.r44.run(f.input("node scripts/x.js", { task })) as any;
  assert.equal(first.kind, "confirm");
  assert.equal(first.title, "Data change");
  // only a confirmed yes marks it (the runner calls onConfirmed after ctx.ui.confirm returns true)
  assert.equal((f.r44.run(f.input("node scripts/x.js", { task })) as any).kind, "confirm");
  first.onConfirmed();
  assert.deepEqual(f.r44.run(f.input("node scripts/x.js", { task })), { kind: "allow" });
  assert.deepEqual(f.r44.run(f.input("npm test", { task })), { kind: "allow" });
  // another task file has its own state; no line means nothing to ask
  const other = f.taskFile("Data change: backup b | dry run ok | rollback r\n");
  assert.equal((f.r44.run(f.input("node a.js", { task: other })) as any).kind, "confirm");
  const none = f.taskFile("# nothing\n");
  assert.deepEqual(f.r44.run(f.input("node a.js", { task: none })), { kind: "allow" });
});

test("8 git commit: allowed on a feature branch with a Tracked task; confirms on main or without task; allowed with vcs none", () => {
  let branch = "feat/x";
  const f = fixture({ currentBranch: () => branch });
  const tracked = f.taskFile("x\n", "Tracked");
  assert.deepEqual(f.r44.run(f.input(`git commit -m "x"`, { task: tracked })), { kind: "allow" });
  assert.deepEqual(f.r44.run(f.input(`git commit -m "x"`, { task: f.taskFile("x\n", "Sensitive") })), { kind: "allow" });
  const routine = f.r44.run(f.input(`git commit -m "x"`, { task: f.taskFile("x\n", "Routine") })) as any;
  assert.equal(routine.kind, "confirm");
  const noTask = f.r44.run(f.input(`git commit -m "x"`)) as any;
  assert.equal(noTask.title, "Commit");
  assert.equal(noTask.question, "Commit on feat/x with no Tracked task file open?");
  branch = "main";
  const onMain = f.r44.run(f.input(`git commit -m "x"`, { task: tracked })) as any;
  assert.equal(onMain.kind, "confirm");
  assert.equal(onMain.question, "Commit directly on the default branch main?");
  assert.deepEqual(f.r44.run(f.input(`git commit -m "x"`, { vcs: "none" })), { kind: "allow" });
  // hard denies still apply with vcs none
  assert.equal((f.r44.run(f.input("git reset --hard", { vcs: "none" })) as any).kind, "deny");
});

test("9 the event detail of a psql URL command carries no password", async () => {
  const f = fixture();
  const r = await f.call(`psql postgres://u:pw@h/db -c "DROP TABLE t"`);
  assert.equal(r?.block, true);
  const e = f.events().at(-1);
  assert.equal(e.guard, "R44");
  assert.equal(e.outcome, "denied");
  assert.ok(!e.detail.includes("pw"), e.detail);
  assert.ok(e.detail.startsWith("data-change missing line psql postgres://u:"), e.detail);
  for (const c of [`psql -p hunter2 -c "drop table t"`, `PGPASSWORD=hunter2 psql -c "drop table t"`, `mysql --password=hunter2 -e "drop table t"`]) {
    await f.call(c);
    assert.ok(!f.events().at(-1).detail.includes("hunter2"), c);
  }
});

test("10 git status && git log is allowed with no event", async () => {
  const f = fixture();
  assert.equal(await f.call("git status && git log"), undefined);
  assert.deepEqual(f.events(), []);
  assert.equal(f.asked.length, 0);
});

test("11 bash -c and command substitutions are checked, one level deep", async () => {
  const f = fixture();
  assert.deepEqual(await f.call(`bash -c "git reset --hard"`), { block: true, reason: hardText("git reset --hard") });
  assert.deepEqual(await f.call(`echo $(git push --force)`), { block: true, reason: hardText("git push --force") });
  assert.deepEqual(await f.call("echo `git reset --hard`"), { block: true, reason: hardText("git reset --hard") });
  assert.deepEqual(await f.call(`echo "$(git clean -fd)"`), { block: true, reason: hardText("git clean -fd") });
});

test("12 an empty rollback field is denied naming rollback; a backup path with spaces is read whole", () => {
  const f = fixture();
  const dir = join(f.project, "my backups");
  mkdirSync(dir);
  writeFileSync(join(dir, "d.sql"), "x");
  const cmd = `psql -c "DELETE FROM t"`;
  const empty = f.r44.run(f.input(cmd, { task: f.taskFile(`Data change: backup ${join(dir, "d.sql")} | dry run ok | rollback \n`) })) as any;
  assert.equal(empty.kind, "deny");
  assert.match(empty.reason, /rollback/);
  const spaced = f.r44.run(f.input(cmd, { task: f.taskFile(`Data change: backup ${join(dir, "d.sql")} | dry run ok | rollback undo\n`) })) as any;
  assert.equal(spaced.kind, "confirm");
  const dry = f.r44.run(f.input(cmd, { task: f.taskFile(`Data change: backup ${join(dir, "d.sql")} | rollback undo\n`) })) as any;
  assert.match(dry.reason, /dry run/);
});

test("13 the default branch comes from origin/HEAD, else main, else master", () => {
  const fake = (known: Record<string, string>) => (args: string[]) => known[args.join(" ")];
  assert.equal(
    resolveDefaultBranch(fake({ "symbolic-ref --short refs/remotes/origin/HEAD": "origin/develop", "rev-parse --verify --quiet refs/heads/main": "x" })),
    "develop",
  );
  assert.equal(
    resolveDefaultBranch(fake({ "rev-parse --verify --quiet refs/heads/main": "x", "rev-parse --verify --quiet refs/heads/master": "y" })),
    "main",
  );
  assert.equal(resolveDefaultBranch(fake({ "rev-parse --verify --quiet refs/heads/master": "y" })), "master");
});

test("14 a confirmed and a declined call each write their event", async () => {
  const f = fixture();
  await f.call("git push origin feat/x");
  f.setAnswer(false);
  await f.call("git rebase main");
  const e = f.events();
  assert.deepEqual(e.map((x: any) => [x.guard, x.outcome]), [["R44", "confirmed"], ["R44", "declined"]]);
  assert.equal(e[0].detail, "confirm push git push origin feat/x");
});

test("notice: a commit past 400 changed lines adds the notice; exactly 400 does not", () => {
  let n = 450;
  const f = fixture({ changedLines: () => n });
  const task = f.taskFile("x\n", "Tracked");
  const v = f.r44.run(f.input(`git commit -m x`, { task })) as any;
  assert.equal(v.kind, "notice");
  assert.equal(v.id, "R44");
  assert.equal(v.text, "Notice: 450 lines changed since main");
  n = 400;
  assert.deepEqual(f.r44.run(f.input(`git commit -m x`, { task })), { kind: "allow" });
});

test("the guard covers bash_background and monitor, not other tools", () => {
  const f = fixture();
  for (const tool of ["bash_background", "monitor"]) {
    const v = f.r44.run(f.input("git reset --hard", { tool, command: undefined, input: { command: "git reset --hard" } })) as any;
    assert.equal(v.kind, "deny", tool);
  }
  assert.deepEqual(f.r44.run(f.input("git reset --hard", { tool: "read" })), { kind: "allow" });
  assert.equal((R44_HARD.run(f.input("git reset --hard")) as any).kind, "deny");
  assert.deepEqual(R44_HARD.run(f.input("git push origin x")), { kind: "allow" });
});

test("7b the first-command ask is marked only by a confirmed yes, through the runner state", async () => {
  const f = fixture();
  const task = f.taskFile("Data change: backup b | dry run ok | rollback r\n");
  const state = newTaskState();
  const marked: string[] = [];
  const over = { task, taskState: state, markDataChangeAsked: (file: string) => (marked.push(file), state.dataChangeAsked.push(file)) };
  // building the verdict marks nothing; asking again still asks
  assert.equal((f.r44.run(f.input("node a.js", over)) as any).kind, "confirm");
  assert.deepEqual(marked, []);
  const again = f.r44.run(f.input("node a.js", over)) as any;
  assert.equal(again.kind, "confirm");
  again.onConfirmed();
  assert.deepEqual(marked, [task.file]);
  assert.deepEqual(f.r44.run(f.input("node a.js", over)), { kind: "allow" });
  // a resumed state that already holds the file does not ask
  const resumed = { ...over, taskState: { ...newTaskState(), dataChangeAsked: [task.file] } };
  assert.deepEqual(f.r44.run(f.input("node a.js", resumed)), { kind: "allow" });
});

test("7c end to end: a declined ask asks again, a yes marks it and persists the entry", async () => {
  const f = fixture();
  const entries: Array<[string, unknown]> = [];
  const dump = join(f.project, "d.sql");
  writeFileSync(dump, "x");
  mkdirSync(join(f.project, "odd", "tasks"), { recursive: true });
  writeFileSync(join(f.project, "odd", "tasks", "t.md"), "Level: Sensitive\nRules at stake: none\nData change: backup " + dump + " | dry run ok | rollback r\n\n## Tasks\nT1 open\n");
  const g = createGuards({
    guards: [R44_HARD, f.r44],
    env: { QBIT_HOME: f.home },
    userHome: f.base,
    git: () => f.project,
    appendEntry: (t, d) => entries.push([t, d]),
  });
  await g.sessionStart({}, f.ctx);
  await g.declare({ understood: "x", assumed: "nothing", level: "Sensitive", rulesAtStake: [], interface: "none", reason: "data", risk: [1], taskFile: "odd/tasks/t.md" }, f.ctx);
  const run = () => g.toolCall({ toolName: "bash", toolCallId: "c", input: { command: "node a.js" } }, f.ctx);
  f.setAnswer(false);
  assert.equal((await run())?.block, true);
  assert.equal((await run())?.block, true, "asks again after a no");
  assert.deepEqual(entries, []);
  f.setAnswer(true);
  assert.equal(await run(), undefined);
  assert.deepEqual(entries, [[DATA_CHANGE_ENTRY, { file: "odd/tasks/t.md" }]]);
  assert.equal(await run(), undefined);
  assert.equal(f.asked.length, 3);
});
