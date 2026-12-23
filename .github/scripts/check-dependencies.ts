// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 RUN1-CS

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(
  fileURLToPath(new URL("../..", import.meta.url)),
);
let hasErrors = false;

const lockfile = await readFile(
  resolve(repositoryRoot, "pnpm-lock.yaml"),
  "utf8",
);

for (const project of ["server"]) {
  const projectDirectory = resolve(repositoryRoot, project);
  const packageJson = JSON.parse(
    await readFile(resolve(projectDirectory, "package.json"), "utf8"),
  );

  const importerPattern = new RegExp(
    `^  ${project}:\\s*$([\\s\\S]*?)(?=^  [^ ][^:]*:\\s*$|^packages:|^snapshots:|\\Z)`,
    "m",
  );
  const importer = lockfile.match(importerPattern)?.[1];

  if (!importer) {
    console.error(`${project}: pnpm-lock.yaml has no ${project} importer.`);
    hasErrors = true;
    continue;
  }

  for (const group of [
    "dependencies",
    "devDependencies",
    "optionalDependencies",
  ]) {
    for (const [name, specifier] of Object.entries(packageJson[group] ?? {})) {
      const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const specifierPattern = new RegExp(
        `^      ['"]?${escapedName}['"]?:\\s*$\\n        specifier: ${specifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`,
        "m",
      );
      if (!specifierPattern.test(importer)) {
        console.error(
          `${project}: ${group}.${name} differs between package.json and pnpm-lock.yaml.`,
        );
        hasErrors = true;
      }
    }
  }
}

if (hasErrors) process.exitCode = 1;
<<<<<<< HEAD
else console.log("The npm manifest matches its lockfile.");
=======
else console.log("Both pnpm workspace manifests match pnpm-lock.yaml.");
>>>>>>> main
