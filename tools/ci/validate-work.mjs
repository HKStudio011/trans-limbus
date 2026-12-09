#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? listFiles(full) : [full];
    })
    .sort();
}

function readJson(file) {
  const buffer = fs.readFileSync(file);
  const hasBom =
    buffer.length >= 3 &&
    buffer[0] === 0xef &&
    buffer[1] === 0xbb &&
    buffer[2] === 0xbf;
  const text = (hasBom ? buffer.subarray(3) : buffer).toString("utf8");
  return JSON.parse(text);
}

export function validateWork({
  workDir,
  progressPath,
  requireComplete = false,
} = {}) {
  if (!workDir) throw new Error("workDir is required");
  const files = listFiles(workDir);
  const jsonFiles = files.filter(
    (file) => path.extname(file).toLowerCase() === ".json",
  );
  const ttfFiles = files.filter(
    (file) => path.extname(file).toLowerCase() === ".ttf",
  );
  const errors = [];

  for (const file of jsonFiles) {
    const relative = path.relative(workDir, file) || path.basename(file);
    try {
      const value = readJson(file);
      const isEmptyPlaceholder =
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        Object.keys(value).length === 0;
      if (
        !value ||
        typeof value !== "object" ||
        Array.isArray(value) ||
        (!isEmptyPlaceholder && !Array.isArray(value.dataList))
      ) {
        errors.push(
          `${relative}: expected a root object with dataList as an array`,
        );
      }
    } catch (error) {
      errors.push(`${relative}: ${error.message}`);
    }
  }

  if (requireComplete) {
    if (!progressPath)
      throw new Error("progressPath is required when requireComplete is true");
    const progress = readJson(progressPath);
    if (
      !progress.files ||
      typeof progress.files !== "object" ||
      Array.isArray(progress.files)
    ) {
      errors.push("progress.files must be an object keyed by file path");
    } else {
      const entries = Object.values(progress.files);
      if (
        entries.some(
          (entry) =>
            !entry ||
            typeof entry !== "object" ||
            typeof entry.status !== "string",
        )
      ) {
        errors.push("progress.files contains an entry without a valid status");
      }
      const pending = entries.filter(
        (entry) => entry && entry.status === "pending",
      ).length;
      const inProgress = entries.filter(
        (entry) => entry && entry.status === "in_progress",
      ).length;
      if (pending) errors.push(`pending=${pending} — release is blocked`);
      if (inProgress)
        errors.push(`in_progress=${inProgress} — release is blocked`);
    }
  }

  if (errors.length) throw new Error(errors.join("\n"));
  return {
    files: files.length,
    jsonFiles: jsonFiles.length,
    ttfFiles: ttfFiles.length,
  };
}

function parseArgs(argv) {
  const options = {
    workDir: path.join(REPO, "Work"),
    progressPath: path.join(REPO, "tools", "qa", "progress.json"),
    requireComplete: false,
  };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--work-dir") options.workDir = path.resolve(argv[++i]);
    else if (argv[i] === "--progress")
      options.progressPath = path.resolve(argv[++i]);
    else if (argv[i] === "--require-complete") options.requireComplete = true;
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  return options;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const result = validateWork(parseArgs(process.argv.slice(2)));
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
