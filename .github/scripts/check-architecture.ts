// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 RUN1-CS

import { readdir, readFile } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(
  fileURLToPath(new URL("../..", import.meta.url)),
);
const serverDirectory = resolve(repositoryRoot, "server");
const sourceExtensions = new Set([
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
]);
const errors = [];

function isWithin(directory, target) {
  const pathFromDirectory = relative(directory, target);
  return (
    pathFromDirectory === "" ||
    (pathFromDirectory !== ".." &&
      !pathFromDirectory.startsWith(`..${sep}`) &&
      !isAbsolute(pathFromDirectory))
  );
}

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (
      entry.isDirectory() &&
      ["dist", "node_modules", ".git"].includes(entry.name)
    ) {
      continue;
    }

    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(path)));
    else if (entry.isFile()) files.push(path);
  }

  return files;
}

for (const file of await listFiles(serverDirectory)) {
  if (file.endsWith(".php")) {
    errors.push(
      `${relative(repositoryRoot, file)}: PHP source must not be added inside the server service.`,
    );
  }

  if (!sourceExtensions.has(extname(file))) continue;
  const source = await readFile(file, "utf8");
  const lines = source.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    if (!/^\s*import\b/.test(lines[index])) continue;

    let declaration = lines[index];
    while (
      !/\bfrom\s*["']/.test(declaration) &&
      index + 1 < lines.length &&
      !/^\s*import\b/.test(lines[index + 1])
    ) {
      declaration += `\n${lines[++index]}`;
    }

    const pgImport =
      /^\s*import\s+(type\s+)?[\s\S]*?\s+from\s*["']pg(?:\/[^"']*)?["']/.exec(
        declaration,
      );
    if (
      pgImport &&
      !pgImport[1] &&
      !isWithin(resolve(serverDirectory, "db"), file) &&
      file !== resolve(serverDirectory, "db.ts")
    ) {
      errors.push(
        `${relative(repositoryRoot, file)}: runtime PostgreSQL imports must stay in server/db.`,
      );
    }
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(`::error::${error}`);
  process.exitCode = 1;
} else {
  console.log(
    "Architecture holds: no PHP inside the server service, and runtime PostgreSQL imports stay in server/db.",
  );
}
