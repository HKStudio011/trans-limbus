import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateWork } from "./validate-work.mjs";

function makeTempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "trans-limbus-validate-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeJson(dir, name, text, { bom = false, nested = false } = {}) {
  const file = path.join(dir, nested ? "nested" : ".", name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    bom
      ? Buffer.concat([
          Buffer.from([0xef, 0xbb, 0xbf]),
          Buffer.from(text, "utf8"),
        ])
      : text,
    "utf8",
  );
  return file;
}

function writeProgress(dir, { pending = 0, in_progress = 0, done = 0 }) {
  const files = {};
  for (let i = 0; i < pending; i++)
    files[`pending-${i}.json`] = { status: "pending" };
  for (let i = 0; i < in_progress; i++)
    files[`progress-${i}.json`] = { status: "in_progress" };
  for (let i = 0; i < done; i++) files[`done-${i}.json`] = { status: "done" };
  const file = path.join(dir, "progress.json");
  fs.writeFileSync(
    file,
    JSON.stringify({
      version: 1,
      events: [],
      files,
      updated: "2026-12-09T00:00:00.000Z",
    }),
    "utf8",
  );
  return file;
}

test("accepts BOM and plain JSON with nested dataList and counts files", (t) => {
  const workDir = makeTempDir(t);
  writeJson(
    workDir,
    "nested.json",
    '{"dataList":[{"id":1,"levelList":[{"name":"x"}]}]}',
    { bom: true, nested: true },
  );
  writeJson(workDir, "plain.json", '{"dataList":[]}');
  fs.writeFileSync(path.join(workDir, "vi.ttf"), "");
  fs.writeFileSync(path.join(workDir, "vi2.ttf"), "");

  const result = validateWork({ workDir });
  assert.deepEqual(result, { files: 4, jsonFiles: 2, ttfFiles: 2 });
});

test("accepts intentionally empty root objects used by legacy placeholder files", (t) => {
  const workDir = makeTempDir(t);
  writeJson(workDir, "empty.json", "{}");

  const result = validateWork({ workDir });
  assert.deepEqual(result, { files: 1, jsonFiles: 1, ttfFiles: 0 });
});

test("rejects invalid JSON and includes the file name", (t) => {
  const workDir = makeTempDir(t);
  writeJson(workDir, "broken.json", "{not json");
  assert.throws(() => validateWork({ workDir }), /broken\.json/);
});

test("rejects a root without dataList and includes the file name", (t) => {
  const workDir = makeTempDir(t);
  writeJson(workDir, "missing.json", '{"notDataList":[]}');
  assert.throws(() => validateWork({ workDir }), /missing\.json/);
});

test("rejects dataList that is not an array and includes the file name", (t) => {
  const workDir = makeTempDir(t);
  writeJson(workDir, "not-array.json", '{"dataList":{}}');
  assert.throws(() => validateWork({ workDir }), /not-array\.json/);
});

test("fails closed for malformed progress schema", (t) => {
  const workDir = makeTempDir(t);
  const progressDir = makeTempDir(t);
  writeJson(workDir, "valid.json", '{"dataList":[]}');
  fs.writeFileSync(
    path.join(progressDir, "progress.json"),
    JSON.stringify({ files: null }),
    "utf8",
  );

  assert.throws(
    () =>
      validateWork({
        workDir,
        progressPath: path.join(progressDir, "progress.json"),
        requireComplete: true,
      }),
    /progress\.files/,
  );
});

test("completion gate is opt-in and blocks pending or in_progress only when requested", (t) => {
  const workDir = makeTempDir(t);
  const progressDir = makeTempDir(t);
  writeJson(workDir, "valid.json", '{"dataList":[]}');

  validateWork({
    workDir,
    progressPath: writeProgress(progressDir, { pending: 0, in_progress: 0 }),
    requireComplete: true,
  });
  validateWork({
    workDir,
    progressPath: writeProgress(progressDir, { pending: 1, in_progress: 0 }),
    requireComplete: false,
  });
  assert.throws(
    () =>
      validateWork({
        workDir,
        progressPath: writeProgress(progressDir, {
          pending: 1,
          in_progress: 0,
        }),
        requireComplete: true,
      }),
    /pending/,
  );
  assert.throws(
    () =>
      validateWork({
        workDir,
        progressPath: writeProgress(progressDir, {
          pending: 0,
          in_progress: 1,
        }),
        requireComplete: true,
      }),
    /in_progress/,
  );
});
