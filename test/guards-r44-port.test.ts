// Tests ported from gentle-pi 5.0.0 tests/destructive-command-guard.test.ts (MIT, Copyright (c) 2025 Mario Zechner).
// Adapted to `recognize` of extensions/guards/r44.ts. What was dropped, and why, is listed in r44.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { recognize } from "../extensions/guards/r44.ts";

const flagged = [
  `psql -c 'DROP TABLE users'`,
  `mysql --execute='TRUNCATE TABLE users'`,
  `sqlite3 app.db 'DELETE FROM users;'`,
  `psql -c 'DELETE FROM users WHERE 1=1'`,
  `echo 'DROP DATABASE app' | psql`,
  `printf '%s' 'TRUNCATE users' | mysql`,
  `env MODE=test sudo -u postgres /usr/bin/psql -c 'DROP SCHEMA public CASCADE'`,
  `sh -c "echo ready; psql -c 'DROP TABLE users'"`,
  `echo ready && rm -fr -- ./data`,
  `find ./data -type f -delete`,
  `find ./data -type f -exec rm -rf {} +`,
  `find ./data -print0 | xargs -0 rm -rf`,
  `psql <<'SQL'\nDROP TABLE users;\nSQL`,
  `sqlite3 app.db 'SELECT 1; /* maintenance */ DROP TABLE users'`,
  `timeout 30 bash -lc 'rm -r ./data'`,
  `echo ready || (rm -r ./data)`,
  `rm -r /var/app/data`,
  `git -C /repo reset --hard HEAD`,
  `git clean -fd`,
  `git push --force-with-lease origin main`,
  `git branch -D old`,
  `git restore .`,
  String.raw`sh -c "psql -c \"DROP TABLE users\""`,
  String.raw`bash -lc "rm -r \"./data\""`,
  `psql -c 'DELETE FROM "where"'`,
  String.raw`find cache -exec echo {} \; -exec rm -r {} \;`,
  String.raw`find cache -execdir echo {} \; -execdir rm -r {} \;`,
  `sudo -n rm -r ./data`,
  `command -p psql -c 'DROP TABLE users'`,
  `env -u MODE sudo -u postgres psql -c 'DROP TABLE users'`,
  `if true; then rm -rf data; fi`,
  `for d in a b; do rm -rf "$d"; done`,
  "echo `rm -rf data`",
  `eval 'rm -rf data'`,
  `if false; then :; elif rm -rf data; then :; fi`,
  `while rm -rf data; do :; done`,
  `{ rm -rf data; }`,
  `! rm -rf data`,
  `if true; then sudo rm -rf data; fi`,
  "echo \"now: `rm -rf data`\"",
  `eval -- 'rm -rf data'`,
  `command eval 'rm -rf data'`,
  `eval 'if true; then rm -rf data; fi'`,
  `eval 'git reset --hard'`,
];
for (const command of flagged) {
  test(`recognizes executable destruction: ${command}`, () => {
    assert.ok(recognize(command).length > 0, command);
  });
}

for (const command of [
  `pnpm test && pnpm run build`,
  `git status`,
  `psql -c 'SELECT * FROM users'`,
  `echo 'rm -rf ./data; DROP TABLE users'`,
  `printf '%s' 'TRUNCATE TABLE users'`,
  `rg 'DROP TABLE' docs`,
  `rm ./one-file`,
  `find . -name '*.ts'`,
  `git log --oneline`,
  `env X=1 echo 'rm -r ./data'`,
  `find . -exec echo 'DROP TABLE users' {} +`,
  `echo ';' rm -r cache`,
  String.raw`echo \; rm -r cache`,
  `printf '%s ' ';' rm -r ./data`,
  `echo '|' rm -r cache`,
  `echo '&&' rm -r cache`,
  `echo ')' rm -r cache`,
  String.raw`psql -c "SELECT \"where\""`,
  String.raw`find cache -exec echo {} \; -exec echo 'rm -r data' {} \;`,
  `if [ -f x ]; then echo ok; fi`,
  `for f in *; do cat "$f"; done`,
  "echo `date`",
  `eval "$(ssh-agent -s)"`,
  `grep "then rm -rf" x`,
  `echo 'then rm -rf data'`,
  "echo '`rm -rf data`'",
  "echo \\`rm -rf data\\`",
  `eval 'echo rm -rf data'`,
  `eval "$cmd"`,
  `while read -r line; do echo "$line"; done < x`,
  "echo 'unterminated `rm -rf data'",
]) {
  test(`leaves ordinary commands and prose unchanged: ${command}`, () => {
    assert.deepEqual(recognize(command), []);
  });
}

test("recognizes later compound destruction and shell wrappers without matching quoted prose", () => {
  const matches = recognize(`echo 'rm -rf /'; env X=1 sh -c 'rm --recursive ./data'`);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].level, "confirm");
  assert.equal(matches[0].title, "Recursive delete");
});

test("root/home recursive removal and destructive git retain hard denial", () => {
  for (const command of [`rm -fr /`, `rm -r "$HOME"`, `git -C /repo reset --hard`, `git push -f`, `git push ';' -f main`, `rm -r ';' /`, `rm -rf /tmp/tmp.abcdef1234 /`]) {
    assert.equal(recognize(command)[0]?.level, "hard", command);
  }
});

test("root/home recursive removal behind reserved words, backticks or eval keeps its hard denial", () => {
  for (const command of [`if true; then rm -rf ~; fi`, `for d in a; do rm -rf /; done`, `{ rm -rf "$HOME"; }`, `! rm -rf ..`, "echo `rm -rf ~`", `eval 'rm -rf /'`]) {
    assert.ok(recognize(command).some((m) => m.level === "hard"), command);
  }
});

test("issue #2285 examples are recursive data loss like a plain rm, not hard", () => {
  for (const command of [`if true; then rm -rf data; fi`, `for d in a b; do rm -rf "$d"; done`, "echo `rm -rf data`", `eval 'rm -rf data'`]) {
    const matches = recognize(command);
    assert.ok(matches.some((m) => m.title === "Recursive delete"), command);
    assert.ok(matches.every((m) => m.level !== "hard"), command);
  }
});

// Review fix: a SQL flag glued to its value, and chmod -R with other world-writable modes.
for (const command of [
  `psql -c"DELETE FROM t" db`,
  `psql -c'drop table x'`,
  `mysql -e"delete from t"`,
  `mysql --execute="update t set a=1"`,
  `psql --command=TRUNCATE`,
]) {
  test(`glued SQL flag is a data command: ${command}`, () => {
    assert.ok(recognize(command).some((m) => m.level === "data"), command);
  });
}

test("a glued SELECT stays allowed", () => {
  assert.deepEqual(recognize(`psql -c"SELECT 1"`), []);
});

for (const command of ["chmod -R 0777 x", "chmod -R a+rwx x", "chmod -R ugo+rwx x", "chmod -R 777 x"]) {
  test(`chmod hard deny: ${command}`, () => {
    assert.equal(recognize(command)[0]?.level, "hard", command);
  });
}

test("chmod -R 755 is not a hard deny", () => {
  assert.deepEqual(recognize("chmod -R 755 x"), []);
});
